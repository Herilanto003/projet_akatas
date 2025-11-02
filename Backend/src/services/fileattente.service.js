// File d'attente (Variante B): par praticien (+ jour optionnel).
// - enqueue(practicienId, patient propriétaire du token, dateKey?)
// - list par praticien/jour, list "mine"
// - notify / accept (création d'un RDV) / refuse / expire / delete
// - reindex positions FIFO après changement

const prisma = require('../config/db');

const STATUT = {
  EN_ATTENTE: 'EN_ATTENTE',
  NOTIFIE: 'NOTIFIE',
  ACCEPTE: 'ACCEPTE',
  REFUSE: 'REFUSE',
  EXPIRE: 'EXPIRE',
};

function startOfLocalDay(yyyymmdd) {
  if (!yyyymmdd) return null;
  const [y, m, d] = String(yyyymmdd).split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0); // 00:00 local
}

function addMinutes(date, min) {
  return new Date(date.getTime() + (Number(min) || 0) * 60000);
}

async function getMyPatient(utilisateurId) {
  return prisma.patient.findFirst({ where: { utilisateurId } });
}

async function getMyPracticien(utilisateurId) {
  return prisma.practicien.findFirst({ where: { utilisateurId } });
}

async function countInQueue(practicienId, dateKey) {
  return prisma.fileAttente.count({
    where: {
      practicienId: Number(practicienId),
      dateKey: dateKey || null,
    },
  });
}

async function reindexPositions(practicienId, dateKey) {
  const entries = await prisma.fileAttente.findMany({
    where: {
      practicienId: Number(practicienId),
      dateKey: dateKey || null,
      statut: STATUT.EN_ATTENTE,
    },
    orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    select: { id: true },
  });

  for (let i = 0; i < entries.length; i++) {
    await prisma.fileAttente.update({
      where: { id: entries[i].id },
      data: { position: i + 1 },
    });
  }
}

async function hasOverlap(practicienId, start, end, excludeId = null) {
  const found = await prisma.rendezVous.findMany({
    where: {
      practicienId: Number(practicienId),
      dateheure: { lt: end }, // pré-filtre rapide
      ...(excludeId ? { id: { not: Number(excludeId) } } : {}),
    },
    select: { id: true, dateheure: true, dureeMinutes: true, statut: true },
    orderBy: { dateheure: 'asc' },
  });

  return found.some((rv) => {
    if (['ANNULÉ', 'REFUSÉ', 'TERMINÉ'].includes(String(rv.statut).toUpperCase())) return false;
    const otherStart = new Date(rv.dateheure);
    const otherEnd = addMinutes(otherStart, Number(rv.dureeMinutes) || 30);
    return otherStart < end && start < otherEnd;
  });
}

// ---------------------- Public API (service) ----------------------

/** Patient s'ajoute à la file d'attente */
async function enqueue({ requester, practicienId, dateKeyStr, note, pourQuand }) {
  const role = String(requester.role || '').toLowerCase();
  if (role !== 'patient' && role !== 'admin') {
    const e = new Error('Action réservée aux patients (ou admin)');
    e.status = 403; throw e;
  }

  const patient = role === 'admin' ? null : await getMyPatient(requester.id);
  const patientId = role === 'admin' ? requester.patientId || null : patient?.id;
  if (!patientId) { const e = new Error('Profil patient manquant'); e.status = 403; throw e; }

  const pract = await prisma.practicien.findUnique({ where: { id: Number(practicienId) } });
  if (!pract) { const e = new Error('Praticien introuvable'); e.status = 404; throw e; }

  const dateKey = startOfLocalDay(dateKeyStr); // peut être null

  // Unicité (practicienId, patientId, dateKey)
  let exists;
  if (dateKey) {
    exists = await prisma.fileAttente.findUnique({
      where: {
        unique_wait_per_practicien_day: {
          practicienId: pract.id,
          patientId,
          dateKey,
        },
      },
    });
  } else {
    exists = await prisma.fileAttente.findFirst({
      where: {
        practicienId: pract.id,
        patientId,
        dateKey: null,
      },
    });
  }
  if (exists) { const e = new Error('Vous êtes déjà dans la file pour ce praticien/jour'); e.status = 409; throw e; }

  const position = (await countInQueue(pract.id, dateKey)) + 1;

  const fa = await prisma.fileAttente.create({
    data: {
      practicienId: pract.id,
      patientId,
      dateKey,
      pourQuand: pourQuand ? new Date(pourQuand) : null,
      note: note || null,
      position,
      statut: STATUT.EN_ATTENTE,
    },
    include: {
      patient: { include: { utilisateur: true } },
      practicien: { include: { utilisateur: true } },
    },
  });
  return fa;
}

/** Liste de la file pour un praticien (date optionnelle) */
async function listByPracticien({ requester, practicienId, dateKeyStr }) {
  const role = String(requester.role || '').toLowerCase();
  const dateKey = dateKeyStr ? startOfLocalDay(dateKeyStr) : null;

  // contrôle d'accès
  if (role === 'practicien' || role === 'praticien') {
    const me = await getMyPracticien(requester.id);
    if (!me) { const e = new Error('Profil praticien manquant'); e.status = 403; throw e; }
    if (me.id !== Number(practicienId)) { const e = new Error('Accès interdit'); e.status = 403; throw e; }
  } else if (role !== 'admin') {
    const e = new Error('Accès interdit'); e.status = 403; throw e;
  }

  // 👉 Inclure aussi la file "générale" (dateKey = null) lorsque date fournie
  let where;
  if (dateKeyStr) {
    where = {
      practicienId: Number(practicienId),
      OR: [{ dateKey }, { dateKey: null }],
    };
  } else {
    where = { practicienId: Number(practicienId) };
  }

  const rows = await prisma.fileAttente.findMany({
    where,
    orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    include: { patient: { include: { utilisateur: true } } },
  });

  const PRIORITY = { EN_ATTENTE: 0, NOTIFIE: 1, ACCEPTE: 2, REFUSE: 3, EXPIRE: 4 };
  rows.sort(
    (a, b) =>
      (PRIORITY[a.statut] ?? 9) - (PRIORITY[b.statut] ?? 9) ||
      (a.position ?? 9999) - (b.position ?? 9999) ||
      new Date(a.createdAt) - new Date(b.createdAt)
  );

  return rows;
}

/** Mes inscriptions (patient connecté) */
async function listMine({ requester }) {
  const role = String(requester.role || '').toLowerCase();
  if (role !== 'patient' && role !== 'admin') {
    const e = new Error('Accès réservé aux patients (ou admin)'); e.status = 403; throw e;
  }
  const patient = role === 'admin' ? null : await getMyPatient(requester.id);
  const patientId = role === 'admin' ? requester.patientId || null : patient?.id;
  if (!patientId) { const e = new Error('Profil patient manquant'); e.status = 403; throw e; }

  return prisma.fileAttente.findMany({
    where: { patientId },
    orderBy: [{ createdAt: 'desc' }],
    include: {
      practicien: { include: { utilisateur: true } },
    },
  });
}

/** Marquer NOTIFIE (praticien/admin) */
async function notify({ requester, id }) {
  const role = String(requester.role || '').toLowerCase();
  const fa = await prisma.fileAttente.findUnique({ where: { id: Number(id) } });
  if (!fa) { const e = new Error('Entrée introuvable'); e.status = 404; throw e; }

  if (role === 'practicien' || role === 'praticien') {
    const me = await getMyPracticien(requester.id);
    if (!me || me.id !== fa.practicienId) { const e = new Error('Action interdite'); e.status = 403; throw e; }
  } else if (role !== 'admin') {
    const e = new Error('Action interdite'); e.status = 403; throw e;
  }

  return prisma.fileAttente.update({
    where: { id: fa.id },
    data: { statut: STATUT.NOTIFIE, notifiedAt: new Date() },
  });
}

/** Refuser / Expirer (patient/praticien/admin) → reindex */
async function setStatus({ requester, id, statut }) {
  const fa = await prisma.fileAttente.findUnique({ where: { id: Number(id) } });
  if (!fa) { const e = new Error('Entrée introuvable'); e.status = 404; throw e; }

  const role = String(requester.role || '').toLowerCase();

  const isOwnerPatient = await (async () => {
    const p = await getMyPatient(requester.id);
    return !!p && p.id === fa.patientId;
  })();

  const isOwnerPract = await (async () => {
    const pr = await getMyPracticien(requester.id);
    return !!pr && pr.id === fa.practicienId;
  })();

  if (!(role === 'admin' || isOwnerPatient || isOwnerPract)) {
    const e = new Error('Action interdite'); e.status = 403; throw e;
  }

  const next = String(statut || '').toUpperCase();
  if (!['REFUSE', 'EXPIRE'].includes(next)) { const e = new Error('Statut invalide'); e.status = 400; throw e; }

  const updated = await prisma.fileAttente.update({
    where: { id: fa.id },
    data: { statut: next },
  });

  await reindexPositions(fa.practicienId, fa.dateKey);
  return updated;
}

/** Acceptation → crée un RendezVous + passe la file à ACCEPTE + reindex */
async function acceptAndCreateRdv({ requester, id, dateheure, dureeMinutes }) {
  const fa = await prisma.fileAttente.findUnique({
    where: { id: Number(id) },
    include: {
      patient: { include: { utilisateur: true } },
      practicien: { include: { utilisateur: true } },
    },
  });
  if (!fa) { const e = new Error('Entrée introuvable'); e.status = 404; throw e; }

  const role = String(requester.role || '').toLowerCase();

  const isOwnerPatient = await (async () => {
    const p = await getMyPatient(requester.id);
    return !!p && p.id === fa.patientId;
  })();

  const isOwnerPract = await (async () => {
    const pr = await getMyPracticien(requester.id);
    return !!pr && pr.id === fa.practicienId;
  })();

  if (!(role === 'admin' || isOwnerPatient || isOwnerPract)) {
    const e = new Error('Action interdite'); e.status = 403; throw e;
  }

  const start = new Date(dateheure);
  if (isNaN(start.getTime())) { const e = new Error('dateheure invalide'); e.status = 400; throw e; }
  const duration = Number(dureeMinutes) > 0 ? Number(dureeMinutes) : 30;
  const end = addMinutes(start, duration);

  if (await hasOverlap(fa.practicienId, start, end)) {
    const e = new Error('Créneau indisponible (chevauchement).'); e.status = 409; throw e;
  }

  const rdv = await prisma.rendezVous.create({
    data: {
      practicienId: fa.practicienId,
      patientId: fa.patientId,
      dateheure: start,
      dureeMinutes: duration,
      statut: (role === 'praticien' || role === 'admin') ? 'CONFIRMÉ' : 'EN_ATTENTE',
    },
  });

  // If the practicien has Google tokens, attempt to create a Google Calendar event with Meet
  try {
    const pract = await prisma.practicien.findUnique({ where: { id: fa.practicienId }, include: { utilisateur: true } });
    if (pract && pract.googleRefreshToken) {
      const googleSvc = require('./google.service');
      // The patient object (with utilisateur) is already available in fa
      const oauth2 = await googleSvc.getAuthorizedClientForPracticien(pract);
      const { eventId, meetLink, organizerEmail } = await googleSvc.createMeetEvent({ oauth2Client: oauth2, rdv, practicien: pract, patient: fa.patient, description: fa.note || undefined });

      // Log raw response for debugging
      console.info('fileattente: createMeetEvent result', { fileAttenteId: fa.id, eventId, meetLink, organizerEmail });

      // Persist the event metadata into RendezVous
      // If meetLink is null but an existing meetLink exists (rare), don't overwrite it with null
      const updateData = {
        googleEventId: eventId || null,
        organizerEmail: organizerEmail || null,
        videoStatus: eventId ? 'created' : 'failed',
        acceptedAt: new Date(),
      };
      if (meetLink) updateData.meetLink = meetLink;

      await prisma.rendezVous.update({ where: { id: rdv.id }, data: updateData });
    }
  } catch (err) {
    console.warn('Google Calendar event creation failed for fileAttente', fa.id, err?.message || err);
    // Persist failure state to rendezvous.videoStatus if possible
    try {
      await prisma.rendezVous.update({ where: { id: rdv.id }, data: { videoStatus: 'failed', acceptedAt: new Date() } });
    } catch (e) {
      // ignore
    }
  }

  const updated = await prisma.fileAttente.update({
    where: { id: fa.id },
    data: { statut: STATUT.ACCEPTE, acceptedRdvId: rdv.id },
  });

  await reindexPositions(fa.practicienId, fa.dateKey);
  return { updated, rdv };
}

/** Supprimer une entrée (owner patient/praticien/admin) */
async function remove({ requester, id }) {
  const fa = await prisma.fileAttente.findUnique({ where: { id: Number(id) } });
  if (!fa) { const e = new Error('Entrée introuvable'); e.status = 404; throw e; }

  const role = String(requester.role || '').toLowerCase();

  const isOwnerPatient = await (async () => {
    const p = await getMyPatient(requester.id);
    return !!p && p.id === fa.patientId;
  })();

  const isOwnerPract = await (async () => {
    const pr = await getMyPracticien(requester.id);
    return !!pr && pr.id === fa.practicienId;
  })();

  if (!(role === 'admin' || isOwnerPatient || isOwnerPract)) {
    const e = new Error('Action interdite'); e.status = 403; throw e;
  }

  await prisma.fileAttente.delete({ where: { id: fa.id } });
  await reindexPositions(fa.practicienId, fa.dateKey);
  return { id: fa.id };
}

module.exports = {
  STATUT,
  enqueue,
  listByPracticien,
  listMine,
  notify,
  setStatus,
  acceptAndCreateRdv,
  remove,
};

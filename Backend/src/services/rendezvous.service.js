// src/services/rendezVous.service.js
// -------------------------------------------------------------
// RendezVous Service : multi-patients / multi-praticiens
// - Overlap par plage horaire (start < otherEnd && otherStart < end)
// - Availability: retourne les créneaux libres d’un praticien pour un jour
// - RBAC: admin / patient / practicien
// - Auto-provision d'une fiche Patient si absente lors d'une réservation
// -------------------------------------------------------------
const prisma = require('../config/db');

// --- Constantes ---
const STATUTS = ['EN_ATTENTE', 'CONFIRMÉ', 'REFUSÉ', 'ANNULÉ', 'TERMINÉ'];
const DEFAULT_SLOT_MIN = 30;
const BLOCKING_STATUTS = ['EN_ATTENTE', 'CONFIRMÉ'];

// --- Helpers généraux ---
const roleOf = (val = '') => {
  const r = String(val || '').toLowerCase();
  if (r === 'praticien' || r === 'practicien') return 'practicien';
  if (r === 'patient') return 'patient';
  if (r === 'admin') return 'admin';
  return r || '';
};

const includeRV = () => ({
  patient: { include: { utilisateur: { select: { id: true, nom: true, prenom: true } } } },
  practicien: { include: { utilisateur: { select: { id: true, nom: true, prenom: true } } } },
  consultations: true,
  fileAttente: true,
});

const toDate = (input) => {
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) {
    const e = new Error('dateheure invalide');
    e.status = 400;
    throw e;
  }
  return d;
};

const addMinutes = (d, minutes) => new Date(d.getTime() + Number(minutes) * 60 * 1000);
const rvEnd = (rv) => addMinutes(new Date(rv.dateheure), Number(rv.dureeMinutes) || DEFAULT_SLOT_MIN);
const overlap = (aStart, aEnd, bStart, bEnd) => aStart < bEnd && bStart < aEnd;

const dayWindow = (date) => {
  const y = date.getFullYear();
  const m = date.getMonth();
  const d = date.getDate();
  const start = new Date(y, m, d, 0, 0, 0, 0);
  const end = new Date(y, m, d + 1, 0, 0, 0, 0);
  return { start, end };
};

// --- Liens rôle <-> entités Patient/Practicien ---
async function getRoleLinks(utilisateurId) {
  const [patient, practicien] = await Promise.all([
    prisma.patient.findUnique({ where: { utilisateurId } }),
    prisma.practicien.findUnique({ where: { utilisateurId } }),
  ]);
  return { patient, practicien };
}

// --- CREATE ---
async function create({ requester, practicienId, dateheure, dureeMinutes }) {
  if (!practicienId) { const e = new Error('practicienId requis'); e.status = 400; throw e; }
  if (!dateheure) { const e = new Error('dateheure requis'); e.status = 400; throw e; }

  const role = roleOf(requester.role);
  if (role !== 'patient' && role !== 'admin') {
    const e = new Error('Action interdite pour ce compte.');
    e.status = 403; throw e;
  }

  const start = toDate(dateheure);
  const duration = Number(dureeMinutes) > 0 ? Number(dureeMinutes) : DEFAULT_SLOT_MIN;
  const end = addMinutes(start, duration);

  // Vérifie praticien existant
  const prac = await prisma.practicien.findUnique({ where: { id: Number(practicienId) } });
  if (!prac) { const e = new Error('Praticien introuvable'); e.status = 404; throw e; }

  // Récupère/auto-crée la fiche patient si role = patient
  let patientId = null;
  if (role === 'patient') {
    let me = await prisma.patient.findUnique({ where: { utilisateurId: requester.id } });
    if (!me) {
      // Auto-provision minimal conforme au schéma (champs non null)
      me = await prisma.patient.create({
        data: {
          utilisateurId: requester.id,
          dateNaissance: new Date('1990-01-01T00:00:00Z'),
          adresse: '',
          photo: '',
          antecedentMed: '',
        },
      });
    }
    patientId = me.id;
  }

  // Recherche des RV du praticien sur la journée pour détecter chevauchement
  const { start: dayStart, end: dayEnd } = dayWindow(start);
  const existing = await prisma.rendezVous.findMany({
    where: {
      practicienId: Number(practicienId),
      statut: { in: BLOCKING_STATUTS },
      dateheure: { gte: dayStart, lt: dayEnd },
    },
    select: { id: true, dateheure: true, dureeMinutes: true },
  });

  const conflict = existing.some((rv) => overlap(start, end, new Date(rv.dateheure), rvEnd(rv)));
  if (conflict) { const e = new Error('Créneau indisponible (chevauchement).'); e.status = 409; throw e; }

  const statut = role === 'admin' ? 'CONFIRMÉ' : 'EN_ATTENTE';

  const created = await prisma.rendezVous.create({
    data: {
      practicienId: Number(practicienId),
      patientId,
      dateheure: start,
      dureeMinutes: duration,
      statut,
    },
    include: includeRV(),
  });

  return created;
}

// --- READs ---
async function getAll({ page = 1, pageSize = 20, search = '', practicienId = null, patientId = null } = {}) {
  // utilise practicienId / patientId en vérifiant s'ils sont non nuls avant de les appliquer au where
  const where = {};
  if (practicienId) where.practicienId = Number(practicienId);
  if (patientId) where.patientId = Number(patientId);
  if (search && search.trim()) {
    const q = search.trim();
    where.OR = [
      { motif: { contains: q, mode: 'insensitive' } },
      // ajouter d'autres champs recherchables si nécessaire
    ];
  }

  return prisma.rendezVous.findMany({
    where,
    orderBy: { dateheure: 'desc' },
    include: includeRV(),
  });
}

async function getById(id) {
  const rv = await prisma.rendezVous.findUnique({
    where: { id: Number(id) },
    include: includeRV(),
  });
  if (!rv) { const e = new Error('Rendez-vous introuvable'); e.status = 404; throw e; }
  return rv;
}

/** Renvoie les RDV liés à l’utilisateur (en tant que patient OU praticien) */
async function getByUser(utilisateurId) {
  const { patient, practicien } = await getRoleLinks(utilisateurId);
  return prisma.rendezVous.findMany({
    where: {
      OR: [
        patient ? { patientId: patient.id } : undefined,
        practicien ? { practicienId: practicien.id } : undefined,
      ].filter(Boolean),
    },
    orderBy: { dateheure: 'desc' },
    include: includeRV(),
  });
}

async function getByPracticien(practicienId) {
  return prisma.rendezVous.findMany({
    where: { practicienId: Number(practicienId) },
    orderBy: { dateheure: 'desc' },
    include: includeRV(),
  });
}

// --- RBAC update ---
function canUpdate(requester, rv, desired) {
  const role = roleOf(requester.role);
  if (role === 'admin') return true;

  const isPatientOwner = rv.patient?.utilisateurId === requester.id;
  const isPractOwner = rv.practicien?.utilisateurId === requester.id;

  if (role === 'patient' && isPatientOwner) {
    // Le patient ne peut pas passer CONFIRMÉ/REFUSÉ/TERMINÉ
    if (desired.statut && ['TERMINÉ', 'CONFIRMÉ', 'REFUSÉ'].includes(desired.statut)) return false;
    return rv.statut !== 'TERMINÉ'; // peut annuler tant que non terminé
  }
  if (role === 'practicien' && isPractOwner) return true;

  return false;
}

// --- UPDATE ---
async function update(id, requester, payload) {
  const rv = await prisma.rendezVous.findUnique({
    where: { id: Number(id) },
    include: {
      practicien: { select: { id: true, utilisateurId: true } },
      patient: { select: { id: true, utilisateurId: true } },
    },
  });
  if (!rv) { const e = new Error('Rendez-vous introuvable'); e.status = 404; throw e; }

  const desired = {};
  let newStart = null;
  let newEnd = null;

  // Replanif
  if (payload.dateheure) {
    newStart = toDate(payload.dateheure);
    const duration = Number(payload.dureeMinutes) > 0 ? Number(payload.dureeMinutes) : (rv.dureeMinutes || DEFAULT_SLOT_MIN);
    newEnd = addMinutes(newStart, duration);

    // Overlap côté praticien (excluant ce RV)
    const { start: dayStart, end: dayEnd } = dayWindow(newStart);
    const existing = await prisma.rendezVous.findMany({
      where: {
        practicienId: rv.practicienId,
        id: { not: rv.id },
        statut: { in: BLOCKING_STATUTS },
        dateheure: { gte: dayStart, lt: dayEnd },
      },
      select: { id: true, dateheure: true, dureeMinutes: true },
    });
    const conflict = existing.some((x) => overlap(newStart, newEnd, new Date(x.dateheure), rvEnd(x)));
    if (conflict) { const e = new Error('Nouveau créneau chevauche un autre rendez-vous'); e.status = 409; throw e; }

    desired.dateheure = newStart;
    desired.dureeMinutes = duration;
  }

  // Statut
  if (payload.statut) {
    const up = String(payload.statut).toUpperCase();
    if (!STATUTS.includes(up)) { const e = new Error(`Statut invalide (${STATUTS.join(', ')})`); e.status = 400; throw e; }

    // Règles simples d’état
    if (['TERMINÉ', 'ANNULÉ'].includes(rv.statut)) {
      const e = new Error(`Le RDV est déjà ${rv.statut}, modification refusée.`); e.status = 400; throw e;
    }
    if (rv.statut === 'EN_ATTENTE' && !['CONFIRMÉ', 'REFUSÉ', 'ANNULÉ'].includes(up)) {
      const e = new Error('Transition de statut non autorisée depuis EN_ATTENTE'); e.status = 400; throw e;
    }
    if (rv.statut === 'CONFIRMÉ' && !['TERMINÉ', 'ANNULÉ'].includes(up)) {
      const e = new Error('Transition de statut non autorisée depuis CONFIRMÉ'); e.status = 400; throw e;
    }

    desired.statut = up;
  }

  if (Object.keys(desired).length === 0) {
    const e = new Error('Aucune modification autorisée / fournie'); e.status = 400; throw e;
  }

  if (!canUpdate(requester, rv, desired)) {
    const e = new Error('Permissions insuffisantes'); e.status = 403; throw e;
  }

  const updated = await prisma.rendezVous.update({
    where: { id: rv.id },
    data: desired,
    include: includeRV(),
  });

  return updated;
}

/** Start a teleconsultation: mark startedAt and optionally verify Google event */
async function start(id, requester) {
  const rv = await prisma.rendezVous.findUnique({ where: { id: Number(id) }, include: { practicien: { include: { utilisateur: true } }, patient: { include: { utilisateur: true } } } });
  if (!rv) { const e = new Error('Rendez-vous introuvable'); e.status = 404; throw e; }

  // Authorization: practica/owner or admin
  const role = roleOf(requester.role);
  const isPatientOwner = rv.patient?.utilisateurId === requester.id;
  const isPractOwner = rv.practicien?.utilisateurId === requester.id;
  if (!(role === 'admin' || isPractOwner || isPatientOwner)) { const e = new Error('Accès interdit'); e.status = 403; throw e; }

  const updated = await prisma.rendezVous.update({ where: { id: rv.id }, data: { startedAt: new Date(), statut: 'OUVERTE' }, include: includeRV() });

  // Optionally verify Google event exists
  try {
    if (rv.googleEventId && rv.practicien?.id) {
      const googleSvc = require('./google.service');
      const pract = await prisma.practicien.findUnique({ where: { id: rv.practicien.id }, include: { utilisateur: true } });
      const oauth2 = await googleSvc.getAuthorizedClientForPracticien(pract);
      const calendar = require('googleapis').google.calendar({ version: 'v3', auth: oauth2 });
      await calendar.events.get({ calendarId: 'primary', eventId: rv.googleEventId });
    }
  } catch (err) {
    console.warn('Google event check failed on start for rv', rv.id, err?.message || err);
  }

  return updated;
}

/** Reschedule: update dateheure + update Google event if exists */
async function reschedule(id, requester, { dateheure, dureeMinutes }) {
  const rv = await prisma.rendezVous.findUnique({ where: { id: Number(id) }, include: { practicien: { include: { utilisateur: true } }, patient: { include: { utilisateur: true } } } });
  if (!rv) { const e = new Error('Rendez-vous introuvable'); e.status = 404; throw e; }

  const role = roleOf(requester.role);
  const isPractOwner = rv.practicien?.utilisateurId === requester.id;
  if (!(role === 'admin' || isPractOwner)) { const e = new Error('Accès interdit'); e.status = 403; throw e; }

  const newStart = toDate(dateheure);
  const duration = Number(dureeMinutes) > 0 ? Number(dureeMinutes) : (rv.dureeMinutes || DEFAULT_SLOT_MIN);
  const newEnd = addMinutes(newStart, duration);

  // Check for overlap excluding this rv
  const { start: dayStart, end: dayEnd } = dayWindow(newStart);
  const existing = await prisma.rendezVous.findMany({ where: { practicienId: rv.practicienId, id: { not: rv.id }, statut: { in: BLOCKING_STATUTS }, dateheure: { gte: dayStart, lt: dayEnd } }, select: { id: true, dateheure: true, dureeMinutes: true } });
  const conflict = existing.some((x) => overlap(newStart, newEnd, new Date(x.dateheure), rvEnd(x)));
  if (conflict) { const e = new Error('Nouveau créneau chevauche un autre rendez-vous'); e.status = 409; throw e; }

  const updated = await prisma.rendezVous.update({ where: { id: rv.id }, data: { dateheure: newStart, dureeMinutes: duration }, include: includeRV() });

  // Update Google event if present
  try {
    if (rv.googleEventId) {
      const googleSvc = require('./google.service');
      const pract = await prisma.practicien.findUnique({ where: { id: rv.practicien.id }, include: { utilisateur: true } });
      const oauth2 = await googleSvc.getAuthorizedClientForPracticien(pract);
      const calendar = require('googleapis').google.calendar({ version: 'v3', auth: oauth2 });

      const eventPatch = {
        start: { dateTime: newStart.toISOString() },
        end: { dateTime: newEnd.toISOString() },
      };
      await calendar.events.patch({ calendarId: 'primary', eventId: rv.googleEventId, resource: eventPatch, sendUpdates: 'all' });
    }
  } catch (err) {
    console.warn('Failed to patch Google event on reschedule for rv', rv.id, err?.message || err);
  }

  return updated;
}

/** Cancel: mark annulé and delete Google event if exists */
async function cancel(id, requester) {
  const rv = await prisma.rendezVous.findUnique({ where: { id: Number(id) }, include: { practicien: { include: { utilisateur: true } }, patient: { include: { utilisateur: true } } } });
  if (!rv) { const e = new Error('Rendez-vous introuvable'); e.status = 404; throw e; }

  const role = roleOf(requester.role);
  const isPractOwner = rv.practicien?.utilisateurId === requester.id;
  const isPatientOwner = rv.patient?.utilisateurId === requester.id;
  if (!(role === 'admin' || isPractOwner || isPatientOwner)) { const e = new Error('Accès interdit'); e.status = 403; throw e; }

  const updated = await prisma.rendezVous.update({ where: { id: rv.id }, data: { statut: 'ANNULÉ' }, include: includeRV() });

  try {
    if (rv.googleEventId) {
      const googleSvc = require('./google.service');
      const pract = await prisma.practicien.findUnique({ where: { id: rv.practicien.id }, include: { utilisateur: true } });
      const oauth2 = await googleSvc.getAuthorizedClientForPracticien(pract);
      const calendar = require('googleapis').google.calendar({ version: 'v3', auth: oauth2 });
      await calendar.events.delete({ calendarId: 'primary', eventId: rv.googleEventId, sendUpdates: 'all' });
    }
  } catch (err) {
    console.warn('Failed to delete Google event on cancel for rv', rv.id, err?.message || err);
  }

  return updated;
}

// --- DELETE (admin) ---
async function remove(id, requester) {
  if (roleOf(requester.role) !== 'admin') {
    const e = new Error('Seul un admin peut supprimer un rendez-vous');
    e.status = 403; throw e;
  }
  await prisma.rendezVous.delete({ where: { id: Number(id) } });
  return { id: Number(id) };
}

// --- AVAILABILITY ---
// Params: practicienId, day (YYYY-MM-DD), slotMinutes=30, start='08:00', end='18:00'
async function availability({ practicienId, day, slotMinutes = DEFAULT_SLOT_MIN, start = '08:00', end = '18:00' }) {
  if (!practicienId) { const e = new Error('practicienId requis'); e.status = 400; throw e; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(day || ''))) { const e = new Error('day attendu au format YYYY-MM-DD'); e.status = 400; throw e; }

  const [y, m, d] = String(day).split('-').map(Number);
  const [sh, sm] = String(start).split(':').map(Number);
  const [eh, em] = String(end).split(':').map(Number);

  // Fenêtre locale du jour
  const dayStart = new Date(y, (m || 1) - 1, d || 1, sh || 0, sm || 0, 0, 0);
  const dayEnd = new Date(y, (m || 1) - 1, d || 1, eh || 0, em || 0, 0, 0);
  if (!(dayStart < dayEnd)) { const e = new Error('Fenêtre horaire invalide'); e.status = 400; throw e; }

  // RV existants bloquants du jour
  const rvs = await prisma.rendezVous.findMany({
    where: {
      practicienId: Number(practicienId),
      statut: { in: BLOCKING_STATUTS },
      // on limite grossièrement au jour (00:00 -> 23:59) pour performance
      dateheure: {
        gte: new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0),
        lt: new Date(y, (m || 1) - 1, d || 1, 23, 59, 59, 999),
      },
    },
    select: { id: true, dateheure: true, dureeMinutes: true },
    orderBy: { dateheure: 'asc' },
  });

  const busy = rvs.map((rv) => [new Date(rv.dateheure), rvEnd(rv)]);

  const slot = Math.max(5, Number(slotMinutes) || DEFAULT_SLOT_MIN); // garde-fou
  const slots = [];
  for (let s = new Date(dayStart); addMinutes(s, slot) <= dayEnd; s = addMinutes(s, slot)) {
    const e = addMinutes(s, slot);
    const conflict = busy.some(([bs, be]) => overlap(s, e, bs, be));
    if (!conflict) slots.push({ start: s.toISOString(), end: e.toISOString() });
  }

  return { practicienId: Number(practicienId), day, slotMinutes: slot, slots };
}

module.exports = {
  STATUTS,
  create,
  getAll,
  getById,
  getByUser,
  getByPracticien,
  update,
  start,
  reschedule,
  cancel,
  remove,
  availability,
};

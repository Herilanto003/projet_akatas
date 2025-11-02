// -------------------------------------------------------------
// Practicien Service
// - CRUD Admin
// - Profil "me" (lié à req.user.id)
// - Liste publique "light" pour alimenter le Select côté patient
// -------------------------------------------------------------
const prisma = require('../config/db');

const includeFull = {
  utilisateur: { select: { id: true, nom: true, prenom: true, email: true, telephone: true, role: true } },
};

const includePublic = {
  utilisateur: { select: { id: true, nom: true, prenom: true } },
};

// --------------------- Helpers ---------------------
function ensureId(n) {
  const id = Number(n);
  if (!Number.isInteger(id) || id <= 0) {
    const e = new Error('ID invalide'); e.status = 400; throw e;
  }
  return id;
}
async function ensureUtilisateurExists(utilisateurId) {
  const u = await prisma.utilisateur.findUnique({ where: { id: Number(utilisateurId) } });
  if (!u) { const e = new Error("Utilisateur introuvable"); e.status = 404; throw e; }
  return u;
}

// --------------------- Liste des patients d'un praticien (admin/praticien) ---------------------
async function listPatientsOfPracticien({ practicienId, q }) {
  const where = {
    // clé: sélectionne depuis Patient → “a des rendezVous avec ce praticien”
    rendezVous: { some: { practicienId: Number(practicienId) } }
  };

  if (q && q.trim()) {
    where.AND = [
      {
        OR: [
          { utilisateur: { nom: { contains: q, mode: 'insensitive' } } },
          { utilisateur: { prenom: { contains: q, mode: 'insensitive' } } },
          { utilisateur: { email: { contains: q, mode: 'insensitive' } } }
        ]
      }
    ];
  }

  const rows = await prisma.patient.findMany({
    where,
    include: {
      utilisateur: true,
      // facultatif : dernier RDV avec ce praticien (utile pour l’UI)
      rendezVous: {
        where: { practicienId: Number(practicienId) },
        orderBy: { dateheure: 'desc' },
        take: 1,
        select: { dateheure: true, statut: true },
      },
    },
    orderBy: [
      { utilisateur: { nom: 'asc' } },
      { utilisateur: { prenom: 'asc' } },
    ],
  });

  // aplati un champ "lastRdv" pratique pour l'UI
  return rows.map((p) => ({
    ...p,
    lastRdv: p.rendezVous?.[0]?.dateheure || null,
    lastRdvStatut: p.rendezVous?.[0]?.statut || null,
    rendezVous: undefined,
  }));
}


// --------------------- Public list -----------------
async function listPublic() {
  return prisma.practicien.findMany({
    include: includePublic,
    orderBy: [
      { utilisateur: { nom: 'asc' } },
      { utilisateur: { prenom: 'asc' } },
    ],
  });
}

// --------------------- Admin CRUD ------------------
async function getAll() {
  return prisma.practicien.findMany({
    include: includeFull,
    orderBy: { id: 'asc' },
  });
}

async function getById(id) {
  id = ensureId(id);
  const pr = await prisma.practicien.findUnique({ where: { id }, include: includeFull });
  if (!pr) { const e = new Error("Practicien introuvable"); e.status = 404; throw e; }
  return pr;
}

async function create({ utilisateurId, adresse = '', specialite = '', photo = '' }) {
  utilisateurId = ensureId(utilisateurId);
  await ensureUtilisateurExists(utilisateurId);

  const exists = await prisma.practicien.findUnique({ where: { utilisateurId } });
  if (exists) { const e = new Error("Ce compte a déjà un profil practicien"); e.status = 409; throw e; }

  return prisma.practicien.create({
    data: { utilisateurId, adresse: String(adresse), specialite: String(specialite), photo: String(photo || '') },
    include: includeFull,
  });
}

async function update(id, { adresse, specialite, photo, utilisateurId }) {
  id = ensureId(id);
  // Optionnel: autoriser reassignment (admin) → vérifier utilisateurId si fourni
  const data = {};
  if (adresse !== undefined) data.adresse = String(adresse);
  if (specialite !== undefined) data.specialite = String(specialite);
  if (photo !== undefined) data.photo = String(photo);
  if (utilisateurId !== undefined) {
    await ensureUtilisateurExists(utilisateurId);
    data.utilisateurId = Number(utilisateurId);
  }

  try {
    return await prisma.practicien.update({ where: { id }, data, include: includeFull });
  } catch (e) {
    // gestion violation unique utilisateurId
    if (e?.code === 'P2002') {
      const err = new Error("Ce compte utilisateur est déjà lié à un autre profil practicien");
      err.status = 409; throw err;
    }
    throw e;
  }
}

async function remove(id) {
  id = ensureId(id);
  await prisma.practicien.delete({ where: { id } });
  return { id };
}

// --------------------- Profil "me" -----------------
async function getMe(utilisateurId) {
  utilisateurId = ensureId(utilisateurId);
  return prisma.practicien.findUnique({ where: { utilisateurId }, include: includeFull });
}

async function createMe(utilisateurId, { adresse = '', specialite = '', photo = '' }) {
  utilisateurId = ensureId(utilisateurId);
  await ensureUtilisateurExists(utilisateurId);
  const exists = await prisma.practicien.findUnique({ where: { utilisateurId } });
  if (exists) { const e = new Error("Profil practicien déjà existant"); e.status = 409; throw e; }

  return prisma.practicien.create({
    data: { utilisateurId, adresse: String(adresse), specialite: String(specialite), photo: String(photo || '') },
    include: includeFull,
  });
}

async function updateMe(utilisateurId, { adresse, specialite, photo }) {
  utilisateurId = ensureId(utilisateurId);
  const exists = await prisma.practicien.findUnique({ where: { utilisateurId } });
  if (!exists) { const e = new Error("Profil practicien inexistant"); e.status = 404; throw e; }

  const data = {};
  if (adresse !== undefined) data.adresse = String(adresse);
  if (specialite !== undefined) data.specialite = String(specialite);
  if (photo !== undefined) data.photo = String(photo);

  return prisma.practicien.update({
    where: { utilisateurId },
    data,
    include: includeFull,
  });
}

module.exports = {
  listPublic,
  getAll, getById, create, update, remove,
  getMe, createMe, updateMe, listPatientsOfPracticien,
};

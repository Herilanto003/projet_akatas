// -------------------------------------------------------------
// Patient Service
// - CRUD Admin
// - Profil "me" (lié à req.user.id)
// -------------------------------------------------------------
const prisma = require('../config/db');

const includeFull = {
  utilisateur: { select: { id: true, nom: true, prenom: true, email: true, telephone: true, role: true } },
};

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

function parseDate(d) {
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) { const e = new Error('dateNaissance invalide'); e.status = 400; throw e; }
  return dt;
}

// --------------------- Admin CRUD ------------------
async function getAll() {
  return prisma.patient.findMany({ include: includeFull, orderBy: { id: 'asc' } });
}

async function getById(id) {
  id = ensureId(id);
  const pt = await prisma.patient.findUnique({ where: { id }, include: includeFull });
  if (!pt) { const e = new Error("Patient introuvable"); e.status = 404; throw e; }
  return pt;
}

async function create({ utilisateurId, dateNaissance, adresse = '', antecedentMed = '', photo = '' }) {
  utilisateurId = ensureId(utilisateurId);
  await ensureUtilisateurExists(utilisateurId);

  const exists = await prisma.patient.findUnique({ where: { utilisateurId } });
  if (exists) { const e = new Error("Ce compte a déjà un profil patient"); e.status = 409; throw e; }

  if (!dateNaissance) { const e = new Error('dateNaissance requis'); e.status = 400; throw e; }

  return prisma.patient.create({
    data: {
      utilisateurId,
      dateNaissance: parseDate(dateNaissance),
      adresse: String(adresse),
      antecedentMed: String(antecedentMed),
      photo: String(photo || ''),
    },
    include: includeFull,
  });
}

async function update(id, { dateNaissance, adresse, antecedentMed, photo, utilisateurId }) {
  id = ensureId(id);
  const data = {};
  if (dateNaissance !== undefined) data.dateNaissance = parseDate(dateNaissance);
  if (adresse !== undefined) data.adresse = String(adresse);
  if (antecedentMed !== undefined) data.antecedentMed = String(antecedentMed);
  if (photo !== undefined) data.photo = String(photo);
  if (utilisateurId !== undefined) {
    await ensureUtilisateurExists(utilisateurId);
    data.utilisateurId = Number(utilisateurId);
  }

  try {
    return await prisma.patient.update({ where: { id }, data, include: includeFull });
  } catch (e) {
    if (e?.code === 'P2002') {
      const err = new Error("Ce compte utilisateur est déjà lié à un autre profil patient");
      err.status = 409; throw err;
    }
    throw e;
  }
}

async function remove(id) {
  id = ensureId(id);
  await prisma.patient.delete({ where: { id } });
  return { id };
}

// --------------------- Profil "me" -----------------
async function getMe(utilisateurId) {
  utilisateurId = ensureId(utilisateurId);
  return prisma.patient.findUnique({ where: { utilisateurId }, include: includeFull });
}

async function createMe(utilisateurId, { dateNaissance, adresse = '', antecedentMed = '', photo = '' }) {
  utilisateurId = ensureId(utilisateurId);
  await ensureUtilisateurExists(utilisateurId);

  const exists = await prisma.patient.findUnique({ where: { utilisateurId } });
  if (exists) { const e = new Error("Profil patient déjà existant"); e.status = 409; throw e; }

  if (!dateNaissance) { const e = new Error('dateNaissance requis'); e.status = 400; throw e; }

  return prisma.patient.create({
    data: {
      utilisateurId,
      dateNaissance: parseDate(dateNaissance),
      adresse: String(adresse),
      antecedentMed: String(antecedentMed),
      photo: String(photo || ''),
    },
    include: includeFull,
  });
}

async function updateMe(utilisateurId, { dateNaissance, adresse, antecedentMed, photo }) {
  utilisateurId = ensureId(utilisateurId);
  const exists = await prisma.patient.findUnique({ where: { utilisateurId } });
  if (!exists) { const e = new Error("Profil patient inexistant"); e.status = 404; throw e; }

  const data = {};
  if (dateNaissance !== undefined) data.dateNaissance = parseDate(dateNaissance);
  if (adresse !== undefined) data.adresse = String(adresse);
  if (antecedentMed !== undefined) data.antecedentMed = String(antecedentMed);
  if (photo !== undefined) data.photo = String(photo);

  return prisma.patient.update({
    where: { utilisateurId },
    data,
    include: includeFull,
  });
}

module.exports = {
  getAll, getById, create, update, remove,
  getMe, createMe, updateMe,
};

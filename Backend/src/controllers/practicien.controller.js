const prisma = require('../config/db');
const service = require('../services/practicien.service');

const ok = (res, data, message) => res.status(200).json({ success: true, data, message });
const created = (res, data, message) => res.status(201).json({ success: true, data, message });
const fail = (res, err) =>
  res.status(err.status || 500).json({ success: false, message: err.message || 'Erreur serveur' });


// GET /api/practiciens/me/patients
exports.getMyPatients = async (req, res) => {
  try {
    const me = await prisma.practicien.findFirst({ where: { utilisateurId: req.user.id } });
    if (!me) return res.status(403).json({ success: false, message: 'Profil praticien manquant' });
    const data = await service.listPatientsOfPracticien({ practicienId: me.id, q: req.query.q });
    return ok(res, data);
  } catch (e) { return fail(res, e); }
};

// GET /api/practiciens/:practicienId/patients
exports.getPatientsByPracticien = async (req, res) => {
  try {
    const practicienId = Number(req.params.practicienId);
    const role = String(req.user.role || '').toLowerCase();

    // si praticien → ne peut demander que pour lui-même
    if (role === 'praticien' || role === 'practicien') {
      const me = await prisma.practicien.findFirst({ where: { utilisateurId: req.user.id } });
      if (!me || me.id !== practicienId) {
        return res.status(403).json({ success: false, message: 'Accès interdit' });
      }
    }
    const data = await service.listPatientsOfPracticien({ practicienId, q: req.query.q });
    return ok(res, data);
  } catch (e) { return fail(res, e); }
};

// ---------- PUBLIC ----------
exports.listPublic = async (_req, res) => {
  try {
    const list = await prisma.practicien.findMany({
      include: { utilisateur: { select: { id: true, nom: true, prenom: true } } },
      orderBy: { utilisateur: { prenom: 'asc' } },
    });
    return ok(res, list);
  } catch (e) {
    console.error('listPublic error:', e);
    return fail(res, e);
  }
};

exports.selectList = async (_req, res) => {
  try {
    const list = await prisma.practicien.findMany({
      select: {
        id: true,
        specialite: true,
        photo: true,
        utilisateur: { select: { nom: true, prenom: true } },
      },
      orderBy: { utilisateur: { prenom: 'asc' } },
    });
    const data = list.map(p => ({
      id: p.id,
      specialite: p.specialite,
      photo: p.photo || null,
      nom: p.utilisateur?.nom || '',
      prenom: p.utilisateur?.prenom || '',
    }));
    return ok(res, data);
  } catch (e) {
    console.error('selectList error:', e);
    return fail(res, e);
  }
};

// ---------- Admin CRUD via service ----------
exports.getAll    = async (_req, res) => { try { return ok(res, await service.getAll()); } catch (e) { return fail(res, e); } };
exports.getById   = async (req, res)   => { try { return ok(res, await service.getById(req.params.id)); } catch (e) { return fail(res, e); } };
exports.create    = async (req, res)   => {
  try {
    const photo = req.file ? `/uploads/profiles/${req.file.filename}` : (req.body.photo || '');
    const data = await service.create({
      utilisateurId: req.body.utilisateurId,
      adresse: req.body.adresse,
      specialite: req.body.specialite,
      photo,
    });
    return created(res, data, 'Practicien créé');
  } catch (e) { return fail(res, e); }
};
exports.update    = async (req, res)   => {
  try {
    const photo = req.file ? `/uploads/profiles/${req.file.filename}` : req.body.photo;
    const data = await service.update(req.params.id, {
      utilisateurId: req.body.utilisateurId,
      adresse: req.body.adresse,
      specialite: req.body.specialite,
      photo,
    });
    return ok(res, data, 'Practicien mis à jour');
  } catch (e) { return fail(res, e); }
};
exports.remove    = async (req, res)   => { try { return ok(res, await service.remove(req.params.id), 'Practicien supprimé'); } catch (e) { return fail(res, e); } };

// ---------- Profil "me" ----------
exports.getMe     = async (req, res)   => { try { return ok(res, await service.getMe(req.user.id)); } catch (e) { return fail(res, e); } };
exports.createMe  = async (req, res)   => {
  try {
    const photo = req.file ? `/uploads/profiles/${req.file.filename}` : (req.body.photo || '');
    const data = await service.createMe(req.user.id, {
      adresse: req.body.adresse,
      specialite: req.body.specialite,
      photo,
    });
    return created(res, data, 'Profil practicien créé');
  } catch (e) { return fail(res, e); }
};
exports.updateMe  = async (req, res)   => {
  try {
    const photo = req.file ? `/uploads/profiles/${req.file.filename}` : req.body.photo;
    const data = await service.updateMe(req.user.id, {
      adresse: req.body.adresse,
      specialite: req.body.specialite,
      photo,
    });
    return ok(res, data, 'Profil practicien mis à jour');
  } catch (e) { return fail(res, e); }
};

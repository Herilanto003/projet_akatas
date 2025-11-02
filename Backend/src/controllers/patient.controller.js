const service = require('../services/patient.service');

const ok = (res, data, message) => res.status(200).json({ success: true, data, message });
const created = (res, data, message) => res.status(201).json({ success: true, data, message });
const fail = (res, err) => res.status(err.status || 500).json({ success: false, message: err.message || 'Erreur serveur' });

// ------- Admin CRUD -------
exports.getAll = async (_req, res) => {
  try { return ok(res, await service.getAll()); }
  catch (e) { return fail(res, e); }
};

exports.getById = async (req, res) => {
  try { return ok(res, await service.getById(req.params.id)); }
  catch (e) { return fail(res, e); }
};

exports.create = async (req, res) => {
  try {
    const photo = req.file ? `/uploads/profiles/${req.file.filename}` : (req.body.photo || '');
    const data = await service.create({
      utilisateurId: req.body.utilisateurId,
      dateNaissance: req.body.dateNaissance,
      adresse: req.body.adresse,
      antecedentMed: req.body.antecedentMed,
      photo,
    });
    return created(res, data, 'Patient créé');
  } catch (e) { return fail(res, e); }
};

exports.update = async (req, res) => {
  try {
    const photo = req.file ? `/uploads/profiles/${req.file.filename}` : req.body.photo;
    const data = await service.update(req.params.id, {
      utilisateurId: req.body.utilisateurId,
      dateNaissance: req.body.dateNaissance,
      adresse: req.body.adresse,
      antecedentMed: req.body.antecedentMed,
      photo,
    });
    return ok(res, data, 'Patient mis à jour');
  } catch (e) { return fail(res, e); }
};

exports.remove = async (req, res) => {
  try { return ok(res, await service.remove(req.params.id), 'Patient supprimé'); }
  catch (e) { return fail(res, e); }
};

// ------- Profil "me" -------
exports.getMe = async (req, res) => {
  try { return ok(res, await service.getMe(req.user.id)); }
  catch (e) { return fail(res, e); }
};

exports.createMe = async (req, res) => {
  try {
    const photo = req.file ? `/uploads/profiles/${req.file.filename}` : (req.body.photo || '');
    const data = await service.createMe(req.user.id, {
      dateNaissance: req.body.dateNaissance,
      adresse: req.body.adresse,
      antecedentMed: req.body.antecedentMed,
      photo,
    });
    return created(res, data, 'Profil patient créé');
  } catch (e) { return fail(res, e); }
};

exports.updateMe = async (req, res) => {
  try {
    const photo = req.file ? `/uploads/profiles/${req.file.filename}` : req.body.photo;
    const data = await service.updateMe(req.user.id, {
      dateNaissance: req.body.dateNaissance,
      adresse: req.body.adresse,
      antecedentMed: req.body.antecedentMed,
      photo,
    });
    return ok(res, data, 'Profil patient mis à jour');
  } catch (e) { return fail(res, e); }
};

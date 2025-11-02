// routes/practicien.routes.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/practicien.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const uploadProfile = require('../middleware/uploadProfile.middleware');

// ---------- PUBLIC : pour alimenter les selects ----------
router.get('/public', ctrl.listPublic);
router.get('/select-list', ctrl.selectList);

// ---------- AUTHENTIFIÉ ----------
router.use(authenticate);

// Profil "me" (praticien + admin)
router.get('/me', authorize('practicien', 'admin'), ctrl.getMe);
router.post('/me', authorize('practicien', 'admin'), uploadProfile.single('photo'), ctrl.createMe);
router.put('/me', authorize('practicien', 'admin'), uploadProfile.single('photo'), ctrl.updateMe);

// ---------- ADMIN CRUD ----------
router.get('/', authorize('admin'), ctrl.getAll);
router.get('/:id', authorize('admin'), ctrl.getById);
router.post('/', authorize('admin'), uploadProfile.single('photo'), ctrl.create);
router.put('/:id', authorize('admin'), uploadProfile.single('photo'), ctrl.update);
router.delete('/:id', authorize('admin'), ctrl.remove);

// ✅ Praticien connecté → sa propre liste de patients
router.get(
  '/me/patients',
  authenticate,
  authorize('praticien', 'practicien', 'admin'),
  ctrl.getMyPatients
);

// ✅ Liste des patients d’un praticien (admin ou le praticien lui-même)
router.get(
  '/:practicienId/patients',
  authenticate,
  authorize('praticien', 'practicien', 'admin'),
  ctrl.getPatientsByPracticien
);

module.exports = router;

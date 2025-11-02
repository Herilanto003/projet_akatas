const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/patient.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const uploadProfile = require('../middleware/uploadProfile.middleware');

// ---------- Authentifié ----------
router.use(authenticate);

// Profil "me" (patient + admin)
router.get('/me', authorize('patient', 'admin'), ctrl.getMe);
router.post('/me', authorize('patient', 'admin'), uploadProfile.single('photo'), ctrl.createMe);
router.put('/me', authorize('patient', 'admin'), uploadProfile.single('photo'), ctrl.updateMe);

// ---------- Admin CRUD ----------
router.get('/', authorize('admin'), ctrl.getAll);
router.get('/:id', authorize('admin'), ctrl.getById);
router.post('/', authorize('admin'), uploadProfile.single('photo'), ctrl.create);
router.put('/:id', authorize('admin'), uploadProfile.single('photo'), ctrl.update);
router.delete('/:id', authorize('admin'), ctrl.remove);

module.exports = router;

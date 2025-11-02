// src/routes/rendezvous.routes.js
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/rendezvous.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

/** Publique (si tu veux : sinon place-la sous authenticate) */
router.get('/availability', ctrl.getAvailability);

// ---------- Protégées ----------
router.use(authenticate);

/** Mes RDV (owner ou admin) */
router.get('/user/:utilisateurId', ctrl.getByUser);

/** RDV d’un praticien — praticien connecté (seulement ses RDV) ou admin */
router.get('/practicien/:practicienId',
  authorize('practicien', 'praticien', 'admin'),
  ctrl.getByPracticien
);

/** Création: patient ou admin */
router.post('/', authorize('patient', 'admin'), ctrl.create);

/** Admin: liste complète & lecture par id */
router.get('/', authorize('admin'), ctrl.getAll);
router.get('/:id', authorize('admin'), ctrl.getById);

/** Update: praticien (owner) ou admin */
router.put('/:id', authorize('practicien', 'praticien', 'admin'), ctrl.update);

/** Start a teleconsultation (practicien or admin) - optionally sync with Google event */
router.post('/:id/start', authorize('practicien', 'praticien', 'admin'), ctrl.start);

/** Reschedule a rendez-vous (practicien or admin) - will patch Google event if exists */
router.post('/:id/reschedule', authorize('practicien', 'praticien', 'admin'), ctrl.reschedule);

/** Cancel a rendez-vous (practicien or admin) - will delete Google event if exists */
router.post('/:id/cancel', authorize('practicien', 'praticien', 'admin'), ctrl.cancel);

/** Delete: admin */
router.delete('/:id', authorize('admin'), ctrl.remove);

module.exports = router;

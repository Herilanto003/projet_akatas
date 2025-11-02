const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/fileattente.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

// toutes les routes protégées
router.use(authenticate);

// Patient (ou admin) : s'inscrire
router.post('/enqueue', authorize('patient', 'admin'), ctrl.enqueue);

// Patient (ou admin): mes inscriptions
router.get('/mine', authorize('patient', 'admin'), ctrl.listMine);

// Praticien (sa file) ou admin : liste de la file pour un praticien (+ option date)
router.get(
  '/practicien/:practicienId',
  authorize('practicien', 'praticien', 'admin'),
  ctrl.listByPracticien
);

// Praticien/admin : marquer "notifié"
router.patch('/:id/notify', authorize('practicien', 'praticien', 'admin'), ctrl.notify);

// Patient/praticien/admin : accepter -> crée RDV
router.post('/:id/accept', authorize('patient', 'practicien', 'praticien', 'admin'), ctrl.accept);

// Patient/praticien/admin : refuser
router.post('/:id/refuse', authorize('patient', 'practicien', 'praticien', 'admin'), ctrl.refuse);

// Praticien/admin : expirer
router.post('/:id/expire', authorize('practicien', 'praticien', 'admin'), ctrl.expire);

// Patient/praticien/admin (si owner) : supprimer une entrée
router.delete('/:id', authorize('patient', 'practicien', 'praticien', 'admin'), ctrl.remove);

module.exports = router;

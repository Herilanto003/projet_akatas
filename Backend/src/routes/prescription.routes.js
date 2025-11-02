const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/prescription.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

// My prescriptions (patient)
router.get('/me', authenticate, ctrl.getMy);

// Download a prescription file (secure)
router.get('/:id/download', authenticate, ctrl.download);

// Get prescription by id
router.get('/:id', authenticate, ctrl.getById);

// Get prescriptions for a rendezvous
router.get('/rendezvous/:rendezvousId', authenticate, ctrl.getByRendezvous);

// Create a prescription (practicien or admin)
router.post('/', authenticate, authorize('practicien', 'praticien', 'admin'), ctrl.create);
// Update a prescription (practicien or admin)
router.patch('/:id', authenticate, authorize('practicien', 'praticien', 'admin'), ctrl.update);

module.exports = router;

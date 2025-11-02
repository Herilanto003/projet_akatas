// src/routes/consultation.routes.js
const router = require('express').Router();
const { authenticate } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/authorize.middleware');
const ctrl = require('../controllers/consultation.controller');

function requireRvId(req, res, next) {
  const id = Number(req.body?.rendezVousId ?? req.query?.rendezVousId);
  if (!id || id < 1) return res.status(400).json({ message: 'rendezVousId invalide' });
  req.rendezVousId = id;
  next();
}

// Praticien démarre (hôte) → JWT modérateur
router.post(
  '/start',
  authenticate,
  authorize(['praticien', 'practicien', 'admin']),
  requireRvId,
  ctrl.start
);

// Patient rejoint → JWT participant
router.post(
  '/join',
  authenticate, // ⚠️ GARDER: Le patient doit être authentifié pour avoir un JWT
  requireRvId,
  ctrl.join
);

// Fin de session
router.post(
  '/end',
  authenticate,
  authorize(['praticien', 'practicien', 'admin']),
  requireRvId,
  ctrl.end
);

module.exports = router;
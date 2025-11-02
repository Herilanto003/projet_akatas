const express = require('express');
const { body } = require('express-validator');
const {
  createCaisseController,
  getAllCaissesController,
  getCaisseByIdController,
  updateCaisseController,
  deleteCaisseController
} = require('../controllers/caisse.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

/**
 * @route   POST /api/caisses
 * @desc    Create a new caisse
 * @access  Private (Admin)
 */
router.post(
  '/',
  authenticate,
  authorize('admin'),
  [
    body('montant').isFloat({ min: 0 }).withMessage('Montant must be a positive number'),
    body('modePaiement').notEmpty().withMessage('Mode paiement is required'),
    body('statut').notEmpty().withMessage('Statut is required'),
    body('utilisateurId').isInt().withMessage('Utilisateur ID must be an integer'),
    body('commandeId').isInt().withMessage('Commande ID must be an integer')
  ],
  createCaisseController
);

/**
 * @route   GET /api/caisses
 * @desc    Get all caisses
 * @access  Private (Admin)
 */
router.get(
  '/',
  authenticate,
  authorize('admin'),
  getAllCaissesController
);

/**
 * @route   GET /api/caisses/:id
 * @desc    Get caisse by ID
 * @access  Private (Admin)
 */
router.get(
  '/:id',
  authenticate,
  authorize('admin'),
  getCaisseByIdController
);

/**
 * @route   PUT /api/caisses/:id
 * @desc    Update caisse
 * @access  Private (Admin)
 */
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  [
    body('montant').optional().isFloat({ min: 0 }).withMessage('Montant must be a positive number'),
    body('modePaiement').optional().notEmpty().withMessage('Mode paiement cannot be empty'),
    body('statut').optional().notEmpty().withMessage('Statut cannot be empty')
  ],
  updateCaisseController
);

/**
 * @route   DELETE /api/caisses/:id
 * @desc    Delete caisse
 * @access  Private (Admin)
 */
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  deleteCaisseController
);

module.exports = router;
const express = require('express');
const { body } = require('express-validator');
const {
  createLivraisonController,
  getAllLivraisonsController,
  getLivraisonByIdController,
  updateLivraisonController,
  deleteLivraisonController
} = require('../controllers/livraison.controller');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();

/**
 * @route   POST /api/livraisons
 * @desc    Create a new livraison
 * @access  Private
 */
router.post(
  '/',
  authenticate,
  [
    body('dateLivraison').isISO8601().withMessage('Date livraison must be a valid date'),
    body('adresseLivraison').notEmpty().withMessage('Adresse livraison is required'),
    body('statut').notEmpty().withMessage('Statut is required'),
    body('commandeId').isInt().withMessage('Commande ID must be an integer')
  ],
  createLivraisonController
);

/**
 * @route   GET /api/livraisons
 * @desc    Get all livraisons
 * @access  Private
 */
router.get(
  '/',
  authenticate,
  getAllLivraisonsController
);

/**
 * @route   GET /api/livraisons/:id
 * @desc    Get livraison by ID
 * @access  Private
 */
router.get(
  '/:id',
  authenticate,
  getLivraisonByIdController
);

/**
 * @route   PUT /api/livraisons/:id
 * @desc    Update livraison
 * @access  Private
 */
router.put(
  '/:id',
  authenticate,
  [
    body('dateLivraison').optional().isISO8601().withMessage('Date livraison must be a valid date'),
    body('adresseLivraison').optional().notEmpty().withMessage('Adresse livraison cannot be empty'),
    body('statut').optional().notEmpty().withMessage('Statut cannot be empty')
  ],
  updateLivraisonController
);

/**
 * @route   DELETE /api/livraisons/:id
 * @desc    Delete livraison
 * @access  Private
 */
router.delete(
  '/:id',
  authenticate,
  deleteLivraisonController
);

module.exports = router;
const express = require('express');
const { body } = require('express-validator');
const {
  createCommandeController,
  getAllCommandesController,
  getCommandeByIdController,
  updateCommandeController,
  deleteCommandeController,
  myCommandesController,
  updateStatusController
} = require('../controllers/commande.controller');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();

/**
 * @route   POST /api/commandes
 * @desc    Create a new commande
 * @access  Private
 */
router.post('/', authenticate, createCommandeController);

/**
 * @route   GET /api/commandes
 * @desc    Get all commandes
 * @access  Private
 */
router.get(
  '/',
  authenticate,
  getAllCommandesController
);

// Mes commandes
router.get('/mine', authenticate, myCommandesController);

/**
 * @route   GET /api/commandes/:id
 * @desc    Get commande by ID
 * @access  Private
 */
router.get(
  '/:id',
  authenticate,
  getCommandeByIdController
);

/**
 * @route   PUT /api/commandes/:id
 * @desc    Update commande
 * @access  Private
 */
router.put(
  '/:id',
  authenticate,
  [
    body('produitId').optional().isInt().withMessage('Produit ID must be an integer')
  ],
  updateCommandeController
);

// Admin: mise à jour du statut
router.patch('/:id/status', authenticate, updateStatusController);

/**
 * @route   DELETE /api/commandes/:id
 * @desc    Delete commande
 * @access  Private
 */
router.delete(
  '/:id',
  authenticate,
  deleteCommandeController
);

module.exports = router;
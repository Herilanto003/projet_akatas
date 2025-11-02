const express = require('express');
const { body } = require('express-validator');
const {
  createFournisseurController,
  getAllFournisseursController,
  getFournisseurByIdController,
  updateFournisseurController,
  deleteFournisseurController
} = require('../controllers/fournisseur.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

/**
 * @route   POST /api/fournisseurs
 * @desc    Create a new fournisseur
 * @access  Private (Admin)
 */
router.post(
  '/',
  authenticate,
  authorize('admin'),
  [
    body('nom').notEmpty().withMessage('Nom is required'),
    body('adress').notEmpty().withMessage('Adress is required'),
    body('contact').notEmpty().withMessage('Contact is required'),
    body('typeProduit').notEmpty().withMessage('Type produit is required')
  ],
  createFournisseurController
);

/**
 * @route   GET /api/fournisseurs
 * @desc    Get all fournisseurs
 * @access  Public
 */
router.get(
  '/',
  getAllFournisseursController
);

/**
 * @route   GET /api/fournisseurs/:id
 * @desc    Get fournisseur by ID
 * @access  Public
 */
router.get(
  '/:id',
  getFournisseurByIdController
);

/**
 * @route   PUT /api/fournisseurs/:id
 * @desc    Update fournisseur
 * @access  Private (Admin)
 */
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  [
    body('nom').optional().notEmpty().withMessage('Nom cannot be empty'),
    body('adress').optional().notEmpty().withMessage('Adress cannot be empty'),
    body('contact').optional().notEmpty().withMessage('Contact cannot be empty'),
    body('typeProduit').optional().notEmpty().withMessage('Type produit cannot be empty')
  ],
  updateFournisseurController
);

/**
 * @route   DELETE /api/fournisseurs/:id
 * @desc    Delete fournisseur
 * @access  Private (Admin)
 */
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  deleteFournisseurController
);

module.exports = router;
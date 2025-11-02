const express = require('express');
const { body } = require('express-validator');
const {
  createProduitMatierePremiereController,
  getAllProduitMatierePremieresController,
  getProduitMatierePremiereByIdController,
  updateProduitMatierePremiereController,
  deleteProduitMatierePremiereController
} = require('../controllers/produitmatierepremiere.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

/**
 * @route   POST /api/produitmatierepremieres
 * @desc    Create a new produitmatierepremiere
 * @access  Private (Admin)
 */
router.post(
  '/',
  authenticate,
  authorize('admin'),
  [
    body('produitId').isInt().withMessage('Produit ID must be an integer'),
    body('matiereId').isInt().withMessage('Matiere ID must be an integer'),
    body('quantiteUtilisee').isFloat({ min: 0 }).withMessage('Quantite utilisee must be a positive number')
  ],
  createProduitMatierePremiereController
);

/**
 * @route   GET /api/produitmatierepremieres
 * @desc    Get all produitmatierepremieres
 * @access  Public
 */
router.get(
  '/',
  getAllProduitMatierePremieresController
);

/**
 * @route   GET /api/produitmatierepremieres/:id
 * @desc    Get produitmatierepremiere by ID
 * @access  Public
 */
router.get(
  '/:id',
  getProduitMatierePremiereByIdController
);

/**
 * @route   PUT /api/produitmatierepremieres/:id
 * @desc    Update produitmatierepremiere
 * @access  Private (Admin)
 */
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  [
    body('produitId').optional().isInt().withMessage('Produit ID must be an integer'),
    body('matiereId').optional().isInt().withMessage('Matiere ID must be an integer'),
    body('quantiteUtilisee').optional().isFloat({ min: 0 }).withMessage('Quantite utilisee must be a positive number')
  ],
  updateProduitMatierePremiereController
);

/**
 * @route   DELETE /api/produitmatierepremieres/:id
 * @desc    Delete produitmatierepremiere
 * @access  Private (Admin)
 */
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  deleteProduitMatierePremiereController
);

module.exports = router;
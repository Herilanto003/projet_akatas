// src/routes/produit.routes.js
const express = require('express');
const { body, param, query } = require('express-validator');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware');

const {
  // adapte ces noms si tes contrôleurs ont des noms différents
  createProduitController,
  listProduitsController,
  getProduitByIdController,
  updateProduitController,
  deleteProduitController,
  setProvenanceController,
} = require('../controllers/produit.controller');

const router = express.Router();
const { listLowStockProducts } = require('../services/stock.service');

/**
 * GET /api/produits
 * Query: page, pageSize, search, fournisseurId, inStock
 */
router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('search').optional().isString(),
    query('fournisseurId').optional().isInt({ min: 1 }),
    query('inStock').optional().isString(), // '1' / 'true' acceptés côté service
  ],
  listProduitsController
);

/**
 * GET /api/produits/low-stock?threshold=10
 * Liste des produits sous un seuil
 */
router.get('/low-stock', async (req, res) => {
  try {
    const threshold = Number(req.query.threshold || 10);
    const data = await listLowStockProducts(threshold);
    res.json({ success: true, data });
  } catch (e) {
    console.error('low-stock error:', e);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

/**
 * GET /api/produits/:id
 */
router.get(
  '/:id',
  [param('id').isInt({ min: 1 })],
  getProduitByIdController
);

/**
 * POST /api/produits
 * Body: { nomProduit, description?, prix, stock, fournisseurId, image? }
 */
router.post(
  '/',
  authenticate,
  authorize('admin'),
  // support multipart form-data with file field 'image'
  upload.single('image'),
  [
    body('nomProduit').notEmpty().withMessage('nomProduit requis'),
    body('description').optional().isString(),
    body('prix').notEmpty().withMessage('prix requis'),
    body('stock').notEmpty().withMessage('stock requis'),
    body('fournisseurId').isInt({ min: 1 }).withMessage('fournisseurId invalide'),
    body('image').optional().isString(),
  ],
  createProduitController
);

/**
 * PUT /api/produits/:id
 * Body (optionnel): { nomProduit?, description?, prix?, stock?, fournisseurId?, image? }
 */
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  // support multipart updates, optional image file
  upload.single('image'),
  [
    param('id').isInt({ min: 1 }),
    body('nomProduit').optional().isString(),
    body('description').optional().isString(),
    body('prix').optional(),   // sera normalisé en string Decimal côté service
    body('stock').optional(),  // idem
    body('fournisseurId').optional().isInt({ min: 1 }),
    body('image').optional().isString(),
  ],
  updateProduitController
);

/**
 * DELETE /api/produits/:id
 */
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  [param('id').isInt({ min: 1 })],
  deleteProduitController
);

/**
 * PUT /api/produits/:id/provenance
 * Body: { matieres: [{ matiereId: number }, ...] }
 */
router.put(
  '/:id/provenance',
  authenticate,
  authorize('admin'),
  [
    param('id').isInt({ min: 1 }),
    body('matieres').isArray().withMessage('matieres doit être un tableau'),
    body('matieres.*.matiereId').optional().isInt({ min: 1 }),
  ],
  setProvenanceController
);

module.exports = router;

// src/routes/matierepremiere.routes.js
const express = require('express');
const { body, query, param } = require('express-validator');
const {
  createMatierePremiereController,
  getAllMatierePremieresController,
  getMatierePremiereByIdController,
  updateMatierePremiereController,
  deleteMatierePremiereController,
} = require('../controllers/matierepremiere.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

/** LIST (admin) ?page=&pageSize=&search=&fournisseurId=&inStock=&expiringIn= */
router.get(
  '/',
  authenticate, authorize('admin'),
  [
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('fournisseurId').optional().isInt({ min: 1 }),
    query('inStock').optional().isIn(['0', '1', 'true', 'false']),
    query('expiringIn').optional().isInt({ min: 1 }),
  ],
  getAllMatierePremieresController
);

/** GET BY ID (admin) */
router.get(
  '/:id',
  authenticate, authorize('admin'),
  [param('id').isInt({ min: 1 })],
  getMatierePremiereByIdController
);

/** CREATE (admin) */
router.post(
  '/',
  authenticate, authorize('admin'),
  [
    body('nom').notEmpty().withMessage('nom requis'),
    body('origine').optional().isString(),
    body('stock').optional().isInt({ min: 0 }),
    body('dateExpiration').optional().isISO8601(),
    body('fournisseurId').isInt({ min: 1 }).withMessage('fournisseurId requis'),
  ],
  createMatierePremiereController
);

/** UPDATE (admin) */
router.put(
  '/:id',
  authenticate, authorize('admin'),
  [
    param('id').isInt({ min: 1 }),
    body('nom').optional().notEmpty(),
    body('origine').optional().isString(),
    body('stock').optional().isInt({ min: 0 }),
    body('dateExpiration').optional().isISO8601(),
    body('fournisseurId').optional().isInt({ min: 1 }),
  ],
  updateMatierePremiereController
);

/** DELETE (admin) */
router.delete(
  '/:id',
  authenticate, authorize('admin'),
  [param('id').isInt({ min: 1 })],
  deleteMatierePremiereController
);

module.exports = router;

// routes/reaction.routes.js
// -------------------------------------------------------------
// Routes REST pour les réactions sur une publication
// S'appuie sur controllers/reaction.controller.js fourni plus tôt
// Endpoints :
//   POST   /api/reactions                         -> addOrToggleReaction (auth)
//   DELETE /api/reactions/publication/:publicationId -> deleteMyReaction (auth)
//   GET    /api/reactions/publication/:publicationId/me -> getMyReaction (auth)
//   GET    /api/reactions/publication/:publicationId -> listByPublication (public, pagination)
//   GET    /api/reactions/publication/:publicationId/counts -> countsForPublication (public)
//   GET    /api/reactions/user/:utilisateurId     -> listByUser (public, pagination)
// -------------------------------------------------------------

const express = require('express');
const { body, param, query } = require('express-validator');
const {
  addOrToggleReaction,
  deleteMyReaction,
  getMyReaction,
  listByPublication,
  listByUser,
  countsForPublication
} = require('../controllers/reaction.controller');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();

/**
 * @route   POST /api/reactions
 * @desc    Créer / toggler une réaction sur une publication
 * @body    { type: string, publicationId: number }
 * @access  Private
 */
router.post(
  '/',
  authenticate,
  [
    body('type').trim().notEmpty().withMessage('type is required'),
    body('publicationId').isInt().withMessage('publicationId must be an integer'),
  ],
  addOrToggleReaction
);

/**
 * @route   DELETE /api/reactions/publication/:publicationId
 * @desc    Retirer explicitement ma réaction sur une publication
 * @access  Private
 */
router.delete(
  '/publication/:publicationId',
  authenticate,
  [ param('publicationId').isInt().withMessage('publicationId must be an integer') ],
  deleteMyReaction
);

/**
 * @route   GET /api/reactions/publication/:publicationId/me
 * @desc    Récupérer MA réaction (si existe) sur une publication
 * @access  Private
 */
router.get(
  '/publication/:publicationId/me',
  authenticate,
  [ param('publicationId').isInt().withMessage('publicationId must be an integer') ],
  getMyReaction
);

/**
 * @route   GET /api/reactions/publication/:publicationId
 * @desc    Lister les réactions d’une publication (pagination + filtre type)
 * @query   ?page=1&pageSize=20&type=like
 * @access  Public
 */
router.get(
  '/publication/:publicationId',
  [
    param('publicationId').isInt().withMessage('publicationId must be an integer'),
    query('page').optional().isInt({ min: 1 }).withMessage('page must be >= 1'),
    query('pageSize').optional().isInt({ min: 1, max: 100 }).withMessage('pageSize must be 1..100'),
    query('type').optional().isString()
  ],
  listByPublication
);

/**
 * @route   GET /api/reactions/publication/:publicationId/counts
 * @desc    Compteurs par type pour une publication
 * @access  Public
 */
router.get(
  '/publication/:publicationId/counts',
  [ param('publicationId').isInt().withMessage('publicationId must be an integer') ],
  countsForPublication
);

/**
 * @route   GET /api/reactions/user/:utilisateurId
 * @desc    Lister les réactions d’un utilisateur (toutes publications)
 * @query   ?page=1&pageSize=20&type=love
 * @access  Public
 */
router.get(
  '/user/:utilisateurId',
  [
    param('utilisateurId').isInt().withMessage('utilisateurId must be an integer'),
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('type').optional().isString()
  ],
  listByUser
);

module.exports = router;

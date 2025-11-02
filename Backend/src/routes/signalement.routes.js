const express = require('express');
const { body, param } = require('express-validator');
const {
  createSignalementController,
  getAllSignalementsController,
  getSignalementByIdController,
  deleteSignalementController
} = require('../controllers/signalement.controller');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();

/**
 * @route   POST /api/signalements
 * @desc    Créer un signalement
 * @access  Private
 */
router.post(
  '/',
  authenticate,
  [
    body('raison').trim().notEmpty().withMessage('Raison is required'),
    body('publicationId').isInt().withMessage('Publication ID must be an integer'),
  ],
  createSignalementController
);

/**
 * @route   GET /api/signalements
 * @desc    Tous les signalements (réservé admin en pratique)
 * @access  Private
 */
router.get('/', authenticate, getAllSignalementsController);

/**
 * @route   GET /api/signalements/:id
 * @desc    Un signalement par ID
 * @access  Private
 */
router.get('/:id', authenticate, [param('id').isInt()], getSignalementByIdController);

/**
 * @route   DELETE /api/signalements/:id
 * @desc    Supprimer un signalement
 * @access  Private
 */
router.delete('/:id', authenticate, [param('id').isInt()], deleteSignalementController);

module.exports = router;

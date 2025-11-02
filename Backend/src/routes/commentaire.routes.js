const express = require('express');
const { body, param } = require('express-validator');
const {
  createCommentaireController,
  getAllCommentairesController,
  getCommentaireByIdController,
  updateCommentaireController,
  deleteCommentaireController,
  getCommentairesByPublicationController
} = require('../controllers/commentaire.controller');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();

/**
 * @route   POST /api/commentaires
 * @desc    Créer un commentaire OU une réponse (parentId optionnel)
 * @access  Private
 */
router.post(
  '/',
  authenticate,
  [
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('publicationId').isInt().withMessage('Publication ID must be an integer'),
    body('parentId').optional({ nullable: true }).isInt().withMessage('Parent ID must be an integer')
  ],
  createCommentaireController
);

/**
 * @route   GET /api/commentaires
 * @desc    Tous les commentaires (à éviter côté client, endpoint d’admin)
 * @access  Public
 */
router.get('/', getAllCommentairesController);

/**
 * @route   GET /api/commentaires/publication/:publicationId
 * @desc    Commentaires d’une publication (arbre: replies imbriqués)
 * @access  Public
 */
router.get(
  '/publication/:publicationId',
  [ param('publicationId').isInt().withMessage('Publication ID must be an integer') ],
  getCommentairesByPublicationController
);

/**
 * @route   GET /api/commentaires/:id
 * @desc    Récupérer un commentaire par ID
 * @access  Public
 */
router.get('/:id', getCommentaireByIdController);

/**
 * @route   PUT /api/commentaires/:id
 * @desc    Mettre à jour (propriétaire uniquement)
 * @access  Private
 */
router.put(
  '/:id',
  authenticate,
  [ body('description').optional().trim().notEmpty().withMessage('Description cannot be empty') ],
  updateCommentaireController
);

/**
 * @route   DELETE /api/commentaires/:id
 * @desc    Supprimer (propriétaire ou Admin)
 * @access  Private
 */
router.delete('/:id', authenticate, deleteCommentaireController);

module.exports = router;

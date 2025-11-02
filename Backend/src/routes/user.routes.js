const express = require('express');
const { body } = require('express-validator');
const {
  getAllUsersController,
  getProfile,
  updateProfile,
  createUserController,
  updateUserController,
  deleteUserController
} = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

/**
 * @route   GET /api/users
 * @desc    Get all users (admin only) with pagination, search, filter & sort
 * @access  Private (Admin)
 */
router.get('/', authenticate, authorize('admin'), getAllUsersController);

/**
 * @route   GET /api/users/profile
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/profile', authenticate, getProfile);

/**
 * @route   PUT /api/users/profile
 * @desc    Update current user profile
 * @access  Private
 */
router.put(
  '/profile',
  authenticate,
  [
    body('nom').optional().notEmpty().withMessage('Nom cannot be empty'),
    body('prenom').optional().notEmpty().withMessage('Prenom cannot be empty'),
    body('telephone').optional().notEmpty().withMessage('Telephone cannot be empty')
  ],
  updateProfile
);

/**
 * @route   POST /api/users
 * @desc    Create new user (admin only)
 * @access  Private (Admin)
 */
router.post(
  '/',
  authenticate,
  authorize('admin'),
  [
    body('nom').notEmpty().withMessage('Nom is required'),
    body('prenom').notEmpty().withMessage('Prenom is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('telephone').optional(), // ← CORRIGÉ : enlevé .notEmpty()
    body('role').isIn(['patient', 'practicien', 'admin']).withMessage('Role must be patient, practicien or admin'),
    body('motDePasse').notEmpty().withMessage('Password is required') // ← AJOUTÉ
  ],
  createUserController
);

/**
 * @route   PUT /api/users/:id
 * @desc    Update user by ID (admin only)
 * @access  Private (Admin)
 */
router.put(
  '/:id',
  authenticate,
  authorize('admin'),
  [
    body('nom').optional().notEmpty().withMessage('Nom cannot be empty'),
    body('prenom').optional().notEmpty().withMessage('Prenom cannot be empty'),
    body('email').optional().isEmail().withMessage('Valid email is required'),
    body('telephone').optional().notEmpty().withMessage('Telephone cannot be empty'),
    body('role').optional().isIn(['patient', 'practicien', 'admin']).withMessage('Role must be patient, practicien or admin') // ← CORRIGÉ les rôles
  ],
  updateUserController
);

/**
 * @route   DELETE /api/users/:id
 * @desc    Delete user by ID (admin only)
 * @access  Private (Admin)
 */
router.delete('/:id', authenticate, authorize('admin'), deleteUserController);

module.exports = router;
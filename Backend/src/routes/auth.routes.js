const express = require('express');
const { body } = require('express-validator');

// ⬇️ on importe aussi changePassword
const { register, login, changePassword, googleAuthRedirect, googleAuthCallback, googleAuthUrl } = require('../controllers/auth.controller');

// ⬇️ la route de changement de mot de passe doit être protégée
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post(
  '/register',
  [
    body('nom').notEmpty().withMessage('Nom is required'),
    body('prenom').notEmpty().withMessage('Prenom is required'),
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('telephone').notEmpty().withMessage('Telephone is required'),
    body('motDePasse')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
    body('role').notEmpty().withMessage('Role is required'),
  ],
  register
);

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('motDePasse').notEmpty().withMessage('Password is required'),
  ],
  login
);

/**
 * @route   POST /api/auth/change-password
 * @desc    Change current user's password
 * @access  Private (Bearer token)
 */
router.post(
  '/change-password',
  authenticate, // ⬅️ nécessite un token pour savoir quel user change son MDP
  [
    body('currentPassword').notEmpty().withMessage('currentPassword is required'),
    body('newPassword')
      .isLength({ min: 6 })
      .withMessage('newPassword must be at least 6 characters'),
  ],
  changePassword
);

/**
 * Google OAuth (practitioner connect their Google account)
 * GET /api/auth/google -> redirects the logged-in practitioner to Google consent
 * GET /api/auth/google/callback -> Google will call this URL after consent
 */
router.get('/google', authenticate, googleAuthRedirect);
router.get('/google/callback', googleAuthCallback);
// Return the Google auth URL as JSON (protected) so frontend can redirect client-side
router.get('/google/url', authenticate, googleAuthUrl);

module.exports = router;

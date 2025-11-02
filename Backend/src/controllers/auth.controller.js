const { registerUser, loginUser } = require('../services/auth.service');
const { validationResult } = require('express-validator');

// ⬇️ nécessaires pour changePassword
const prisma = require('../config/db');
const bcrypt = require('bcryptjs');

// Google OAuth
const { google } = require('googleapis');

const _getOAuth2Client = () => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI; // e.g. https://yourdomain/api/auth/google/callback

  if (!clientId || !clientSecret || !redirectUri) {
    throw new Error('Missing Google OAuth environment variables (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET / GOOGLE_REDIRECT_URI)');
  }

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
};

/**
 * Register a new user
 */
const register = async (req, res) => {
  try {
    // erreurs de validation
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array(),
      });
    }

    // données
    const userData = req.body;

    // enregistre via service
    const result = await registerUser(userData);

    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: result,
    });
  } catch (error) {
    console.error('Registration error:', error);

    if (error.message === 'User with this email already exists') {
      return res.status(400).json({ success: false, message: error.message });
    }

    return res.status(500).json({
      success: false,
      message: error.message || 'Internal server error',
    });
  }
};

/**
 * Login user
 */
const login = async (req, res) => {
  try {
    const { email, motDePasse } = req.body;

    if (!email || !motDePasse) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const result = await loginUser(email, motDePasse);

    // result: { token, user }
    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token: result.token,
      user: result.user,
    });
  } catch (error) {
    console.error('Login error:', error);

    if (error.message === 'Invalid credentials') {
      return res.status(401).json({ success: false, message: error.message });
    }

    return res.status(500).json({
      success: false,
      message: error.message || 'Internal server error',
    });
  }
};

/**
 * POST /api/auth/change-password
 * Body: { currentPassword, newPassword }
 * Auth: Bearer (req.user.id via authenticate)
 */
const changePassword = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { currentPassword, newPassword } = req.body || {};

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'currentPassword et newPassword sont requis.',
      });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Le nouveau mot de passe doit faire au moins 6 caractères.',
      });
    }

    const user = await prisma.utilisateur.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
    }

    const ok = await bcrypt.compare(String(currentPassword), String(user.motDePasse));
    if (!ok) {
      return res.status(400).json({ success: false, message: 'Mot de passe actuel invalide.' });
    }

    const hash = await bcrypt.hash(String(newPassword), 10);
    await prisma.utilisateur.update({
      where: { id: user.id },
      data: { motDePasse: hash, updatedAt: new Date() },
    });

    return res.status(200).json({ success: true, message: 'Mot de passe modifié.' });
  } catch (err) {
    console.error('changePassword error:', err);
    return res.status(500).json({
      success: false,
      message: 'Erreur serveur lors du changement de mot de passe.',
    });
  }
};

// ⚠️ N’exporte PAS updateProfile ici (il appartient à user.controller)
// ⬇️ On exporte bien changePassword
module.exports = {
  register,
  login,
  changePassword,
  // Export Google handlers so routes can use them
  googleAuthRedirect: async (req, res) => {
    try {
      // Require authenticated user (middleware should have set req.user)
      const userId = req.user?.id;
      if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });

      const oauth2Client = _getOAuth2Client();
      const scopes = [
        'openid',
        'email',
        'profile',
        'https://www.googleapis.com/auth/calendar.events',
      ];

      const authUrl = oauth2Client.generateAuthUrl({
        access_type: 'offline', // necessary to receive refresh_token
        prompt: 'consent',     // force showing consent to get refresh_token
        scope: scopes,
        state: String(userId), // we'll use the utilisateur id as state to link back
      });

      // Log the generated auth URL to help diagnose redirect_uri_mismatch issues
      console.info('googleAuthRedirect -> generated authUrl:', authUrl);

      // Redirect the practitioner's browser to Google consent screen
      return res.redirect(authUrl);
    } catch (err) {
      console.error('googleAuthRedirect error:', err);
      return res.status(500).json({ success: false, message: err.message || 'Google redirect failed' });
    }
  },

  // Return the Google auth URL as JSON (protected) so frontend can redirect client-side
  googleAuthUrl: async (req, res) => {
    try {
      const userId = req.user?.id;
      if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
      const oauth2Client = _getOAuth2Client();
      const scopes = [
        'openid',
        'email',
        'profile',
        'https://www.googleapis.com/auth/calendar.events',
      ];
      const authUrl = oauth2Client.generateAuthUrl({ access_type: 'offline', prompt: 'consent', scope: scopes, state: String(userId) });

  // Helpful debug log for developers: show the exact auth URL sent to Google
  console.info('googleAuthUrl -> generated authUrl:', authUrl);
      return res.json({ success: true, url: authUrl });
    } catch (err) {
      console.error('googleAuthUrl error:', err);
      return res.status(500).json({ success: false, message: err.message || 'Could not build auth url' });
    }
  },
  googleAuthCallback: async (req, res) => {
    try {
      const { code, state } = req.query;
      if (!code) return res.status(400).json({ success: false, message: 'Missing code in callback' });

      const oauth2Client = _getOAuth2Client();
      const { tokens } = await oauth2Client.getToken(code);

      // state should contain the utilisateur id (stringified)
      const utilisateurId = Number(state);
      if (!utilisateurId) {
        // best effort: respond with an informative page
        console.error('googleAuthCallback missing or invalid state:', state);
        return res.status(400).send('Invalid state, unable to link Google account.');
      }

      // Find practicien record linked to this utilisateur
      const practicien = await prisma.practicien.findUnique({ where: { utilisateurId } });
      if (!practicien) {
        console.error('Practicien not found for utilisateurId', utilisateurId);
        return res.status(404).send('Practicien not found. Please initiate the flow while logged in as a practitioner.');
      }

      // Persist tokens: refresh_token may be undefined if user previously granted access
      const updated = await prisma.practicien.update({
        where: { id: practicien.id },
        data: {
          googleRefreshToken: tokens.refresh_token || practicien.googleRefreshToken,
          googleAccessToken: tokens.access_token || practicien.googleAccessToken,
          googleTokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : practicien.googleTokenExpiry,
        },
      });

      // Redirect back to frontend with a success message (frontend should handle query params)
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      return res.redirect(`${frontendUrl}/?google_connect=success`);
    } catch (err) {
      console.error('googleAuthCallback error:', err);
      // Try to show a simple page to the user
      return res.status(500).send('Google callback error: ' + (err.message || 'unknown'));
    }
  },
};

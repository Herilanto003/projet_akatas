// src/utils/auth.utils.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
const BCRYPT_COST = Number(process.env.BCRYPT_COST || 10);
const JWT_CLOCK_TOLERANCE_SEC = Number(process.env.JWT_CLOCK_TOLERANCE_SEC || 60);

if (!JWT_SECRET) {
  // Fail-fast en dev pour éviter des tokens non signés
  throw new Error('JWT_SECRET is not set in environment variables');
}

/**
 * Hash a password
 * @param {string} password
 * @returns {Promise<string>}
 */
const hashPassword = async (password) => {
  return bcrypt.hash(String(password), BCRYPT_COST);
};

/**
 * Compare a plain password with a hashed password
 * @param {string} password
 * @param {string} hashedPassword
 * @returns {Promise<boolean>}
 */
const comparePasswords = async (password, hashedPassword) => {
  return bcrypt.compare(String(password), String(hashedPassword));
};

/**
 * Generate a JWT token
 * @param {object} payload - e.g. { id, email, role }
 * @param {object} [opts]  - e.g. { expiresIn: '24h' }
 * @returns {string}
 */
const generateToken = (payload, opts = {}) => {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
    ...opts,
  });
};

/**
 * Verify a JWT token (throws on error)
 * @param {string} token
 * @returns {object} decoded payload
 */
const verifyToken = (token) => {
  try {
    // HS256 par défaut, ajoute audience/issuer si tu veux
    return jwt.verify(token, JWT_SECRET, {
      clockTolerance: JWT_CLOCK_TOLERANCE_SEC, // petite tolérance d’horloge
    });
  } catch (err) {
    // Normalise les erreurs pour le middleware/socket
    if (err.name === 'TokenExpiredError') {
      const e = new Error('TOKEN_EXPIRED');
      e.code = 'TOKEN_EXPIRED';
      throw e;
    }
    const e = new Error('TOKEN_INVALID');
    e.code = 'TOKEN_INVALID';
    throw e;
  }
};

/**
 * Extract "Bearer <token>" from Authorization header
 * @param {string} authHeader
 * @returns {string|null} token or null
 */
const extractBearer = (authHeader = '') => {
  if (!authHeader.startsWith('Bearer ')) return null;
  return authHeader.split(' ')[1];
};

module.exports = {
  hashPassword,
  comparePasswords,
  generateToken,
  verifyToken,
  extractBearer,
};

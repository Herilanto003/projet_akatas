const express = require('express');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const {
  getAdminStats,
  getPatientStats,
  getPracticienStats
} = require('../controllers/dashboard.controller');

const router = express.Router();

/**
 * @route   GET /api/dashboard/admin
 * @desc    Get admin dashboard statistics
 * @access  Private (Admin only)
 */
router.get('/admin', authenticate, authorize('admin'), getAdminStats);

/**
 * @route   GET /api/dashboard/patient
 * @desc    Get patient dashboard statistics
 * @access  Private (Patient only)
 */
router.get('/patient', authenticate, authorize('patient'), getPatientStats);

/**
 * @route   GET /api/dashboard/practicien
 * @desc    Get practicien dashboard statistics
 * @access  Private (Practicien only)
 */
router.get('/practicien', authenticate, authorize('practicien'), getPracticienStats);

module.exports = router;

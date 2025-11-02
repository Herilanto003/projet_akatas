const {
  createCaisse,
  getAllCaisses,
  getCaisseById,
  updateCaisse,
  deleteCaisse
} = require('../services/caisse.service');
const { authenticate, authorize } = require('../middleware/auth.middleware');

/**
 * Create a new caisse
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const createCaisseController = async (req, res) => {
  try {
    const caisseData = req.body;

    // Create caisse through service
    const caisse = await createCaisse(caisseData);

    res.status(201).json({
      success: true,
      message: 'Caisse created successfully',
      data: caisse
    });
  } catch (error) {
    console.error('Create caisse error:', error);

    if (error.message === 'Utilisateur not found' || error.message === 'Commande not found') {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Get all caisses
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const getAllCaissesController = async (req, res) => {
  try {
    // Get all caisses through service
    const caisses = await getAllCaisses();

    res.status(200).json({
      success: true,
      message: 'Caisses retrieved successfully',
      data: caisses
    });
  } catch (error) {
    console.error('Get all caisses error:', error);

    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Get caisse by ID
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const getCaisseByIdController = async (req, res) => {
  try {
    const { id } = req.params;

    // Get caisse through service
    const caisse = await getCaisseById(parseInt(id));

    res.status(200).json({
      success: true,
      message: 'Caisse retrieved successfully',
      data: caisse
    });
  } catch (error) {
    console.error('Get caisse error:', error);

    if (error.message === 'Caisse not found') {
      return res.status(404).json({
        success: false,
        message: error.message
      });
    }

    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Update caisse
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const updateCaisseController = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Update caisse through service
    const caisse = await updateCaisse(parseInt(id), updateData);

    res.status(200).json({
      success: true,
      message: 'Caisse updated successfully',
      data: caisse
    });
  } catch (error) {
    console.error('Update caisse error:', error);

    if (error.message === 'Caisse not found') {
      return res.status(404).json({
        success: false,
        message: error.message
      });
    }

    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Delete caisse
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const deleteCaisseController = async (req, res) => {
  try {
    const { id } = req.params;

    // Delete caisse through service
    const caisse = await deleteCaisse(parseInt(id));

    res.status(200).json({
      success: true,
      message: 'Caisse deleted successfully',
      data: caisse
    });
  } catch (error) {
    console.error('Delete caisse error:', error);

    if (error.message === 'Caisse not found') {
      return res.status(404).json({
        success: false,
        message: error.message
      });
    }

    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

module.exports = {
  createCaisseController,
  getAllCaissesController,
  getCaisseByIdController,
  updateCaisseController,
  deleteCaisseController
};
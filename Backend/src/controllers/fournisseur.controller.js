const {
  createFournisseur,
  getAllFournisseurs,
  getFournisseurById,
  updateFournisseur,
  deleteFournisseur
} = require('../services/fournisseur.service');
const { authenticate, authorize } = require('../middleware/auth.middleware');

/**
 * Create a new fournisseur
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const createFournisseurController = async (req, res) => {
  try {
    const fournisseurData = req.body;

    // Create fournisseur through service
    const fournisseur = await createFournisseur(fournisseurData);

    res.status(201).json({
      success: true,
      message: 'Fournisseur created successfully',
      data: fournisseur
    });
  } catch (error) {
    console.error('Create fournisseur error:', error);

    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Get all fournisseurs
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const getAllFournisseursController = async (req, res) => {
  try {
    // Get all fournisseurs through service
    const fournisseurs = await getAllFournisseurs();

    res.status(200).json({
      success: true,
      message: 'Fournisseurs retrieved successfully',
      data: fournisseurs
    });
  } catch (error) {
    console.error('Get all fournisseurs error:', error);

    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Get fournisseur by ID
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const getFournisseurByIdController = async (req, res) => {
  try {
    const { id } = req.params;

    // Get fournisseur through service
    const fournisseur = await getFournisseurById(parseInt(id));

    res.status(200).json({
      success: true,
      message: 'Fournisseur retrieved successfully',
      data: fournisseur
    });
  } catch (error) {
    console.error('Get fournisseur error:', error);

    if (error.message === 'Fournisseur not found') {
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
 * Update fournisseur
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const updateFournisseurController = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Update fournisseur through service
    const fournisseur = await updateFournisseur(parseInt(id), updateData);

    res.status(200).json({
      success: true,
      message: 'Fournisseur updated successfully',
      data: fournisseur
    });
  } catch (error) {
    console.error('Update fournisseur error:', error);

    if (error.message === 'Fournisseur not found') {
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
 * Delete fournisseur
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const deleteFournisseurController = async (req, res) => {
  try {
    const { id } = req.params;

    // Delete fournisseur through service
    const fournisseur = await deleteFournisseur(parseInt(id));

    res.status(200).json({
      success: true,
      message: 'Fournisseur deleted successfully',
      data: fournisseur
    });
  } catch (error) {
    console.error('Delete fournisseur error:', error);

    if (error.message === 'Fournisseur not found') {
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
  createFournisseurController,
  getAllFournisseursController,
  getFournisseurByIdController,
  updateFournisseurController,
  deleteFournisseurController
};
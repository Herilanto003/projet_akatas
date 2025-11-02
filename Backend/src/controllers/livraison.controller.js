const {
  createLivraison,
  getAllLivraisons,
  getLivraisonById,
  updateLivraison,
  deleteLivraison
} = require('../services/livraison.service');
const { authenticate } = require('../middleware/auth.middleware');

/**
 * Create a new livraison
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const createLivraisonController = async (req, res) => {
  try {
    const livraisonData = req.body;

    // Create livraison through service
    const livraison = await createLivraison(livraisonData);

    res.status(201).json({
      success: true,
      message: 'Livraison created successfully',
      data: livraison
    });
  } catch (error) {
    console.error('Create livraison error:', error);

    if (error.message === 'Commande not found') {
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
 * Get all livraisons
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const getAllLivraisonsController = async (req, res) => {
  try {
    // Get all livraisons through service
    const livraisons = await getAllLivraisons();

    res.status(200).json({
      success: true,
      message: 'Livraisons retrieved successfully',
      data: livraisons
    });
  } catch (error) {
    console.error('Get all livraisons error:', error);

    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Get livraison by ID
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const getLivraisonByIdController = async (req, res) => {
  try {
    const { id } = req.params;

    // Get livraison through service
    const livraison = await getLivraisonById(parseInt(id));

    res.status(200).json({
      success: true,
      message: 'Livraison retrieved successfully',
      data: livraison
    });
  } catch (error) {
    console.error('Get livraison error:', error);

    if (error.message === 'Livraison not found') {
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
 * Update livraison
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const updateLivraisonController = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Update livraison through service
    const livraison = await updateLivraison(parseInt(id), updateData);

    res.status(200).json({
      success: true,
      message: 'Livraison updated successfully',
      data: livraison
    });
  } catch (error) {
    console.error('Update livraison error:', error);

    if (error.message === 'Livraison not found') {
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
 * Delete livraison
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const deleteLivraisonController = async (req, res) => {
  try {
    const { id } = req.params;

    // Delete livraison through service
    const livraison = await deleteLivraison(parseInt(id));

    res.status(200).json({
      success: true,
      message: 'Livraison deleted successfully',
      data: livraison
    });
  } catch (error) {
    console.error('Delete livraison error:', error);

    if (error.message === 'Livraison not found') {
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
  createLivraisonController,
  getAllLivraisonsController,
  getLivraisonByIdController,
  updateLivraisonController,
  deleteLivraisonController
};
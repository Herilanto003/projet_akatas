const {
  createProduitMatierePremiere,
  getAllProduitMatierePremieres,
  getProduitMatierePremiereById,
  updateProduitMatierePremiere,
  deleteProduitMatierePremiere
} = require('../services/produitmatierepremiere.service');
const { authenticate, authorize } = require('../middleware/auth.middleware');

/**
 * Create a new produitmatierepremiere
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const createProduitMatierePremiereController = async (req, res) => {
  try {
    const produitmatierepremiereData = req.body;

    // Create produitmatierepremiere through service
    const produitmatierepremiere = await createProduitMatierePremiere(produitmatierepremiereData);

    res.status(201).json({
      success: true,
      message: 'ProduitMatierePremiere created successfully',
      data: produitmatierepremiere
    });
  } catch (error) {
    console.error('Create produitmatierepremiere error:', error);

    if (error.message === 'Produit not found' || error.message === 'MatierePremiere not found') {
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
 * Get all produitmatierepremieres
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const getAllProduitMatierePremieresController = async (req, res) => {
  try {
    // Get all produitmatierepremieres through service
    const produitmatierepremieres = await getAllProduitMatierePremieres();

    res.status(200).json({
      success: true,
      message: 'ProduitMatierePremieres retrieved successfully',
      data: produitmatierepremieres
    });
  } catch (error) {
    console.error('Get all produitmatierepremieres error:', error);

    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Get produitmatierepremiere by ID
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const getProduitMatierePremiereByIdController = async (req, res) => {
  try {
    const { id } = req.params;

    // Get produitmatierepremiere through service
    const produitmatierepremiere = await getProduitMatierePremiereById(parseInt(id));

    res.status(200).json({
      success: true,
      message: 'ProduitMatierePremiere retrieved successfully',
      data: produitmatierepremiere
    });
  } catch (error) {
    console.error('Get produitmatierepremiere error:', error);

    if (error.message === 'ProduitMatierePremiere not found') {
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
 * Update produitmatierepremiere
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const updateProduitMatierePremiereController = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Update produitmatierepremiere through service
    const produitmatierepremiere = await updateProduitMatierePremiere(parseInt(id), updateData);

    res.status(200).json({
      success: true,
      message: 'ProduitMatierePremiere updated successfully',
      data: produitmatierepremiere
    });
  } catch (error) {
    console.error('Update produitmatierepremiere error:', error);

    if (error.message === 'ProduitMatierePremiere not found') {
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
 * Delete produitmatierepremiere
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const deleteProduitMatierePremiereController = async (req, res) => {
  try {
    const { id } = req.params;

    // Delete produitmatierepremiere through service
    const produitmatierepremiere = await deleteProduitMatierePremiere(parseInt(id));

    res.status(200).json({
      success: true,
      message: 'ProduitMatierePremiere deleted successfully',
      data: produitmatierepremiere
    });
  } catch (error) {
    console.error('Delete produitmatierepremiere error:', error);

    if (error.message === 'ProduitMatierePremiere not found') {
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
  createProduitMatierePremiereController,
  getAllProduitMatierePremieresController,
  getProduitMatierePremiereByIdController,
  updateProduitMatierePremiereController,
  deleteProduitMatierePremiereController
};
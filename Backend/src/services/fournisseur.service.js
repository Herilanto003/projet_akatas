const prisma = require('../config/db');

/**
 * Create a new fournisseur
 * @param {object} fournisseurData - Fournisseur data
 * @returns {object} - Created fournisseur
 */
const createFournisseur = async (fournisseurData) => {
  const { nom, adress, contact, typeProduit } = fournisseurData;

  // Create fournisseur
  const fournisseur = await prisma.fournisseur.create({
    data: {
      nom,
      adress,
      contact,
      typeProduit
    }
  });

  return fournisseur;
};

/**
 * Get all fournisseurs
 * @returns {array} - Array of fournisseurs
 */
const getAllFournisseurs = async () => {
  const fournisseurs = await prisma.fournisseur.findMany({
    include: {
      produits: true
    },
    orderBy: {
      id: 'desc'
    }
  });

  return fournisseurs;
};

/**
 * Get fournisseur by ID
 * @param {number} id - Fournisseur ID
 * @returns {object} - Fournisseur data
 */
const getFournisseurById = async (id) => {
  const fournisseur = await prisma.fournisseur.findUnique({
    where: { id },
    include: {
      produits: true
    }
  });

  if (!fournisseur) {
    throw new Error('Fournisseur not found');
  }

  return fournisseur;
};

/**
 * Update fournisseur
 * @param {number} id - Fournisseur ID
 * @param {object} updateData - Data to update
 * @returns {object} - Updated fournisseur
 */
const updateFournisseur = async (id, updateData) => {
  const fournisseur = await prisma.fournisseur.findUnique({
    where: { id }
  });

  if (!fournisseur) {
    throw new Error('Fournisseur not found');
  }

  // Update fournisseur
  const updatedFournisseur = await prisma.fournisseur.update({
    where: { id },
    data: updateData
  });

  return updatedFournisseur;
};

/**
 * Delete fournisseur
 * @param {number} id - Fournisseur ID
 * @returns {object} - Deletion result
 */
const deleteFournisseur = async (id) => {
  const fournisseur = await prisma.fournisseur.findUnique({
    where: { id }
  });

  if (!fournisseur) {
    throw new Error('Fournisseur not found');
  }

  // Delete fournisseur
  const deletedFournisseur = await prisma.fournisseur.delete({
    where: { id }
  });

  return deletedFournisseur;
};

module.exports = {
  createFournisseur,
  getAllFournisseurs,
  getFournisseurById,
  updateFournisseur,
  deleteFournisseur
};
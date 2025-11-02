const prisma = require('../config/db');

/**
 * Create a new produitmatierepremiere
 * @param {object} produitmatierepremiereData - ProduitMatierePremiere data
 * @returns {object} - Created produitmatierepremiere
 */
const createProduitMatierePremiere = async (produitmatierepremiereData) => {
  const { produitId, matiereId, quantiteUtilisee } = produitmatierepremiereData;

  // Check if produit exists
  const produit = await prisma.produit.findUnique({
    where: { id: produitId }
  });

  if (!produit) {
    throw new Error('Produit not found');
  }

  // Check if matierepremiere exists
  const matierePremiere = await prisma.matierePremiere.findUnique({
    where: { id: matiereId }
  });

  if (!matierePremiere) {
    throw new Error('MatierePremiere not found');
  }

  // Create produitmatierepremiere
  const produitmatierepremiere = await prisma.produitMatierePremiere.create({
    data: {
      produitId,
      matiereId,
      quantiteUtilisee: parseFloat(quantiteUtilisee)
    },
    include: {
      produit: {
        select: {
          id: true,
          nomProduit: true,
          prix: true
        }
      },
      matierePremiere: {
        select: {
          id: true,
          nom: true,
          origine: true,
          stock: true
        }
      }
    }
  });

  return produitmatierepremiere;
};

/**
 * Get all produitmatierepremieres
 * @returns {array} - Array of produitmatierepremieres
 */
const getAllProduitMatierePremieres = async () => {
  const produitmatierepremieres = await prisma.produitMatierePremiere.findMany({
    include: {
      produit: {
        select: {
          id: true,
          nomProduit: true,
          prix: true
        }
      },
      matierePremiere: {
        select: {
          id: true,
          nom: true,
          origine: true,
          stock: true
        }
      }
    },
    orderBy: {
      id: 'desc'
    }
  });

  return produitmatierepremieres;
};

/**
 * Get produitmatierepremiere by ID
 * @param {number} id - ProduitMatierePremiere ID
 * @returns {object} - ProduitMatierePremiere data
 */
const getProduitMatierePremiereById = async (id) => {
  const produitmatierepremiere = await prisma.produitMatierePremiere.findUnique({
    where: { id },
    include: {
      produit: {
        select: {
          id: true,
          nomProduit: true,
          prix: true
        }
      },
      matierePremiere: {
        select: {
          id: true,
          nom: true,
          origine: true,
          stock: true
        }
      }
    }
  });

  if (!produitmatierepremiere) {
    throw new Error('ProduitMatierePremiere not found');
  }

  return produitmatierepremiere;
};

/**
 * Update produitmatierepremiere
 * @param {number} id - ProduitMatierePremiere ID
 * @param {object} updateData - Data to update
 * @returns {object} - Updated produitmatierepremiere
 */
const updateProduitMatierePremiere = async (id, updateData) => {
  const produitmatierepremiere = await prisma.produitMatierePremiere.findUnique({
    where: { id }
  });

  if (!produitmatierepremiere) {
    throw new Error('ProduitMatierePremiere not found');
  }

  // Update produitmatierepremiere
  const updatedProduitMatierePremiere = await prisma.produitMatierePremiere.update({
    where: { id },
    data: updateData,
    include: {
      produit: {
        select: {
          id: true,
          nomProduit: true,
          prix: true
        }
      },
      matierePremiere: {
        select: {
          id: true,
          nom: true,
          origine: true,
          stock: true
        }
      }
    }
  });

  return updatedProduitMatierePremiere;
};

/**
 * Delete produitmatierepremiere
 * @param {number} id - ProduitMatierePremiere ID
 * @returns {object} - Deletion result
 */
const deleteProduitMatierePremiere = async (id) => {
  const produitmatierepremiere = await prisma.produitMatierePremiere.findUnique({
    where: { id }
  });

  if (!produitmatierepremiere) {
    throw new Error('ProduitMatierePremiere not found');
  }

  // Delete produitmatierepremiere
  const deletedProduitMatierePremiere = await prisma.produitMatierePremiere.delete({
    where: { id }
  });

  return deletedProduitMatierePremiere;
};

module.exports = {
  createProduitMatierePremiere,
  getAllProduitMatierePremieres,
  getProduitMatierePremiereById,
  updateProduitMatierePremiere,
  deleteProduitMatierePremiere
};
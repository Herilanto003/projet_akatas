const prisma = require('../config/db');

/**
 * Create a new livraison
 * @param {object} livraisonData - Livraison data
 * @returns {object} - Created livraison
 */
const createLivraison = async (livraisonData) => {
  const { dateLivraison, adresseLivraison, statut, commandeId } = livraisonData;

  // Check if commande exists
  const commande = await prisma.commande.findUnique({
    where: { id: commandeId }
  });

  if (!commande) {
    throw new Error('Commande not found');
  }

  // Create livraison
  const livraison = await prisma.livraison.create({
    data: {
      dateLivraison: new Date(dateLivraison),
      adresseLivraison,
      statut,
      commandeId
    },
    include: {
      commande: {
        include: {
          items: { include: { produit: { select: { id: true, nomProduit: true, prix: true } } } },
          utilisateur: { select: { id: true, prenom: true, nom: true } },
        }
      }
    }
  });

  return livraison;
};

/**
 * Get all livraisons
 * @returns {array} - Array of livraisons
 */
const getAllLivraisons = async () => {
  const livraisons = await prisma.livraison.findMany({
    include: {
      commande: {
        include: {
          items: { include: { produit: { select: { id: true, nomProduit: true, prix: true } } } },
          utilisateur: { select: { id: true, prenom: true, nom: true } },
        }
      }
    },
    orderBy: {
      dateLivraison: 'desc'
    }
  });

  return livraisons;
};

/**
 * Get livraison by ID
 * @param {number} id - Livraison ID
 * @returns {object} - Livraison data
 */
const getLivraisonById = async (id) => {
  const livraison = await prisma.livraison.findUnique({
    where: { id },
    include: {
      commande: {
        include: {
          items: { include: { produit: { select: { id: true, nomProduit: true, prix: true } } } },
          utilisateur: { select: { id: true, prenom: true, nom: true } },
        }
      }
    }
  });

  if (!livraison) {
    throw new Error('Livraison not found');
  }

  return livraison;
};

/**
 * Update livraison
 * @param {number} id - Livraison ID
 * @param {object} updateData - Data to update
 * @returns {object} - Updated livraison
 */
const updateLivraison = async (id, updateData) => {
  const livraison = await prisma.livraison.findUnique({
    where: { id }
  });

  if (!livraison) {
    throw new Error('Livraison not found');
  }

  // Update livraison
  const updatedLivraison = await prisma.livraison.update({
    where: { id },
    data: updateData,
    include: {
      commande: {
        include: {
          items: { include: { produit: { select: { id: true, nomProduit: true, prix: true } } } },
          utilisateur: { select: { id: true, prenom: true, nom: true } },
        }
      }
    }
  });

  return updatedLivraison;
};

/**
 * Delete livraison
 * @param {number} id - Livraison ID
 * @returns {object} - Deletion result
 */
const deleteLivraison = async (id) => {
  const livraison = await prisma.livraison.findUnique({
    where: { id }
  });

  if (!livraison) {
    throw new Error('Livraison not found');
  }

  // Delete livraison
  const deletedLivraison = await prisma.livraison.delete({
    where: { id }
  });

  return deletedLivraison;
};

module.exports = {
  createLivraison,
  getAllLivraisons,
  getLivraisonById,
  updateLivraison,
  deleteLivraison
};
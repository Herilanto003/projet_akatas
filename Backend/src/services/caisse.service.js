const prisma = require('../config/db');

/**
 * Create a new caisse
 * @param {object} caisseData - Caisse data
 * @returns {object} - Created caisse
 */
const createCaisse = async (caisseData) => {
  const { montant, modePaiement, statut, utilisateurId, commandeId } = caisseData;

  // Check if utilisateur exists
  const utilisateur = await prisma.utilisateur.findUnique({
    where: { id: utilisateurId }
  });

  if (!utilisateur) {
    throw new Error('Utilisateur not found');
  }

  // Check if commande exists
  const commande = await prisma.commande.findUnique({
    where: { id: commandeId }
  });

  if (!commande) {
    throw new Error('Commande not found');
  }

  // Create caisse
  const caisse = await prisma.caisse.create({
    data: {
      montant: parseFloat(montant),
      modePaiement,
      statut,
      utilisateurId,
      commandeId
    },
    include: {
      utilisateur: {
        select: {
          id: true,
          nom: true,
          prenom: true,
          email: true
        }
      },
      commande: {
        include: {
          produit: {
            select: {
              id: true,
              nomProduit: true,
              prix: true
            }
          }
        }
      }
    }
  });

  return caisse;
};

/**
 * Get all caisses
 * @returns {array} - Array of caisses
 */
const getAllCaisses = async () => {
  const caisses = await prisma.caisse.findMany({
    include: {
      utilisateur: {
        select: {
          id: true,
          nom: true,
          prenom: true,
          email: true
        }
      },
      commande: {
        include: {
          produit: {
            select: {
              id: true,
              nomProduit: true,
              prix: true
            }
          }
        }
      }
    },
    orderBy: {
      dateTransaction: 'desc'
    }
  });

  return caisses;
};

/**
 * Get caisse by ID
 * @param {number} id - Caisse ID
 * @returns {object} - Caisse data
 */
const getCaisseById = async (id) => {
  const caisse = await prisma.caisse.findUnique({
    where: { id },
    include: {
      utilisateur: {
        select: {
          id: true,
          nom: true,
          prenom: true,
          email: true
        }
      },
      commande: {
        include: {
          produit: {
            select: {
              id: true,
              nomProduit: true,
              prix: true
            }
          }
        }
      }
    }
  });

  if (!caisse) {
    throw new Error('Caisse not found');
  }

  return caisse;
};

/**
 * Update caisse
 * @param {number} id - Caisse ID
 * @param {object} updateData - Data to update
 * @returns {object} - Updated caisse
 */
const updateCaisse = async (id, updateData) => {
  const caisse = await prisma.caisse.findUnique({
    where: { id }
  });

  if (!caisse) {
    throw new Error('Caisse not found');
  }

  // Update caisse
  const updatedCaisse = await prisma.caisse.update({
    where: { id },
    data: updateData,
    include: {
      utilisateur: {
        select: {
          id: true,
          nom: true,
          prenom: true,
          email: true
        }
      },
      commande: {
        include: {
          produit: {
            select: {
              id: true,
              nomProduit: true,
              prix: true
            }
          }
        }
      }
    }
  });

  return updatedCaisse;
};

/**
 * Delete caisse
 * @param {number} id - Caisse ID
 * @returns {object} - Deletion result
 */
const deleteCaisse = async (id) => {
  const caisse = await prisma.caisse.findUnique({
    where: { id }
  });

  if (!caisse) {
    throw new Error('Caisse not found');
  }

  // Delete caisse
  const deletedCaisse = await prisma.caisse.delete({
    where: { id }
  });

  return deletedCaisse;
};

module.exports = {
  createCaisse,
  getAllCaisses,
  getCaisseById,
  updateCaisse,
  deleteCaisse
};
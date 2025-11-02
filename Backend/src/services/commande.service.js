const prisma = require('../config/db');
const { assertStockAvailability } = require('./stock.service');

/**
 * Legacy: create a single-item order from a produitId (kept for compatibility)
 */
const createCommande = async ({ utilisateurId, produitId, qty = 1 }) => {
  const produit = await prisma.produit.findUnique({ where: { id: produitId } });
  if (!produit) throw new Error('Produit not found');

  const quantite = Number(qty) > 0 ? Number(qty) : 1;
  const prixUnitaire = produit.prix; // Decimal

  // Create order with one item
  // Validate stock availability before creating the order (reservation not deducted yet)
  await assertStockAvailability([{ produitId, quantite }]);

  const created = await prisma.commande.create({
    data: {
      utilisateurId,
      statut: 'EN_ATTENTE',
      totalHT: (Number(prixUnitaire) * quantite).toFixed(2),
      totalTTC: (Number(prixUnitaire) * quantite).toFixed(2),
      items: {
        create: [
          {
            produitId,
            quantite: quantite.toFixed(3),
            prixUnitaire: Number(prixUnitaire).toFixed(2),
          },
        ],
      },
    },
    include: {
      items: { include: { produit: { select: { id: true, nomProduit: true, prix: true } } } },
      caisse: true,
      livraisons: true,
    },
  });

  return created;
};

/**
 * Get all commandes
 * @returns {array} - Array of commandes
 */
const getAllCommandes = async () => {
  return prisma.commande.findMany({
    include: {
      items: { include: { produit: { select: { id: true, nomProduit: true, prix: true } } } },
      caisse: true,
      livraisons: true,
      utilisateur: { select: { id: true, prenom: true, nom: true, email: true } },
    },
    orderBy: { id: 'desc' },
  });
};

/**
 * Get commande by ID
 * @param {number} id - Commande ID
 * @returns {object} - Commande data
 */
const getCommandeById = async (id) => {
  const commande = await prisma.commande.findUnique({
    where: { id },
    include: {
      items: { include: { produit: { select: { id: true, nomProduit: true, prix: true } } } },
      caisse: true,
      livraisons: true,
      utilisateur: { select: { id: true, prenom: true, nom: true, email: true } },
    },
  });

  if (!commande) {
    throw new Error('Commande not found');
  }

  return commande;
};

/**
 * Update commande
 * @param {number} id - Commande ID
 * @param {object} updateData - Data to update
 * @returns {object} - Updated commande
 */
const updateCommande = async (id, updateData) => {
  const commande = await prisma.commande.findUnique({
    where: { id }
  });

  if (!commande) {
    throw new Error('Commande not found');
  }

  // Update commande
  const updatedCommande = await prisma.commande.update({
    where: { id },
    data: updateData,
    include: {
      items: { include: { produit: { select: { id: true, nomProduit: true, prix: true } } } },
    }
  });

  return updatedCommande;
};

/**
 * Delete commande
 * @param {number} id - Commande ID
 * @returns {object} - Deletion result
 */
const deleteCommande = async (id) => {
  const commande = await prisma.commande.findUnique({
    where: { id }
  });

  if (!commande) {
    throw new Error('Commande not found');
  }

  // Delete commande
  const deletedCommande = await prisma.commande.delete({
    where: { id }
  });

  return deletedCommande;
};

/** Create an order with multiple items for a user */
const createOrderWithItems = async ({ utilisateurId, items = [], note }) => {
  const normalized = [];
  for (const it of Array.isArray(items) ? items : []) {
    const produitId = Number(it?.produitId || it?.productId);
    const qty = Number(it?.qty || it?.quantity || 1);
    if (!Number.isFinite(produitId) || qty <= 0) continue;

    const produit = await prisma.produit.findUnique({ where: { id: produitId } });
    if (!produit) throw new Error('Produit not found');

    normalized.push({
      produitId,
      quantite: qty,
      prixUnitaire: Number(produit.prix),
    });
  }

  if (normalized.length === 0) {
    throw new Error('No valid items');
  }

  const total = normalized.reduce((acc, it) => acc + it.quantite * it.prixUnitaire, 0);

  // Validate stock availability before creating the order (reservation not deducted yet)
  await assertStockAvailability(normalized.map(n => ({ produitId: n.produitId, quantite: n.quantite })));

  const created = await prisma.commande.create({
    data: {
      utilisateurId,
      statut: 'EN_ATTENTE',
      totalHT: total.toFixed(2),
      totalTTC: total.toFixed(2),
      items: {
        create: normalized.map((n) => ({
          produitId: n.produitId,
          quantite: n.quantite.toFixed(3),
          prixUnitaire: n.prixUnitaire.toFixed(2),
        })),
      },
    },
    include: {
      items: { include: { produit: { select: { id: true, nomProduit: true, prix: true } } } },
      caisse: true,
      livraisons: true,
      utilisateur: { select: { id: true, prenom: true, nom: true, email: true } },
    },
  });

  return created;
};

module.exports = {
  createCommande,
  createOrderWithItems,
  getAllCommandes,
  getCommandeById,
  updateCommande,
  deleteCommande,
};
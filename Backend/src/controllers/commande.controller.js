const {
  createCommande,
  createOrderWithItems,
  getAllCommandes,
  getCommandeById,
  updateCommande,
  deleteCommande
} = require('../services/commande.service');
const { authenticate } = require('../middleware/auth.middleware');

/**
 * Create a new commande
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const createCommandeController = async (req, res) => {
  try {
    const { items, note, produitId, qty, quantity } = req.body || {};
    const utilisateurId = req.user?.id;
    if (!utilisateurId) return res.status(401).json({ success: false, message: 'Unauthorized' });

    let data;
    if (Array.isArray(items) && items.length > 0) {
      data = await createOrderWithItems({ utilisateurId, items, note });
    } else if (produitId) {
      const q = Number(qty || quantity || 1);
      data = await createCommande({ utilisateurId, produitId: Number(produitId), qty: q });
    } else {
      return res.status(400).json({ success: false, message: 'Payload invalide (items[] ou produitId requis)' });
    }

    res.status(201).json({ success: true, data });
  } catch (error) {
    console.error('Create commande error:', error);

    if (error.message === 'Produit not found') {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Liste des commandes du user courant (via token)
const myCommandesController = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    const all = await getAllCommandes();
    const mine = all.filter((c) => c.utilisateurId === userId);
    res.json({ success: true, data: mine });
  } catch (e) {
    console.error('my commandes error:', e);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Admin: mise à jour du statut
const { decrementStockForCommande, restockForCommande, notifyLowStockProducts } = require('../services/stock.service');

const updateStatusController = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const raw = String(req.body?.status || '').toUpperCase();
    // Map potential accented or alias statuses to Prisma enum values
    const map = {
      'EN_ATTENTE': 'EN_ATTENTE',
      'VALIDE': 'PAYEE',
      'VALIDEE': 'PAYEE',
      'VALIDÉE': 'PAYEE',
      'PAYEE': 'PAYEE',
      'PAYÉE': 'PAYEE',
      'EXPEDIEE': 'EXPEDIEE',
      'EXPÉDIÉE': 'EXPEDIEE',
      'LIVREE': 'LIVREE',
      'LIVRÉE': 'LIVREE',
      'ANNULEE': 'ANNULEE',
      'ANNULÉE': 'ANNULEE',
      'PANIER': 'PANIER',
    };
    const status = map[raw] || raw;
    const allowed = new Set(['PANIER','EN_ATTENTE','PAYEE','ANNULEE','EXPEDIEE','LIVREE']);
    if (!allowed.has(status)) {
      return res.status(400).json({ success: false, message: 'Statut invalide' });
    }
    const prev = await getCommandeById(id);
    const updated = await updateCommande(id, { statut: status });

    // Hook stock changes on state transitions
    // When moving to PAYEE from any non-PAYEE, decrement stock
    if (status === 'PAYEE' && prev?.statut !== 'PAYEE') {
      await decrementStockForCommande(id);
      // optional: notify low stock after decrement
      try { await notifyLowStockProducts(10); } catch (e) { console.warn('low-stock notify failed', e?.message); }
    }
    // When moving to ANNULEE from PAYEE, restock
    if (status === 'ANNULEE' && prev?.statut === 'PAYEE') {
      await restockForCommande(id);
    }
    res.json({ success: true, data: updated });
  } catch (e) {
    console.error('update status error:', e);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Get all commandes
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const getAllCommandesController = async (req, res) => {
  try {
    // Get all commandes through service
    const commandes = await getAllCommandes();

    res.status(200).json({
      success: true,
      message: 'Commandes retrieved successfully',
      data: commandes
    });
  } catch (error) {
    console.error('Get all commandes error:', error);

    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Get commande by ID
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const getCommandeByIdController = async (req, res) => {
  try {
    const { id } = req.params;

    // Get commande through service
    const commande = await getCommandeById(parseInt(id));

    res.status(200).json({
      success: true,
      message: 'Commande retrieved successfully',
      data: commande
    });
  } catch (error) {
    console.error('Get commande error:', error);

    if (error.message === 'Commande not found') {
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
 * Update commande
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const updateCommandeController = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Update commande through service
    const commande = await updateCommande(parseInt(id), updateData);

    res.status(200).json({
      success: true,
      message: 'Commande updated successfully',
      data: commande
    });
  } catch (error) {
    console.error('Update commande error:', error);

    if (error.message === 'Commande not found') {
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
 * Delete commande
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
const deleteCommandeController = async (req, res) => {
  try {
    const { id } = req.params;

    // Delete commande through service
    const commande = await deleteCommande(parseInt(id));

    res.status(200).json({
      success: true,
      message: 'Commande deleted successfully',
      data: commande
    });
  } catch (error) {
    console.error('Delete commande error:', error);

    if (error.message === 'Commande not found') {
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
  createCommandeController,
  getAllCommandesController,
  getCommandeByIdController,
  updateCommandeController,
  deleteCommandeController,
  myCommandesController,
  updateStatusController
};
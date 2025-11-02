// src/controllers/produit.controller.js
const { validationResult } = require('express-validator');
const path = require('path');

const {
  createProduit,
  getAllProduits,
  getProduitById,
  updateProduit,
  deleteProduit,
  setProvenance,
} = require('../services/produit.service');

// Utilitaire: récupère un chemin image à partir d'un upload (multer) ou d'un body.image
const normalizeImageFromRequest = (req) => {
  // Si tu montes multer dans tes routes (ex: upload.single('image'))
  if (req.file) {
    // Le serveur expose /uploads via server.js
    return `/uploads/produits/${req.file.filename}`;
  }
  // Fallback JSON
  if (req.body && req.body.image) {
    return String(req.body.image);
  }
  return undefined;
};

// Optionnel: centralise la validation express-validator (si utilisée)
const ensureValid = (req) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const err = new Error('VALIDATION_ERROR');
    err.status = 400;
    err.details = errors.array();
    throw err;
  }
};

/* =========================
   LISTE / GET / CRUD
========================= */

// GET /api/produits
const listProduitsController = async (req, res) => {
  try {
    // si tu as mis des validators sur la route:
    // ensureValid(req);
    const data = await getAllProduits(req.query || {});
    res.json({ success: true, ...data });
  } catch (error) {
    console.error('List produits error:', error);
    const status = error.status || 500;
    res.status(status).json({ success: false, message: error.message || 'Internal server error', ...(error.details ? { details: error.details } : {}) });
  }
};

// GET /api/produits/:id
const getProduitByIdController = async (req, res) => {
  try {
    // ensureValid(req);
    const id = Number(req.params.id);
    const produit = await getProduitById(id);
    res.json({ success: true, data: produit });
  } catch (error) {
    console.error('Get produit error:', error);
    const status = error.status || 500;
    res.status(status).json({ success: false, message: error.message || 'Internal server error' });
  }
};

// POST /api/produits
// Body (JSON ou multipart): { nomProduit, description?, prix, stock, fournisseurId, image? }
const createProduitController = async (req, res) => {
  try {
    ensureValid(req);

    const payload = {
      nomProduit: req.body.nomProduit,
      description: req.body.description,
      prix: req.body.prix,
      stock: req.body.stock,
      fournisseurId: req.body.fournisseurId,
      image: normalizeImageFromRequest(req), // gère upload/file ou body.image
    };

    const produit = await createProduit(payload);
    res.status(201).json({ success: true, message: 'Produit créé', data: produit });
  } catch (error) {
    console.error('Create produit error:', error);
    const status = error.status || 500;
    res.status(status).json({ success: false, message: error.message || 'Internal server error', ...(error.details ? { details: error.details } : {}) });
  }
};

// PUT /api/produits/:id
// Body (JSON ou multipart) : champs optionnels
const updateProduitController = async (req, res) => {
  try {
    ensureValid(req);

    const id = Number(req.params.id);
    const updates = { ...req.body };

    // si un fichier image est envoyé, on force la mise à jour du champ image
    const img = normalizeImageFromRequest(req);
    if (img !== undefined) updates.image = img;

    const produit = await updateProduit(id, updates);
    res.json({ success: true, message: 'Produit mis à jour', data: produit });
  } catch (error) {
    console.error('Update produit error:', error);
    const status = error.status || 500;
    res.status(status).json({ success: false, message: error.message || 'Internal server error', ...(error.details ? { details: error.details } : {}) });
  }
};

// DELETE /api/produits/:id
const deleteProduitController = async (req, res) => {
  try {
    // ensureValid(req);
    const id = Number(req.params.id);
    const deleted = await deleteProduit(id);
    res.json({ success: true, message: 'Produit supprimé', data: deleted });
  } catch (error) {
    console.error('Delete produit error:', error);
    const status = error.status || 500;
    res.status(status).json({ success: false, message: error.message || 'Internal server error' });
  }
};

/* =========================
   PROVENANCE (N–N)
========================= */

// PUT /api/produits/:id/provenance
// Body: { matieres: [{ matiereId: number }, ...] }
const setProvenanceController = async (req, res) => {
  try {
    ensureValid(req);
    const id = Number(req.params.id);
    const matieres = Array.isArray(req.body.matieres) ? req.body.matieres : [];
    const produit = await setProvenance(id, matieres);
    res.json({ success: true, message: 'PROVENANCE_SET', data: produit });
  } catch (error) {
    console.error('Set provenance error:', error);
    const status = error.status || 500;
    res.status(status).json({ success: false, message: error.message || 'Internal server error', ...(error.details ? { details: error.details } : {}) });
  }
};

module.exports = {
  listProduitsController,
  getProduitByIdController,
  createProduitController,
  updateProduitController,
  deleteProduitController,
  setProvenanceController,
};

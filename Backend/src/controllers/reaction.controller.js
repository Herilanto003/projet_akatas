// src/controllers/reaction.controller.js
// -------------------------------------------------------------
// Contrôleurs Express pour les réactions
// Dépend de services/reaction.service.js (fourni précédemment)
// -------------------------------------------------------------

const {
  createReaction,
  removeReaction,
  getMyReactionOnPublication,
  getReactionsByPublication,
  getReactionsByUser,
  getReactionCountsForPublication
} = require('../services/reaction.service');

// POST /api/reactions
// body: { type, publicationId }
// -> crée ou toggle la réaction de l'utilisateur courant (depuis req.user.id)
const addOrToggleReaction = async (req, res) => {
  try {
    const { type, publicationId } = req.body;
    const data = await createReaction({
      type,
      publicationId: Number(publicationId),
      utilisateurIdFromToken: req.user.id
    });
    res.status(201).json({ success: true, message: 'Reaction processed', data });
  } catch (e) {
    console.error('addOrToggleReaction error:', e);
    res.status(e.status || 500).json({ success: false, message: e.message || 'Internal server error' });
  }
};

// DELETE /api/reactions/publication/:publicationId
// -> retire explicitement MA réaction sur cette publication
const deleteMyReaction = async (req, res) => {
  try {
    const publicationId = Number(req.params.publicationId);
    const data = await removeReaction({ publicationId, utilisateurIdFromToken: req.user.id });
    res.status(200).json({ success: true, message: 'Reaction removed', data });
  } catch (e) {
    console.error('deleteMyReaction error:', e);
    res.status(e.status || 500).json({ success: false, message: e.message || 'Internal server error' });
  }
};

// GET /api/reactions/publication/:publicationId/me
// -> renvoie MA réaction (si existe) sur cette publication
const getMyReaction = async (req, res) => {
  try {
    const publicationId = Number(req.params.publicationId);
    const data = await getMyReactionOnPublication({ publicationId, utilisateurIdFromToken: req.user.id });
    res.status(200).json({ success: true, data });
  } catch (e) {
    console.error('getMyReaction error:', e);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/reactions/publication/:publicationId
// query: ?page=1&pageSize=20&type=like
const listByPublication = async (req, res) => {
  try {
    const publicationId = Number(req.params.publicationId);
    const { page, pageSize, type } = req.query;
    const data = await getReactionsByPublication(publicationId, { page, pageSize, type });
    res.status(200).json({ success: true, data });
  } catch (e) {
    console.error('listByPublication error:', e);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/reactions/user/:utilisateurId
// query: ?page=1&pageSize=20&type=love
const listByUser = async (req, res) => {
  try {
    const utilisateurId = Number(req.params.utilisateurId);
    const { page, pageSize, type } = req.query;
    const data = await getReactionsByUser(utilisateurId, { page, pageSize, type });
    res.status(200).json({ success: true, data });
  } catch (e) {
    console.error('listByUser error:', e);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// GET /api/reactions/publication/:publicationId/counts
const countsForPublication = async (req, res) => {
  try {
    const publicationId = Number(req.params.publicationId);
    const data = await getReactionCountsForPublication(publicationId);
    res.status(200).json({ success: true, data });
  } catch (e) {
    console.error('countsForPublication error:', e);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  addOrToggleReaction,
  deleteMyReaction,
  getMyReaction,
  listByPublication,
  listByUser,
  countsForPublication
};

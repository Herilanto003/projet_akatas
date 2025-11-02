const {
  createCommentaire,
  getAllCommentaires,
  getCommentairesByPublication,
  getCommentaireById,
  updateCommentaire,
  deleteCommentaire
} = require('../services/commentaire.service');

const createCommentaireController = async (req, res) => {
  try {
    const { description, publicationId, parentId } = req.body;
    const data = await createCommentaire({
      description,
      publicationId: Number(publicationId),
      parentId: parentId ? Number(parentId) : null,
      utilisateurIdFromToken: req.user.id
    });
    res.status(201).json({ success: true, message: 'Commentaire created successfully', data });
  } catch (error) {
    console.error('Create commentaire error:', error);
    const msg = error.message || 'Internal server error';
    const code = msg.includes('not found') || msg.includes('belongs to a different') ? 400 : 500;
    res.status(code).json({ success: false, message: msg });
  }
};

const getAllCommentairesController = async (_req, res) => {
  try {
    const data = await getAllCommentaires();
    res.status(200).json({ success: true, message: 'Commentaires retrieved successfully', data });
  } catch (error) {
    console.error('Get all commentaires error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const getCommentairesByPublicationController = async (req, res) => {
  try {
    const publicationId = Number(req.params.publicationId);
    const data = await getCommentairesByPublication(publicationId);
    res.status(200).json({ success: true, message: 'Commentaires retrieved successfully', data });
  } catch (error) {
    console.error('Get commentaires by publication error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const getCommentaireByIdController = async (req, res) => {
  try {
    const data = await getCommentaireById(Number(req.params.id));
    res.status(200).json({ success: true, message: 'Commentaire retrieved successfully', data });
  } catch (error) {
    console.error('Get commentaire error:', error);
    res.status(error.message === 'Commentaire not found' ? 404 : 500).json({ success: false, message: error.message || 'Internal server error' });
  }
};

const updateCommentaireController = async (req, res) => {
  try {
    const data = await updateCommentaire(Number(req.params.id), req.body, req.user.id, req.user.role === 'admin');
    res.status(200).json({ success: true, message: 'Commentaire updated successfully', data });
  } catch (error) {
    console.error('Update commentaire error:', error);
    const status = error.status || (error.message === 'Commentaire not found' ? 404 : 500);
    res.status(status).json({ success: false, message: error.message || 'Internal server error' });
  }
};

const deleteCommentaireController = async (req, res) => {
  try {
    const data = await deleteCommentaire(Number(req.params.id), req.user.id, req.user.role === 'admin');
    res.status(200).json({ success: true, message: 'Commentaire deleted successfully', data });
  } catch (error) {
    console.error('Delete commentaire error:', error);
    const status = error.status || (error.message === 'Commentaire not found' ? 404 : 500);
    res.status(status).json({ success: false, message: error.message || 'Internal server error' });
  }
};

module.exports = {
  createCommentaireController,
  getAllCommentairesController,
  getCommentairesByPublicationController,
  getCommentaireByIdController,
  updateCommentaireController,
  deleteCommentaireController
};

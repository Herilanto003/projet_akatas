const {
  createSignalement,
  getAllSignalements,
  getSignalementById,
  deleteSignalement
} = require('../services/signalement.service');

const createSignalementController = async (req, res) => {
  try {
    const { raison, publicationId } = req.body;
    const data = await createSignalement({
      raison,
      publicationId: Number(publicationId),
      utilisateurIdFromToken: req.user.id
    });
    res.status(201).json({ success: true, message: 'Report created successfully', data });
  } catch (error) {
    console.error('Create report error:', error);
    const status = error.status || (['User not found','Publication not found','You have already reported this publication'].includes(error.message) ? 400 : 500);
    res.status(status).json({ success: false, message: error.message || 'Internal server error' });
  }
};

const getAllSignalementsController = async (_req, res) => {
  try {
    const data = await getAllSignalements();
    res.status(200).json({ success: true, message: 'Reports retrieved successfully', data });
  } catch (error) {
    console.error('Get all reports error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const getSignalementByIdController = async (req, res) => {
  try {
    const data = await getSignalementById(Number(req.params.id));
    res.status(200).json({ success: true, message: 'Report retrieved successfully', data });
  } catch (error) {
    console.error('Get report error:', error);
    res.status(error.message === 'Report not found' ? 404 : 500).json({ success: false, message: error.message || 'Internal server error' });
  }
};

const deleteSignalementController = async (req, res) => {
  try {
    const data = await deleteSignalement(Number(req.params.id));
    res.status(200).json({ success: true, message: 'Report deleted successfully', data });
  } catch (error) {
    console.error('Delete report error:', error);
    res.status(error.message === 'Report not found' ? 404 : 500).json({ success: false, message: error.message || 'Internal server error' });
  }
};

module.exports = {
  createSignalementController,
  getAllSignalementsController,
  getSignalementByIdController,
  deleteSignalementController
};

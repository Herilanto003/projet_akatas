// src/controllers/matierepremiere.controller.js
const { validationResult } = require('express-validator');
const {
  createMatierePremiere,
  getAllMatierePremieres,
  getMatierePremiereById,
  updateMatierePremiere,
  deleteMatierePremiere,
} = require('../services/matierepremiere.service');

const validate = (req) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const err = new Error('VALIDATION_ERROR');
    err.status = 400;
    err.details = errors.array();
    throw err;
  }
};

const createMatierePremiereController = async (req, res) => {
  try {
    validate(req);
    const data = await createMatierePremiere(req.body);
    res.status(201).json({ success: true, message: 'CREATED', data });
  } catch (error) {
    console.error('Create matierepremiere error:', error);
    res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Internal server error',
      ...(error.details ? { details: error.details } : {}),
    });
  }
};

const getAllMatierePremieresController = async (req, res) => {
  try {
    const data = await getAllMatierePremieres(req.query);
    res.json({ success: true, message: 'OK', ...data });
  } catch (error) {
    console.error('Get all matierepremieres error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const getMatierePremiereByIdController = async (req, res) => {
  try {
    const data = await getMatierePremiereById(req.params.id);
    if (!data) return res.status(404).json({ success: false, message: 'NOT_FOUND' });
    res.json({ success: true, message: 'OK', data });
  } catch (error) {
    console.error('Get matierepremiere error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const updateMatierePremiereController = async (req, res) => {
  try {
    validate(req);
    const data = await updateMatierePremiere(req.params.id, req.body);
    if (!data) return res.status(404).json({ success: false, message: 'NOT_FOUND' });
    res.json({ success: true, message: 'UPDATED', data });
  } catch (error) {
    console.error('Update matierepremiere error:', error);
    res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Internal server error',
      ...(error.details ? { details: error.details } : {}),
    });
  }
};

const deleteMatierePremiereController = async (req, res) => {
  try {
    const data = await deleteMatierePremiere(req.params.id);
    res.json({ success: true, message: 'DELETED', data });
  } catch (error) {
    console.error('Delete matierepremiere error:', error);
    if (error.status === 409) {
      return res.status(409).json({ success: false, message: 'MATIERE_REFERENCEE' });
    }
    if (error.status === 404) {
      return res.status(404).json({ success: false, message: 'NOT_FOUND' });
    }
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  createMatierePremiereController,
  getAllMatierePremieresController,
  getMatierePremiereByIdController,
  updateMatierePremiereController,
  deleteMatierePremiereController,
};

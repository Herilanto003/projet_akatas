const {
  getAllUsers,
  getUserById,
  createUser,
  updateUserProfile,
  deleteUser
} = require('../services/user.service');
const { validationResult } = require('express-validator'); // ← IMPORT AJOUTÉ

/**
 * Get all users (admin) with pagination, search, filter & sort
 */
const getAllUsersController = async (req, res) => {
  try {
    const { page, limit, search, role, sortBy, order } = req.query;
    const result = await getAllUsers({ page, limit, search, role, sortBy, order });

    res.status(200).json({
      success: true,
      message: 'Users retrieved successfully',
      data: result.users,         // <-- tableau d'utilisateurs
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get current user profile
 */
const getProfile = async (req, res) => {
  try {
    const user = await getUserById(req.user.id);
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res.status(404).json({ success: false, message: error.message });
  }
};

/**
 * Update current user profile
 */
const updateProfile = async (req, res) => {
  try {
    const updatedUser = await updateUserProfile(req.user.id, req.body);
    res.status(200).json({ success: true, data: updatedUser });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Create user (admin only)
 */
const createUserController = async (req, res) => {
  // ✅ VALIDATION EXPRESS-VALIDATOR AJOUTÉE
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array()
    });
  }

  // 👉 Log le payload reçu pour debug
  console.log("Payload reçu dans le contrôleur:", req.body);
  try {
    const newUser = await createUser(req.body);
    res.status(201).json({ success: true, data: newUser });
  } catch (error) {
    // 👉 Log l'erreur complète pour debug
    console.error("Erreur création utilisateur:", error);
    res.status(400).json({ success: false, message: error.message });
  }
};

/**
 * Update user by ID (admin)
 */
const updateUserController = async (req, res) => {
  try {
    const updatedUser = await updateUserProfile(parseInt(req.params.id), req.body);
    res.status(200).json({ success: true, data: updatedUser });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Delete user by ID (admin)
 */
const deleteUserController = async (req, res) => {
  try {
    const result = await deleteUser(parseInt(req.params.id));
    res.status(200).json({ success: true, message: result.message });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAllUsersController,
  getProfile,
  updateProfile,
  createUserController,
  updateUserController,
  deleteUserController
};
const prisma = require('../config/db');
const bcrypt = require('bcrypt');

/**
 * Get all users with pagination, search, filter & sorting
 * @param {object} params - { page, limit, search, role, sortBy, order }
 */
const getAllUsers = async ({ page = 1, limit = 10, search = '', role = '', sortBy = 'createdAt', order = 'desc' }) => {
  const skip = (page - 1) * limit;

  // ✅ Construire la condition de recherche et filtre
  const where = {
    AND: [
      search
        ? {
            OR: [
              { nom: { contains: search, mode: 'insensitive' } },
              { prenom: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
              { telephone: { contains: search, mode: 'insensitive' } }
            ]
          }
        : {},
      role ? { role } : {}
    ]
  };

  // ✅ Définir le champ de tri
  const validSortFields = ['nom', 'prenom', 'email', 'role', 'createdAt', 'updatedAt'];
  const sortField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
  const sortOrder = order.toLowerCase() === 'asc' ? 'asc' : 'desc';

  // ✅ Récupération avec Prisma
  const [users, total] = await Promise.all([
    prisma.utilisateur.findMany({
      where,
      skip,
      take: parseInt(limit),
      orderBy: { [sortField]: sortOrder },
      select: {
        id: true,
        nom: true,
        prenom: true,
        email: true,
        telephone: true,
        role: true,
        createdAt: true,
        updatedAt: true
      }
    }),
    prisma.utilisateur.count({ where })
  ]);

  return {
    users,
    total,
    page: parseInt(page),
    limit: parseInt(limit),
    totalPages: Math.ceil(total / limit)
  };
};

/**
 * Get user by ID
 */
const getUserById = async (userId) => {
  const user = await prisma.utilisateur.findUnique({
    where: { id: userId },
    select: {
      id: true,
      nom: true,
      prenom: true,
      email: true,
      telephone: true,
      role: true,
      createdAt: true,
      updatedAt: true
    }
  });

  if (!user) throw new Error('User not found');
  return user;
};

/**
 * Create new user (admin only)
 */
const createUser = async (userData) => {
  console.log("Création d'un utilisateur avec les données:", userData);
  const { nom, prenom, email, telephone, role, motDePasse } = userData;
  if (!nom || !prenom || !email || !telephone || !role || !motDePasse) {
    throw new Error("Tous les champs sont requis.");
  }
  // Vérifie unicité email
  const exists = await prisma.utilisateur.findUnique({ where: { email } });
  if (exists) throw new Error("Cet email existe déjà.");
  // Hash du mot de passe
  const hashed = await bcrypt.hash(motDePasse, 10);
  const newUser = await prisma.utilisateur.create({
    data: {
      nom,
      prenom,
      email,
      telephone,
      role: role.toLowerCase(),
      motDePasse: hashed,
    },
    select: {
      id: true,
      nom: true,
      prenom: true,
      email: true,
      telephone: true,
      role: true,
      createdAt: true,
      updatedAt: true
    }
  });
  return newUser;
};

/**
 * Update user profile (self or admin)
 */
const updateUserProfile = async (userId, updateData) => {
  // Si motDePasse fourni, le hasher
  if (updateData.motDePasse) {
    updateData.motDePasse = await bcrypt.hash(updateData.motDePasse, 10);
  } else {
    delete updateData.motDePasse;
  }
  // Si rôle fourni, le forcer en minuscule
  if (updateData.role) {
    updateData.role = updateData.role.toLowerCase();
  }
  const updatedUser = await prisma.utilisateur.update({
    where: { id: userId },
    data: updateData,
    select: {
      id: true,
      nom: true,
      prenom: true,
      email: true,
      telephone: true,
      role: true,
      createdAt: true,
      updatedAt: true
    }
  });
  return updatedUser;
};

/**
 * Delete user (admin only)
 */
const deleteUser = async (userId) => {
  await prisma.utilisateur.delete({
    where: { id: userId }
  });
  return { message: 'User deleted successfully' };
};

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUserProfile,
  deleteUser
};

const prisma = require('../config/db');
const { hashPassword, comparePasswords, generateToken } = require('../utils/auth.utils');

/**
 * Enregistre un nouvel utilisateur
 * @param {object} userData - Données d'inscription
 * @returns {object} - Données utilisateur et token
 */
const registerUser = async (userData) => {
  const { nom, prenom, email, telephone, motDePasse, role } = userData;

  // Vérifie si l'utilisateur existe déjà
  const existingUser = await prisma.utilisateur.findUnique({
    where: { email }
  });

  if (existingUser) {
    throw new Error('User with this email already exists');
  }

  // Hash du mot de passe
  const hashedPassword = await hashPassword(motDePasse);

  // Création de l'utilisateur
  const user = await prisma.utilisateur.create({
    data: {
      nom,
      prenom,
      email,
      telephone,
      motDePasse: hashedPassword,
      role
    },
    // Attention : createdAt et updatedAt doivent exister dans le modèle Prisma !
    select: {
      id: true,
      nom: true,
      prenom: true,
      email: true,
      telephone: true,
      role: true
      // createdAt: true,
      // updatedAt: true
    }
  });

  // Génère le token JWT
  const token = generateToken({ id: user.id, email: user.email, role: user.role });

  return {
    user,
    token
  };
};

/**
 * Connecte un utilisateur
 * @param {string} email - Email utilisateur
 * @param {string} motDePasse - Mot de passe utilisateur
 * @returns {object} - Données utilisateur et token
 */
const loginUser = async (email, motDePasse) => {
  // Recherche l'utilisateur par email
  const user = await prisma.utilisateur.findUnique({
    where: { email }
  });

  if (!user) {
    throw new Error('Invalid credentials');
  }

  // Vérifie le mot de passe
  const isPasswordValid = await comparePasswords(motDePasse, user.motDePasse);
  if (!isPasswordValid) {
    throw new Error('Invalid credentials');
  }

  // Génère le token JWT
  const token = generateToken({ id: user.id, email: user.email, role: user.role });

  // Retourne les données utilisateur sans le mot de passe
  const userData = {
    id: user.id,
    nom: user.nom,
    prenom: user.prenom,
    email: user.email,
    telephone: user.telephone,
    role: user.role.toLowerCase() // <-- rôle en minuscule
  };

  return {
    user: userData,
    token
  };
};

module.exports = {
  registerUser,
  loginUser
};
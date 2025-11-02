// services/reaction.service.js
// -------------------------------------------------------------
// Service de gestion des réactions (like/love/dislike, etc.)
// - Toggle: si la même réaction existe -> supprime (toggle off)
// - Changement de type: si une réaction existe mais d’un type
//   différent -> met à jour le type
// - Compteurs par publication (groupBy)
// - Listes par publication / par utilisateur
//
// IMPORTANT : côté controller, passe l'id utilisateur depuis le token :
//   createReaction({ type, publicationId, utilisateurIdFromToken: req.user.id })
//
// Prérequis Prisma :
// model Reaction {
//   id            Int           @id @default(autoincrement())
//   type          String
//   utilisateurId Int
//   publicationId Int
//   utilisateur   Utilisateur   @relation(fields: [utilisateurId], references: [id])
//   publication   Publication   @relation(fields: [publicationId], references: [id])
//   @@unique([utilisateurId, publicationId], name: "utilisateurId_publicationId")
// }
// -------------------------------------------------------------

const prisma = require('../config/db');

/**
 * Création/Toggle d'une réaction.
 * - Vérifie l’existence de l’utilisateur et de la publication.
 * - S'il existe déjà une réaction pour (utilisateurId, publicationId):
 *    - même type  -> supprime (toggle off) et retourne { toggledOff: true }
 *    - autre type -> met à jour et retourne la réaction mise à jour
 * - Sinon crée une nouvelle réaction et la retourne.
 */
const createReaction = async ({ type, publicationId, utilisateurIdFromToken }) => {
  const t = String(type || '').toLowerCase().trim();
  if (!t) {
    const err = new Error('Reaction type is required');
    err.status = 400;
    throw err;
  }

  // 1) Sécurité/existence
  const [user, publication] = await Promise.all([
    prisma.utilisateur.findUnique({ where: { id: utilisateurIdFromToken } }),
    prisma.publication.findUnique({ where: { id: publicationId } })
  ]);
  if (!user) {
    const err = new Error('User not found');
    err.status = 400;
    throw err;
  }
  if (!publication) {
    const err = new Error('Publication not found');
    err.status = 400;
    throw err;
  }

  // 2) Toggle / Update
  const existing = await prisma.reaction.findUnique({
    where: { utilisateurId_publicationId: { utilisateurId: utilisateurIdFromToken, publicationId } }
  });

  if (existing) {
    // Même type -> toggle off
    if (existing.type === t) {
      await prisma.reaction.delete({ where: { id: existing.id } });
      return { toggledOff: true, id: existing.id };
    }
    // Autre type -> update
    const updated = await prisma.reaction.update({
      where: { id: existing.id },
      data: { type: t },
      include: defaultInclude()
    });
    return updated;
  }

  // 3) Création
  const created = await prisma.reaction.create({
    data: { type: t, utilisateurId: utilisateurIdFromToken, publicationId },
    include: defaultInclude()
  });
  return created;
};

/**
 * Supprime explicitement la réaction d’un utilisateur sur une publication.
 * Utile si tu veux un bouton "Retirer ma réaction" au lieu du toggle.
 */
const removeReaction = async ({ publicationId, utilisateurIdFromToken }) => {
  const existing = await prisma.reaction.findUnique({
    where: { utilisateurId_publicationId: { utilisateurId: utilisateurIdFromToken, publicationId } }
  });
  if (!existing) {
    const err = new Error('Reaction not found');
    err.status = 404;
    throw err;
  }
  await prisma.reaction.delete({ where: { id: existing.id } });
  return { id: existing.id };
};

/**
 * Retourne la réaction (si elle existe) d’un utilisateur sur une publication.
 */
const getMyReactionOnPublication = async ({ publicationId, utilisateurIdFromToken }) => {
  return prisma.reaction.findUnique({
    where: { utilisateurId_publicationId: { utilisateurId: utilisateurIdFromToken, publicationId } },
    include: defaultInclude()
  });
};

/**
 * Liste paginée des réactions d’une publication (avec infos utilisateur).
 * @param {number} publicationId
 * @param {object} opts { page=1, pageSize=20, type } — type optionnel pour filtrer (ex: 'like')
 */
const getReactionsByPublication = async (publicationId, opts = {}) => {
  const page = Math.max(1, Number(opts.page || 1));
  const pageSize = Math.min(100, Math.max(1, Number(opts.pageSize || 20)));
  const skip = (page - 1) * pageSize;

  const where = { publicationId };
  if (opts.type) where.type = String(opts.type).toLowerCase();

  const [total, rows] = await Promise.all([
    prisma.reaction.count({ where }),
    prisma.reaction.findMany({
      where,
      include: defaultInclude(),
      orderBy: { id: 'desc' },
      skip,
      take: pageSize
    })
  ]);

  return {
    total,
    page,
    pageSize,
    data: rows
  };
};

/**
 * Liste paginée des réactions d’un utilisateur (toutes publications).
 * @param {number} utilisateurId
 * @param {object} opts { page=1, pageSize=20, type }
 */
const getReactionsByUser = async (utilisateurId, opts = {}) => {
  const page = Math.max(1, Number(opts.page || 1));
  const pageSize = Math.min(100, Math.max(1, Number(opts.pageSize || 20)));
  const skip = (page - 1) * pageSize;

  const where = { utilisateurId };
  if (opts.type) where.type = String(opts.type).toLowerCase();

  const [total, rows] = await Promise.all([
    prisma.reaction.count({ where }),
    prisma.reaction.findMany({
      where,
      include: defaultInclude(),
      orderBy: { id: 'desc' },
      skip,
      take: pageSize
    })
  ]);

  return {
    total,
    page,
    pageSize,
    data: rows
  };
};

/**
 * Compteurs par type pour une publication :
 *  {
 *    like: 10,
 *    love: 3,
 *    dislike: 1,
 *    total: 14
 *  }
 */
const getReactionCountsForPublication = async (publicationId) => {
  const grouped = await prisma.reaction.groupBy({
    by: ['type'],
    where: { publicationId },
    _count: { _all: true }
  });

  const counts = grouped.reduce((acc, g) => {
    acc[g.type] = g._count._all;
    return acc;
  }, {});

  const total = grouped.reduce((n, g) => n + g._count._all, 0);
  return { ...counts, total };
};

/**
 * Helper : projection par défaut pour inclure les infos utiles.
 */
function defaultInclude() {
  return {
    utilisateur: { select: { id: true, nom: true, prenom: true, email: true, telephone: true } },
    publication: { select: { id: true, description: true, utilisateurId: true } }
  };
}

module.exports = {
  createReaction,
  removeReaction,
  getMyReactionOnPublication,
  getReactionsByPublication,
  getReactionsByUser,
  getReactionCountsForPublication
};

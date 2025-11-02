const prisma = require('../config/db');

/**
 * Crée un commentaire ou une réponse.
 * IMPORTANT: on utilise l'id utilisateur du token (sécurité), pas celui envoyé par le client.
 */
const createCommentaire = async ({ description, publicationId, parentId, utilisateurIdFromToken }) => {
  // 1) Pub existe ?
  const publication = await prisma.publication.findUnique({ where: { id: publicationId } });
  if (!publication) throw new Error('Publication not found');

  // 2) Parent valide (si fourni) et appartient à la même publication
  let parent = null;
  if (parentId) {
    parent = await prisma.commentaire.findUnique({ where: { id: parentId } });
    if (!parent) throw new Error('Parent comment not found');
    if (parent.publicationId !== publicationId) throw new Error('Parent comment belongs to a different publication');
  }

  // 3) Création
  return prisma.commentaire.create({
    data: {
      description,
      publicationId,
      utilisateurId: utilisateurIdFromToken,
      parentId: parentId || null
    },
    include: {
      utilisateur: { select: { id: true, nom: true, prenom: true, email: true, telephone: true } },
      publication: { select: { id: true, description: true } },
      replies: true
    }
  });
};

const getAllCommentaires = async () => {
  return prisma.commentaire.findMany({
    include: {
      utilisateur: { select: { id: true, nom: true, prenom: true, email: true, telephone: true } },
      publication: { select: { id: true, description: true } },
      replies: true
    },
    orderBy: { id: 'desc' }
  });
};

/**
 * Retourne les commentaires d’une publication sous forme d’arbre (replies récursives).
 */
const getCommentairesByPublication = async (publicationId) => {
  const rows = await prisma.commentaire.findMany({
    where: { publicationId },
    include: {
      utilisateur: { select: { id: true, nom: true, prenom: true } },
    },
    orderBy: { createdAt: 'asc' }
  });

  // Construction de l’arbre côté service (O(n))
  const byId = new Map();
  rows.forEach(c => byId.set(c.id, { ...c, replies: [] }));
  const roots = [];

  rows.forEach(c => {
    if (c.parentId) {
      const parent = byId.get(c.parentId);
      if (parent) parent.replies.push(byId.get(c.id));
    } else {
      roots.push(byId.get(c.id));
    }
  });

  return roots;
};

const getCommentaireById = async (id) => {
  const c = await prisma.commentaire.findUnique({
    where: { id },
    include: {
      utilisateur: { select: { id: true, nom: true, prenom: true, email: true, telephone: true } },
      publication: { select: { id: true, description: true } },
      replies: true
    }
  });
  if (!c) throw new Error('Commentaire not found');
  return c;
};

const updateCommentaire = async (id, updateData, utilisateurIdFromToken, isAdmin = false) => {
  const c = await prisma.commentaire.findUnique({ where: { id } });
  if (!c) throw new Error('Commentaire not found');

  if (!isAdmin && c.utilisateurId !== utilisateurIdFromToken) {
    const err = new Error('Forbidden');
    err.status = 403;
    throw err;
  }

  return prisma.commentaire.update({
    where: { id },
    data: { description: updateData.description },
    include: {
      utilisateur: { select: { id: true, nom: true, prenom: true, email: true, telephone: true } },
      publication: { select: { id: true, description: true } }
    }
  });
};

const deleteCommentaire = async (id, utilisateurIdFromToken, isAdmin = false) => {
  const c = await prisma.commentaire.findUnique({ where: { id } });
  if (!c) throw new Error('Commentaire not found');

  if (!isAdmin && c.utilisateurId !== utilisateurIdFromToken) {
    const err = new Error('Forbidden');
    err.status = 403;
    throw err;
  }

  // On supprime aussi récursivement les réponses
  await prisma.commentaire.deleteMany({
    where: { OR: [{ id }, { parentId: id }] }
  });

  return { id };
};

module.exports = {
  createCommentaire,
  getAllCommentaires,
  getCommentairesByPublication,
  getCommentaireById,
  updateCommentaire,
  deleteCommentaire
};

const prisma = require('../config/db');

const createSignalement = async ({ raison, publicationId, utilisateurIdFromToken }) => {
  const user = await prisma.utilisateur.findUnique({ where: { id: utilisateurIdFromToken } });
  if (!user) throw new Error('User not found');

  const publication = await prisma.publication.findUnique({ where: { id: publicationId } });
  if (!publication) throw new Error('Publication not found');

  // grâce à @@unique sur (utilisateurId, publicationId) le doublon lèvera déjà une erreur unique
  try {
    return await prisma.signalement.create({
      data: {
        raison,
        publicationId,
        utilisateurId: utilisateurIdFromToken
      },
      include: {
        utilisateur: { select: { id: true, nom: true, prenom: true, email: true, telephone: true } },
        publication: {
          include: {
            utilisateur: { select: { id: true, nom: true, prenom: true } }
          }
        }
      }
    });
  } catch (e) {
    // code P2002 (unique constraint) -> déjà signalé
    if (e.code === 'P2002') {
      const err = new Error('You have already reported this publication');
      err.status = 400;
      throw err;
    }
    throw e;
  }
};

const getAllSignalements = async () => {
  return prisma.signalement.findMany({
    include: {
      utilisateur: { select: { id: true, nom: true, prenom: true, email: true, telephone: true } },
      publication: {
        include: {
          utilisateur: { select: { id: true, nom: true, prenom: true } },
          commentaires: {
            include: { utilisateur: { select: { id: true, nom: true, prenom: true } } }
          }
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });
};

const getSignalementById = async (id) => {
  const s = await prisma.signalement.findUnique({
    where: { id },
    include: {
      utilisateur: { select: { id: true, nom: true, prenom: true, email: true, telephone: true } },
      publication: {
        include: { utilisateur: { select: { id: true, nom: true, prenom: true } } }
      }
    }
  });
  if (!s) throw new Error('Report not found');
  return s;
};

const deleteSignalement = async (id) => {
  const s = await prisma.signalement.findUnique({ where: { id } });
  if (!s) throw new Error('Report not found');
  await prisma.signalement.delete({ where: { id } });
  return { id };
};

module.exports = {
  createSignalement,
  getAllSignalements,
  getSignalementById,
  deleteSignalement
};

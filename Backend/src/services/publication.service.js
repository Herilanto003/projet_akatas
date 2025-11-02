const prisma = require('../config/db');

/**
 * Create a new publication
 * @param {object} publicationData - Publication data
 * @returns {object} - Created publication
 */
const createPublication = async (publicationData) => {
  const { description, images, utilisateurId } = publicationData;
  
  // Check if user exists
  const user = await prisma.utilisateur.findUnique({
    where: { id: utilisateurId }
  });
  
  if (!user) {
    throw new Error('User not found');
  }
  
  // Create publication
  const publication = await prisma.publication.create({
    data: {
      description,
      images,
      utilisateurId
    },
    include: {
      utilisateur: {
        select: {
          id: true,
          nom: true,
          prenom: true,
          email: true,
          telephone: true
        }
      },
      commentaires: {
        include: {
          utilisateur: {
            select: {
              id: true,
              nom: true,
              prenom: true
            }
          }
        }
      },
      reactions: {
        include: {
          utilisateur: {
            select: {
              id: true,
              nom: true,
              prenom: true
            }
          }
        }
      }
    }
  });
  
  return publication;
};

/**
 * Get all publications
 * @returns {array} - Array of publications
 */
const getAllPublications = async () => {
  const publications = await prisma.publication.findMany({
    include: {
      utilisateur: {
        select: {
          id: true,
          nom: true,
          prenom: true,
          email: true,
          telephone: true
        }
      },
      commentaires: {
        include: {
          utilisateur: {
            select: {
              id: true,
              nom: true,
              prenom: true
            }
          }
        }
      },
      reactions: {
        include: {
          utilisateur: {
            select: {
              id: true,
              nom: true,
              prenom: true
            }
          }
        }
      }
    },
    orderBy: {
      id: 'desc'
    }
  });
  
  return publications;
};

/**
 * Get publication by ID
 * @param {number} id - Publication ID
 * @returns {object} - Publication data
 */
const getPublicationById = async (id) => {
  const publication = await prisma.publication.findUnique({
    where: { id },
    include: {
      utilisateur: {
        select: {
          id: true,
          nom: true,
          prenom: true,
          email: true,
          telephone: true
        }
      },
      commentaires: {
        include: {
          utilisateur: {
            select: {
              id: true,
              nom: true,
              prenom: true
            }
          }
        }
      },
      reactions: {
        include: {
          utilisateur: {
            select: {
              id: true,
              nom: true,
              prenom: true
            }
          }
        }
      }
    }
  });
  
  if (!publication) {
    throw new Error('Publication not found');
  }
  
  return publication;
};

/**
 * Update publication
 * @param {number} id - Publication ID
 * @param {object} updateData - Data to update
 * @returns {object} - Updated publication
 */
const updatePublication = async (id, updateData) => {
  const publication = await prisma.publication.findUnique({
    where: { id }
  });
  
  if (!publication) {
    throw new Error('Publication not found');
  }
  
  // Update publication
  const updatedPublication = await prisma.publication.update({
    where: { id },
    data: updateData,
    include: {
      utilisateur: {
        select: {
          id: true,
          nom: true,
          prenom: true,
          email: true,
          telephone: true
        }
      }
    }
  });
  
  return updatedPublication;
};

/**
 * Delete publication
 * @param {number} id - Publication ID
 * @returns {object} - Deletion result
 */
const deletePublication = async (id) => {
  const publication = await prisma.publication.findUnique({
    where: { id }
  });
  
  if (!publication) {
    throw new Error('Publication not found');
  }
  
  // Delete publication
  const deletedPublication = await prisma.publication.delete({
    where: { id }
  });
  
  return deletedPublication;
};

/**
 * Like a publication
 * @param {number} publicationId - Publication ID
 * @param {number} userId - User ID
 * @returns {object} - Reaction data
 */
const likePublication = async (publicationId, userId) => {
  // Check if user already reacted
  const existingReaction = await prisma.reaction.findUnique({
    where: {
      utilisateurId_publicationId: {
        utilisateurId: userId,
        publicationId: publicationId
      }
    }
  });
  
  if (existingReaction) {
    // Update existing reaction
    return await prisma.reaction.update({
      where: {
        id: existingReaction.id
      },
      data: {
        type: 'like'
      },
      include: {
        utilisateur: {
          select: {
            id: true,
            nom: true,
            prenom: true
          }
        }
      }
    });
  }
  
  // Create new reaction
  return await prisma.reaction.create({
    data: {
      type: 'like',
      utilisateurId: userId,
      publicationId: publicationId
    },
    include: {
      utilisateur: {
        select: {
          id: true,
          nom: true,
          prenom: true
        }
      }
    }
  });
};

/**
 * Unlike a publication
 * @param {number} publicationId - Publication ID
 * @param {number} userId - User ID
 * @returns {object} - Deletion result
 */
const unlikePublication = async (publicationId, userId) => {
  const reaction = await prisma.reaction.findUnique({
    where: {
      utilisateurId_publicationId: {
        utilisateurId: userId,
        publicationId: publicationId
      }
    }
  });
  
  if (!reaction) {
    throw new Error('Reaction not found');
  }
  
  return await prisma.reaction.delete({
    where: {
      id: reaction.id
    }
  });
};

/**
 * Get comments by publication
 * @param {number} publicationId - Publication ID
 * @returns {array} - Array of comments
 */
const getCommentsByPublication = async (publicationId) => {
  return await prisma.commentaire.findMany({
    where: {
      publicationId: publicationId
    },
    include: {
      utilisateur: {
        select: {
          id: true,
          nom: true,
          prenom: true
        }
      }
    },
    orderBy: {
      id: 'desc'
    }
  });
};

module.exports = {
  createPublication,
  getAllPublications,
  getPublicationById,
  updatePublication,
  deletePublication,
  likePublication,
  unlikePublication,
  getCommentsByPublication
};
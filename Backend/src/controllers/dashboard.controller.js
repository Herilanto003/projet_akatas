const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Statistiques pour l'admin
const getAdminStats = async (req, res) => {
  try {
    // Statistiques générales
    const totalUsers = await prisma.utilisateur.count();
    const totalPatients = await prisma.patient.count();
    const totalPracticiens = await prisma.practicien.count();
    const totalRendezVous = await prisma.rendezVous.count();
    const totalCommandes = await prisma.commande.count();
    const totalProduits = await prisma.produit.count();
    const totalPublications = await prisma.publication.count();

    // Revenus
    const revenusData = await prisma.caisse.aggregate({
      _sum: {
        montant: true
      }
    });
    const totalRevenus = revenusData._sum.montant || 0;

    // Rendez-vous par statut
    const rdvParStatut = await prisma.rendezVous.groupBy({
      by: ['statut'],
      _count: {
        id: true
      }
    });

    // Commandes par statut
    const commandesParStatut = await prisma.commande.groupBy({
      by: ['statut'],
      _count: {
        id: true
      }
    });

    // Utilisateurs par rôle
    const utilisateursParRole = await prisma.utilisateur.groupBy({
      by: ['role'],
      _count: {
        id: true
      }
    });

    // Rendez-vous des 7 derniers jours
    const septJoursAgo = new Date();
    septJoursAgo.setDate(septJoursAgo.getDate() - 7);
    
    const rdvRecents = await prisma.rendezVous.findMany({
      where: {
        createdAt: {
          gte: septJoursAgo
        }
      },
      select: {
        createdAt: true,
        statut: true
      }
    });

    // Commandes des 7 derniers jours
    const commandesRecentes = await prisma.commande.findMany({
      where: {
        createdAt: {
          gte: septJoursAgo
        }
      },
      select: {
        createdAt: true,
        statut: true,
        totalTTC: true
      }
    });

    // Top 5 produits les plus vendus
    const topProduits = await prisma.commandeItem.groupBy({
      by: ['produitId'],
      _sum: {
        quantite: true
      },
      _count: {
        id: true
      },
      orderBy: {
        _sum: {
          quantite: 'desc'
        }
      },
      take: 5
    });

    // Récupérer les détails des produits
    const topProduitsAvecDetails = await Promise.all(
      topProduits.map(async (item) => {
        const produit = await prisma.produit.findUnique({
          where: { id: item.produitId },
          select: { nomProduit: true, prix: true }
        });
        return {
          ...item,
          produit: produit
        };
      })
    );

    res.status(200).json({
      success: true,
      data: {
        general: {
          totalUsers,
          totalPatients,
          totalPracticiens,
          totalRendezVous,
          totalCommandes,
          totalProduits,
          totalPublications,
          totalRevenus: Number(totalRevenus)
        },
        rdvParStatut: rdvParStatut.map(item => ({
          statut: item.statut,
          count: item._count.id
        })),
        commandesParStatut: commandesParStatut.map(item => ({
          statut: item.statut,
          count: item._count.id
        })),
        utilisateursParRole: utilisateursParRole.map(item => ({
          role: item.role,
          count: item._count.id
        })),
        rdvRecents,
        commandesRecentes,
        topProduits: topProduitsAvecDetails
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques admin:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
};

// Statistiques pour le patient
const getPatientStats = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Récupérer le patient
    const patient = await prisma.patient.findUnique({
      where: { utilisateurId: userId },
      include: { utilisateur: true }
    });

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient non trouvé'
      });
    }

    // Rendez-vous du patient
    const totalRendezVous = await prisma.rendezVous.count({
      where: { patientId: patient.id }
    });

    const rdvParStatut = await prisma.rendezVous.groupBy({
      by: ['statut'],
      where: { patientId: patient.id },
      _count: { id: true }
    });

    // Commandes du patient
    const totalCommandes = await prisma.commande.count({
      where: { utilisateurId: userId }
    });

    const commandesParStatut = await prisma.commande.groupBy({
      by: ['statut'],
      where: { utilisateurId: userId },
      _count: { id: true }
    });

    // Montant total des commandes
    const montantTotal = await prisma.commande.aggregate({
      where: { utilisateurId: userId },
      _sum: { totalTTC: true }
    });

    // Messages non lus
    const messagesNonLus = await prisma.message.count({
      where: {
        patientId: patient.id,
        status: 'SENT'
      }
    });

    // Prochain rendez-vous
    const prochainRdv = await prisma.rendezVous.findFirst({
      where: {
        patientId: patient.id,
        dateheure: {
          gte: new Date()
        }
      },
      orderBy: { dateheure: 'asc' },
      include: {
        practicien: {
          include: { utilisateur: true }
        }
      }
    });

    // Rendez-vous récents (7 derniers jours)
    const septJoursAgo = new Date();
    septJoursAgo.setDate(septJoursAgo.getDate() - 7);
    
    const rdvRecents = await prisma.rendezVous.findMany({
      where: {
        patientId: patient.id,
        createdAt: {
          gte: septJoursAgo
        }
      },
      include: {
        practicien: {
          include: { utilisateur: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.status(200).json({
      success: true,
      data: {
        patient: {
          nom: patient.utilisateur.nom,
          prenom: patient.utilisateur.prenom,
          email: patient.utilisateur.email
        },
        general: {
          totalRendezVous,
          totalCommandes,
          montantTotal: Number(montantTotal._sum.totalTTC || 0),
          messagesNonLus
        },
        rdvParStatut: rdvParStatut.map(item => ({
          statut: item.statut,
          count: item._count.id
        })),
        commandesParStatut: commandesParStatut.map(item => ({
          statut: item.statut,
          count: item._count.id
        })),
        prochainRdv,
        rdvRecents
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques patient:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
};

// Statistiques pour le praticien
const getPracticienStats = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Récupérer le praticien
    const practicien = await prisma.practicien.findUnique({
      where: { utilisateurId: userId },
      include: { utilisateur: true }
    });

    if (!practicien) {
      return res.status(404).json({
        success: false,
        message: 'Praticien non trouvé'
      });
    }

    // Rendez-vous du praticien
    const totalRendezVous = await prisma.rendezVous.count({
      where: { practicienId: practicien.id }
    });

    const rdvParStatut = await prisma.rendezVous.groupBy({
      by: ['statut'],
      where: { practicienId: practicien.id },
      _count: { id: true }
    });

    // Patients uniques
    const patientsUniques = await prisma.rendezVous.findMany({
      where: { practicienId: practicien.id },
      select: { patientId: true },
      distinct: ['patientId']
    });

    // Messages non lus
    const messagesNonLus = await prisma.message.count({
      where: {
        practicienId: practicien.id,
        status: 'SENT'
      }
    });

    // File d'attente
    const fileAttente = await prisma.fileAttente.count({
      where: {
        practicienId: practicien.id,
        statut: 'EN_ATTENTE'
      }
    });

    // Rendez-vous d'aujourd'hui
    const aujourdhui = new Date();
    const debutJour = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth(), aujourdhui.getDate());
    const finJour = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth(), aujourdhui.getDate() + 1);

    const rdvAujourdhui = await prisma.rendezVous.findMany({
      where: {
        practicienId: practicien.id,
        dateheure: {
          gte: debutJour,
          lt: finJour
        }
      },
      include: {
        patient: {
          include: { utilisateur: true }
        }
      },
      orderBy: { dateheure: 'asc' }
    });

    // Rendez-vous des 7 derniers jours
    const septJoursAgo = new Date();
    septJoursAgo.setDate(septJoursAgo.getDate() - 7);
    
    const rdvRecents = await prisma.rendezVous.findMany({
      where: {
        practicienId: practicien.id,
        createdAt: {
          gte: septJoursAgo
        }
      },
      include: {
        patient: {
          include: { utilisateur: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Statistiques par jour de la semaine
    const rdvParJour = await prisma.rendezVous.findMany({
      where: {
        practicienId: practicien.id,
        createdAt: {
          gte: septJoursAgo
        }
      },
      select: {
        createdAt: true
      }
    });

    // Grouper par jour de la semaine
    const rdvParJourSemaine = rdvParJour.reduce((acc, rdv) => {
      const jour = rdv.createdAt.getDay();
      acc[jour] = (acc[jour] || 0) + 1;
      return acc;
    }, {});

    res.status(200).json({
      success: true,
      data: {
        practicien: {
          nom: practicien.utilisateur.nom,
          prenom: practicien.utilisateur.prenom,
          specialite: practicien.specialite,
          email: practicien.utilisateur.email
        },
        general: {
          totalRendezVous,
          patientsUniques: patientsUniques.length,
          messagesNonLus,
          fileAttente
        },
        rdvParStatut: rdvParStatut.map(item => ({
          statut: item.statut,
          count: item._count.id
        })),
        rdvAujourdhui,
        rdvRecents,
        rdvParJourSemaine
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques praticien:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    });
  }
};

module.exports = {
  getAdminStats,
  getPatientStats,
  getPracticienStats
};

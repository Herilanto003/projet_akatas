const prisma = require('../config/db');

// Helper: construit la threadKey
function buildThreadKey({ destType, patientId, practicienId, adminId }) {
  if (destType === 'PATIENT') {
    if (!patientId) throw new Error('patientId required for destType=PATIENT');
    return `p:${patientId}|r:${practicienId || 'na'}`;
  }
  if (destType === 'PRACTICIEN') {
    if (!practicienId) throw new Error('practicienId required for destType=PRACTICIEN');
    return `p:${patientId || 'na'}|r:${practicienId}`;
  }
  // ADMIN
  return adminId ? `admin:${adminId}` : 'admin:all';
}

/** Vérifs d’existence & cohérence */
async function assertParticipants({ destType, patientId, practicienId, adminId }) {
  if (destType === 'PATIENT') {
    const patient = await prisma.patient.findUnique({ where: { id: Number(patientId) } });
    if (!patient) throw new Error('Patient not found');
    if (practicienId) {
      const practicien = await prisma.practicien.findUnique({ where: { id: Number(practicienId) } });
      if (!practicien) throw new Error('Practicien not found');
    }
  } else if (destType === 'PRACTICIEN') {
    const practicien = await prisma.practicien.findUnique({ where: { id: Number(practicienId) } });
    if (!practicien) throw new Error('Practicien not found');
    if (patientId) {
      const patient = await prisma.patient.findUnique({ where: { id: Number(patientId) } });
      if (!patient) throw new Error('Patient not found');
    }
  } else if (destType === 'ADMIN') {
    if (adminId) {
      const admin = await prisma.utilisateur.findUnique({ where: { id: Number(adminId) } });
      if (!admin || String(admin.role).toLowerCase() !== 'admin') {
        throw new Error('Admin not found');
      }
    }
  }
}

/** Create */
async function createMessage({ senderId, contenu, destType, patientId, practicienId, adminId, clientMessageId }) {
  await assertParticipants({ destType, patientId, practicienId, adminId });
  const threadKey = buildThreadKey({ destType, patientId, practicienId, adminId });

  const msg = await prisma.message.create({
    data: {
      contenu: String(contenu || ''),
      senderId: Number(senderId),
      destType,
      patientId: patientId ? Number(patientId) : null,
      practicienId: practicienId ? Number(practicienId) : null,
      adminId: adminId ? Number(adminId) : null,
      threadKey,
      clientMessageId: clientMessageId || null,
      status: 'SENT'
    },
    include: {
      sender: { select: { id: true, nom: true, prenom: true, role: true } },
      patient: true,
      practicien: true,
      admin: true
    }
  });

  return injectSenderPhoto(msg);
}

/** Thread listing (cursor-based) */
async function listThread({ threadKey, cursor, take = 30 }) {
  const messages = await prisma.message.findMany({
    where: { threadKey, deletedAt: null },
    orderBy: { dateEnvoi: 'desc' },
    take: Number(take),
    ...(cursor ? { cursor: { id: Number(cursor) }, skip: 1 } : {}),
    include: {
      sender: { select: { id: true, nom: true, prenom: true, role: true } },
      patient: true,
      practicien: true,
      admin: true
    }
  });
  return messages.map(injectSenderPhoto);
}

/** Admin messages listing - récupère les messages généraux ET spécifiques */
async function listAdminMessages({ patientId, practicienId, cursor, take = 30 }) {
  const where = {
    destType: 'ADMIN',
    deletedAt: null,
    OR: [
      { adminId: null }, // Messages généraux à tous les admins
      { adminId: { not: null } } // Messages spécifiques à un admin
    ]
  };

  // Ajouter les filtres par patient/praticien si spécifiés
  if (patientId) {
    where.patientId = Number(patientId);
  }
  if (practicienId) {
    where.practicienId = Number(practicienId);
  }

  const messages = await prisma.message.findMany({
    where,
    orderBy: { dateEnvoi: 'desc' },
    take: Number(take),
    ...(cursor ? { cursor: { id: Number(cursor) }, skip: 1 } : {}),
    include: {
      sender: { select: { id: true, nom: true, prenom: true, role: true } },
      patient: true,
      practicien: true,
      admin: true
    }
  });
  return messages.map(injectSenderPhoto);
}

/** Get by id */
async function getMessageById(id) {
  const message = await prisma.message.findUnique({
    where: { id: Number(id) },
    include: {
      sender: { select: { id: true, nom: true, prenom: true, role: true } },
      patient: { include: { utilisateur: true } },
      practicien: { include: { utilisateur: true } },
      admin: true
    }
  });
  if (!message || message.deletedAt) throw new Error('Message not found');
  return message;
}

/** Update contenu (seulement par l’expéditeur, si pas lu) */
async function updateMessage({ id, userId, contenu }) {
  const msg = await prisma.message.findUnique({ where: { id: Number(id) } });
  if (!msg || msg.deletedAt) throw new Error('Message not found');
  if (msg.senderId !== Number(userId)) throw new Error('Forbidden');
  if (msg.status === 'READ') throw new Error('Already read');

  return prisma.message.update({
    where: { id: msg.id },
    data: { contenu: String(contenu || msg.contenu) },
    include: {
      sender: { select: { id: true, nom: true, prenom: true, role: true } },
      patient: { include: { utilisateur: true } },
      practicien: { include: { utilisateur: true } },
      admin: true
    }
  });
}

/** Soft delete (sender ou admin) */
async function deleteMessage(id, user) {
  const msg = await prisma.message.findUnique({ where: { id: Number(id) } });
  if (!msg || msg.deletedAt) throw new Error('Message not found');

  const isAdmin = String(user.role).toLowerCase() === 'admin';
  if (!isAdmin && msg.senderId !== Number(user.id)) throw new Error('Forbidden');

  return prisma.message.update({
    where: { id: msg.id },
    data: { deletedAt: new Date() }
  });
}

/** Mark delivered/read */
async function markDelivered(id) {
  const msg = await prisma.message.findUnique({ where: { id: Number(id) } });
  if (!msg || msg.deletedAt) throw new Error('Message not found');
  if (msg.status === 'SENT') {
    return prisma.message.update({ where: { id: msg.id }, data: { status: 'DELIVERED' } });
  }
  return msg;
}

async function markRead(id, readerId) {
  const msg = await prisma.message.findUnique({ where: { id: Number(id) } });
  if (!msg || msg.deletedAt) throw new Error('Message not found');
  // Pas de contrôle strict d’appartenance ici (à faire côté controller selon rôles)
  if (msg.status !== 'READ') {
    return prisma.message.update({
      where: { id: msg.id },
      data: { status: 'READ', readAt: new Date() }
    });
  }
  return msg;
}

function injectSenderPhoto(msg) {
  let photo = null;
  const role = String(msg?.sender?.role || '').toUpperCase();
  if (role === 'PRACTICIEN' && msg.practicien) {
    photo = msg.practicien.photo;
  } else if (role === 'PATIENT' && msg.patient) {
    photo = msg.patient.photo;
  }
  return {
    ...msg,
    sender: {
      ...msg.sender,
      photo
    }
  };
}

module.exports = {
  createMessage,
  listThread,
  listAdminMessages,
  getMessageById,
  updateMessage,
  deleteMessage,
  markDelivered,
  markRead,
  buildThreadKey,
  injectSenderPhoto
};


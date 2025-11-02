// src/controllers/message.controller.js
const { validationResult } = require('express-validator');
const {
  createMessage,
  listThread,
  listAdminMessages,
  getMessageById,
  updateMessage: svcUpdate,
  deleteMessage: svcDelete,
  markDelivered,
  markRead,
  buildThreadKey
} = require('../services/message.service');

// Récupère l'instance Socket.IO à la demande (évite les problèmes d'ordre de chargement)
function resolveIO() {
  try {
    const { getIO } = require('../socket');
    return getIO();
  } catch (_) {
    return global._io || null;
  }
}

/** Utils d'émission vers les rooms adéquates */
function emitMessageEvents(message) {
  const io = resolveIO();
  if (!io) {
    if (process.env.NODE_ENV !== 'production') console.warn('Socket.IO instance non disponible');
    return;
  }

  // PRIORITÉ 1: Émission vers la room du thread (contient tous les participants)
  if (message.threadKey) io.to(`thread:${message.threadKey}`).emit('message:new', message);

  // PRIORITÉ 2: Émission vers les rooms utilisateur individuelles (fallback)
  const senderId = message.senderId;
  
  // Écho pour l'expéditeur
  io.to(`user:${senderId}`).emit('message:new', message);

  // Destinataires selon destType
  if (message.destType === 'PATIENT' && message.patient?.utilisateurId) io.to(`user:${message.patient.utilisateurId}`).emit('message:new', message);
  if (message.destType === 'PRACTICIEN' && message.practicien?.utilisateurId) io.to(`user:${message.practicien.utilisateurId}`).emit('message:new', message);
  if (message.destType === 'ADMIN') io.to('admins').emit('message:new', message);

  // Log des rooms actives pour debugging
  // logs détaillés supprimés en prod
}

/** POST /api/messages
 * Crée un message (patient↔praticien ou vers admin) */
const createMessageController = async (req, res) => {
  try {
    // validation express-validator (faite dans les routes)
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { contenu, destType, patientId, practicienId, adminId, clientMessageId } = req.body;
    const senderId = req.user.id;
    const role = String(req.user.role || '').toLowerCase();

    // Garde-fous simples par rôle
    if (destType === 'PATIENT' && !['practicien', 'admin'].includes(role)) {
      return res.status(403).json({ success: false, message: 'Only practicien/admin can message a patient' });
    }
    if (destType === 'PRACTICIEN' && !['patient', 'admin'].includes(role)) {
      return res.status(403).json({ success: false, message: 'Only patient/admin can message a practicien' });
    }
    if (destType === 'ADMIN' && !['patient', 'practicien'].includes(role)) {
      return res.status(403).json({ success: false, message: 'Only patient/practicien can message admin' });
    }

    const message = await createMessage({
      senderId,
      contenu,
      destType,
      patientId,
      practicienId,
      adminId,
      clientMessageId
    });

    emitMessageEvents(message);

    return res.status(201).json({
      success: true,
      message: 'Message created',
      data: message
    });
  } catch (error) {
    console.error('Create message error:', error);
    const msg = error?.message || 'Create failed';
    const code = /not found|required|invalid/i.test(msg) ? 400 : 500;
    return res.status(code).json({ success: false, message: msg });
  }
};

/** GET /api/messages/thread
 * Liste un fil via destType + ids (ou implicitement via threadKey construit) */
const getThreadController = async (req, res) => {
  try {
    const { destType, patientId, practicienId, adminId, cursor, take } = req.query;

    // Pour les messages ADMIN, si adminId n'est pas spécifié, récupérer les messages généraux ET spécifiques
    if (destType === 'ADMIN' && !adminId) {
      const data = await listAdminMessages({ 
        patientId: patientId ? Number(patientId) : undefined,
        practicienId: practicienId ? Number(practicienId) : undefined,
        cursor, 
        take 
      });
      return res.status(200).json({
        success: true,
        message: 'Admin messages retrieved',
        data
      });
    }

    const threadKey = buildThreadKey({
      destType,
      patientId: patientId ? Number(patientId) : undefined,
      practicienId: practicienId ? Number(practicienId) : undefined,
      adminId: adminId ? Number(adminId) : undefined
    });

    const data = await listThread({ threadKey, cursor, take });
    return res.status(200).json({
      success: true,
      message: 'Thread retrieved',
      data
    });
  } catch (error) {
    console.error('Get thread error:', error);
    return res.status(400).json({ success: false, message: error?.message || 'Bad request' });
  }
};

/** GET /api/messages/:id
 * Récupère un message par id */
const getMessageByIdController = async (req, res) => {
  try {
    const msg = await getMessageById(req.params.id);
    return res.status(200).json({ success: true, message: 'Message retrieved', data: msg });
  } catch (error) {
    const notFound = error?.message === 'Message not found';
    return res.status(notFound ? 404 : 400).json({ success: false, message: error?.message || 'Error' });
  }
};

/** PUT /api/messages/:id
 * Édite le contenu (seulement par l’expéditeur, si pas encore lu) */
const updateMessageController = async (req, res) => {
  try {
    const { contenu } = req.body;
    const updated = await svcUpdate({
      id: req.params.id,
      userId: req.user.id,
      contenu
    });

    // Pas d’événement spécial ici (tu peux émettre un 'message:updated' si besoin)
    return res.status(200).json({ success: true, message: 'Message updated', data: updated });
  } catch (error) {
    const known = ['Message not found', 'Forbidden', 'Already read'];
    const code = known.includes(error?.message) ? 400 : 500;
    return res.status(code).json({ success: false, message: error?.message || 'Update failed' });
  }
};

/** DELETE /api/messages/:id
 * Soft delete (sender ou admin) */
const deleteMessageController = async (req, res) => {
  try {
    const deleted = await svcDelete(req.params.id, req.user);
    // Éventuellement émettre un event: io.emit('message:deleted', { id: deleted.id });
    return res.status(200).json({ success: true, message: 'Message deleted', data: deleted });
  } catch (error) {
    const known = ['Message not found', 'Forbidden'];
    const code = known.includes(error?.message) ? 400 : 500;
    return res.status(code).json({ success: false, message: error?.message || 'Delete failed' });
  }
};

/** PATCH /api/messages/:id/delivered
 * Marque comme DELIVERED */
const markDeliveredController = async (req, res) => {
  try {
    const m = await markDelivered(req.params.id);

    const io = resolveIO();
    if (io) {
      // Notifie les autres clients
      io.emit('message:delivered', { messageId: m.id });
      if (m.threadKey) io.to(`thread:${m.threadKey}`).emit('message:delivered', { messageId: m.id });
    }

    return res.status(200).json({ success: true, message: 'Message delivered', data: m });
  } catch (error) {
    return res.status(400).json({ success: false, message: error?.message || 'Deliver failed' });
  }
};

/** PATCH /api/messages/:id/read
 * Marque comme READ */
const markReadController = async (req, res) => {
  try {
    const m = await markRead(req.params.id, req.user.id);

    const io = resolveIO();
    if (io) {
      io.emit('message:read', { messageId: m.id, readerId: req.user.id });
      if (m.threadKey) io.to(`thread:${m.threadKey}`).emit('message:read', { messageId: m.id, readerId: req.user.id });
    }

    return res.status(200).json({ success: true, message: 'Message read', data: m });
  } catch (error) {
    return res.status(400).json({ success: false, message: error?.message || 'Read failed' });
  }
};

module.exports = {
  createMessageController,
  getThreadController,
  getMessageByIdController,
  updateMessageController,
  deleteMessageController,
  markDeliveredController,
  markReadController
};

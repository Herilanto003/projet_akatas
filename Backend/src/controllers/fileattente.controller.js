const service = require('../services/fileattente.service');
const prisma = require('../config/db');

// Récupère l'instance Socket.IO à la demande (évite les problèmes d'ordre de chargement)
function resolveIO() {
  try {
    const { getIO } = require('../socket');
    return getIO();
  } catch (_) {
    return global._io || null;
  }
}

const ok = (res, data, message) => res.status(200).json({ success: true, data, message });
const created = (res, data, message) => res.status(201).json({ success: true, data, message });
const fail = (res, err, code) => {
  const status = code || err?.status || 500;
  const msg = typeof err === 'string' ? err : (err?.message || 'Erreur serveur');
  return res.status(status).json({ success: false, message: msg });
};

// POST /api/fileattente/enqueue
exports.enqueue = async (req, res) => {
  try {
    const data = await service.enqueue({
      requester: req.user,
      practicienId: req.body.practicienId,
      dateKeyStr: req.body.dateKey,        // "YYYY-MM-DD" ou undefined
      note: req.body.note,
      pourQuand: req.body.pourQuand,       // ISO optionnel
    });
    return created(res, data, 'Ajouté à la file d’attente');
  } catch (e) { return fail(res, e); }
};

// GET /api/fileattente/practicien/:practicienId?date=YYYY-MM-DD
exports.listByPracticien = async (req, res) => {
  try {
    const data = await service.listByPracticien({
      requester: req.user,
      practicienId: req.params.practicienId,
      dateKeyStr: req.query.date,
    });
    return ok(res, data);
  } catch (e) { return fail(res, e); }
};

// GET /api/fileattente/mine
exports.listMine = async (req, res) => {
  try {
    const data = await service.listMine({ requester: req.user });
    return ok(res, data);
  } catch (e) { return fail(res, e); }
};

// PATCH /api/fileattente/:id/notify
exports.notify = async (req, res) => {
  try {
    const data = await service.notify({ requester: req.user, id: req.params.id });

    // Try to notify the patient via socket.io so they receive a bell notification
    try {
      // Reload the entry with related patient/practicien utilisateur info
      const fa = await prisma.fileAttente.findUnique({
        where: { id: Number(data.id) },
        include: {
          patient: { include: { utilisateur: true } },
          practicien: { include: { utilisateur: true } },
        },
      });

      const io = resolveIO();
      if (io && fa && fa.patient && (fa.patient.utilisateurId || (fa.patient.utilisateur && fa.patient.utilisateur.id))) {
        const patientUserId = fa.patient.utilisateurId || (fa.patient.utilisateur && fa.patient.utilisateur.id);

        const practNom = fa.practicien?.utilisateur ? `${fa.practicien.utilisateur.prenom || ''} ${fa.practicien.utilisateur.nom || ''}`.trim() : 'Praticien';
        const msgText = req.body?.message || `${practNom} vous a notifié pour avancer la demande`;
        const payload = {
          id: `fa-${fa.id}-${Date.now()}`,
          message: msgText,
          contenu: msgText,
          createdAt: new Date().toISOString(),
          senderName: practNom,
          destType: 'PATIENT',
          fileAttenteId: fa.id,
        };

        io.to(`user:${patientUserId}`).emit('message:new', payload);
      }
    } catch (emitErr) {
      // don't fail the request if socket emission fails
      console.warn('Failed to emit notify socket event:', emitErr?.message || emitErr);
    }

    return ok(res, data, 'Patient notifié');
  } catch (e) { return fail(res, e); }
};

// POST /api/fileattente/:id/accept
exports.accept = async (req, res) => {
  try {
    const { dateheure, dureeMinutes } = req.body || {};
    const data = await service.acceptAndCreateRdv({
      requester: req.user,
      id: req.params.id,
      dateheure,
      dureeMinutes,
    });
    // If a rendezvous with a meetLink was created, try to notify the patient via socket
    try {
      const io = resolveIO();
      const rdv = data?.rdv;
      if (io && rdv && rdv.meetLink) {
        // Fetch patient user id if available
        const prisma = require('../config/db');
        const full = await prisma.rendezVous.findUnique({ where: { id: rdv.id }, include: { patient: { include: { utilisateur: true } } } });
        const patientUserId = full?.patient?.utilisateurId || (full?.patient?.utilisateur && full.patient.utilisateur.id);
        if (patientUserId) {
          const payload = {
            rendezvousId: rdv.id,
            meetLink: rdv.meetLink,
            message: 'Votre rendez-vous a été confirmé — cliquez pour rejoindre la visioconférence',
            createdAt: new Date().toISOString(),
          };
          io.to(`user:${patientUserId}`).emit('rendezvous:created', payload);
        }
      }
    } catch (emitErr) {
      console.warn('Failed to emit rendezvous created event:', emitErr?.message || emitErr);
    }
    return ok(res, data, 'Accepté et RDV créé');
  } catch (e) { return fail(res, e); }
};

// POST /api/fileattente/:id/refuse
exports.refuse = async (req, res) => {
  try {
    const data = await service.setStatus({ requester: req.user, id: req.params.id, statut: 'REFUSE' });
    return ok(res, data, 'Refus enregistré');
  } catch (e) { return fail(res, e); }
};

// POST /api/fileattente/:id/expire
exports.expire = async (req, res) => {
  try {
    const data = await service.setStatus({ requester: req.user, id: req.params.id, statut: 'EXPIRE' });
    return ok(res, data, 'Entrée expirée');
  } catch (e) { return fail(res, e); }
};

// DELETE /api/fileattente/:id
exports.remove = async (req, res) => {
  try {
    const data = await service.remove({ requester: req.user, id: req.params.id });
    return ok(res, data, 'Entrée supprimée');
  } catch (e) { return fail(res, e); }
};

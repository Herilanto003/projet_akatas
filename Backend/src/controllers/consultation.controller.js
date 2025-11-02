// src/controllers/consultation.controller.js
const service = require('../services/consultation.service');

exports.start = async (req, res, next) => {
  try {
    console.log('consultation.start called', { rendezVousId: req.body?.rendezVousId, userId: req.user?.id });
    const data = await service.start({ 
      rendezVousId: req.body.rendezVousId, 
      user: req.user // ⚠️ Bien passer l'utilisateur
    });

    // Log details useful for debugging Meet/Jitsi selection
    try {
      const meta = {
        meetLink: data?.meetLink || (data?.rendezVous?.meetLink),
        googleEventId: data?.googleEventId || (data?.rendezVous?.googleEventId),
        videoStatus: data?.videoStatus || (data?.rendezVous?.videoStatus),
        roomName: data?.roomName,
      };
      console.info('consultation.start result meta:', meta);
    } catch (e) { console.warn('consultation.start meta log failed', e); }

    // If a Meet link was created/returned, notify the patient in real-time so their "Rejoindre" button updates
    try {
      if (data?.meetLink) {
        const { getIO } = require('../socket');
        const io = getIO();
        const prisma = require('../config/db');
        const rdv = await prisma.rendezVous.findUnique({ where: { id: Number(req.body?.rendezVousId) }, include: { patient: { include: { utilisateur: true } } } });
        const patientUserId = rdv?.patient?.utilisateurId || (rdv?.patient?.utilisateur && rdv.patient.utilisateur.id);
        if (io && patientUserId) {
          const payload = {
            rendezvousId: rdv.id,
            meetLink: data.meetLink,
            message: 'La visioconférence est prête — cliquez pour rejoindre',
            createdAt: new Date().toISOString(),
          };
          io.to(`user:${patientUserId}`).emit('rendezvous:created', payload);
        }
      }
    } catch (emitErr) {
      console.warn('consultation.start: failed to emit rendezvous:created', emitErr?.message || emitErr);
    }

    res.json({ success: true, data });
  } catch (e) { next(e); }
};

exports.join = async (req, res, next) => {
  try {
    console.log('consultation.join called', { rendezVousId: req.body?.rendezVousId, userId: req.user?.id });
    const data = await service.join({ 
      rendezVousId: req.body.rendezVousId,
      user: req.user // ⚠️ AJOUT: Passer l'utilisateur pour le JWT patient
    });

    try {
      const meta = {
        meetLink: data?.meetLink || (data?.rendezVous?.meetLink),
        googleEventId: data?.googleEventId || (data?.rendezVous?.googleEventId),
        videoStatus: data?.videoStatus || (data?.rendezVous?.videoStatus),
        roomName: data?.roomName,
      };
      console.info('consultation.join result meta:', meta);
    } catch (e) { console.warn('consultation.join meta log failed', e); }

    res.json({ success: true, data });
  } catch (e) { next(e); }
};

exports.end = async (req, res, next) => {
  try {
    console.log('consultation.end called', { rendezVousId: req.body?.rendezVousId, userId: req.user?.id });
    const data = await service.end({ rendezVousId: req.body.rendezVousId });
    try {
      console.info('consultation.end result:', { success: !!data, dataSummary: data && (data.id || data.rendezVousId || 'ok') });
    } catch (e) {}
    res.json({ success: true, data });
  } catch (e) { next(e); }
};
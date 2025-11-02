// src/services/consultation.service.js
const { signJaasJwt, JAAS_DOMAIN } = require('../config/jaas');
const prisma = require('../config/db');
const googleSvc = require('./google.service');

function buildRoomName(rendezVousId) {
  return `AK-${rendezVousId}`;
}

// Praticien démarre => Try to create or return an existing Meet link; else return JAAS JWT
async function start({ rendezVousId, user }) {
  if (!rendezVousId) throw new Error('rendezVousId requis');

  // Load rendezvous with practicien & patient to allow on-demand Meet creation
  const rv = await prisma.rendezVous.findUnique({
    where: { id: Number(rendezVousId) },
    include: { practicien: { include: { utilisateur: true } }, patient: { include: { utilisateur: true } } },
  });

  if (!rv) throw new Error('Rendez-vous introuvable');

  // If a Meet link already exists, return it immediately (include metadata)
  if (rv.meetLink) {
    return { meetLink: rv.meetLink, eventId: rv.googleEventId || null, organizerEmail: rv.organizerEmail || null };
  }

  // Otherwise attempt to create a Meet event on-demand if practicien connected to Google
  try {
    const pract = rv.practicien;
    if (pract && pract.googleRefreshToken) {
      const oauth2 = await googleSvc.getAuthorizedClientForPracticien(pract);
      const { eventId, meetLink, organizerEmail } = await googleSvc.createMeetEvent({ oauth2Client: oauth2, rdv: rv, practicien: pract, patient: rv.patient, description: `Téléconsultation (créée à la demande)` });

      console.info('consultation.service: created meet on-demand', { rendezvousId: rv.id, eventId, meetLink, organizerEmail });

      // Persist metadata if we got an event id or meetLink
      const updateData = {};
      if (eventId) updateData.googleEventId = eventId;
      if (organizerEmail) updateData.organizerEmail = organizerEmail;
      if (meetLink) updateData.meetLink = meetLink;
      if (eventId) updateData.videoStatus = 'created';

      if (Object.keys(updateData).length > 0) {
        await prisma.rendezVous.update({ where: { id: rv.id }, data: updateData });
      }

  if (meetLink) return { meetLink, eventId, organizerEmail };
    }
  } catch (e) {
    console.warn('consultation.service: on-demand Meet creation failed', e?.message || e);
  }

  // Fallback: build a JAAS/Jitsi JWT as before
  const roomName = buildRoomName(rendezVousId);

  const jwt = await signJaasJwt({
    room: roomName,
    user: {
      id: String(user?.id || user?.utilisateur?.id || 'praticien-' + Date.now()),
      name: [user?.prenom || user?.utilisateur?.prenom, user?.nom || user?.utilisateur?.nom].filter(Boolean).join(' ').trim() || 'Praticien',
      email: user?.email || user?.utilisateur?.email || undefined,
    },
    moderator: true, // Hôte/moderateur
  });

  return {
    domain: JAAS_DOMAIN,
    roomName,
    jwt,
  };
}

// Patient rejoint => Try to return existing Meet or create on-demand; else JAAS JWT
async function join({ rendezVousId, user }) {
  if (!rendezVousId) throw new Error('rendezVousId requis');

  const rv = await prisma.rendezVous.findUnique({
    where: { id: Number(rendezVousId) },
    include: { practicien: { include: { utilisateur: true } }, patient: { include: { utilisateur: true } } },
  });

  if (!rv) throw new Error('Rendez-vous introuvable');

  if (rv.meetLink) return { meetLink: rv.meetLink, eventId: rv.googleEventId || null, organizerEmail: rv.organizerEmail || null };

  // Attempt on-demand creation if possible
  try {
    const pract = rv.practicien;
    if (pract && pract.googleRefreshToken) {
      const oauth2 = await googleSvc.getAuthorizedClientForPracticien(pract);
      const { eventId, meetLink, organizerEmail } = await googleSvc.createMeetEvent({ oauth2Client: oauth2, rdv: rv, practicien: pract, patient: rv.patient, description: `Téléconsultation (créée à la demande)` });

      console.info('consultation.service: created meet on-demand (join)', { rendezvousId: rv.id, eventId, meetLink, organizerEmail });

      const updateData = {};
      if (eventId) updateData.googleEventId = eventId;
      if (organizerEmail) updateData.organizerEmail = organizerEmail;
      if (meetLink) updateData.meetLink = meetLink;
      if (eventId) updateData.videoStatus = 'created';
      if (Object.keys(updateData).length > 0) {
        await prisma.rendezVous.update({ where: { id: rv.id }, data: updateData });
      }

  if (meetLink) return { meetLink, eventId, organizerEmail };
    }
  } catch (e) {
    console.warn('consultation.service: on-demand Meet creation failed (join)', e?.message || e);
  }

  // Fallback to JAAS
  const roomName = buildRoomName(rendezVousId);
  const jwt = await signJaasJwt({
    room: roomName,
    user: {
      id: String(user?.id || user?.utilisateur?.id || 'patient-' + Date.now()),
      name: [user?.prenom || user?.utilisateur?.prenom, user?.nom || user?.utilisateur?.nom].filter(Boolean).join(' ').trim() || 'Patient',
      email: user?.email || user?.utilisateur?.email || undefined,
    },
    moderator: false, // Participant normal
  });

  return {
    domain: JAAS_DOMAIN,
    roomName,
    jwt,
  };
}

async function end({ rendezVousId }) {
  return { ok: true };
}

module.exports = { start, join, end };
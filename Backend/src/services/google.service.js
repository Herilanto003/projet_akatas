const { google } = require('googleapis');
const prisma = require('../config/db');

const _getOAuth2Client = () => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  if (!clientId || !clientSecret) throw new Error('Missing Google OAuth client id/secret');
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
};

/**
 * Returns an authorized OAuth2 client for a practicien, refreshing tokens if needed
 * and persisting updated tokens back to the DB.
 * @param {object} practicien - prisma Practicien record (should include token fields)
 */
async function getAuthorizedClientForPracticien(practicien) {
  if (!practicien) throw new Error('Practicien is required');

  const oauth2Client = _getOAuth2Client();

  // If we have refresh token, set it and attempt to refresh access token if expired
  const refreshToken = practicien.googleRefreshToken;
  const storedAccess = practicien.googleAccessToken;
  const storedExpiry = practicien.googleTokenExpiry ? new Date(practicien.googleTokenExpiry).getTime() : null;

  if (!refreshToken) {
    throw new Error('Practicien has not connected Google (no refresh token)');
  }

  oauth2Client.setCredentials({
    refresh_token: refreshToken,
    access_token: storedAccess,
    expiry_date: storedExpiry,
  });

  try {
    // Refresh tokens to ensure we have a valid access token
    const resp = await oauth2Client.refreshToken(refreshToken);
    const tokens = resp.credentials || resp?.tokens || {};

    // Persist updated tokens if they changed
    const updateData = {};
    if (tokens.refresh_token && tokens.refresh_token !== practicien.googleRefreshToken) updateData.googleRefreshToken = tokens.refresh_token;
    if (tokens.access_token) updateData.googleAccessToken = tokens.access_token;
    if (tokens.expiry_date) updateData.googleTokenExpiry = new Date(tokens.expiry_date);

    if (Object.keys(updateData).length > 0) {
      await prisma.practicien.update({ where: { id: practicien.id }, data: updateData });
    }

    // Apply refreshed credentials to client
    oauth2Client.setCredentials({
      refresh_token: tokens.refresh_token || refreshToken,
      access_token: tokens.access_token || storedAccess,
      expiry_date: tokens.expiry_date || storedExpiry,
    });
    return oauth2Client;
  } catch (err) {
    console.error('Error refreshing Google access token for practicien', practicien.id, err?.message || err);
    throw err;
  }
}

/**
 * Create a Google Calendar event with a Meet conference link.
 * Returns { eventId, meetLink, organizerEmail } on success.
 */
async function createMeetEvent({ oauth2Client, rdv, practicien, patient, description }) {
  const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

  const start = new Date(rdv.dateheure);
  const end = new Date(new Date(rdv.dateheure).getTime() + (Number(rdv.dureeMinutes) || 30) * 60000);

  const event = {
    summary: `Téléconsultation: ${practicien?.utilisateur?.prenom || ''} ${practicien?.utilisateur?.nom || ''}`.trim(),
    description: description || 'Téléconsultation via Google Meet',
    start: { dateTime: start.toISOString() },
    end: { dateTime: end.toISOString() },
    attendees: patient?.utilisateur?.email ? [{ email: patient.utilisateur.email }] : [],
    conferenceData: {
      createRequest: {
        requestId: `akatas-fa-${rdv.id}-${Date.now()}`,
        conferenceSolutionKey: { type: 'hangoutsMeet' },
      },
    },
  };

  const resp = await calendar.events.insert({
    calendarId: 'primary',
    resource: event,
    conferenceDataVersion: 1,
    sendUpdates: 'all',
  });

  const data = resp.data || {};

  // Prefer the top-level hangoutLink when present (reliable direct meet URL)
  let meetLink = data.hangoutLink || null;

  // Fallback: scan conferenceData.entryPoints for a video entry
  const conf = data.conferenceData;
  if (!meetLink && conf && Array.isArray(conf.entryPoints)) {
    const entry = conf.entryPoints.find((e) => {
      const t = (e.entryPointType || '').toLowerCase();
      return t === 'video' || t === 'video_link' || t === 'video_uri' || t === 'hangouts';
    });
    if (entry) meetLink = entry.uri || entry.label || null;
  }

  const organizerEmail = data.organizer?.email || null;

  // Basic validation: ensure it's a Google Meet URL (e.g. https://meet.google.com/xxx-xxxx-xxx)
  const isMeetUrl = (u) => typeof u === 'string' && /^https:\/\/meet\.google\.com\/[a-z0-9-]+/i.test(u);
  if (meetLink && !isMeetUrl(meetLink)) {
    console.warn('google.service: created meet link does not match expected Meet pattern, discarding', { meetLink });
    // keep the full conference data in logs for debugging (do not leak secrets)
    console.debug('google.service: raw conferenceData', { conferenceData: conf });
    meetLink = null;
  }

  console.info('google.service: calendar.events.insert result', { eventId: data.id, meetLink, organizerEmail });

  return { eventId: data.id, meetLink, organizerEmail };
}

module.exports = {
  getAuthorizedClientForPracticien,
  createMeetEvent,
};

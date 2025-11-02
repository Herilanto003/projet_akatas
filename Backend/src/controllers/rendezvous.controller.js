// src/controllers/rendezvous.controller.js
const service = require('../services/rendezVous.service');
const prisma = require('../config/db'); // évite le require inline

// ---------- Helpers ----------
const ok = (res, data, message) => res.status(200).json({ success: true, data, message });
const created = (res, data, message) => res.status(201).json({ success: true, data, message });
const fail = (res, err, code = 500) =>
  res.status(code).json({
    success: false,
    message: typeof err === 'string' ? err : err?.message || 'Erreur serveur',
  });

const toIntOrUndefined = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

const toIntOrNull = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const isISODate = (s) => {
  if (typeof s !== 'string' || !s) return false;
  // tolère "YYYY-MM-DD" ou "YYYY-MM-DDTHH:mm:ss.sssZ"
  return /^\d{4}-\d{2}-\d{2}(T.*)?$/.test(s);
};

const userRole = (req) => String(req.user?.role || '').toLowerCase();

// Normalise rôle "praticien/practicien"
const isPraticienRole = (r) => ['praticien', 'practicien'].includes(r);

// ---------- Availability (publique) ----------
exports.getAvailability = async (req, res) => {
  try {
    const practicienId = toIntOrNull(req.query.practicienId);
    const day = String(req.query.day || '');
    const slotMinutes = toIntOrUndefined(req.query.slotMinutes);
    const { start, end } = req.query;

    if (!practicienId) return fail(res, 'praticienId invalide', 400);
    if (!day && !(start && end)) {
      return fail(res, 'Fournir soit "day", soit "start" et "end"', 400);
    }
    if ((start && !isISODate(start)) || (end && !isISODate(end))) {
      return fail(res, 'start/end doivent être des dates ISO valides', 400);
    }

    const data = await service.availability({
      practicienId,
      day,
      slotMinutes,
      start,
      end,
    });
    return ok(res, data);
  } catch (e) {
    console.error('availability error:', e);
    return fail(res, e, e.status || 500);
  }
};

// ---------- Lists / Read ----------
exports.getByUser = async (req, res) => {
  try {
    const utilisateurId = toIntOrNull(req.params.utilisateurId);
    if (!utilisateurId) return fail(res, 'utilisateurId invalide', 400);

    const role = userRole(req);
    if (role !== 'admin' && req.user?.id !== utilisateurId) {
      return fail(res, 'Accès interdit', 403);
    }

    const list = await service.getByUser(utilisateurId);
    return ok(res, list);
  } catch (e) {
    console.error('getByUser error:', e);
    return fail(res, e, e.status || 500);
  }
};

exports.getByPracticien = async (req, res) => {
  try {
    const practicienId = toIntOrNull(req.params.practicienId);
    if (!practicienId) return fail(res, 'praticienId invalide', 400);

    const role = userRole(req);
    // Si role praticien → ne peut voir que ses RDV
    if (isPraticienRole(role)) {
      const me = await prisma.practicien.findFirst({
        where: { utilisateurId: req.user?.id || 0 },
        select: { id: true },
      });
      if (!me || me.id !== practicienId) {
        return fail(res, 'Accès interdit (autre praticien)', 403);
      }
    }

    const list = await service.getByPracticien(practicienId);
    return ok(res, list);
  } catch (e) {
    console.error('getByPracticien error:', e);
    return fail(res, e, e.status || 500);
  }
};

exports.getAll = async (_req, res) => {
  try {
    const list = await service.getAll();
    return ok(res, list);
  } catch (e) {
    console.error('getAll rdv error:', e);
    return fail(res, e, e.status || 500);
  }
};

exports.getById = async (req, res) => {
  try {
    const id = toIntOrNull(req.params.id);
    if (!id) return fail(res, 'id invalide', 400);

    const rv = await service.getById(id);
    if (!rv) return fail(res, 'Rendez-vous introuvable', 404);
    return ok(res, rv);
  } catch (e) {
    console.error('getById rdv error:', e);
    return fail(res, e, e.status || 500);
  }
};

// ---------- Mutations ----------
exports.create = async (req, res) => {
  try {
    const practicienId = toIntOrNull(req.body?.practicienId);
    const dateheure = req.body?.dateheure;
    const dureeMinutes = toIntOrUndefined(req.body?.dureeMinutes);

    if (!practicienId) return fail(res, 'praticienId invalide', 400);
    if (!dateheure || !isISODate(String(dateheure))) {
      return fail(res, 'dateheure (ISO) requis(e)', 400);
    }

    const payload = {
      requester: req.user,
      practicienId,
      dateheure,
      dureeMinutes,
    };

    const rv = await service.create(payload);
    return created(res, rv, 'Rendez-vous créé');
  } catch (e) {
    console.error('create rdv error:', e);
    return fail(res, e, e.status || 500);
  }
};

exports.update = async (req, res) => {
  try {
    const id = toIntOrNull(req.params.id);
    if (!id) return fail(res, 'id invalide', 400);

    // Optionnel : harden les champs autorisés
    const body = req.body || {};
    if (body.dateheure && !isISODate(String(body.dateheure))) {
      return fail(res, 'dateheure doit être au format ISO', 400);
    }
    if (body.dureeMinutes !== undefined) {
      const d = toIntOrUndefined(body.dureeMinutes);
      if (!d) return fail(res, 'dureeMinutes invalide', 400);
      body.dureeMinutes = d;
    }
    if (body.practicienId !== undefined) {
      const p = toIntOrUndefined(body.practicienId);
      if (!p) return fail(res, 'praticienId invalide', 400);
      body.practicienId = p;
    }

    const updated = await service.update(id, req.user, body);
    return ok(res, updated, 'Rendez-vous mis à jour');
  } catch (e) {
    console.error('rendezvous.update error:', e);
    return fail(res, e, e.status || 500);
  }
};

exports.remove = async (req, res) => {
  try {
    const id = toIntOrNull(req.params.id);
    if (!id) return fail(res, 'id invalide', 400);

    const out = await service.remove(id, req.user);
    return ok(res, out, 'Rendez-vous supprimé');
  } catch (e) {
    console.error('remove rdv error:', e);
    return fail(res, e, e.status || 500);
  }
};

/** Start teleconsultation: mark startedAt and optionally verify Google event exists */
exports.start = async (req, res) => {
  try {
    const id = toIntOrNull(req.params.id);
    if (!id) return fail(res, 'id invalide', 400);

    const out = await service.start(id, req.user);
    return ok(res, out, 'Rendez-vous démarré');
  } catch (e) {
    console.error('start rdv error:', e);
    return fail(res, e, e.status || 500);
  }
};

/** Reschedule: change dateheure and optionally patch Google event */
exports.reschedule = async (req, res) => {
  try {
    const id = toIntOrNull(req.params.id);
    const { dateheure, dureeMinutes } = req.body || {};
    if (!id) return fail(res, 'id invalide', 400);
    if (!dateheure) return fail(res, 'dateheure requis', 400);

    const out = await service.reschedule(id, req.user, { dateheure, dureeMinutes });
    return ok(res, out, 'Rendez-vous replanifié');
  } catch (e) {
    console.error('reschedule rdv error:', e);
    return fail(res, e, e.status || 500);
  }
};

/** Cancel: mark canceled and optionally delete Google event */
exports.cancel = async (req, res) => {
  try {
    const id = toIntOrNull(req.params.id);
    if (!id) return fail(res, 'id invalide', 400);

    const out = await service.cancel(id, req.user);
    return ok(res, out, 'Rendez-vous annulé');
  } catch (e) {
    console.error('cancel rdv error:', e);
    return fail(res, e, e.status || 500);
  }
};

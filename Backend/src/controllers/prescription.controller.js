const service = require('../services/prescription.service');
const { getIO } = require('../socket');
const prisma = require('../config/db');
const path = require('path');


async function create(req, res, next) {
  try {
    const { rendezVousId, practicienId, patientId, items, notes } = req.body;

    // basic authorization: only practicien or admin (middleware should also check)
    const pres = await service.createPrescription({ rendezVousId, practicienId, patientId, items, notes });

    // notify patient via sockets if possible
    try {
      const patient = await prisma.patient.findUnique({ where: { id: pres.patientId }, include: { utilisateur: true } });
      if (patient && patient.utilisateur) {
        const io = getIO();
        io.to(`user:${patient.utilisateur.id}`).emit('prescription:created', { prescription: pres });
      }
    } catch (e) {
      console.warn('Could not emit prescription socket event', e.message);
    }

    res.status(201).json({ success: true, data: pres });
  } catch (e) {
    next(e);
  }
}

async function getByRendezvous(req, res, next) {
  try {
    const { rendezvousId } = req.params;
    const items = await service.getByRendezvous(rendezvousId);
    res.json({ success: true, data: items });
  } catch (e) {
    next(e);
  }
}

async function getById(req, res, next) {
  try {
    const { id } = req.params;
    const item = await service.getById(id);
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: item });
  } catch (e) {
    next(e);
  }
}

module.exports = { create, getByRendezvous, getById };

async function getMy(req, res, next) {
  try {
    // find patient associated with this utilisateur
    const utilisateurId = req.user?.id;
    if (!utilisateurId) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const patient = await prisma.patient.findUnique({ where: { utilisateurId: Number(utilisateurId) } });
    if (!patient) return res.status(404).json({ success: false, message: 'Patient profile not found' });

    const items = await service.getByPatient(patient.id);
    res.json({ success: true, data: items });
  } catch (e) { next(e); }
}

async function download(req, res, next) {
  try {
    const { id } = req.params;
    const pres = await prisma.prescription.findUnique({ where: { id: Number(id) }, include: { patient: { include: { utilisateur: true } }, practicien: { include: { utilisateur: true } } } });
    if (!pres) return res.status(404).json({ success: false, message: 'Not found' });

    const userId = req.user?.id;
    const role = (req.user?.role || '').toLowerCase();

    const isAdmin = role === 'admin';
    const isPatientOwner = pres.patient?.utilisateur?.id === Number(userId);
    const isPracticienOwner = pres.practicien?.utilisateur?.id === Number(userId);

    if (!(isAdmin || isPatientOwner || isPracticienOwner)) return res.status(403).json({ success: false, message: 'Access denied' });

    if (!pres.fileUrl) return res.status(404).json({ success: false, message: 'File not available' });

    // fileUrl stored as '/uploads/prescriptions/filename.pdf'
    const relPath = pres.fileUrl.replace(/^\/+/, '');
    const abs = path.join(__dirname, '..', '..', relPath);
    return res.download(abs, (err) => {
      if (err) return next(err);
    });
  } catch (e) { next(e); }
}

module.exports = { create, getByRendezvous, getById, getMy, download };

async function update(req, res, next) {
  try {
    const { id } = req.params;
    const { items, notes } = req.body;

    // authorize: only practicien who created it or admin
    const pres = await prisma.prescription.findUnique({ where: { id: Number(id) }, include: { practicien: { include: { utilisateur: true } } } });
    if (!pres) return res.status(404).json({ success: false, message: 'Not found' });

    const userId = req.user?.id;
    const role = (req.user?.role || '').toLowerCase();
    const isAdmin = role === 'admin';
    const isPracticienOwner = pres.practicien?.utilisateur?.id === Number(userId);
    if (!(isAdmin || isPracticienOwner)) return res.status(403).json({ success: false, message: 'Access denied. Insufficient permissions.' });

    const updated = await service.updatePrescription(id, { items, notes });

    // notify patient that prescription updated
    try {
      const patient = await prisma.patient.findUnique({ where: { id: updated.patientId }, include: { utilisateur: true } });
      if (patient && patient.utilisateur) {
        const io = getIO();
        io.to(`user:${patient.utilisateur.id}`).emit('prescription:created', { prescription: updated });
      }
    } catch (e) {
      console.warn('Could not emit prescription socket event after update', e.message);
    }

    res.json({ success: true, data: updated });
  } catch (e) {
    next(e);
  }
}

module.exports.update = update;

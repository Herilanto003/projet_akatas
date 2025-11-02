const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');
const prisma = require('../config/db');

async function generatePdf(prescription, practicien, patient) {
  const uploadsDir = path.join(__dirname, '..', '..', 'uploads', 'prescriptions');
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

  const filename = `prescription-${prescription.id}.pdf`;
  const filepath = path.join(uploadsDir, filename);

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const stream = fs.createWriteStream(filepath);
      doc.pipe(stream);

      // Logo centered (if exists)
      const possibleLogo = path.join(__dirname, '..', '..', 'Frontend', 'public', 'assets', 'images', 'logo.png');
      if (fs.existsSync(possibleLogo)) {
        const imgSize = 72;
        const imgX = (doc.page.width - imgSize) / 2;
        doc.image(possibleLogo, imgX, doc.y, { width: imgSize });
        doc.moveDown(0.8);
      }

      // Header text (clinic name) — mirror the provided template
      const clinicName = practicien.clinicName || 'Cabinet de Médecine Naturelle et Biopharmaceutique – AKATAS';
      const practName = `${practicien.utilisateur?.prenom || ''} ${practicien.utilisateur?.nom || ''}`.trim();
      const phone = practicien.telephone || practicien.utilisateur?.telephone || practicien.utilisateur?.phone || '';
      const email = practicien.utilisateur?.email || practicien.email || '';

      doc.fontSize(12).font('Helvetica-Bold').text(clinicName, { align: 'left' });
      if (phone || email) {
        doc.moveDown(0.2);
        doc.fontSize(10).font('Helvetica').fillColor('black').text(`Téléphone : ${phone} | Email : ${email}`, { align: 'left' });
      }

      // green rule
      const left = doc.page.margins.left;
      const right = doc.page.width - doc.page.margins.right;
      doc.moveDown(0.4);
      doc.save();
      doc.moveTo(left, doc.y).lineTo(right, doc.y).lineWidth(1).strokeColor('#4CAF50').stroke();
      doc.moveDown(0.6);

      // Identification blocks
      doc.fontSize(11).font('Helvetica-Bold').fillColor('black').text('Identification du prescripteur :');
      doc.moveDown(0.2);
      const prescName = practName || '';
      const prescSpec = practicien.specialite || '';
      const prescContact = phone || '';
      const prescAddr = practicien.adresse || practicien.utilisateur?.adresse || '';

      // Labels with values or underline placeholders
      const labelWidth = 140;
      doc.font('Helvetica').fontSize(10);
      doc.text('Nom et prénom :', { continued: true, width: labelWidth });
      doc.text(prescName || '____________________________');
      doc.text('Spécialité :', { continued: true, width: labelWidth });
      doc.text(prescSpec || '____________________________');
      doc.text('Contact :', { continued: true, width: labelWidth });
      doc.text(prescContact || '____________________________');
      doc.text('Adresse :', { continued: true, width: labelWidth });
      doc.text(prescAddr || '____________________________');

      doc.moveDown(0.4);
      doc.font('Helvetica-Bold').fontSize(11).text('Identification du patient :');
      doc.moveDown(0.2);
      const patientName = `${patient.utilisateur?.prenom || ''} ${patient.utilisateur?.nom || ''}`.trim();
      doc.font('Helvetica').fontSize(10);
      doc.text('Nom et prénom :', { continued: true, width: labelWidth });
      doc.text(patientName || '____________________________');

      // Date
      doc.moveDown(0.2);
      doc.text(`Date : ${new Date(prescription.createdAt).toLocaleDateString('fr-FR')}`);
      doc.moveDown(0.4);

      // Table for medications — render even if empty to match template
      const tableTop = doc.y;
      const tableLeft = doc.page.margins.left;
      const tableWidth = right - left; // usable width

      // column widths matching image: Médicament | Quantité | Posologie | Durée
      const colWidths = {
        medicament: Math.round(tableWidth * 0.52), // ~52%
        quantite: Math.round(tableWidth * 0.12),   // ~12%
        posologie: Math.round(tableWidth * 0.28),  // ~28%
        duree: tableWidth - Math.round(tableWidth * 0.52) - Math.round(tableWidth * 0.12) - Math.round(tableWidth * 0.28),
      };

      // Header background
      const headerHeight = 22;
      doc.save();
      doc.rect(tableLeft, tableTop, tableWidth, headerHeight).fill('#DFF4DF');
      doc.fillColor('black').font('Helvetica-Bold').fontSize(11);
      const headerY = tableTop + 6;
      let x = tableLeft;
      doc.text('Médicament', x + 6, headerY);
      x += colWidths.medicament;
      doc.text('Quantité', x + 6, headerY);
      x += colWidths.quantite;
      doc.text('Posologie', x + 6, headerY);
      x += colWidths.posologie;
      doc.text('Durée', x + 6, headerY);
      doc.restore();

      // Rows — draw 4 rows with separators (image shows several empty rows)
      const rows = Math.max(4, Array.isArray(prescription.items) ? prescription.items.length : 0);
      const rowHeight = 28;
      let currentY = tableTop + headerHeight;

      // vertical separators positions
      const colX = [tableLeft, tableLeft + colWidths.medicament, tableLeft + colWidths.medicament + colWidths.quantite, tableLeft + colWidths.medicament + colWidths.quantite + colWidths.posologie, tableLeft + tableWidth];

      doc.lineWidth(0.5).strokeColor('#BBBBBB');
      for (let r = 0; r < rows; r++) {
        // horizontal line for row top
        doc.moveTo(tableLeft, currentY).lineTo(tableLeft + tableWidth, currentY).stroke();

        // vertical separators
        for (let i = 0; i < colX.length; i++) {
          const vx = colX[i];
          doc.moveTo(vx, currentY).lineTo(vx, currentY + rowHeight).stroke();
        }

        // fill content if available
        if (Array.isArray(prescription.items) && prescription.items[r]) {
          const it = prescription.items[r];
          let cx = tableLeft + 4;
          doc.font('Helvetica').fontSize(11).fillColor('black');
          doc.text(it.medicament || '', cx, currentY + 6, { width: colWidths.medicament - 8 });
          cx += colWidths.medicament;
          doc.text(it.quantite || '', cx + 4, currentY + 6, { width: colWidths.quantite - 8 });
          cx += colWidths.quantite;
          doc.text(it.dosage || '', cx + 4, currentY + 6, { width: colWidths.posologie - 8 });
          cx += colWidths.posologie;
          doc.text(it.frequence || it.duree || '', cx + 4, currentY + 6, { width: colWidths.duree - 8 });
        }

        currentY += rowHeight;
      }

      // bottom line
      doc.moveTo(tableLeft, currentY).lineTo(tableLeft + tableWidth, currentY).stroke();

      doc.moveDown(1.0);

      // Notes / indications
      if (prescription.notes) {
        doc.moveDown(0.4);
        doc.font('Helvetica-Bold').fontSize(12).text('Indications / Observations :');
        doc.moveDown(0.2);
        doc.font('Helvetica').fontSize(11).text(prescription.notes, { align: 'left' });
        doc.moveDown(0.6);
      }

      // Signature block
      const sigX = doc.page.width - doc.page.margins.right - 200;
      doc.moveDown(1.2);
      doc.font('Helvetica').fontSize(11).text('Signature du praticien :', sigX, doc.y);
      doc.moveDown(2.2);
      doc.text('__________________________', sigX, doc.y);
      doc.moveDown(0.2);
      doc.text(practName, sigX, doc.y);

      // Footer (small)
      doc.moveDown(2);
      doc.fontSize(9).fillColor('gray').text(`Document généré par Akatas • ${new Date().toLocaleString()}`, { align: 'center' });

      doc.end();

      stream.on('finish', () => resolve(`/uploads/prescriptions/${filename}`));
      stream.on('error', (err) => reject(err));
    } catch (e) {
      reject(e);
    }
  });
}

async function createPrescription({ rendezVousId, practicienId, patientId, items, notes }) {
  const pres = await prisma.prescription.create({ data: { rendezVousId, practicienId, patientId, items: items || [], notes: notes || null } });

  // fetch related data for PDF
  const pract = await prisma.practicien.findUnique({ where: { id: pres.practicienId }, include: { utilisateur: true } });
  const pat = await prisma.patient.findUnique({ where: { id: pres.patientId }, include: { utilisateur: true } });

  try {
    const fileUrl = await generatePdf({ ...pres, items }, pract, pat);
    await prisma.prescription.update({ where: { id: pres.id }, data: { fileUrl } });
    return { ...pres, fileUrl };
  } catch (e) {
    // keep prescription record even if PDF generation fails
    console.error('Failed to generate prescription PDF', e);
    return pres;
  }
}

async function getById(id) {
  return prisma.prescription.findUnique({ where: { id: Number(id) } });
}

async function getByRendezvous(rendezVousId) {
  return prisma.prescription.findMany({ where: { rendezVousId: Number(rendezVousId) }, orderBy: { createdAt: 'desc' } });
}

async function getByPatient(patientId) {
  return prisma.prescription.findMany({ where: { patientId: Number(patientId) }, orderBy: { createdAt: 'desc' } });
}

module.exports = { createPrescription, getById, getByRendezvous, getByPatient };

async function updatePrescription(id, { items, notes }) {
  const presId = Number(id);
  const existing = await prisma.prescription.findUnique({ where: { id: presId } });
  if (!existing) throw new Error('Not found');

  const updated = await prisma.prescription.update({ where: { id: presId }, data: { items: items || [], notes: notes || null } });

  // regenerate PDF
  try {
    const pract = await prisma.practicien.findUnique({ where: { id: updated.practicienId }, include: { utilisateur: true } });
    const pat = await prisma.patient.findUnique({ where: { id: updated.patientId }, include: { utilisateur: true } });
    const fileUrl = await generatePdf({ ...updated, items }, pract, pat);
    await prisma.prescription.update({ where: { id: presId }, data: { fileUrl } });
    return { ...updated, fileUrl };
  } catch (e) {
    console.error('Failed to regenerate prescription PDF', e);
    return updated;
  }
}

module.exports.updatePrescription = updatePrescription;


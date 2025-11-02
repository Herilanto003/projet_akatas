// src/middleware/uploadProfile.middleware.js
// --------------------------------------------------------------
// Middleware d’upload (photo de profil) -> /uploads/profiles
// Formats acceptés: jpeg, jpg, png, webp
// Utilisation en route: uploadProfile.single('photo')
// --------------------------------------------------------------

const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Crée le dossier s'il n'existe pas
const ensureUploadDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`✅ Dossier créé : ${dir}`);
  }
};

// Dossier cible: /uploads/profiles
const uploadDir = path.join(__dirname, "..", "..", "uploads", "profiles");
ensureUploadDir(uploadDir);

// Configuration du stockage
const storage = multer.diskStorage({
  destination: function (_req, _file, cb) {
    cb(null, uploadDir);
  },
  filename: function (_req, file, cb) {
    // nom: <timestamp>-<nom-nettoyé>.<ext>
    const safeBase = path
      .basename(file.originalname, path.extname(file.originalname))
      .replace(/[^\w\-]+/g, "_")   // remplace les caractères spéciaux
      .slice(0, 80);               // évite les noms trop longs
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${safeBase}${ext}`);
  },
});

// Filtre des fichiers
const fileFilter = (_req, file, cb) => {
  const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
  if (allowedTypes.includes(file.mimetype)) return cb(null, true);
  return cb(new Error("Only .jpeg, .jpg, .png and .webp format allowed!"), false);
};

const uploadProfile = multer({ storage, fileFilter });

module.exports = uploadProfile;

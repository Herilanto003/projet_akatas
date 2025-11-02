const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Fonction pour créer le dossier s'il n'existe pas
const ensureUploadDir = (dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`✅ Dossier créé : ${dir}`);
  }
};

// Définir le chemin du dossier d'upload
const uploadDir = path.join(__dirname, "..", "..", "uploads", "produits");

// S'assurer que le dossier existe
ensureUploadDir(uploadDir);

// Configuration du stockage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

// Filtrage des fichiers
const fileFilter = (req, file, cb) => {
  const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only .jpeg, .jpg, .png and .webp format allowed!"), false);
  }
};

const upload = multer({ storage, fileFilter });

module.exports = upload;
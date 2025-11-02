// src/server.js
require('dotenv').config();

const express = require('express');
const http = require('http');                 // ⬅️ on crée un vrai serveur HTTP
const cors = require('cors');
const path = require('path');
const fs = require('fs');

// ⬅️ init socket.io (cf. src/socket.js)
const { initSocket } = require('./socket');

// ---------- Chargement éventuel de la clé JAAS ----------
if (process.env.JAAS_PRIVATE_KEY_PATH) {
  try {
    process.env.JAAS_PRIVATE_KEY = fs.readFileSync(process.env.JAAS_PRIVATE_KEY_PATH, 'utf8');
    console.log('✅ Clé privée JAAS chargée depuis le fichier');
  } catch (error) {
    console.log('❌ Erreur chargement clé privée:', error.message);
  }
}

// ---------- Imports des routes ----------
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const patientRoutes = require('./routes/patient.routes');
const practicienRoutes = require('./routes/practicien.routes');
const publicationRoutes = require('./routes/publication.routes');
const commentaireRoutes = require('./routes/commentaire.routes');
const reactionRoutes = require('./routes/reaction.routes');
const rendezVousRoutes = require('./routes/rendezvous.routes');
const messageRoutes = require('./routes/message.routes');
const produitRoutes = require('./routes/produit.routes');
const fournisseurRoutes = require('./routes/fournisseur.routes');
const commandeRoutes = require('./routes/commande.routes');
const caisseRoutes = require('./routes/caisse.routes');
const livraisonRoutes = require('./routes/livraison.routes');
const fileAttenteRoutes = require('./routes/fileattente.routes');
const consultationRoutes = require('./routes/consultation.routes');
const matierepremiereRoutes = require('./routes/matierepremiere.routes');
const produitmatierepremiereRoutes = require('./routes/produitmatierepremiere.routes');
const signalementRoutes = require('./routes/signalement.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const jitsiRoutes = require('./routes/jitsi.routes');
const prescriptionRoutes = require('./routes/prescription.routes');
const debugRoutes = require('./routes/debug.routes');

// ---------- Middleware erreurs ----------
const { errorHandler } = require('./middleware/error.middleware');

// ---------- App & Config ----------
const app = express();
const PORT = process.env.PORT || 3001;

// CORS pour ton front Vite (http://localhost:5173)
app.use(
  cors({
    origin: ['http://localhost:5173'],
    credentials: true,
  })
);

app.use(express.json());

// Logger simple
app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.originalUrl}`);
  if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
    console.log('Request Body:', req.body);
  }
  next();
});

// Fichiers statiques (uploads)
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// ---------- Routes API ----------
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/practiciens', practicienRoutes);
app.use('/api/publications', publicationRoutes);
app.use('/api/signalements', signalementRoutes);
app.use('/api/commentaires', commentaireRoutes);
app.use('/api/reactions', reactionRoutes);
app.use('/api/rendezvous', rendezVousRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/produits', produitRoutes);
app.use('/api/fournisseurs', fournisseurRoutes);
app.use('/api/commandes', commandeRoutes);
app.use('/api/caisses', caisseRoutes);
app.use('/api/livraisons', livraisonRoutes);
app.use('/api/fileattente', fileAttenteRoutes);
app.use('/api/consultations', consultationRoutes);
app.use('/api/matierepremieres', matierepremiereRoutes);
app.use('/api/produitmatierepremieres', produitmatierepremiereRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/debug', debugRoutes);
app.use('/api/prescriptions', prescriptionRoutes);
app.use('/api/jitsi', jitsiRoutes);

// Health & root
app.get('/health', (_req, res) =>
  res.status(200).json({ status: 'OK', message: 'Server is running' })
);
app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'API Akatas backend • voir /health et /api/*',
  });
});

// ---------- Gestion des erreurs ----------
app.use(errorHandler);

// 404
app.use('*', (_req, res) => res.status(404).json({ message: 'Route not found' }));

// ---------- Serveur HTTP + Socket.IO ----------
const server = http.createServer(app);  // ⬅️ crée le serveur HTTP
initSocket(server);                     // ⬅️ monte Socket.IO sur /socket.io

server.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// (optionnel) exporter app & server
module.exports = { app, server };

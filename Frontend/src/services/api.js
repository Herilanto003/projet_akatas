// src/services/api.js
import axios from 'axios';

const API_BASE_URL = 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// 👉 utilitaire exporté UNE seule fois
export const unbox = (r) => (r && typeof r === 'object' && 'data' in r ? r.data : r);

/** Convertit un objet en FormData (si nécessaire) */
const toFormData = (payload = {}) => {
  if (payload instanceof FormData) return payload;
  const fd = new FormData();
  Object.entries(payload).forEach(([k, v]) => {
    if (v !== undefined && v !== null) fd.append(k, v);
  });
  return fd;
};

// ⚠️ CORRECTION: Standardisation sur 'token' uniquement
api.interceptors.request.use(
  (config) => {
    // Utilisez seulement 'token' - supprimez 'authToken'
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('🔑 Token envoyé dans la requête:', config.url);
    } else {
      console.warn('⚠️ Aucun token trouvé dans localStorage pour:', config.url);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ⚠️ CORRECTION: Meilleure gestion des erreurs d'authentification
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Log server-provided error details for easier debugging
    if (error?.response) {
      const { status, data, config } = error.response;
      console.error(`HTTP ${status} on ${config?.method?.toUpperCase?.() || 'REQ'} ${config?.url}`, data);
    } else {
      console.error('Network/unknown error', error?.message || error);
    }

    if (error.response?.status === 401) {
      console.log('🔐 Erreur 401 - Déconnexion automatique');
      
      // Nettoyer tous les tokens possibles
      localStorage.removeItem('token');
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      
      // Rediriger vers la page de login
      const currentPath = window.location.pathname;
      if (!currentPath.includes('/login')) {
        window.location.href = '/login?message=Session expirée. Veuillez vous reconnecter.';
      }
    }
    return Promise.reject(error);
  }
);

/* ----------------------------- AUTH ----------------------------- */
export const authAPI = {
  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    // ⚠️ CORRECTION: Stocker uniquement sous 'token'
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      console.log('✅ Token stocké dans localStorage');
    }
    return response.data;
  },
  register: async (userData) => (await api.post('/auth/register', userData)).data,
  logout: () => { 
    localStorage.removeItem('token');
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    console.log('✅ Déconnexion - Tokens nettoyés');
  },
  changePassword: async ({ currentPassword, newPassword }) =>
    (await api.post('/auth/change-password', { currentPassword, newPassword })).data,
  // Get Google OAuth URL (protected) so frontend can redirect practitioner
  getGoogleAuthUrl: async () => (await api.get('/auth/google/url')).data,
};

/* ---------------------------- USERS ----------------------------- */
export const usersAPI = {
  getAll: async () => (await api.get('/users')).data,
  createUser: async (userData) => (await api.post('/users', userData)).data,
  getProfile: async () => {
    console.log('🔍 Chargement du profil utilisateur...');
    const response = await api.get('/users/profile');
    console.log('✅ Profil chargé avec succès');
    return response.data;
  },
  updateProfile: async (userData) => (await api.put('/users/profile', userData)).data,
  updateUser: async (id, userData) => (await api.put(`/users/${id}`, userData)).data,
  deleteUser: async (id) => (await api.delete(`/users/${id}`)).data,
};

/* ------------------------- PUBLICATIONS ------------------------- */
export const publicationsAPI = {
  getAll: async (opts = {}) => {
    const params = {
      page: opts.page,
      pageSize: opts.pageSize,
      search: opts.search,
      sort: opts.sort,
      userId: opts.userId,
    };
    Object.keys(params).forEach((k) => params[k] === undefined && delete params[k]);
    return (await api.get('/publications', { params })).data;
  },
  getById: async (id) => (await api.get(`/publications/${id}`)).data,
  create: async (publicationData) =>
    (await api.post('/publications', toFormData(publicationData), {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data,
  update: async (id, publicationData) =>
    (await api.put(`/publications/${id}`, toFormData(publicationData), {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data,
  delete: async (id) => (await api.delete(`/publications/${id}`)).data,
  addReaction: async (publicationId, type) => {
    const payload = { type: String(type || '').toLowerCase(), publicationId: Number(publicationId) };
    return (await api.post('/reactions', payload)).data;
  },
};

/* ------------------------- COMMENTAIRES ------------------------- */
export const commentsAPI = {
  getByPublication: async (publicationId) =>
    (await api.get(`/commentaires/publication/${Number(publicationId)}`)).data,
  create: async (publicationId, { description, parentId = null }) => {
    const payload = {
      description: String(description || ''),
      publicationId: Number(publicationId),
      ...(parentId ? { parentId: Number(parentId) } : {}),
    };
    return (await api.post('/commentaires', payload)).data;
  },
  update: async (commentId, commentData) =>
    (await api.put(`/commentaires/${commentId}`, commentData)).data,
  delete: async (commentId) => (await api.delete(`/commentaires/${commentId}`)).data,
};

/* --------------------------- REACTIONS -------------------------- */
export const reactionsAPI = {
  createOrToggle: async (publicationId, type) =>
    (await api.post('/reactions', {
      type: String(type || '').toLowerCase(),
      publicationId: Number(publicationId),
    })).data,
  deleteMineOnPublication: async (publicationId) =>
    (await api.delete(`/reactions/publication/${Number(publicationId)}`)).data,
  countsForPublication: async (publicationId) =>
    (await api.get(`/reactions/publication/${Number(publicationId)}/counts`)).data,
  myOnPublication: async (publicationId) =>
    (await api.get(`/reactions/publication/${Number(publicationId)}/me`)).data,
  listByPublication: async (publicationId, { page, pageSize, type } = {}) => {
    const params = { page, pageSize, type: type ? String(type).toLowerCase() : undefined };
    Object.keys(params).forEach((k) => params[k] === undefined && delete params[k]);
    return (await api.get(`/reactions/publication/${Number(publicationId)}`, { params })).data;
  },
  listByUser: async (utilisateurId, { page, pageSize, type } = {}) => {
    const params = { page, pageSize, type: type ? String(type).toLowerCase() : undefined };
    Object.keys(params).forEach((k) => params[k] === undefined && delete params[k]);
    return (await api.get(`/reactions/user/${Number(utilisateurId)}`, { params })).data;
  },
};

/* -------------------------- SIGNALEMENTS ------------------------ */
export const reportsAPI = {
  create: async ({ raison, publicationId }) => {
    const payload = { raison: String(raison || ''), publicationId: Number(publicationId) };
    return (await api.post('/signalements', payload)).data;
  },
  getAll: async () => (await api.get('/signalements')).data,
  delete: async (id) => (await api.delete(`/signalements/${id}`)).data,
};

/* -------------------------- RENDEZVOUS -------------------------- */
export const rendezVousAPI = {
  getAll: async () => (await api.get('/rendezvous')).data,
  getById: async (id) => (await api.get(`/rendezvous/${id}`)).data,
  create: async (rendezVousData) => (await api.post('/rendezvous', rendezVousData)).data,
  update: async (id, updateData) => (await api.put(`/rendezvous/${id}`, updateData)).data,
  delete: async (id) => (await api.delete(`/rendezvous/${id}`)).data,
  getByUser: async (userId) => (await api.get(`/rendezvous/user/${userId}`)).data,
  getByPracticien: async (practicienId) => (await api.get(`/rendezvous/practicien/${practicienId}`)).data,
  getAvailability: async ({ practicienId, day, slotMinutes = 30, start = '08:00', end = '18:00' }) =>
    (await api.get('/rendezvous/availability', { params: { practicienId, day, slotMinutes, start, end } })).data,
};

/* ---------------------------- PRODUITS -------------------------- */
export const produitsAPI = {
  getAll: async () => (await api.get('/produits')).data,
  getLowStock: async (threshold = 10) => (await api.get('/produits/low-stock', { params: { threshold } })).data,
  getById: async (id) => (await api.get(`/produits/${id}`)).data,
  create: async (produitData) =>
    (await api.post('/produits', toFormData(produitData), {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data,
  update: async (id, updateData) =>
    (await api.put(`/produits/${id}`, toFormData(updateData), {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data,
  delete: async (id) => (await api.delete(`/produits/${id}`)).data,
  getByCategory: async (category) => (await api.get(`/produits/category/${category}`)).data,
  setProvenance: async (id, matieres) =>
    (await api.put(`/produits/${id}/provenance`, { matieres })).data,
};

/* ---------------------------- COMMANDES -------------------------- */
export const commandesAPI = {
  // Création d'une commande: { items: [{ produitId, qty }], note? }
  create: async ({ items, note }) => (await api.post('/commandes', { items, note })).data,
  // Mes commandes (patient ou praticien selon token)
  myList: async () => (await api.get('/commandes/mine')).data,
  // Admin: lister toutes les commandes
  adminList: async ({ page, pageSize, status } = {}) => {
    const params = { page, pageSize, status };
    Object.keys(params).forEach((k) => params[k] === undefined && delete params[k]);
    return (await api.get('/commandes', { params })).data;
  },
  // Admin: changer le statut
  updateStatus: async (id, status) => (await api.patch(`/commandes/${id}/status`, { status })).data,
};

/* --------------------------- PRATICIENS ------------------------- */
export const practiciensAPI = {
  getPublic: async () => (await api.get('/practiciens/public')).data,
  getSelectList: async () => (await api.get('/practiciens/select-list')).data,
  getAll: async () => (await api.get('/practiciens')).data,
  getById: async (id) => (await api.get(`/practiciens/${id}`)).data,
  create: async (practicienData) =>
    (await api.post('/practiciens', toFormData(practicienData), {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data,
  update: async (id, updateData) =>
    (await api.put(`/practiciens/${id}`, toFormData(updateData), {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data,
  delete: async (id) => (await api.delete(`/practiciens/${id}`)).data,
  getMe: async () => (await api.get('/practiciens/me')).data,
  createMe: async (data) =>
    (await api.post('/practiciens/me', toFormData(data), {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data,
  updateMe: async (data) =>
    (await api.put('/practiciens/me', toFormData(data), {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data,

  /** Patients du praticien connecté */
  myPatients: async (q) =>
    (await api.get('/practiciens/me/patients', { params: { q } })).data,

  /** Patients d'un praticien (admin ou le praticien lui-même) */
  patientsOf: async (practicienId, q) =>
    (await api.get(`/practiciens/${practicienId}/patients`, { params: { q } })).data,
};

/* ---------------------------- PATIENTS -------------------------- */
export const patientsAPI = {
  // Admin
  getAll: async () => (await api.get('/patients')).data,
  getById: async (id) => (await api.get(`/patients/${id}`)).data,
  create: async (patientData) =>
    (await api.post('/patients', toFormData(patientData), {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data,
  update: async (id, updateData) =>
    (await api.put(`/patients/${id}`, toFormData(updateData), {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data,
  delete: async (id) => (await api.delete(`/patients/${id}`)).data,

  // Me
  getMe: async () => (await api.get('/patients/me')).data,
  createMe: async (data) =>
    (await api.post('/patients/me', toFormData(data), {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data,
  updateMe: async (data) =>
    (await api.put('/patients/me', toFormData(data), {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data,
};

/* -------------------------- FOURNISSEURS ------------------------ */
export const fournisseursAPI = {
  getAll: async () => (await api.get('/fournisseurs')).data,
  getById: async (id) => (await api.get(`/fournisseurs/${id}`)).data,
  create: async (fournisseurData) => (await api.post('/fournisseurs', fournisseurData)).data,
  update: async (id, updateData) => (await api.put(`/fournisseurs/${id}`, updateData)).data,
  delete: async (id) => (await api.delete(`/fournisseurs/${id}`)).data,
};

/* --------------------------- FILE D'ATTENTE --------------------------- */
export const fileAttenteAPI = {
  // patient/admin → s'inscrire
  create: async ({ practicienId, dateKey, pourQuand, note }) =>
    (await api.post('/fileattente/enqueue', { practicienId, dateKey, pourQuand, note })).data,

  // patient/admin → mes inscriptions
  myList: async () => (await api.get('/fileattente/mine')).data,

  // praticien/admin → lister la file (optionnel: ?date=YYYY-MM-DD)
  listByPracticien: async (practicienId, { date } = {}) =>
    (await api.get(`/fileattente/practicien/${practicienId}`, { params: { date } })).data,

  // praticien/admin → marquer notifié
  // Accept an arbitrary payload (e.g., { message, proposedTime }) and forward it to the backend
  notify: async (id, payload = {}) => (await api.patch(`/fileattente/${id}/notify`, payload)).data,

  // patient/praticien/admin → accepter et créer un RDV
  accept: async (id, { dateheure, dureeMinutes = 30 }) =>
    (await api.post(`/fileattente/${id}/accept`, { dateheure, dureeMinutes })).data,

  // patient/praticien/admin → refuser
  refuse: async (id, { note } = {}) => (await api.post(`/fileattente/${id}/refuse`, { note })).data,

  // praticien/admin → marquer expiré
  expire: async (id, { note } = {}) => (await api.post(`/fileattente/${id}/expire`, { note })).data,

  // owner patient / owner praticien / admin → supprimer
  cancel: async (id) => (await api.delete(`/fileattente/${id}`)).data,

  // alias
  remove: async (id) => (await api.delete(`/fileattente/${id}`)).data,
};

/*-------------------------- CONSULTATIONS ------------------------ */
export const consultationsAPI = {
  start: async ({ rendezVousId } = {}) => {
    const id = Number(rendezVousId);
    console.log('🚀 Démarrage consultation pour RDV:', id);
    return unbox(await api.post('/consultations/start', { rendezVousId: id }));
  },

  join: async ({ rendezVousId } = {}) => {
    const id = Number(rendezVousId);
    console.log('🎯 Rejoindre consultation pour RDV:', id);
    return unbox(await api.post('/consultations/join', { rendezVousId: id }));
  },

  end: async ({ rendezVousId } = {}) => {
    const id = Number(rendezVousId);
    return unbox(await api.post('/consultations/end', { rendezVousId: id }));
  },

  getByRendezVous: async (rendezVousId) => {
    const id = Number(rendezVousId);
    return unbox(await api.get(`/consultations/by-rdv/${id}`));
  },
};

/* ------------------------- ORDONNANCES / PRESCRIPTIONS ------------------------- */
export const prescriptionsAPI = {
  create: async ({ rendezVousId, practicienId, patientId, items = [], notes = '' }) =>
    (await api.post('/prescriptions', { rendezVousId, practicienId, patientId, items, notes })).data,

  getByRendezvous: async (rendezvousId) => (await api.get(`/prescriptions/rendezvous/${Number(rendezvousId)}`)).data,
  getById: async (id) => (await api.get(`/prescriptions/${Number(id)}`)).data,
  myList: async () => (await api.get('/prescriptions/me')).data,

  update: async (id, { items = [], notes = '' }) => (await api.patch(`/prescriptions/${Number(id)}`, { items, notes })).data,

  // Download PDF as blob; returns a Blob
  download: async (id) => {
    const resp = await api.get(`/prescriptions/${Number(id)}/download`, { responseType: 'blob' });
    return resp.data;
  },
};

/* ---------------------------- MESSAGES ---------------------------- */
export const messagesAPI = {
  create: async ({ contenu, destType, patientId, practicienId, adminId, clientMessageId }) =>
    (await api.post('/messages', { contenu, destType, patientId, practicienId, adminId, clientMessageId })).data,

  thread: async ({ destType, patientId, practicienId, adminId, cursor, take = 30 }) => {
    const params = { destType, patientId, practicienId, adminId, cursor, take };
    Object.keys(params).forEach((k) => params[k] === undefined && delete params[k]);
    return (await api.get('/messages/thread', { params })).data;
  },

  markDelivered: async (id) => (await api.patch(`/messages/${id}/delivered`)).data,
  markRead:      async (id) => (await api.patch(`/messages/${id}/read`)).data,

  getById: async (id) => (await api.get(`/messages/${id}`)).data,
  update:  async (id, { contenu }) => (await api.put(`/messages/${id}`, { contenu })).data,
  remove:  async (id) => (await api.delete(`/messages/${id}`)).data,
};

/* ----------------------- MATIERES PREMIERES (ADMIN) ---------------------- */
export const matieresAPI = {
  list: async (params = {}) =>
    (await api.get('/matierepremieres', { params })).data,
  getById: async (id) =>
    (await api.get(`/matierepremieres/${id}`)).data,
  create: async (data) =>
    (await api.post('/matierepremieres', data)).data,
  update: async (id, data) =>
    (await api.put(`/matierepremieres/${id}`, data)).data,
  remove: async (id) =>
    (await api.delete(`/matierepremieres/${id}`)).data,
};

/* ---------------------------- LIVRAISONS ---------------------------- */
export const livraisonsAPI = {
  create: async ({ commandeId, dateLivraison, adresseLivraison, statut }) =>
    (await api.post('/livraisons', { commandeId, dateLivraison, adresseLivraison, statut })).data,
  list: async () => (await api.get('/livraisons')).data,
  getById: async (id) => (await api.get(`/livraisons/${id}`)).data,
  update: async (id, data) => (await api.put(`/livraisons/${id}`, data)).data,
  remove: async (id) => (await api.delete(`/livraisons/${id}`)).data,
};


export { api };
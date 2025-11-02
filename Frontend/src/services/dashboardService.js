import axios from 'axios';

const API_BASE_URL = 'http://localhost:3001/api';

// Configuration axios avec token
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur pour ajouter le token d'authentification
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Intercepteur pour gérer les erreurs de réponse
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expiré ou invalide
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const dashboardService = {
  // Statistiques admin
  getAdminStats: async () => {
    try {
      const response = await apiClient.get('/dashboard/admin');
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la récupération des statistiques admin:', error);
      throw error;
    }
  },

  // Statistiques patient
  getPatientStats: async () => {
    try {
      const response = await apiClient.get('/dashboard/patient');
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la récupération des statistiques patient:', error);
      throw error;
    }
  },

  // Statistiques praticien
  getPracticienStats: async () => {
    try {
      const response = await apiClient.get('/dashboard/practicien');
      return response.data;
    } catch (error) {
      console.error('Erreur lors de la récupération des statistiques praticien:', error);
      throw error;
    }
  },

  // Méthode générique pour récupérer les stats selon le rôle
  getStatsByRole: async (role) => {
    try {
      switch (role) {
        case 'admin':
          return await dashboardService.getAdminStats();
        case 'patient':
          return await dashboardService.getPatientStats();
        case 'practicien':
          return await dashboardService.getPracticienStats();
        default:
          throw new Error('Rôle non reconnu');
      }
    } catch (error) {
      console.error(`Erreur lors de la récupération des statistiques pour le rôle ${role}:`, error);
      throw error;
    }
  }
};

export default dashboardService;

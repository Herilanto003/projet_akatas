import { useState, useEffect, useCallback } from 'react';
import { dashboardService } from '../services/dashboardService';

/**
 * Hook personnalisé pour gérer les statistiques de dashboard
 * @param {string} role - Le rôle de l'utilisateur (admin, patient, practicien)
 * @returns {object} - État et fonctions pour gérer les statistiques
 */
export const useDashboardStats = (role) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await dashboardService.getStatsByRole(role);
      setStats(response.data);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du chargement des statistiques');
      console.error('Erreur lors de la récupération des statistiques:', err);
    } finally {
      setLoading(false);
    }
  }, [role]);

  const refreshStats = useCallback(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Auto-refresh toutes les 5 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      if (!loading) {
        fetchStats();
      }
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(interval);
  }, [fetchStats, loading]);

  return {
    stats,
    loading,
    error,
    lastUpdated,
    refreshStats,
    refetch: fetchStats
  };
};

/**
 * Hook pour gérer les statistiques avec cache local
 * @param {string} role - Le rôle de l'utilisateur
 * @param {number} cacheTime - Durée du cache en millisecondes (défaut: 5 minutes)
 * @returns {object} - État et fonctions pour gérer les statistiques avec cache
 */
export const useDashboardStatsWithCache = (role, cacheTime = 5 * 60 * 1000) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastFetched, setLastFetched] = useState(null);

  const isCacheValid = useCallback(() => {
    if (!lastFetched) return false;
    return Date.now() - lastFetched < cacheTime;
  }, [lastFetched, cacheTime]);

  const fetchStats = useCallback(async (forceRefresh = false) => {
    // Utiliser le cache si valide et pas de refresh forcé
    if (!forceRefresh && isCacheValid() && stats) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const response = await dashboardService.getStatsByRole(role);
      setStats(response.data);
      setLastFetched(Date.now());
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors du chargement des statistiques');
      console.error('Erreur lors de la récupération des statistiques:', err);
    } finally {
      setLoading(false);
    }
  }, [role, isCacheValid, stats]);

  const refreshStats = useCallback(() => {
    fetchStats(true);
  }, [fetchStats]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return {
    stats,
    loading,
    error,
    lastFetched,
    refreshStats,
    refetch: fetchStats,
    isCacheValid: isCacheValid()
  };
};

export default useDashboardStats;

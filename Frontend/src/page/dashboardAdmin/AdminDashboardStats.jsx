import React from 'react';
import { motion } from 'framer-motion';
import { 
  Users, 
  Calendar, 
  ShoppingCart, 
  DollarSign, 
  Package, 
  FileText, 
  TrendingUp,
  UserCheck,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { 
  StatCard, 
  AnimatedBar, 
  AnimatedPieChart, 
  AnimatedLineChart 
} from '../../components/charts/AnimatedChart';
import { useDashboardStats } from '../../hooks/useDashboardStats';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorDisplay from '../../components/common/ErrorDisplay';

const AdminDashboardStats = ({ isDarkMode = false }) => {
  const { stats, loading, error, refreshStats } = useDashboardStats('admin');

  if (loading) {
    return <LoadingSpinner size="large" text="Chargement des statistiques..." className="h-64" />;
  }

  if (error || !stats) {
    return (
      <ErrorDisplay 
        error={error || 'Aucune donnée disponible'} 
        onRetry={refreshStats}
        title="Erreur de chargement"
      />
    );
  }

  // Préparer les données pour les graphiques
  const rdvData = stats.rdvParStatut.map((item, index) => ({
    label: item.statut,
    value: item.count
  }));

  const commandesData = stats.commandesParStatut.map((item, index) => ({
    label: item.statut,
    value: item.count
  }));

  const usersData = stats.utilisateursParRole.map((item, index) => ({
    label: item.role,
    value: item.count
  }));

  // Données pour le graphique linéaire des 7 derniers jours
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    return date.toISOString().split('T')[0];
  });

  const rdvTrendData = last7Days.map(date => {
    const count = stats.rdvRecents.filter(rdv => 
      rdv.createdAt.split('T')[0] === date
    ).length;
    return { date, value: count };
  });

  const commandesTrendData = last7Days.map(date => {
    const count = stats.commandesRecentes.filter(cmd => 
      cmd.createdAt.split('T')[0] === date
    ).length;
    return { date, value: count };
  });

  // Theme helpers
  const pageClass = isDarkMode ? 'space-y-6 bg-gray-900 text-gray-100 min-h-screen' : 'space-y-6';
  const cardBg = isDarkMode ? 'bg-gray-800' : 'bg-white';
  const cardText = isDarkMode ? 'text-gray-100' : 'text-gray-900';
  const cardClass = `${cardBg} rounded-xl shadow-lg p-6 ${cardText}`;

  return (
    <div className={pageClass}>
      {/* En-tête */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <h1 className="text-3xl font-bold mb-2">
          Tableau de Bord Administrateur
        </h1>
        <p className={isDarkMode ? "text-gray-300" : "text-gray-600"}>
          Vue d'ensemble complète de votre plateforme médicale
        </p>
      </motion.div>

      {/* Cartes de statistiques principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Utilisateurs"
          value={stats.general.totalUsers}
          icon={Users}
          color="blue"
          delay={0}
          isDarkMode={isDarkMode}
        />
        <StatCard
          title="Rendez-vous"
          value={stats.general.totalRendezVous}
          icon={Calendar}
          color="green"
          delay={0.1}
          isDarkMode={isDarkMode}
        />
        <StatCard
          title="Commandes"
          value={stats.general.totalCommandes}
          icon={ShoppingCart}
          color="purple"
          delay={0.2}
          isDarkMode={isDarkMode}
        />
        <StatCard
          title="Revenus Total"
          value={`${stats.general.totalRevenus.toLocaleString()} €`}
          icon={DollarSign}
          color="yellow"
          delay={0.3}
          isDarkMode={isDarkMode}
        />
      </div>

      {/* Deuxième ligne de cartes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Patients"
          value={stats.general.totalPatients}
          icon={UserCheck}
          color="indigo"
          delay={0.4}
          isDarkMode={isDarkMode}
        />
        <StatCard
          title="Praticiens"
          value={stats.general.totalPracticiens}
          icon={Users}
          color="green"
          delay={0.5}
          isDarkMode={isDarkMode}
        />
        <StatCard
          title="Produits"
          value={stats.general.totalProduits}
          icon={Package}
          color="blue"
          delay={0.6}
          isDarkMode={isDarkMode}
        />
        <StatCard
          title="Publications"
          value={stats.general.totalPublications}
          icon={FileText}
          color="purple"
          delay={0.7}
          isDarkMode={isDarkMode}
        />
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Graphique en barres - Rendez-vous par statut */}
        <motion.div
          className={cardClass}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.8, duration: 0.6 }}
        >
          <h3 className="text-xl font-semibold mb-4">
            Rendez-vous par Statut
          </h3>
          <div className="flex justify-between items-end h-48">
            {rdvData.map((item, index) => (
              <AnimatedBar
                key={index}
                value={item.value}
                max={Math.max(...rdvData.map(d => d.value))}
                label={item.label}
                color={`${
                  item.label === 'CONFIRME' ? 'bg-green-500' :
                  item.label === 'EN_ATTENTE' ? 'bg-yellow-500' :
                  item.label === 'ANNULE' ? 'bg-red-500' :
                  'bg-blue-500'
                }`}
                delay={0.9 + index * 0.1}
                isDarkMode={isDarkMode}
              />
            ))}
          </div>
        </motion.div>

        {/* Graphique en barres - Commandes par statut */}
        <motion.div
          className={cardClass}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.8, duration: 0.6 }}
        >
          <h3 className="text-xl font-semibold mb-4">
            Commandes par Statut
          </h3>
          <div className="flex justify-between items-end h-48">
            {commandesData.map((item, index) => (
              <AnimatedBar
                key={index}
                value={item.value}
                max={Math.max(...commandesData.map(d => d.value))}
                label={item.label}
                color={`${
                  item.label === 'PAYEE' ? 'bg-green-500' :
                  item.label === 'EN_ATTENTE' ? 'bg-yellow-500' :
                  item.label === 'ANNULEE' ? 'bg-red-500' :
                  'bg-purple-500'
                }`}
                delay={0.9 + index * 0.1}
                isDarkMode={isDarkMode}
              />
            ))}
          </div>
        </motion.div>
      </div>

      {/* Graphiques en secteurs et linéaires */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie Chart - Utilisateurs par rôle */}
        <motion.div
          className={cardClass}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2, duration: 0.6 }}
        >
          <h3 className="text-xl font-semibold mb-4">
            Répartition des Utilisateurs
          </h3>
          <div className="flex justify-center">
            <AnimatedPieChart data={usersData} size={250} isDarkMode={isDarkMode} />
          </div>
        </motion.div>

        {/* Graphique linéaire - Tendances */}
        <motion.div
          className={cardClass}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.3, duration: 0.6 }}
        >
          <h3 className="text-xl font-semibold mb-4">
            Tendances des 7 derniers jours
          </h3>
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-medium mb-2">Rendez-vous</h4>
              <AnimatedLineChart data={rdvTrendData} width={400} height={150} isDarkMode={isDarkMode} />
            </div>
            <div>
              <h4 className="text-sm font-medium mb-2">Commandes</h4>
              <AnimatedLineChart data={commandesTrendData} width={400} height={150} isDarkMode={isDarkMode} />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Top produits */}
      {stats.topProduits.length > 0 && (
        <motion.div
          className={cardClass}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.4, duration: 0.6 }}
        >
          <h3 className="text-xl font-semibold mb-4">
            Top 5 Produits les Plus Vendus
          </h3>
          <div className="space-y-3">
            {stats.topProduits.map((item, index) => (
              <motion.div
                key={index}
                className={`flex items-center justify-between p-3 ${isDarkMode ? 'bg-gray-700' : 'bg-gray-50'} rounded-lg`}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 1.5 + index * 0.1 }}
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center font-bold">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium">
                      {item.produit?.nomProduit || 'Produit inconnu'}
                    </p>
                    <p className="text-sm">
                      Prix: {item.produit?.prix ? `${item.produit.prix} €` : 'N/A'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-blue-600">
                    {Number(item._sum.quantite)} unités
                  </p>
                  <p className="text-sm">
                    {item._count.id} commandes
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default AdminDashboardStats;

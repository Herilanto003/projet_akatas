import React from 'react';
import { motion } from 'framer-motion';
import { 
  Calendar, 
  ShoppingCart, 
  MessageSquare, 
  Clock, 
  CheckCircle, 
  XCircle,
  AlertCircle,
  User,
  DollarSign,
  TrendingUp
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

const PatientDashboardStats = ({ isDarkMode = false }) => {
  const { stats, loading, error, refreshStats } = useDashboardStats('patient');

  if (loading) {
    return <LoadingSpinner size="large" text="Chargement de vos données..." className="h-64" />;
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

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Theme helpers
  const panelBg = isDarkMode ? 'bg-slate-800/70 backdrop-blur-sm' : 'bg-white';
  const panelBorder = isDarkMode ? 'border-slate-700' : 'border-transparent';
  const headingText = isDarkMode ? 'text-slate-100' : 'text-gray-900';
  const subText = isDarkMode ? 'text-slate-300' : 'text-gray-600';
  const contentText = isDarkMode ? 'text-slate-100' : 'text-gray-900';

  return (
    <div className="space-y-6">
      {/* En-tête personnalisé */}
      <motion.div
        initial={{ opacity: 0, y: -15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className={`${isDarkMode ? 'bg-gradient-to-b from-emerald-700 to-emerald-900 text-white' : 'bg-gradient-to-b from-green-400 via-green-600 to-green-700 text-white'} rounded-xl p-6`}
      >
        <h1 className={`text-3xl font-bold mb-2 ${headingText}`}>
          Bonjour, {stats.patient.prenom} {stats.patient.nom}
        </h1>
        <p className={`${subText}`}>
          Voici un aperçu de vos activités médicales et commandes
        </p>
      </motion.div>

      {/* Cartes de statistiques principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Rendez-vous Total"
          value={stats.general.totalRendezVous}
          icon={Calendar}
          color="blue"
          delay={0}
        />
        <StatCard
          title="Commandes"
          value={stats.general.totalCommandes}
          icon={ShoppingCart}
          color="green"
          delay={0.1}
        />
        <StatCard
          title="Montant Dépensé"
          value={`${stats.general.montantTotal.toLocaleString()} Ar`}
          icon={DollarSign}
          color="purple"
          delay={0.2}
        />
        <StatCard
          title="Messages Non Lus"
          value={stats.general.messagesNonLus}
          icon={MessageSquare}
          color="yellow"
          delay={0.3}
        />
      </div>

      {/* Prochain rendez-vous */}
      {stats.prochainRdv && (
        <motion.div
          className={`${panelBg} rounded-xl shadow-lg p-6 border-l-4 border-blue-500 ${panelBorder}`}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
        >
          <div className="flex items-center space-x-3 mb-4">
            <Clock className="w-6 h-6 text-blue-500" />
            <h3 className={`text-xl font-semibold ${headingText}`}>
              Prochain Rendez-vous
            </h3>
          </div>
          <div className={`${isDarkMode ? 'bg-slate-700 rounded-lg p-4' : 'bg-blue-50 rounded-lg p-4'}`}>
            <div className="flex justify-between items-start">
              <div>
                <p className={`font-semibold ${contentText}`}>
                  Dr. {stats.prochainRdv.practicien.utilisateur.prenom} {stats.prochainRdv.practicien.utilisateur.nom}
                </p>
                <p className={`${subText}`}>
                  {stats.prochainRdv.practicien.specialite}
                </p>
                <p className={`${isDarkMode ? 'text-emerald-300 font-medium' : 'text-blue-600 font-medium'}`}>
                  {formatDate(stats.prochainRdv.dateheure)}
                </p>
              </div>
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                stats.prochainRdv.statut === 'CONFIRME' ? (isDarkMode ? 'bg-green-900 text-green-200' : 'bg-green-100 text-green-800') :
                stats.prochainRdv.statut === 'EN_ATTENTE' ? (isDarkMode ? 'bg-yellow-900 text-yellow-200' : 'bg-yellow-100 text-yellow-800') :
                (isDarkMode ? 'bg-slate-700 text-slate-200' : 'bg-gray-100 text-gray-800')
              }`}>
                {stats.prochainRdv.statut}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Graphique en barres - Rendez-vous par statut */}
        <motion.div
          className={`${panelBg} rounded-xl shadow-lg p-6 border ${panelBorder}`}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5, duration: 0.6 }}
        >
          <h3 className={`text-xl font-semibold ${headingText} mb-4`}>
            Mes Rendez-vous par Statut
          </h3>
          <div className="flex justify-between items-end h-48">
            {rdvData.map((item, index) => (
              <AnimatedBar
                key={index}
                value={item.value}
                max={Math.max(...rdvData.map(d => d.value), 1)}
                label={item.label}
                color={`${
                  item.label === 'CONFIRME' ? 'bg-green-500' :
                  item.label === 'EN_ATTENTE' ? 'bg-yellow-500' :
                  item.label === 'ANNULE' ? 'bg-red-500' :
                  'bg-blue-500'
                }`}
                delay={0.6 + index * 0.1}
              />
            ))}
          </div>
        </motion.div>

        {/* Graphique en barres - Commandes par statut */}
        <motion.div
          className={`${panelBg} rounded-xl shadow-lg p-6 border ${panelBorder}`}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5, duration: 0.6 }}
        >
          <h3 className={`text-xl font-semibold ${headingText} mb-4`}>
            Mes Commandes par Statut
          </h3>
          <div className="flex justify-between items-end h-48">
            {commandesData.map((item, index) => (
              <AnimatedBar
                key={index}
                value={item.value}
                max={Math.max(...commandesData.map(d => d.value), 1)}
                label={item.label}
                color={`${
                  item.label === 'PAYEE' ? 'bg-green-500' :
                  item.label === 'EN_ATTENTE' ? 'bg-yellow-500' :
                  item.label === 'ANNULEE' ? 'bg-red-500' :
                  'bg-purple-500'
                }`}
                delay={0.6 + index * 0.1}
              />
            ))}
          </div>
        </motion.div>
      </div>

      {/* Graphique linéaire des tendances */}
      <motion.div
        className={`${panelBg} rounded-xl shadow-lg p-6 border ${panelBorder}`}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7, duration: 0.6 }}
      >
        <h3 className={`text-xl font-semibold ${headingText} mb-4`}>
          Activité des 7 derniers jours
        </h3>
        <AnimatedLineChart data={rdvTrendData} width={800} height={200} />
      </motion.div>

      {/* Rendez-vous récents */}
      {stats.rdvRecents.length > 0 && (
        <motion.div
          className={`${panelBg} rounded-xl shadow-lg p-6 border ${panelBorder}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.6 }}
        >
          <h3 className={`text-xl font-semibold ${headingText} mb-4`}>
            Rendez-vous Récents
          </h3>
          <div className="space-y-3">
            {stats.rdvRecents.slice(0, 5).map((rdv, index) => (
              <motion.div
                key={index}
                className={`flex items-center justify-between p-4 ${isDarkMode ? 'bg-slate-700 hover:bg-slate-600' : 'bg-gray-50 hover:bg-gray-100'} rounded-lg transition-colors`}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.9 + index * 0.1 }}
              >
                <div className="flex items-center space-x-4">
                  <div className={`w-3 h-3 rounded-full ${
                    rdv.statut === 'CONFIRME' ? 'bg-green-500' :
                    rdv.statut === 'EN_ATTENTE' ? 'bg-yellow-500' :
                    'bg-red-500'
                  }`} />
                  <div>
                    <p className={`font-medium ${headingText}`}>
                      Dr. {rdv.practicien.utilisateur.prenom} {rdv.practicien.utilisateur.nom}
                    </p>
                    <p className={`text-sm ${subText}`}>
                      {rdv.practicien.specialite}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`${subText} text-sm`}>
                    {formatDate(rdv.dateheure)}
                  </p>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    rdv.statut === 'CONFIRME' ? (isDarkMode ? 'bg-green-900 text-green-200' : 'bg-green-100 text-green-800') :
                    rdv.statut === 'EN_ATTENTE' ? (isDarkMode ? 'bg-yellow-900 text-yellow-200' : 'bg-yellow-100 text-yellow-800') :
                    (isDarkMode ? 'bg-rose-900 text-rose-200' : 'bg-red-100 text-red-800')
                  }`}>
                    {rdv.statut}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Actions rapides */}
      <motion.div
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.0, duration: 0.6 }}
      >
        <div className={`${panelBg} rounded-xl shadow-lg p-6 text-center hover:shadow-xl transition-shadow border ${panelBorder}`}>
          <Calendar className="w-12 h-12 text-blue-500 mx-auto mb-4" />
          <h4 className={`font-semibold ${headingText} mb-2`}>Prendre RDV</h4>
          <p className={`${subText} text-sm mb-4`}>
            Planifiez votre prochain rendez-vous
          </p>
          <button className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors">
            Réserver
          </button>
        </div>

        <div className={`${panelBg} rounded-xl shadow-lg p-6 text-center hover:shadow-xl transition-shadow border ${panelBorder}`}>
          <ShoppingCart className="w-12 h-12 text-green-500 mx-auto mb-4" />
          <h4 className={`font-semibold ${headingText} mb-2`}>Boutique</h4>
          <p className={`${subText} text-sm mb-4`}>
            Découvrez nos produits de santé
          </p>
          <button className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors">
            Voir les produits
          </button>
        </div>

        <div className={`${panelBg} rounded-xl shadow-lg p-6 text-center hover:shadow-xl transition-shadow border ${panelBorder}`}>
          <MessageSquare className="w-12 h-12 text-purple-500 mx-auto mb-4" />
          <h4 className={`font-semibold ${headingText} mb-2`}>Messages</h4>
          <p className={`${subText} text-sm mb-4`}>
            Communiquez avec votre praticien
          </p>
          <button className="bg-purple-500 text-white px-4 py-2 rounded-lg hover:bg-purple-600 transition-colors">
            Ouvrir
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default PatientDashboardStats;

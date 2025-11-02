import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { 
  Calendar, 
  Users, 
  MessageSquare, 
  Clock, 
  CheckCircle, 
  XCircle,
  AlertCircle,
  User,
  TrendingUp,
  Activity,
  FileText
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

const PracticienDashboardStats = ({ isDarkMode = false }) => {
  const { stats, loading, error, refreshStats } = useDashboardStats('practicien');

  if (loading) {
    return <LoadingSpinner size="large" text="Chargement de vos statistiques..." className="h-64" />;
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

  // Données pour le graphique par jour de la semaine
  const joursSemaine = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  const rdvParJourData = Object.entries(stats.rdvParJourSemaine).map(([jour, count]) => ({
    label: joursSemaine[parseInt(jour)],
    value: count
  }));

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Theme helpers (visual only)
  const highlightPanelClass = isDarkMode
    ? 'bg-gradient-to-br from-green-600 via-green-700 to-green-700 rounded-xl p-6 text-white'
    : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700 rounded-xl p-6 text-white';

  const panelClass = isDarkMode
    ? 'bg-gray-800 rounded-xl shadow-lg p-6'
    : 'bg-white rounded-xl shadow-lg p-6';

  const titleClass = isDarkMode ? 'text-3xl font-bold mb-2 text-gray-100' : 'text-3xl font-bold mb-2';
  const headerSubText = isDarkMode ? 'text-green-200' : 'text-green-100';
  const headingClass = isDarkMode ? 'text-xl font-semibold text-gray-100 mb-4' : 'text-xl font-semibold text-gray-900 mb-4';
  const bodyText = isDarkMode ? 'text-gray-300' : 'text-gray-600';

  const itemBgClass = isDarkMode ? 'p-4 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors' : 'p-4 bg-green-50 rounded-lg border border-green-200';

  const recentItemClass = isDarkMode ? 'flex items-center justify-between p-4 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors' : 'flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors';

  const statusBadge = (statut) => {
    if (statut === 'CONFIRME') return isDarkMode ? 'bg-green-800 text-green-200' : 'bg-green-100 text-green-800';
    if (statut === 'EN_ATTENTE') return isDarkMode ? 'bg-yellow-800 text-yellow-200' : 'bg-yellow-100 text-yellow-800';
    if (statut === 'ANNULE') return isDarkMode ? 'bg-red-800 text-red-200' : 'bg-red-100 text-red-800';
    return isDarkMode ? 'bg-gray-700 text-gray-200' : 'bg-gray-100 text-gray-800';
  };

  const statusDot = (statut) => {
    if (statut === 'CONFIRME') return isDarkMode ? 'bg-green-500' : 'bg-green-500';
    if (statut === 'EN_ATTENTE') return isDarkMode ? 'bg-yellow-500' : 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="space-y-6">
      {/* En-tête personnalisé */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className={highlightPanelClass}
      >
        <h1 className={titleClass}>
          Dr. {stats.practicien.prenom} {stats.practicien.nom}
        </h1>
        <p className={headerSubText}>
          Spécialité: {stats.practicien.specialite}
        </p>
        <p className={headerSubText}>
          Tableau de bord professionnel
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
          title="Patients Uniques"
          value={stats.general.patientsUniques}
          icon={Users}
          color="green"
          delay={0.1}
        />
        <StatCard
          title="Messages Non Lus"
          value={stats.general.messagesNonLus}
          icon={MessageSquare}
          color="purple"
          delay={0.2}
        />
        <StatCard
          title="File d'Attente"
          value={stats.general.fileAttente}
          icon={Clock}
          color="yellow"
          delay={0.3}
        />
      </div>

      {/* Rendez-vous d'aujourd'hui */}
      {stats.rdvAujourdhui.length > 0 && (
        <motion.div
          className={`${panelClass} border-l-4 border-green-500`}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
        >
          <div className="flex items-center space-x-3 mb-4">
            <Calendar className="w-6 h-6 text-green-500" />
            <h3 className={isDarkMode ? 'text-xl font-semibold text-gray-100' : 'text-xl font-semibold text-gray-900'}>
              Rendez-vous d'aujourd'hui ({stats.rdvAujourdhui.length})
            </h3>
          </div>
          <div className="space-y-3">
            {stats.rdvAujourdhui.map((rdv, index) => (
              <motion.div
                key={index}
                className={isDarkMode ? 'bg-gray-800 rounded-lg p-4' : 'bg-green-50 rounded-lg p-4 border border-green-200'}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + index * 0.1 }}
              >
                <div className="flex justify-between items-center">
                  <div className="flex items-center space-x-4">
                    <div className={isDarkMode ? 'w-12 h-12 bg-green-500 rounded-full flex items-center justify-center text-white font-bold' : 'w-12 h-12 bg-green-500 rounded-full flex items-center justify-center text-white font-bold'}>
                      {formatTime(rdv.dateheure)}
                    </div>
                    <div>
                      <p className={isDarkMode ? 'font-semibold text-gray-100' : 'font-semibold text-gray-900'}>
                        {rdv.patient.utilisateur.prenom} {rdv.patient.utilisateur.nom}
                      </p>
                      <p className={bodyText}>
                        Durée: {rdv.dureeMinutes} minutes
                      </p>
                    </div>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-sm font-medium ${statusBadge(rdv.statut)}`}>
                    {rdv.statut}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Graphique en barres - Rendez-vous par statut */}
        <motion.div
          className={panelClass}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5, duration: 0.6 }}
        >
          <h3 className={headingClass}>
            Rendez-vous par Statut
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

        {/* Graphique en barres - Activité par jour de la semaine */}
        <motion.div
          className={panelClass}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5, duration: 0.6 }}
        >
          <h3 className={headingClass}>
            Activité par Jour de la Semaine
          </h3>
          <div className="flex justify-between items-end h-48">
            {rdvParJourData.map((item, index) => (
              <AnimatedBar
                key={index}
                value={item.value}
                max={Math.max(...rdvParJourData.map(d => d.value), 1)}
                label={item.label}
                color="bg-indigo-500"
                delay={0.6 + index * 0.1}
              />
            ))}
          </div>
        </motion.div>
      </div>

      {/* Graphique linéaire des tendances */}
      <motion.div
        className={panelClass}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7, duration: 0.6 }}
      >
        <h3 className={headingClass}>
          Tendances des 7 derniers jours
        </h3>
        <AnimatedLineChart data={rdvTrendData} width={800} height={200} />
      </motion.div>

      {/* Rendez-vous récents */}
      {stats.rdvRecents.length > 0 && (
        <motion.div
          className={panelClass}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.6 }}
        >
          <h3 className={headingClass}>
            Rendez-vous Récents
          </h3>
          <div className="space-y-3">
            {stats.rdvRecents.slice(0, 5).map((rdv, index) => (
              <motion.div
                key={index}
                className={recentItemClass}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.9 + index * 0.1 }}
              >
                <div className="flex items-center space-x-4">
                  <div className={`w-3 h-3 rounded-full ${statusDot(rdv.statut)}`} />
                  <div>
                    <p className={isDarkMode ? 'font-medium text-gray-100' : 'font-medium text-gray-900'}>
                      {rdv.patient.utilisateur.prenom} {rdv.patient.utilisateur.nom}
                    </p>
                    <p className={bodyText}>
                      Durée: {rdv.dureeMinutes} minutes
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={bodyText}>
                    {formatDate(rdv.dateheure)}
                  </p>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusBadge(rdv.statut)}`}>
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
        <div className={panelClass + ' text-center hover:shadow-xl transition-shadow'}>
          <Users className={isDarkMode ? 'w-12 h-12 text-blue-400 mx-auto mb-4' : 'w-12 h-12 text-blue-500 mx-auto mb-4'} />
          <h4 className={isDarkMode ? 'font-semibold text-gray-100 mb-2' : 'font-semibold text-gray-900 mb-2'}>Mes Patients</h4>
          <p className={bodyText + ' text-sm mb-4'}>
            Gérez votre liste de patients
          </p>
          <Link to="/practicien/patients">
          <button className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors">
            Voir la liste
          </button>
          </Link>
        </div>

        <div className={panelClass + ' text-center hover:shadow-xl transition-shadow'}>
          <Clock className={isDarkMode ? 'w-12 h-12 text-yellow-400 mx-auto mb-4' : 'w-12 h-12 text-yellow-500 mx-auto mb-4'} />
          <h4 className={isDarkMode ? 'font-semibold text-gray-100 mb-2' : 'font-semibold text-gray-900 mb-2'}>File d'Attente</h4>
          <p className={bodyText + ' text-sm mb-4'}>
            Gérez les demandes en attente
          </p>
          <Link to="/practicien/waiting-list">
          <button className="bg-yellow-500 text-white px-4 py-2 rounded-lg hover:bg-yellow-600 transition-colors">
            Voir ({stats.general.fileAttente})
          </button>
          </Link>
        </div>

        <div className={panelClass + ' text-center hover:shadow-xl transition-shadow'}>
          <MessageSquare className={isDarkMode ? 'w-12 h-12 text-purple-400 mx-auto mb-4' : 'w-12 h-12 text-purple-500 mx-auto mb-4'} />
          <h4 className={isDarkMode ? 'font-semibold text-gray-100 mb-2' : 'font-semibold text-gray-900 mb-2'}>Messages</h4>
          <p className={bodyText + ' text-sm mb-4'}>
            Communiquez avec vos patients
          </p>
          <Link to="/practicien/messages">
          <button className="bg-purple-500 text-white px-4 py-2 rounded-lg hover:bg-purple-600 transition-colors">
            Ouvrir ({stats.general.messagesNonLus})
          </button>
          </Link>
        </div>
      </motion.div>

      {/* Statistiques de performance */}
      <motion.div
        className={panelClass}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.1, duration: 0.6 }}
      >
        <h3 className={headingClass}>
          Statistiques de Performance
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className={isDarkMode ? 'text-3xl font-bold text-green-400 mb-2' : 'text-3xl font-bold text-green-600 mb-2'}>
              {stats.rdvParStatut.find(r => r.statut === 'CONFIRME')?.count || 0}
            </div>
              <p className={bodyText}>Rendez-vous confirmés</p>
          </div>
          <div className="text-center">
              <div className={isDarkMode ? 'text-3xl font-bold text-blue-400 mb-2' : 'text-3xl font-bold text-blue-600 mb-2'}>
              {Math.round((stats.rdvParStatut.find(r => r.statut === 'CONFIRME')?.count || 0) / 
                Math.max(stats.general.totalRendezVous, 1) * 100)}%
            </div>
              <p className={bodyText}>Taux de confirmation</p>
          </div>
          <div className="text-center">
              <div className={isDarkMode ? 'text-3xl font-bold text-purple-400 mb-2' : 'text-3xl font-bold text-purple-600 mb-2'}>
              {stats.general.patientsUniques}
            </div>
              <p className={bodyText}>Patients actifs</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default PracticienDashboardStats;

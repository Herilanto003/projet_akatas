import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Shield, 
  User, 
  Stethoscope, 
  Eye,
  ArrowRight
} from 'lucide-react';

const DashboardDemo = () => {
  const [selectedRole, setSelectedRole] = useState(null);

  const roles = [
    {
      id: 'admin',
      name: 'Administrateur',
      icon: Shield,
      color: 'from-red-500 to-pink-600',
      description: 'Vue d\'ensemble complète de la plateforme',
      features: [
        'Statistiques globales (utilisateurs, revenus)',
        'Top produits les plus vendus',
        'Répartition des utilisateurs par rôle',
        'Tendances des 7 derniers jours',
        'Graphiques en barres et secteurs animés'
      ]
    },
    {
      id: 'patient',
      name: 'Patient',
      icon: User,
      color: 'from-blue-500 to-cyan-600',
      description: 'Tableau de bord personnel et activités',
      features: [
        'Rendez-vous personnels et prochains RDV',
        'Historique des commandes et dépenses',
        'Messages non lus',
        'Activité des 7 derniers jours',
        'Actions rapides (RDV, boutique, messages)'
      ]
    },
    {
      id: 'practicien',
      name: 'Praticien',
      icon: Stethoscope,
      color: 'from-green-500 to-emerald-600',
      description: 'Tableau de bord professionnel',
      features: [
        'Patients uniques et rendez-vous',
        'File d\'attente et messages',
        'Rendez-vous d\'aujourd\'hui',
        'Statistiques de performance',
        'Activité par jour de la semaine'
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* En-tête */}
        <motion.div
          className="text-center mb-12"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Tableaux de Bord Modernes
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Découvrez nos tableaux de bord interactifs avec des statistiques en temps réel, 
            des graphiques animés et un design moderne pour chaque type d'utilisateur.
          </p>
        </motion.div>

        {/* Sélection du rôle */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {roles.map((role, index) => {
            const Icon = role.icon;
            return (
              <motion.div
                key={role.id}
                className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${role.color} p-8 text-white cursor-pointer transform transition-all duration-300 hover:scale-105 hover:shadow-2xl`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1, duration: 0.6 }}
                onClick={() => setSelectedRole(role.id)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className="relative z-10">
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="p-3 bg-white/20 rounded-xl">
                      <Icon className="w-8 h-8" />
                    </div>
                    <h3 className="text-2xl font-bold">{role.name}</h3>
                  </div>
                  <p className="text-white/90 mb-6">{role.description}</p>
                  
                  <div className="space-y-2">
                    {role.features.slice(0, 3).map((feature, idx) => (
                      <div key={idx} className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-white/60 rounded-full" />
                        <span className="text-sm text-white/90">{feature}</span>
                      </div>
                    ))}
                    {role.features.length > 3 && (
                      <div className="text-sm text-white/70">
                        +{role.features.length - 3} autres fonctionnalités
                      </div>
                    )}
                  </div>
                </div>
                
                {/* Effet de brillance */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
              </motion.div>
            );
          })}
        </div>

        {/* Détails du rôle sélectionné */}
        {selectedRole && (
          <motion.div
            className="bg-white rounded-2xl shadow-xl p-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            {(() => {
              const role = roles.find(r => r.id === selectedRole);
              const Icon = role.icon;
              return (
                <div>
                  <div className="flex items-center space-x-4 mb-6">
                    <div className={`p-4 rounded-xl bg-gradient-to-br ${role.color} text-white`}>
                      <Icon className="w-8 h-8" />
                    </div>
                    <div>
                      <h2 className="text-3xl font-bold text-gray-900">{role.name}</h2>
                      <p className="text-gray-600">{role.description}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900 mb-4">
                        Fonctionnalités Principales
                      </h3>
                      <ul className="space-y-3">
                        {role.features.map((feature, index) => (
                          <motion.li
                            key={index}
                            className="flex items-start space-x-3"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                          >
                            <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0" />
                            <span className="text-gray-700">{feature}</span>
                          </motion.li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h3 className="text-xl font-semibold text-gray-900 mb-4">
                        Technologies Utilisées
                      </h3>
                      <div className="space-y-3">
                        {[
                          'React avec Hooks',
                          'Framer Motion pour les animations',
                          'Tailwind CSS pour le design',
                          'Graphiques SVG animés',
                          'API REST avec authentification',
                          'Base de données MySQL/Prisma'
                        ].map((tech, index) => (
                          <motion.div
                            key={index}
                            className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                          >
                            <div className="w-2 h-2 bg-green-500 rounded-full" />
                            <span className="text-gray-700">{tech}</span>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 flex justify-center">
                    <motion.button
                      className={`px-8 py-3 bg-gradient-to-r ${role.color} text-white rounded-xl font-semibold flex items-center space-x-2 hover:shadow-lg transition-all duration-300`}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <span>Voir le Tableau de Bord</span>
                      <ArrowRight className="w-5 h-5" />
                    </motion.button>
                  </div>
                </div>
              );
            })()}
          </motion.div>
        )}

        {/* Statistiques globales */}
        <motion.div
          className="mt-16 grid grid-cols-1 md:grid-cols-4 gap-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.6 }}
        >
          {[
            { label: 'Composants Créés', value: '15+', icon: '🧩' },
            { label: 'Graphiques Animés', value: '4', icon: '📊' },
            { label: 'Endpoints API', value: '3', icon: '🔌' },
            { label: 'Types d\'Utilisateurs', value: '3', icon: '👥' }
          ].map((stat, index) => (
            <motion.div
              key={index}
              className="bg-white rounded-xl p-6 text-center shadow-lg"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.9 + index * 0.1 }}
              whileHover={{ scale: 1.05 }}
            >
              <div className="text-3xl mb-2">{stat.icon}</div>
              <div className="text-2xl font-bold text-gray-900 mb-1">{stat.value}</div>
              <div className="text-gray-600 text-sm">{stat.label}</div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </div>
  );
};

export default DashboardDemo;

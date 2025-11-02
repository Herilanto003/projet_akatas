// src/pages/rdv/RdvAdminPage.jsx
import React, { useEffect, useState, useMemo } from "react";
import {
  api,
  rendezVousAPI,
  practiciensAPI,
  patientsAPI,
} from "../../services/api";

// Icônes SVG en ligne
const CalendarIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

const SearchIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const RefreshIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

const DeleteIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const DoctorIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const PatientIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
  </svg>
);

const STATUS_CONFIG = {
  EN_ATTENTE: { color: "bg-yellow-100 text-yellow-800 border-yellow-200", label: "En attente" },
  CONFIRMÉ: { color: "bg-green-100 text-green-800 border-green-200", label: "Confirmé" },
  REFUSÉ: { color: "bg-orange-100 text-orange-800 border-orange-200", label: "Refusé" },
  ANNULÉ: { color: "bg-red-100 text-red-800 border-red-200", label: "Annulé" },
  TERMINÉ: { color: "bg-blue-100 text-blue-800 border-blue-200", label: "Terminé" },
};

export default function RdvAdminPage({ isDarkMode = false }) {
  const [practiciens, setPracticiens] = useState([]);
  const [patients, setPatients] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [flash, setFlash] = useState("");

  const [filters, setFilters] = useState({
    practicienId: "",
    patientId: "",
    from: "",
    to: "",
    statut: "",
  });

  useEffect(() => {
    bootstrap();
  }, []);

  async function bootstrap() {
    setLoading(true);
    try {
      const [prRes, paRes] = await Promise.all([
        practiciensAPI.getAll(),
        patientsAPI.getAll()
      ]);
      
      setPracticiens(Array.isArray(prRes?.data) ? prRes.data : Array.isArray(prRes) ? prRes : []);
      setPatients(Array.isArray(paRes?.data) ? paRes.data : Array.isArray(paRes) ? paRes : []);
      await search();
    } catch (error) {
      setFlash("❌ Erreur lors du chargement des données");
      console.error("Bootstrap error:", error);
    } finally {
      setLoading(false);
    }
  }

  async function search() {
    setLoading(true);
    try {
      const { practicienId, patientId, from, to, statut } = filters;
      
      // Utilisation directe de l'API rendez-vous avec les bons paramètres
      const res = await rendezVousAPI.getAll({
        practicienId: practicienId || undefined,
        patientId: patientId || undefined,
        from: from || undefined,
        to: to || undefined,
        statut: statut || undefined,
      });
      
      // Gestion des différentes structures de réponse
      const data = res?.data?.data || res?.data || res?.items || res || [];
      setRows(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Search error:", error);
      setFlash("❌ Erreur lors de la recherche des rendez-vous");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }

  async function removeRendezVous(id) {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer ce rendez-vous ?")) return;
    
    try {
      await rendezVousAPI.delete(id);
      setFlash("✅ Rendez-vous supprimé avec succès");
      await search();
    } catch (error) {
      setFlash("❌ Erreur lors de la suppression");
      console.error("Delete error:", error);
    }
  }

  const filteredStats = useMemo(() => ({
    total: rows.length,
    confirmed: rows.filter(r => r.statut === "CONFIRMÉ").length,
    pending: rows.filter(r => r.statut === "EN_ATTENTE").length,
    completed: rows.filter(r => r.statut === "TERMINÉ").length,
  }), [rows]);

  const formatDateTime = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const SkeletonLoader = () => (
    <div className="space-y-4">
      {[...Array(5)].map((_, i) => (
        <div key={i} className={`${isDarkMode ? 'bg-gray-800 border border-gray-700 text-gray-200' : 'bg-white rounded-2xl border border-gray-100'} p-6 shadow-sm animate-pulse rounded-2xl`}>
          <div className="flex items-center justify-between mb-4">
            <div className="h-6 bg-gray-200 rounded w-32"></div>
            <div className="h-6 bg-gray-200 rounded w-24"></div>
          </div>
          <div className="space-y-2">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </div>
      ))}
    </div>
  );

  // Theme helpers
  const pageBg = isDarkMode
    ? 'min-h-screen bg-gradient-to-br from-neutral-900 via-slate-900 to-neutral-800 text-gray-100 py-8 px-4 sm:px-6 lg:px-8'
    : 'min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 py-8 px-4 sm:px-6 lg:px-8';
  const containerPanel = isDarkMode ? 'bg-gray-800/60 backdrop-blur-sm rounded-2xl border border-gray-700 p-6 shadow-lg mb-8' : 'bg-white/80 backdrop-blur-sm rounded-2xl border border-green-100 p-6 shadow-lg mb-8';
  const inputBg = isDarkMode ? 'bg-gray-700 text-gray-100' : 'bg-white';
  const inputBorder = isDarkMode ? 'border border-gray-600 focus:ring-0 focus:border-emerald-400 rounded-xl' : 'border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500';
  const primaryBtn = isDarkMode ? 'bg-gradient-to-br from-emerald-700 via-emerald-600 to-green-700 text-white' : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white';
  const secondaryBtn = isDarkMode ? 'bg-blue-700 text-white' : 'bg-gradient-to-br from-blue-500 to-blue-600 text-white';
  const statPanel = isDarkMode ? 'bg-gray-800/60 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-gray-700' : 'bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-green-100';
  const cardBg = isDarkMode ? 'bg-gray-800/60 backdrop-blur-sm rounded-2xl border border-gray-700 p-6 shadow-lg' : 'bg-white/80 backdrop-blur-sm rounded-2xl border border-green-100 p-6 shadow-lg';
  const headingText = isDarkMode ? 'text-gray-100' : 'text-gray-900';
  const subText = isDarkMode ? 'text-gray-300' : 'text-gray-600';
  const mutedBg = isDarkMode ? 'bg-gray-700' : 'bg-green-100';

  return (
    <div className={pageBg}>
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className={`absolute -inset-4 rounded-full blur-lg opacity-20 animate-pulse ${isDarkMode ? 'bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800' : 'bg-gradient-to-r from-green-500 via-green-600 to-green-700'}`}></div>
              <div className={`relative p-4 rounded-2xl shadow-2xl ${isDarkMode ? 'bg-emerald-800/20' : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700'}`}>
                <CalendarIcon />
              </div>
            </div>
          </div>
          
          <h1 className="text-4xl font-bold bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 bg-clip-text text-transparent mb-4">
            Gestion des Rendez-vous
          </h1>
          <p className={`${subText} text-lg max-w-2xl mx-auto`}>
            Gérez et suivez l'ensemble des rendez-vous de votre plateforme
          </p>
        </div>

        {/* Flash Messages */}
        {flash && (
          <div className={`mb-6 p-4 rounded-2xl shadow-lg ${primaryBtn}`}>
            <div className="flex items-center justify-between">
              <span className={`${isDarkMode ? 'text-gray-900 font-medium' : 'text-white'}`}>{flash}</span>
              <button onClick={() => setFlash("")} className={`${isDarkMode ? 'text-gray-200 hover:text-gray-100' : 'text-white hover:text-green-100'}`}>
                ×
              </button>
            </div>
          </div>
        )}

        {/* Search and Filters */}
        <div className={containerPanel}>
          <div className="grid grid-cols-1 lg:grid-cols-6 gap-4">
            <div className="lg:col-span-2">
              <select
                value={filters.practicienId}
                onChange={(e) => setFilters(s => ({ ...s, practicienId: e.target.value }))}
                className={`w-full px-4 py-3 ${inputBg} ${inputBorder} transition-all duration-300`}
              >
                <option value="">Tous les praticiens</option>
                {practiciens.map((p) => {
                  const u = p.utilisateur || {};
                  return (
                    <option key={p.id} value={p.id}>
                      Dr {u.prenom || ""} {u.nom || ""} {p.specialite ? `— ${p.specialite}` : ""}
                    </option>
                  );
                })}
              </select>
            </div>
            
            <div className="lg:col-span-2">
              <select
                value={filters.patientId}
                onChange={(e) => setFilters(s => ({ ...s, patientId: e.target.value }))}
                className={`w-full px-4 py-3 ${inputBg} ${inputBorder} transition-all duration-300`}
              >
                <option value="">Tous les patients</option>
                {patients.map((pt) => {
                  const u = pt.utilisateur || {};
                  return (
                    <option key={pt.id} value={pt.id}>
                      {u.prenom || ""} {u.nom || ""}
                    </option>
                  );
                })}
              </select>
            </div>
            
            <div>
              <select
                value={filters.statut}
                onChange={(e) => setFilters(s => ({ ...s, statut: e.target.value }))}
                className={`w-full px-4 py-3 ${inputBg} ${inputBorder} transition-all duration-300`}
              >
                <option value="">Tous les statuts</option>
                {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                  <option key={key} value={key}>{config.label}</option>
                ))}
              </select>
            </div>
            
            <div className="flex gap-2">
              <button 
                onClick={search}
                className={`flex-1 py-3 px-4 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2 ${primaryBtn}`}
              >
                <SearchIcon />
                Rechercher
              </button>
              <button 
                onClick={bootstrap}
                className={`flex-1 py-3 px-4 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2 ${secondaryBtn}`}
              >
                <RefreshIcon />
                Actualiser
              </button>
            </div>
          </div>

          {/* Date Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Date de début</label>
              <input
                type="date"
                value={filters.from}
                onChange={(e) => setFilters(s => ({ ...s, from: e.target.value }))}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Date de fin</label>
              <input
                type="date"
                value={filters.to}
                onChange={(e) => setFilters(s => ({ ...s, to: e.target.value }))}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={() => setFilters({ practicienId: "", patientId: "", from: "", to: "", statut: "" })}
                className="w-full bg-gray-500 text-white py-3 px-4 rounded-xl font-semibold hover:bg-gray-600 transform hover:scale-105 active:scale-95 transition-all duration-300"
              >
                Réinitialiser
              </button>
            </div>
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className={statPanel + ' transform hover:scale-105 transition duration-300'}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm ${subText}`}>Total RDV</p>
                <p className="text-3xl font-bold text-green-600">{filteredStats.total}</p>
              </div>
              <div className="p-2 rounded-xl bg-green-100">
                <CalendarIcon />
              </div>
            </div>
          </div>
          
          <div className={statPanel + ' transform hover:scale-105 transition duration-300'}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm ${subText}`}>Confirmés</p>
                <p className="text-3xl font-bold text-blue-600">{filteredStats.confirmed}</p>
              </div>
              <div className="p-2 rounded-xl bg-blue-100">
                <DoctorIcon />
              </div>
            </div>
          </div>
          
          <div className={statPanel + ' transform hover:scale-105 transition duration-300'}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm ${subText}`}>En attente</p>
                <p className="text-3xl font-bold text-yellow-600">{filteredStats.pending}</p>
              </div>
              <div className="p-2 rounded-xl bg-yellow-100">
                <PatientIcon />
              </div>
            </div>
          </div>
          
          <div className={statPanel + ' transform hover:scale-105 transition duration-300'}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-sm ${subText}`}>Terminés</p>
                <p className="text-3xl font-bold text-purple-600">{filteredStats.completed}</p>
              </div>
              <div className="p-2 rounded-xl bg-purple-100">
                <CalendarIcon />
              </div>
            </div>
          </div>
        </div>

        {/* Rendez-vous List */}
        {loading ? (
          <SkeletonLoader />
        ) : rows.length === 0 ? (
          <div className="text-center py-20">
            <div className="max-w-md mx-auto">
                <div className={`w-24 h-24 rounded-full ${mutedBg} flex items-center justify-center mx-auto mb-6`}>
                  <CalendarIcon />
                </div>
                <h3 className={`text-2xl font-bold mb-2 ${headingText}`}>
                  Aucun rendez-vous trouvé
                </h3>
                <p className={`${subText} mb-6`}>
                  Aucun rendez-vous ne correspond à vos critères de recherche.
                </p>
                <button
                  onClick={() => setFilters({ practicienId: "", patientId: "", from: "", to: "", statut: "" })}
                  className={`px-6 py-3 rounded-2xl font-semibold transform hover:scale-105 transition-all duration-300 ${primaryBtn}`}
                >
                  Voir tous les rendez-vous
                </button>
              </div>
          </div>
        ) : (
            <div className="space-y-6">
              {rows.map((rv) => {
              const praticien = rv.practicien?.utilisateur || {};
              const patient = rv.patient?.utilisateur || {};
              const statusConfig = STATUS_CONFIG[rv.statut] || STATUS_CONFIG.EN_ATTENTE;
              
              return (
                <div
                  key={rv.id}
                    className={cardBg + ' hover:shadow-xl transform hover:scale-105 transition-all duration-300 group'}
                  >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-xl ${isDarkMode ? 'bg-gradient-to-br from-emerald-700 to-emerald-600' : 'bg-gradient-to-br from-green-500 to-green-600'}`}>
                        <CalendarIcon />
                      </div>
                      <div>
                          <h3 className={`text-xl font-bold ${headingText}`}>
                            Rendez-vous #{rv.id}
                          </h3>
                          <p className="text-lg font-semibold text-green-600">
                            {formatDateTime(rv.dateheure)}
                          </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                        <span className={`px-4 py-2 rounded-full text-sm font-semibold border ${isDarkMode ? statusConfig.color.replace(/bg-(\w+)-100/, 'bg-$1-900').replace(/text-(\w+)-800/, 'text-$1-300').replace(/border-(\w+)-200/, 'border-$1-700') : statusConfig.color}`}>
                          {statusConfig.label}
                        </span>
                      <button
                        onClick={() => removeRendezVous(rv.id)}
                          className={`${isDarkMode ? 'p-2 bg-red-900 text-red-200 rounded-lg hover:bg-red-800' : 'p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200'} transform hover:scale-105 transition-all duration-300`}
                        title="Supprimer"
                      >
                        <DeleteIcon />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className={`flex items-center gap-3 p-4 ${isDarkMode ? 'bg-gray-700 rounded-xl' : 'bg-gray-50 rounded-xl'}`}>
                        <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-blue-900 text-blue-200' : 'bg-blue-100 text-blue-600'}`}>
                        <DoctorIcon />
                      </div>
                      <div>
                          <p className={`text-sm ${subText}`}>Praticien</p>
                          <p className={`font-semibold ${headingText}`}>
                            Dr {praticien.prenom || ""} {praticien.nom || ""}
                          </p>
                          {rv.practicien?.specialite && (
                            <p className={`text-sm ${subText}`}>{rv.practicien.specialite}</p>
                          )}
                      </div>
                    </div>

                      <div className={`flex items-center gap-3 p-4 ${isDarkMode ? 'bg-gray-700 rounded-xl' : 'bg-gray-50 rounded-xl'}`}>
                        <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-green-900 text-green-200' : 'bg-green-100 text-green-600'}`}>
                        <PatientIcon />
                      </div>
                      <div>
                          <p className={`text-sm ${subText}`}>Patient</p>
                          <p className={`font-semibold ${headingText}`}>
                            {patient.prenom || ""} {patient.nom || ""}
                          </p>
                          {patient.email && (
                            <p className={`text-sm ${subText}`}>{patient.email}</p>
                          )}
                      </div>
                    </div>
                  </div>

                  {rv.motif && (
                      <div className={`${isDarkMode ? 'mt-4 p-4 bg-yellow-900/20 border border-yellow-700 rounded-xl' : 'mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-xl'}`}>
                        <p className={`text-sm font-semibold ${isDarkMode ? 'text-yellow-300' : 'text-yellow-800'}`}>Motif:</p>
                        <p className={`${isDarkMode ? 'text-yellow-200' : 'text-yellow-700'}`}>{rv.motif}</p>
                      </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Footer */}
        {!loading && rows.length > 0 && (
          <div className="text-center mt-12 pt-8 border-t border-gray-200">
            <p className="text-gray-600 text-sm">
              {rows.length} rendez-vous affiché{rows.length > 1 ? 's' : ''} • 
              Dernière mise à jour : {new Date().toLocaleTimeString('fr-FR')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
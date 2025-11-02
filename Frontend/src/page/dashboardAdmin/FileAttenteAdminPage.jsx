import React from "react";
import { practiciensAPI, fileAttenteAPI, unbox } from "../../services/api";

// Icônes SVG en ligne
const RefreshIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

const NotificationIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM4.93 4.93l9.07 9.07-9.07 9.07L4.93 4.93z" />
  </svg>
);

const UserIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const CalendarIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

const FilterIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
  </svg>
);

const STATUS_CONFIG = {
  EN_ATTENTE: { color: "bg-yellow-100 text-yellow-800 border-yellow-200", label: "En attente" },
  NOTIFIE: { color: "bg-blue-100 text-blue-800 border-blue-200", label: "Notifié" },
  ACCEPTE: { color: "bg-green-100 text-green-800 border-green-200", label: "Accepté" },
  REFUSE: { color: "bg-red-100 text-red-800 border-red-200", label: "Refusé" },
  EXPIRE: { color: "bg-gray-100 text-gray-800 border-gray-200", label: "Expiré" },
};

export default function FileAttenteAdminPage({ isDarkMode = false }) {
  const [practiciens, setPracticiens] = React.useState([]);
  const [filters, setFilters] = React.useState({
    practicienId: "",
    day: new Date().toISOString().slice(0,10),
    statut: "TOUT",
  });
  const [rows, setRows] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [snack, setSnack] = React.useState({ open:false, msg:"", sev:"success" });

  function toast(msg, sev="success"){ setSnack({ open:true, msg, sev }); }

  // Theme helpers
  const pageBg = isDarkMode
    ? 'bg-gradient-to-br from-neutral-900 via-neutral-800 to-slate-900 text-gray-100'
    : 'bg-gradient-to-br from-green-50 via-white to-emerald-50 text-gray-900';
  const panelBg = isDarkMode ? 'bg-gray-800/70 border-gray-700' : 'bg-white/80 border-green-100';
  const cardHover = isDarkMode ? 'hover:shadow-lg' : 'shadow-lg';
  const headingText = isDarkMode ? 'text-gray-100' : 'text-gray-900';
  const subText = isDarkMode ? 'text-gray-300' : 'text-gray-600';
  const inputBg = isDarkMode ? 'bg-gray-700 text-gray-100' : 'bg-white';
  const inputBorder = isDarkMode ? 'border-gray-600 focus:ring-0 focus:border-emerald-400' : 'border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-green-500';
  const primaryBtn = isDarkMode
    ? 'bg-gradient-to-br from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white'
    : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white';
  const neutralBtn = isDarkMode ? 'bg-gray-700 text-gray-100 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200';

  React.useEffect(() => {
    (async () => {
      try {
        const pr = unbox(await practiciensAPI.getPublic());
        const list = Array.isArray(pr) ? pr : (pr?.data || []);
        setPracticiens(list);
        if (list.length && !filters.practicienId) {
          setFilters((s)=>({ ...s, practicienId: list[0].id }));
        }
      } catch {
        toast("Impossible de charger les praticiens", "error");
      }
    })();
  }, []);

  React.useEffect(() => { if (filters.practicienId) load(); }, [filters.practicienId, filters.day, filters.statut]);

  async function load() {
    setLoading(true);
    try {
      const data = unbox(
        await fileAttenteAPI.listByPracticien(
          Number(filters.practicienId),
          { date: filters.day || undefined }
        )
      );
      let list = Array.isArray(data) ? data : (data?.items || []);
      if (filters.statut && filters.statut !== "TOUT") {
        list = list.filter(x => x.statut === filters.statut);
      }
      setRows(list);
    } catch (e) {
      toast(e?.response?.data?.message || "Erreur lors du chargement", "error");
    } finally {
      setLoading(false);
    }
  }

  async function dequeueNext() {
    if (!filters.practicienId) return toast("Choisis un praticien", "warning");
    const candidates = rows.filter(r => r.statut === "EN_ATTENTE");
    if (!candidates.length) return toast("Aucun patient en attente", "info");

    const next = candidates.reduce((best, x) => {
      const bpos = best?.position ?? 9999;
      const xpos = x?.position ?? 9999;
      if (xpos < bpos) return x;
      if (xpos === bpos) return new Date(x.createdAt) < new Date(best.createdAt) ? x : best;
      return best;
    });

    try {
      await fileAttenteAPI.notify(next.id);
      toast("Prochain patient notifié avec succès !");
      await load();
    } catch (e) {
      toast(e?.response?.data?.message || "Échec notification", "error");
    }
  }

  const StatusBadge = ({ status }) => {
    // adapt badge colors for dark mode (use subtler bg with borders)
    const base = STATUS_CONFIG[status] || STATUS_CONFIG.EN_ATTENTE;
    const darkMap = {
      'bg-yellow-100 text-yellow-800 border-yellow-200': 'bg-yellow-900 text-yellow-300 border-yellow-700',
      'bg-blue-100 text-blue-800 border-blue-200': 'bg-blue-900 text-blue-300 border-blue-700',
      'bg-green-100 text-green-800 border-green-200': 'bg-green-900 text-green-300 border-green-700',
      'bg-red-100 text-red-800 border-red-200': 'bg-red-900 text-red-300 border-red-700',
      'bg-gray-100 text-gray-800 border-gray-200': 'bg-gray-800 text-gray-300 border-gray-700',
    };
    const color = isDarkMode ? (darkMap[base.color] || 'bg-gray-800 text-gray-300 border-gray-700') : base.color;
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${color}`}>
        {base.label}
      </span>
    );
  };

  const formatDate = (dateString) => {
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
      {[...Array(3)].map((_, i) => (
        <div key={i} className={`${panelBg} rounded-2xl p-6 shadow-sm animate-pulse`}>
          <div className="flex items-center justify-between mb-4">
            <div className="h-6 bg-gray-200/30 rounded w-48"></div>
            <div className="h-6 bg-gray-200/30 rounded w-20"></div>
          </div>
          <div className="h-4 bg-gray-200/30 rounded mb-2"></div>
          <div className="h-4 bg-gray-200/30 rounded w-3/4"></div>
        </div>
      ))}
    </div>
  );

  const getWaitingCount = () => rows.filter(r => r.statut === "EN_ATTENTE").length;
  const getNotifiedCount = () => rows.filter(r => r.statut === "NOTIFIE").length;

  return (
    <div className={`min-h-screen py-8 px-4 sm:px-6 lg:px-8 ${pageBg}`}>
      <div className="max-w-6xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className={`absolute -inset-4 rounded-full blur-lg opacity-20 ${isDarkMode ? 'bg-gradient-to-r from-emerald-700 to-emerald-800' : 'bg-gradient-to-r from-green-500 via-green-600 to-green-700'} `}></div>
              <div className={`relative p-4 rounded-2xl ${isDarkMode ? 'bg-emerald-700/20' : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700'} shadow-2xl`}>
                <UserIcon />
              </div>
            </div>
          </div>

          <h1 className={`text-4xl font-bold bg-clip-text text-transparent mb-4 ${isDarkMode ? 'bg-gradient-to-r from-emerald-300 to-emerald-200' : 'bg-gradient-to-r from-green-600 via-green-700 to-emerald-800'}`}>
            Gestion des Files d'Attente
          </h1>
          <p className={`${subText} text-lg max-w-2xl mx-auto`}>
            Gérez et supervisez les files d'attente de tous les praticiens
          </p>
        </div>

        {/* Filtres et Contrôles */}
        <div className={`${panelBg} backdrop-blur-sm rounded-2xl p-6 ${cardHover} mb-8`}>
          <div className="flex items-center gap-3 mb-6">
            <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-emerald-700' : 'bg-gradient-to-br from-green-500 to-green-600'}`}>
              <FilterIcon />
            </div>
            <h2 className={`text-2xl font-bold ${headingText}`}>Filtres et Actions</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div>
              <label className={`block text-sm font-semibold mb-2 ${subText}`}>
                <UserIcon className="inline w-4 h-4 mr-1" />
                Praticien
              </label>
              <select
                value={filters.practicienId}
                onChange={(e) => setFilters((s) => ({ ...s, practicienId: e.target.value }))}
                className={`w-full px-4 py-3 rounded-xl transition-all duration-300 ${inputBg} ${inputBorder} ${isDarkMode ? 'placeholder-gray-300' : ''}`}
              >
                {practiciens.map(p => (
                  <option key={p.id} value={p.id}>
                    {(p.utilisateur?.prenom || "") + " " + (p.utilisateur?.nom || "")} — {p.specialite || ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={`block text-sm font-semibold mb-2 ${subText}`}>
                <CalendarIcon className="inline w-4 h-4 mr-1" />
                Jour
              </label>
              <input
                type="date"
                value={filters.day}
                onChange={(e) => setFilters((s) => ({ ...s, day: e.target.value }))}
                className={`w-full px-4 py-3 rounded-xl transition-all duration-300 ${inputBg} ${inputBorder}`}
              />
            </div>

            <div>
              <label className={`block text-sm font-semibold mb-2 ${subText}`}>
                Statut
              </label>
              <select
                value={filters.statut}
                onChange={(e) => setFilters((s) => ({ ...s, statut: e.target.value }))}
                className={`w-full px-4 py-3 rounded-xl transition-all duration-300 ${inputBg} ${inputBorder}`}
              >
                <option value="TOUT">Tous les statuts</option>
                {["EN_ATTENTE","NOTIFIE","ACCEPTE","REFUSE","EXPIRE"].map(s => (
                  <option key={s} value={s}>
                    {STATUS_CONFIG[s]?.label || s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <button
              onClick={load}
              disabled={loading || !filters.practicienId}
              className={`${neutralBtn} px-6 py-3 rounded-xl font-semibold transform hover:scale-105 active:scale-95 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2`}
            >
              <RefreshIcon />
              Actualiser
            </button>

            <button
              onClick={dequeueNext}
              disabled={loading || !filters.practicienId || getWaitingCount() === 0}
              className={`${primaryBtn} px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2 flex-1`}
            >
              <NotificationIcon />
              Notifier le prochain patient ({getWaitingCount()} en attente)
            </button>
          </div>
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className={`${panelBg} rounded-2xl p-6 ${cardHover}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`${subText} text-sm`}>Total Entrées</p>
                <p className={`text-3xl font-bold ${headingText}`}>{rows.length}</p>
              </div>
              <UserIcon />
            </div>
          </div>
          <div className={`${panelBg} rounded-2xl p-6 ${cardHover}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`${subText} text-sm`}>En Attente</p>
                <p className="text-3xl font-bold text-yellow-500">{getWaitingCount()}</p>
              </div>
              <NotificationIcon />
            </div>
          </div>
          <div className={`${panelBg} rounded-2xl p-6 ${cardHover}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`${subText} text-sm`}>Notifiés</p>
                <p className="text-3xl font-bold text-blue-400">{getNotifiedCount()}</p>
              </div>
              <CalendarIcon />
            </div>
          </div>
          <div className={`${panelBg} rounded-2xl p-6 ${cardHover}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`${subText} text-sm`}>Traités</p>
                <p className="text-3xl font-bold text-green-400">
                  {rows.filter(r => ["ACCEPTE", "REFUSE", "EXPIRE"].includes(r.statut)).length}
                </p>
              </div>
              <FilterIcon />
            </div>
          </div>
        </div>

        {/* Résultats */}
        <div className={`${panelBg} rounded-2xl p-6 ${cardHover}`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-emerald-700' : 'bg-gradient-to-br from-green-500 to-green-600'}`}>
                <UserIcon />
              </div>
              <h2 className={`text-2xl font-bold ${headingText}`}>Patients en File d'Attente</h2>
            </div>
            <div className={`${subText} text-sm`}>
              {rows.length} résultat{rows.length > 1 ? 's' : ''}
            </div>
          </div>

          {loading ? (
            <SkeletonLoader />
          ) : (!rows || rows.length === 0) ? (
            <div className="text-center py-12">
              <div className={`${isDarkMode ? 'bg-gray-700/40' : 'bg-gradient-to-br from-green-100 to-green-200'} w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-4`}>
                <UserIcon />
              </div>
              <h3 className={`text-2xl font-bold mb-2 ${headingText}`}>Aucune entrée</h3>
              <p className={`${subText}`}>
                Aucune entrée trouvée pour les filtres sélectionnés.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {rows.map((it) => (
                <div
                  key={it.id}
                  className={`${panelBg} border ${isDarkMode ? 'border-gray-700' : 'border-gray-200'} rounded-xl p-6 ${cardHover} transform hover:scale-105 transition-all duration-300 group`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className={`font-bold text-lg ${headingText}`}>
                          {it.patient?.utilisateur?.prenom || ""} {it.patient?.utilisateur?.nom || ""}
                        </h3>
                        <StatusBadge status={it.statut} />
                      </div>

                      <div className={`${subText} text-sm space-y-1`}>
                        <p>📅 {it.dateKey ? new Date(it.dateKey).toLocaleDateString("fr-FR") : "File générale"}</p>
                        <p>📍 Position: {it.position}</p>
                        <p>⏰ Créé le {formatDate(it.createdAt)}</p>
                        {it.pourQuand && (
                          <p>🎯 Souhait: {new Date(it.pourQuand).toLocaleTimeString("fr-FR", {hour:"2-digit", minute:"2-digit"})}</p>
                        )}
                      </div>
                    </div>

                    {it.statut === "EN_ATTENTE" && (
                      <button
                        onClick={() => {
                          fileAttenteAPI.notify(it.id)
                            .then(() => {
                              toast("Patient notifié avec succès !");
                              load();
                            })
                            .catch(() => toast("Erreur lors de la notification", "error"));
                        }}
                        className={`${primaryBtn} px-4 py-2 rounded-lg font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center gap-2`}
                      >
                        <NotificationIcon />
                        Notifier
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Snackbar/Toast */}
        {snack.open && (
          <div className={`fixed bottom-4 right-4 px-6 py-4 rounded-xl shadow-2xl transform transition-all duration-300 ${
            snack.sev === 'success' ? (isDarkMode ? 'bg-emerald-600 text-gray-900' : 'bg-green-500 text-white') :
            snack.sev === 'error' ? (isDarkMode ? 'bg-red-600 text-white' : 'bg-red-500 text-white') :
            snack.sev === 'warning' ? (isDarkMode ? 'bg-yellow-700 text-gray-900' : 'bg-yellow-500 text-white') : (isDarkMode ? 'bg-blue-700 text-white' : 'bg-blue-500 text-white')
          }`}>
            <div className="flex items-center gap-2">
              <span>{snack.msg}</span>
              <button
                onClick={() => setSnack(s => ({ ...s, open: false }))}
                className="ml-2 hover:opacity-70 transition-opacity"
              >
                ×
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
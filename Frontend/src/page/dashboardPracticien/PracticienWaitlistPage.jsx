import React from "react";
import { practiciensAPI, fileAttenteAPI, rendezVousAPI, unbox } from "../../services/api";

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

const CheckIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);

const CloseIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const CalendarIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>
);

const ClockIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const UserIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const STATUS_CONFIG = {
  EN_ATTENTE: { color: "bg-yellow-100 text-yellow-800 border-yellow-200", label: "En attente" },
  NOTIFIE: { color: "bg-blue-100 text-blue-800 border-blue-200", label: "Notifié" },
  ACCEPTE: { color: "bg-green-100 text-green-800 border-green-200", label: "Accepté" },
  REFUSE: { color: "bg-red-100 text-red-800 border-red-200", label: "Refusé" },
  EXPIRE: { color: "bg-gray-100 text-gray-800 border-gray-200", label: "Expiré" },
};

function localDateTimeToISO(dateStr, timeStr) {
  if (!dateStr || !timeStr) return null;
  const [y,m,d] = dateStr.split("-").map(Number);
  const [hh,mm] = timeStr.split(":").map(Number);
  const dt = new Date(y, (m||1)-1, d||1, hh||0, mm||0, 0, 0);
  return dt.toISOString();
}

export default function PracticienWaitlistPage({ isDarkMode = false }) {
  const [practicienId, setPracticienId] = React.useState(null);
  const [date, setDate] = React.useState(() => new Date().toISOString().slice(0,10));
  const [items, setItems] = React.useState([]);
  const [snack, setSnack] = React.useState({ open: false, msg: "", sev: "success" });

  const [accept, setAccept] = React.useState({
    open: false, id: null, practicienId: null,
    date: "", time: "", duree: 30, slots: [], loading: false
  });
  const [notifyModal, setNotifyModal] = React.useState({ open: false, id: null, message: "", time: "" });

  function toast(msg, sev="success"){ setSnack({ open:true, msg, sev}); }

  // 1) Récupérer MON profil praticien (id)
  React.useEffect(() => {
    (async () => {
      try {
        const me = unbox(await practiciensAPI.getMe());
        if (me?.id) setPracticienId(me.id);
        else toast("Profil praticien manquant : créez votre profil", "warning");
      } catch {
        toast("Impossible de charger le profil praticien", "error");
      }
    })();
  }, []);

  // 2) charger la file quand praticienId + date sont connus
  React.useEffect(() => { if (practicienId) reload(); }, [practicienId, date]);

  async function reload() {
    try {
      const data = unbox(await fileAttenteAPI.listByPracticien(practicienId, { date }));
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      toast(e?.response?.data?.message || "Impossible de charger la file", "error");
    }
  }

  async function actionNotify(id) {
    // Open notify modal with current id
    setNotifyModal({ open: true, id, message: "", time: "" });
  }

  async function doNotify() {
    if (!notifyModal.id) return toast("Aucune demande sélectionnée", "error");
    // build payload: include message and optionally a proposed time (iso)
    const payload = { message: notifyModal.message };
    if (notifyModal.time) {
      // If user entered a time (HH:MM) assume today or keep as-is; backend should interpret
      payload.proposedTime = notifyModal.time; // keep simple, backend may accept ISO or HH:MM
    }

    try {
      await fileAttenteAPI.notify(notifyModal.id, payload);
      toast("Patient notifié avec succès");
      setNotifyModal({ open: false, id: null, message: "", time: "" });
      await reload();
    } catch (e) {
      toast(e?.response?.data?.message || "Notification impossible", "error");
    }
  }

  function openAccept(it) {
    setAccept({
      open: true,
      id: it.id,
      practicienId: it.practicienId,
      date: date || new Date().toISOString().slice(0,10),
      time: "",
      duree: 30,
      slots: [],
      loading: false
    });
  }

  async function loadSlots() {
    if (!accept.practicienId || !accept.date) return;
    setAccept((s) => ({ ...s, loading: true }));
    try {
      const res = await rendezVousAPI.getAvailability({
        practicienId: Number(accept.practicienId),
        day: accept.date,
        slotMinutes: Number(accept.duree) || 30,
        start: "08:00",
        end: "18:00",
      });
      const slots = res?.data?.slots || res?.slots || [];
      setAccept((s) => ({ ...s, slots, time: "" }));
    } catch (e) {
      toast(e?.response?.data?.message || "Erreur chargement créneaux", "error");
    } finally {
      setAccept((s) => ({ ...s, loading: false }));
    }
  }

  async function doAccept() {
    const iso = localDateTimeToISO(accept.date, accept.time);
    if (!iso) return toast("Choisissez date et heure", "warning");
    try {
      await fileAttenteAPI.accept(accept.id, { dateheure: iso, dureeMinutes: Number(accept.duree) || 30 });
      toast("RDV créé et file mise à jour avec succès !");
      setAccept((s) => ({ ...s, open: false }));
      await reload();
    } catch (e) {
      toast(e?.response?.data?.message || "Acceptation impossible", "error");
    }
  }

  async function actionRefuse(id) {
    try {
      await fileAttenteAPI.refuse(id, {});
      toast("Demande refusée");
      await reload();
    } catch (e) {
      toast(e?.response?.data?.message || "Refus impossible", "error");
    }
  }

  const StatusBadge = ({ status }) => {
      const getStatusConfig = (s, dark = false) => {
        const base = STATUS_CONFIG[s] || STATUS_CONFIG.EN_ATTENTE;
        if (!dark) return base;
        const color = base.color
          .replace('bg-yellow-100', 'bg-yellow-900')
          .replace('text-yellow-800', 'text-yellow-200')
          .replace('border-yellow-200', 'border-yellow-800')
          .replace('bg-blue-100', 'bg-blue-900')
          .replace('text-blue-800', 'text-blue-200')
          .replace('border-blue-200', 'border-blue-800')
          .replace('bg-green-100', 'bg-emerald-900')
          .replace('text-green-800', 'text-emerald-200')
          .replace('border-green-200', 'border-emerald-800')
          .replace('bg-red-100', 'bg-red-700')
          .replace('text-red-800', 'text-red-200')
          .replace('border-red-200', 'border-red-800')
          .replace('bg-gray-100', 'bg-slate-700')
          .replace('text-gray-800', 'text-slate-200')
          .replace('border-gray-200', 'border-gray-700');
        return { ...base, color };
      };

      const config = getStatusConfig(status, isDarkMode);
      return (
        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${config.color}`}>
          {config.label}
        </span>
      );
  };

    // Theme helpers
    const rootClass = isDarkMode ? 'min-h-screen bg-slate-900 text-slate-100 py-8 px-4 sm:px-6 lg:px-8' : 'min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 py-8 px-4 sm:px-6 lg:px-8';
    const cardClass = isDarkMode ? 'bg-slate-800/60 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-gray-700' : 'bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-green-100';
    const statCardClass = isDarkMode ? 'bg-slate-800/60 rounded-2xl p-4 shadow-lg' : 'bg-white/80 rounded-2xl p-4 shadow-lg';
    const inputClass = isDarkMode ? 'px-4 py-3 rounded-xl bg-slate-800 border border-gray-700 text-slate-100 focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 transition-all duration-300' : 'px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300';
    const btnPrimary = isDarkMode ? 'bg-emerald-600 text-slate-900 px-4 py-2 rounded-lg font-semibold shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center gap-2' : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white px-4 py-2 rounded-lg font-semibold shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center gap-2';
    const btnDanger = isDarkMode ? 'bg-red-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-700 transition-all duration-300 flex items-center gap-2' : 'bg-red-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-600 transition-all duration-300 flex items-center gap-2';
    const btnNotify = isDarkMode ? 'bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-800 transition-all duration-300 flex items-center gap-2' : 'bg-blue-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-600 transition-all duration-300 flex items-center gap-2';
    const btnGhost = isDarkMode ? 'bg-slate-700 text-slate-100 px-4 py-2 rounded-lg font-semibold hover:bg-slate-600 transition-all duration-300' : 'bg-gray-100 text-gray-700 px-4 py-2 rounded-lg font-semibold hover:bg-gray-200 transition-all duration-300';

  return (
    <div className={rootClass}>
      <div className="max-w-6xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="absolute -inset-4 bg-gradient-to-r from-green-500 via-green-600 to-green-700 rounded-full blur-lg opacity-20 animate-pulse"></div>
              <div className="relative bg-gradient-to-br from-green-500 via-green-600 to-green-700 p-4 rounded-2xl shadow-2xl">
                <UserIcon />
              </div>
            </div>
          </div>
          
          <h1 className={`text-4xl font-bold mb-4 ${isDarkMode ? 'bg-gradient-to-r from-emerald-500 to-emerald-700 bg-clip-text text-transparent' : 'bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 bg-clip-text text-transparent'}`}>
            File d'Attente
          </h1>
          <p className={`${isDarkMode ? 'text-slate-300' : 'text-gray-600'} text-lg max-w-2xl mx-auto`}>
            Gérez les demandes de rendez-vous de vos patients
          </p>
        </div>

        {/* Contrôles */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                <CalendarIcon className="inline w-4 h-4 mr-1" />
                Jour de consultation
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <button
              onClick={reload}
              disabled={!practicienId}
              className={`mt-6 p-3 rounded-xl ${isDarkMode ? 'bg-slate-700 text-slate-100 hover:bg-slate-600' : 'bg-green-100 text-green-600 hover:bg-green-200'} transition-colors disabled:opacity-50`}
              title="Actualiser"
            >
              <RefreshIcon />
            </button>
          </div>
          
          {/* Statistiques */}
          <div className="flex flex-wrap gap-4">
            <div className={statCardClass}>
              <div className={`text-2xl font-bold ${isDarkMode ? 'text-slate-100' : 'text-gray-900'}`}>{items.length}</div>
              <div className={`${isDarkMode ? 'text-slate-300' : 'text-sm text-gray-600'}`}>Demandes totales</div>
            </div>
            <div className={statCardClass}>
              <div className={`text-2xl font-bold ${isDarkMode ? 'text-yellow-300' : 'text-yellow-600'}`}>
                {items.filter(item => item.statut === "EN_ATTENTE").length}
              </div>
              <div className={`${isDarkMode ? 'text-slate-300' : 'text-sm text-gray-600'}`}>En attente</div>
            </div>
          </div>
        </div>

        {/* Liste des demandes */}
        <div className={cardClass}>
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
              <NotificationIcon />
            </div>
            <h2 className={`text-2xl font-bold ${isDarkMode ? 'text-slate-100' : 'text-gray-900'}`}>Demandes en attente</h2>
          </div>

          {!practicienId ? (
            <div className="text-center py-12">
              <div className={`${isDarkMode ? 'w-24 h-24 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4' : 'w-24 h-24 bg-gradient-to-br from-green-100 to-green-200 rounded-full flex items-center justify-center mx-auto mb-4'}`}>
                <UserIcon />
              </div>
              <p className={`${isDarkMode ? 'text-slate-300' : 'text-gray-600'} text-lg`}>Profil praticien introuvable.</p>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-12">
              <div className={`${isDarkMode ? 'w-24 h-24 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4' : 'w-24 h-24 bg-gradient-to-br from-green-100 to-green-200 rounded-full flex items-center justify-center mx-auto mb-4'}`}>
                <CheckIcon />
              </div>
              <p className={`${isDarkMode ? 'text-slate-300' : 'text-gray-600'} text-lg`}>Aucune demande dans la file pour ce jour.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((it) => {
                const u = it.patient?.utilisateur || {};
                const jour = it.dateKey ? new Date(it.dateKey).toLocaleDateString("fr-FR") : "Générale";
                
                return (
                  <div
                    key={it.id}
                    className={`${isDarkMode ? 'bg-slate-800 border border-gray-700' : 'bg-white border border-gray-200'} rounded-xl p-6 shadow-sm hover:shadow-md transform hover:scale-105 transition-all duration-300 group`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-bold text-gray-900 text-lg">
                            <span className={`${isDarkMode ? 'text-slate-100' : 'text-gray-900'}`}>{u.prenom || ""} {u.nom || ""}</span>
                          </h3>
                          <StatusBadge status={it.statut} />
                        </div>
                        
                        <div className={`${isDarkMode ? 'text-slate-300' : 'text-sm text-gray-600'} space-y-1`}>
                          <p>📅 File du {jour}</p>
                          <p>📍 Position: {it.position}</p>
                          {it.pourQuand && (
                            <p>⏰ Souhait: {new Date(it.pourQuand).toLocaleTimeString("fr-FR",{hour:"2-digit", minute:"2-digit"})}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                          {it.statut === "EN_ATTENTE" && (
                          <>
                            <button
                              onClick={() => actionNotify(it.id)}
                              className={btnNotify}
                            >
                              <NotificationIcon />
                              Notifier
                            </button>
                            <button
                              onClick={() => openAccept(it)}
                              className={btnPrimary}
                            >
                              <CheckIcon />
                              Accepter
                            </button>
                            <button
                              onClick={() => actionRefuse(it.id)}
                              className={btnDanger}
                            >
                              <CloseIcon />
                              Refuser
                            </button>
                          </>
                        )}
                        {it.statut === "NOTIFIE" && (
                          <>
                            <button
                              onClick={() => openAccept(it)}
                              className={btnPrimary}
                            >
                              <CalendarIcon />
                              Planifier
                            </button>
                            <button
                              onClick={() => actionRefuse(it.id)}
                              className={btnDanger}
                            >
                              <CloseIcon />
                              Refuser
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal de planification */}
        {accept.open && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className={`${isDarkMode ? 'bg-slate-800 text-slate-100' : 'bg-white'} rounded-2xl max-w-2xl w-full transform scale-95 animate-scaleIn max-h-[90vh] overflow-y-auto`}>
              <div className={`${isDarkMode ? 'bg-gradient-to-r from-emerald-700 to-emerald-600 text-white' : 'bg-gradient-to-r from-green-500 to-green-600 text-white'} p-6 rounded-t-2xl`}>
                <h3 className="text-xl font-bold">Planifier un rendez-vous</h3>
                <p className={`text-sm mt-1 ${isDarkMode ? 'text-emerald-200' : 'text-green-100'}`}>
                  Choisissez un créneau disponible pour le patient
                </p>
              </div>
              
              <div className="p-6 space-y-6">
                {/* Contrôls date et durée */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      <CalendarIcon className="inline w-4 h-4 mr-1" />
                      Date
                    </label>
                    <input
                      type="date"
                      value={accept.date}
                      onChange={(e) => setAccept((s) => ({ ...s, date: e.target.value }))}
                      className={inputClass}
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      <ClockIcon className="inline w-4 h-4 mr-1" />
                      Durée (min)
                    </label>
                    <input
                      type="number"
                      value={accept.duree}
                      onChange={(e) => setAccept((s) => ({ ...s, duree: e.target.value }))}
                      min="10"
                      step="5"
                      className={inputClass}
                    />
                  </div>
                  
                  <div className="flex items-end">
                    <button
                      onClick={loadSlots}
                      disabled={!accept.date || accept.loading}
                      className={`${btnPrimary} w-full ${accept.loading ? 'opacity-75 cursor-not-allowed' : ''}`}
                    >
                      {accept.loading ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Chargement...
                        </>
                      ) : (
                        <>
                          <CalendarIcon />
                          Voir créneaux
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Créneaux disponibles */}
                {accept.slots.length > 0 && (
                  <div className={`border-t ${isDarkMode ? 'border-gray-700' : 'border-gray-200'} pt-6`}>
                    <h4 className={`text-lg font-semibold mb-4 ${isDarkMode ? 'text-slate-100' : 'text-gray-900'}`}>
                      Créneaux disponibles ({accept.slots.length})
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {accept.slots.map((s) => {
                        const start = new Date(s.start);
                        const hhmm = start.toISOString().slice(11,16);
                        const label = start.toLocaleTimeString("fr-FR",{ hour:"2-digit", minute:"2-digit"});
                        const selected = accept.time === hhmm;
                        
                        return (
                          <button
                            key={s.start}
                            onClick={() => setAccept((st) => ({ ...st, time: hhmm }))}
                            className={`px-4 py-2 rounded-lg font-medium transition-all duration-300 ${
                              selected
                                ? "bg-gradient-to-br from-green-500 to-green-600 text-white shadow-lg transform scale-105"
                                : (isDarkMode ? "bg-slate-700 text-slate-100 border border-slate-600 hover:bg-slate-600" : "bg-green-100 text-green-700 border border-green-300 hover:bg-green-200 hover:shadow-md")
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Heure choisie et validation */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-gray-200 pt-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Heure choisie
                    </label>
                    <input
                      type="time"
                      value={accept.time}
                      onChange={(e) => setAccept((s) => ({ ...s, time: e.target.value }))}
                      className={inputClass}
                    />
                  </div>
                  
                  <div className="flex gap-3 items-end">
                    <button
                      onClick={doAccept}
                      disabled={!accept.date || !accept.time}
                      className={`flex-1 ${btnPrimary} ${(!accept.date || !accept.time) ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      Créer le RDV
                    </button>
                    <button
                      onClick={() => setAccept((s) => ({ ...s, open: false }))}
                      className={`flex-1 ${btnGhost}`}
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal de notification (message au patient) */}
        {notifyModal.open && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className={`${isDarkMode ? 'bg-slate-800 text-slate-100' : 'bg-white'} rounded-2xl max-w-lg w-full transform scale-95 animate-scaleIn`}>
              <div className={`${isDarkMode ? 'bg-gradient-to-r from-emerald-700 to-emerald-600 text-white' : 'bg-gradient-to-r from-green-500 to-green-600 text-white'} p-4 rounded-t-2xl`}>
                <h3 className="text-lg font-bold">Notifier le patient</h3>
                <p className={`text-sm mt-1 ${isDarkMode ? 'text-emerald-200' : 'text-green-100'}`}>
                  Rédigez un court message et, si vous le souhaitez, proposez une heure.
                </p>
              </div>

              <div className="p-4 space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Message</label>
                  <textarea
                    value={notifyModal.message}
                    onChange={(e) => setNotifyModal(s => ({ ...s, message: e.target.value }))}
                    rows={4}
                    className={inputClass}
                    placeholder="Ex: Je peux vous recevoir à 15:30 aujourd'hui. Confirmez si cela vous convient."
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Heure proposée (optionnelle)</label>
                  <input
                    type="time"
                    value={notifyModal.time}
                    onChange={(e) => setNotifyModal(s => ({ ...s, time: e.target.value }))}
                    className={inputClass}
                  />
                </div>

                <div className="flex gap-3 justify-end">
                  <button
                    onClick={() => setNotifyModal({ open: false, id: null, message: "", time: "" })}
                    className={btnGhost}
                  >
                    Annuler
                  </button>
                  <button
                    onClick={doNotify}
                    className={btnNotify}
                  >
                    Envoyer la notification
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Snackbar/Toast */}
        {snack.open && (
          <div className={`fixed bottom-4 right-4 px-6 py-4 rounded-xl shadow-2xl transform transition-all duration-300 ${isDarkMode ? 'border border-gray-700' : ''} ${
            snack.sev === 'success' ? (isDarkMode ? 'bg-emerald-700 text-slate-100' : 'bg-green-500 text-white') :
            snack.sev === 'error' ? (isDarkMode ? 'bg-red-700 text-slate-100' : 'bg-red-500 text-white') :
            snack.sev === 'warning' ? (isDarkMode ? 'bg-yellow-800 text-slate-900' : 'bg-yellow-500 text-white') : (isDarkMode ? 'bg-sky-700 text-slate-100' : 'bg-blue-500 text-white')
          }`}>
            <div className="flex items-center gap-2">
              <span>{snack.msg}</span>
              <button
                onClick={() => setSnack(s => ({ ...s, open: false }))}
                className={`ml-2 hover:opacity-70 transition-opacity ${isDarkMode ? 'text-slate-200' : ''}`}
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
// src/page/dashboardPracticien/RdvPracticienPage.jsx
import React from "react";
const PrescriptionModalLazy = React.lazy(() => import('../../components/dashboard/PrescriptionModal'));
import {
  rendezVousAPI,
  usersAPI,
  practiciensAPI,
  consultationsAPI,
  prescriptionsAPI,
} from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";

// Icônes SVG en ligne
const CalendarIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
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

const VideoIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
  </svg>
);

const PersonIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const RefreshIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

const EditIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
  </svg>
);

const CheckCircleIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const ScheduleIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const TELECONSULT_ROUTE_BASE = "/practicien/teleconsultation";

const STATUS_CONFIG = {
  EN_ATTENTE: { 
    color: "bg-yellow-100 text-yellow-800 border-yellow-200", 
    label: "En attente"
  },
  CONFIRMÉ: { 
    color: "bg-green-100 text-green-800 border-green-200", 
    label: "Confirmé"
  },
  REFUSÉ: { 
    color: "bg-red-100 text-red-800 border-red-200", 
    label: "Refusé"
  },
  ANNULÉ: { 
    color: "bg-gray-100 text-gray-800 border-gray-200", 
    label: "Annulé"
  },
  TERMINÉ: { 
    color: "bg-purple-100 text-purple-800 border-purple-200", 
    label: "Terminé"
  },
};

function StatusPill({ value, isDark = false }) {
  const base = STATUS_CONFIG[value] || STATUS_CONFIG.EN_ATTENTE;
  if (!isDark) return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${base.color}`}>
      {base.label}
    </span>
  );

  // dark variants
  const color = base.color
    .replace('bg-yellow-100', 'bg-yellow-900')
    .replace('text-yellow-800', 'text-yellow-200')
    .replace('border-yellow-200', 'border-yellow-800')
    .replace('bg-green-100', 'bg-emerald-900')
    .replace('text-green-800', 'text-emerald-200')
    .replace('border-green-200', 'border-emerald-800')
    .replace('bg-red-100', 'bg-red-700')
    .replace('text-red-800', 'text-red-200')
    .replace('border-red-200', 'border-red-800')
    .replace('bg-gray-100', 'bg-slate-700')
    .replace('text-gray-800', 'text-slate-200')
    .replace('border-gray-200', 'border-gray-700')
    .replace('bg-purple-100', 'bg-purple-900')
    .replace('text-purple-800', 'text-purple-200')
    .replace('border-purple-200', 'border-purple-800');

  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${color}`}>
      {base.label}
    </span>
  );
}

function fmtDT(v) {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

function localDateTimeToISO(dateStr, timeStr) {
  if (!dateStr || !timeStr) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
  return dt.toISOString();
}

export default function RdvPracticienPage({ isDarkMode = false }) {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = React.useState(true);
  const [loadingList, setLoadingList] = React.useState(false);
  const [snack, setSnack] = React.useState({
    open: false,
    msg: "",
    sev: "success",
  });

  const [practicienProfile, setPracticienProfile] = React.useState(null);
  const [practicienId, setPracticienId] = React.useState(null);
  const [items, setItems] = React.useState([]);
  const [meetStartModal, setMeetStartModal] = React.useState({ open: false, meetLink: null, organizerEmail: null });

  // derive a convenient practitioner email to use for global AccountChooser
  const practicienEmail = practicienProfile?.utilisateur?.email || practicienProfile?.email || practicienProfile?.organizerEmail || null;

  const [edit, setEdit] = React.useState({
    open: false,
    id: null,
    date: "",
    time: "",
  });
  const [prescriptionModal, setPrescriptionModal] = React.useState({ open: false, rendezvous: null });
  const [presLoadingId, setPresLoadingId] = React.useState(null);
  const [presListModal, setPresListModal] = React.useState({ open: false, rendezvous: null, list: [] });
  const [editingPrescription, setEditingPrescription] = React.useState(null);

  // Theme helpers
  const rootClass = isDarkMode ? 'min-h-screen bg-slate-900 text-slate-100 py-8 px-4 sm:px-6 lg:px-8' : 'min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 py-8 px-4 sm:px-6 lg:px-8';
  const cardClass = isDarkMode ? 'bg-slate-800/60 backdrop-blur-sm rounded-2xl border border-gray-700 p-6 shadow-lg' : 'bg-white/80 backdrop-blur-sm rounded-2xl border border-green-100 p-6 shadow-lg';
  const cardHoverClass = isDarkMode ? 'bg-slate-800/70 border border-gray-700' : 'bg-white/90 border border-green-100';
  const inputClass = isDarkMode ? 'w-full px-4 py-3 rounded-xl bg-slate-800 border border-gray-700 text-slate-100 focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 transition-all duration-300' : 'w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300';
  const btnPrimary = isDarkMode ? 'bg-emerald-600 text-slate-100 px-6 py-3 rounded-xl font-semibold shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2' : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2';
  const btnDanger = isDarkMode ? 'bg-red-600 text-white px-6 py-3 rounded-xl font-semibold shadow-md hover:bg-red-700 transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2' : 'bg-red-500 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:bg-red-600 transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2';
  const btnGhost = isDarkMode ? 'bg-slate-700 text-slate-100 px-6 py-3 rounded-xl font-semibold hover:bg-slate-600 transition-all duration-300 flex items-center justify-center gap-2' : 'bg-gray-100 text-gray-700 px-6 py-3 rounded-xl font-semibold hover:bg-gray-200 transition-all duration-300 flex items-center justify-center gap-2';
  const smallBadge = isDarkMode ? 'px-3 py-1 rounded-full text-sm font-semibold bg-slate-700 text-slate-100 border border-gray-700' : 'px-3 py-1 rounded-full text-sm font-semibold bg-gray-100 text-gray-800 border border-gray-200';

  React.useEffect(() => {
    (async () => {
      try {
        if (!token) {
          setSnack({
            open: true,
            msg: "Vous devez être connecté",
            sev: "warning",
          });
          setLoading(false);
          return;
        }

        let prMe = null;
        try {
          const r = await practiciensAPI.getMe();
          prMe = r?.data || r;
        } catch {}

        if (!prMe) {
          const u = await usersAPI.getProfile().catch(() => null);
          prMe = u?.data?.practicien || u?.practicien || null;
        }

        if (!prMe?.id) {
          setPracticienProfile(null);
          setPracticienId(null);
          setItems([]);
          setSnack({
            open: true,
            msg: "Aucun profil praticien trouvé. Créez/complétez votre profil.",
            sev: "info",
          });
          setLoading(false);
          return;
        }

        setPracticienProfile(prMe);
        setPracticienId(prMe.id);
        await loadList(prMe.id);
        // init socket and join room for realtime events
        try {
          const { getSocket } = await import('../../services/socket');
          const sock = getSocket({ apiOrigin: import.meta.env.VITE_API_ORIGIN || 'http://localhost:3001', token });
          if (prMe && prMe.id) {
            sock.emit('auth:init', { userId: prMe.id, role: prMe.role || 'practicien' });
          }
        } catch (e) {
          console.warn('socket init failed in practicien page', e?.message || e);
        }
      } catch (e) {
        console.error("bootstrap practicien error:", e);
        setSnack({
          open: true,
          msg: "Impossible de charger l'agenda",
          sev: "error",
        });
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  async function loadList(prId = practicienId) {
    if (!prId) return;
    setLoadingList(true);
    try {
      const res = await rendezVousAPI.getByPracticien(prId);
      const data = Array.isArray(res?.data) ? res.data : res;
      setItems(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error("getByPracticien error:", e);
      const msg =
        e?.response?.status === 401
          ? "Non autorisé. Reconnectez-vous."
          : e?.response?.status === 403
          ? "Accès refusé. Votre compte praticien n'a pas les droits."
          : e?.message || "Erreur lors du chargement des rendez-vous";
      setSnack({ open: true, msg, sev: "error" });
    } finally {
      setLoadingList(false);
    }
  }

  async function reload() {
    await loadList();
  }

  async function setStatus(id, statut) {
    try {
      await rendezVousAPI.update(id, { statut });
      setSnack({ open: true, msg: `Statut: ${statut}`, sev: "success" });
      await reload();
    } catch (e) {
      console.error("update statut error:", e);
      const msg =
        e?.response?.status === 403
          ? "Action interdite pour ce compte."
          : e?.message || "Échec mise à jour";
      setSnack({ open: true, msg, sev: "error" });
    }
  }

  async function applyReplanif() {
    const iso = localDateTimeToISO(edit.date, edit.time);
    if (!iso || !edit.id) return;
    try {
      await rendezVousAPI.update(edit.id, { dateheure: iso });
      setSnack({ open: true, msg: "Rendez-vous replanifié", sev: "success" });
      setEdit({ open: false, id: null, date: "", time: "" });
      await reload();
    } catch (e) {
      console.error("replanif error:", e);
      const msg =
        e?.response?.status === 409
          ? "Créneau non disponible."
          : e?.response?.status === 403
          ? "Action interdite pour ce compte."
          : e?.message || "Échec replanification";
      setSnack({ open: true, msg, sev: "error" });
    }
  }

  async function viewPrescription(rv) {
    if (!rv?.id) return;
    setPresLoadingId(rv.id);
    try {
      const listResp = await prescriptionsAPI.getByRendezvous(rv.id);
      const list = Array.isArray(listResp?.data) ? listResp.data : listResp;

      if (!list || list.length === 0) {
        setSnack({ open: true, msg: 'Aucune ordonnance pour ce rendez-vous', sev: 'info' });
        return;
      }

      // open a modal listing prescriptions so practitioner can edit or download
      setPresListModal({ open: true, rendezvous: rv, list });
    } catch (e) {
      console.error('viewPrescription error', e);
      const msg = e?.response?.status === 403 ? "Accès refusé pour les ordonnances" : e?.message || 'Erreur lors de la récupération des ordonnances';
      setSnack({ open: true, msg, sev: 'error' });
    } finally {
      setPresLoadingId(null);
    }
  }

  // ---- Démarrer téléconsultation (redirection interne) ----
  async function startTeleconsultation(rv) {
    try {
      // Prefer Google Meet if available
      if (rv?.meetLink) {
        // If we already have a meetLink, prefer to show a modal to ensure organizer account is active
        setMeetStartModal({ open: true, meetLink: rv.meetLink, organizerEmail: rv.organizerEmail || null });
        return;
      }

      const res = await consultationsAPI.start({ rendezVousId: rv.id });
      const data = res?.data ?? res;
      // If backend created or returned a Google Meet link, show modal to ensure organizer account is active
      if (data?.meetLink) {
        setMeetStartModal({ open: true, meetLink: data.meetLink, organizerEmail: data.organizerEmail || null });
        return;
      }

      const room = data?.roomName;
      if (!room) {
        throw new Error("Lien d'appel introuvable (roomName manquant)");
      }

      navigate(`${TELECONSULT_ROUTE_BASE}/${encodeURIComponent(room)}?rv=${rv.id}`);
    } catch (e) {
      console.error("startTeleconsultation error:", e);
      const msg =
        e?.response?.data?.message ||
        e?.message ||
        "Impossible de démarrer la téléconsultation";
      setSnack({ open: true, msg, sev: "error" });
    }
  }

  const SkeletonLoader = () => (
    <div className="space-y-4">
      {[...Array(3)].map((_, i) => (
        <div key={i} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm animate-pulse">
          <div className="flex items-center justify-between mb-4">
            <div className="h-6 bg-gray-200 rounded w-48"></div>
            <div className="h-6 bg-gray-200 rounded w-20"></div>
          </div>
          <div className="h-4 bg-gray-200 rounded mb-2"></div>
          <div className="h-10 bg-gray-200 rounded"></div>
        </div>
      ))}
    </div>
  );

  if (loading) {
    return (
      <div className={rootClass}>
        <div className="max-w-6xl mx-auto flex justify-center items-center py-20">
          <div className="text-center">
            <div className={`${isDarkMode ? 'w-12 h-12 border-4 border-emerald-400 border-t-transparent rounded-full animate-spin mx-auto mb-4' : 'w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4'}`}></div>
            <p className={`${isDarkMode ? 'text-slate-300' : 'text-gray-600'} text-lg`}>Chargement de votre agenda...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!practicienId) {
    return (
      <div className={rootClass}>
        <div className="max-w-md mx-auto">
          <div className={cardClass + ' text-center'}>
            <div className={`${isDarkMode ? 'w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4' : 'w-16 h-16 bg-gradient-to-br from-green-100 to-green-200 rounded-full flex items-center justify-center mx-auto mb-4'}`}>
              <PersonIcon />
            </div>
            <h2 className={`${isDarkMode ? 'text-slate-100' : 'text-gray-900'} text-2xl font-bold mb-2`}>
              Profil praticien requis
            </h2>
            <p className={`${isDarkMode ? 'text-slate-300' : 'text-gray-600'} mb-6`}>
              Nous n'avons pas trouvé votre profil praticien. Créez-le (ou complétez-le) dans la page profil.
            </p>
            <button className={btnPrimary}>
              Accéder au profil
            </button>
          </div>
        </div>
      </div>
    );
  }

  const confirmedCount = items.filter(item => item.statut === "CONFIRMÉ").length;
  const pendingCount = items.filter(item => item.statut === "EN_ATTENTE").length;

  return (
    <div className={rootClass}>
      <div className="max-w-6xl mx-auto">
        {/* Header avec statistiques */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-8">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-r from-green-500 via-green-600 to-green-700 rounded-full blur-lg opacity-20 animate-pulse"></div>
                <div className="relative bg-gradient-to-br from-green-500 via-green-600 to-green-700 p-3 rounded-2xl shadow-2xl">
                  <CalendarIcon />
                </div>
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 bg-clip-text text-transparent">
                  Mon Agenda
                </h1>
                {practicienProfile?.specialite && (
                  <p className="text-green-600 font-semibold text-lg">
                    {practicienProfile.specialite}
                  </p>
                )}
              </div>
            </div>
            <p className="text-gray-600 text-lg">
              Gérez vos rendez-vous et consultations
            </p>
          </div>
          
          <div className="flex flex-wrap gap-4 items-center">
            {pendingCount > 0 && (
              <div className="flex items-center gap-2 bg-yellow-100 text-yellow-800 px-4 py-2 rounded-full border border-yellow-200">
                <ScheduleIcon />
                <span className="font-semibold">{pendingCount} en attente</span>
              </div>
            )}
            {confirmedCount > 0 && (
              <div className="flex items-center gap-2 bg-green-100 text-green-800 px-4 py-2 rounded-full border border-green-200">
                <CheckCircleIcon />
                <span className="font-semibold">{confirmedCount} confirmés</span>
              </div>
            )}
            <button
              onClick={reload}
              disabled={loadingList}
              className="p-3 bg-green-100 text-green-600 rounded-xl hover:bg-green-200 transition-colors disabled:opacity-50"
              title="Actualiser"
            >
              <RefreshIcon />
            </button>
            {/* Global AccountChooser button for practitioner */}
            {practicienEmail && (
              <button
                onClick={() => window.open(`https://accounts.google.com/AccountChooser?Email=${encodeURIComponent(practicienEmail)}`, '_blank', 'noopener')}
                className="p-3 bg-blue-50 text-blue-700 rounded-xl hover:bg-blue-100 transition-colors"
                title={`Se connecter en tant que ${practicienEmail}`}
              >
                Se connecter en tant que {practicienEmail}
              </button>
            )}
          </div>
        </div>

        {loadingList ? (
          <SkeletonLoader />
        ) : (
          <div className="space-y-6">
            {items.length === 0 ? (
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-green-100 p-12 shadow-lg text-center">
                <div className="w-24 h-24 bg-gradient-to-br from-green-100 to-green-200 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CalendarIcon />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  Aucun rendez-vous pour l'instant
                </h3>
                <p className="text-gray-600">
                  Vos rendez-vous apparaîtront ici une fois programmés.
                </p>
              </div>
            ) : (
              items.map((rv) => {
                const pt = rv.patient?.utilisateur || {};
                const isConfirmed = rv.statut === "CONFIRMÉ";
                const isPending = rv.statut === "EN_ATTENTE";
                
                return (
                  <div
                    key={rv.id}
                    className={`${cardClass} ${isDarkMode ? 'hover:shadow-xl' : 'hover:shadow-xl'} group`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-4">
                      <div className="flex items-start gap-4 flex-1">
                        <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center flex-shrink-0">
                          <PersonIcon />
                        </div>
                        <div className="flex-1">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
                            <h3 className={`${isDarkMode ? 'text-slate-100' : 'text-gray-900'} text-xl font-bold`}>
                              {fmtDT(rv.dateheure)}
                            </h3>
                            <StatusPill value={rv.statut} isDark={isDarkMode} />
                          </div>
                          <div className={`flex items-center gap-2 ${isDarkMode ? 'text-slate-300' : 'text-gray-600'}`}>
                            <PersonIcon className="w-4 h-4" />
                            <span>
                              {pt?.prenom || pt?.nom
                                ? `Patient : ${pt.prenom || ""} ${pt.nom || ""}`.trim()
                                : "Patient"}
                            </span>
                              {rv.organizerEmail && (
                                <span className="ml-3 px-2 py-1 text-xs rounded-full bg-blue-50 text-blue-700 border border-blue-100">Organisateur: {rv.organizerEmail}</span>
                              )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      {isPending && (
                        <>
                          <button
                            onClick={() => setStatus(rv.id, "CONFIRMÉ")}
                            className={`${btnPrimary} flex-1 sm:flex-none`}
                          >
                            <CheckIcon />
                            Confirmer
                          </button>
                          <button
                            onClick={() => setStatus(rv.id, "REFUSÉ")}
                            className={`${btnDanger} flex-1 sm:flex-none`}
                          >
                            <CloseIcon />
                            Refuser
                          </button>
                        </>
                      )}

                      {isConfirmed && (
                        <>
                            <div className="flex-1 flex flex-col sm:flex-row gap-2">
                            {rv?.meetLink && (
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => {
                                    // open account chooser first if we have organizer email to hint browser
                                    if (rv.organizerEmail) {
                                      const chooser = `https://accounts.google.com/AccountChooser?Email=${encodeURIComponent(rv.organizerEmail)}`;
                                      window.open(chooser, '_blank', 'noopener');
                                    }
                                    // then open the meet link (authuser param will be appended by start flow when available)
                                    window.open(rv.meetLink, '_blank', 'noopener');
                                  }}
                                  className={`${btnPrimary} sm:flex-none`}
                                  title={`Rejoindre sur Google Meet${rv.organizerEmail ? ` (organisateur: ${rv.organizerEmail})` : ''}`}
                                  aria-label="Rejoindre Meet"
                                >
                                  <VideoIcon />
                                  Rejoindre Meet
                                </button>
                                {rv.organizerEmail && (
                                  <button
                                    onClick={() => window.open(`https://accounts.google.com/AccountChooser?Email=${encodeURIComponent(rv.organizerEmail)}`, '_blank', 'noopener')}
                                    className={btnGhost + ' text-sm'}
                                    title={`Se connecter en tant que ${rv.organizerEmail}`}
                                  >
                                    Se connecter en tant que {rv.organizerEmail}
                                  </button>
                                )}
                              </div>
                            )}

                              <button
                                onClick={() => startTeleconsultation(rv)}
                                className={`${btnPrimary} flex-1`}
                              >
                                <VideoIcon />
                                Démarrer la téléconsultation
                              </button>

                              <button
                                onClick={() => setPrescriptionModal({ open: true, rendezvous: rv })}
                                className={`${btnGhost} ml-2`}
                              >
                                Rédiger une ordonnance
                              </button>
                              <button
                                onClick={() => viewPrescription(rv)}
                                className={`${btnGhost} ml-2`}
                              >
                                {presLoadingId === rv.id ? 'Chargement...' : 'Voir / Modifier ordonnance'}
                              </button>
                          </div>
                          <button
                            onClick={() => setStatus(rv.id, "TERMINÉ")}
                            className={`${isDarkMode ? 'bg-purple-700 text-slate-100' : 'bg-purple-500 text-white'} px-6 py-3 rounded-xl font-semibold shadow-lg hover:bg-purple-600 transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2 flex-1 sm:flex-none`}
                          >
                            <CheckCircleIcon />
                            Terminer
                          </button>
                        </>
                      )}

                      <button
                        onClick={() => setEdit({ open: true, id: rv.id, date: "", time: "" })}
                        className={btnGhost + ' flex-1 sm:flex-none'}
                      >
                        <EditIcon />
                        Replanifier
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Dialog replanification */}
        {edit.open && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className={`${isDarkMode ? 'bg-slate-800 text-slate-100' : 'bg-white'} rounded-2xl max-w-md w-full transform scale-95 animate-scaleIn`}>
              <div className={`${isDarkMode ? 'bg-gradient-to-r from-emerald-700 to-emerald-600 text-white' : 'bg-gradient-to-r from-green-500 to-green-600 text-white'} p-6 rounded-t-2xl`}>
                <h3 className="text-xl font-bold">Replanifier le rendez-vous</h3>
              </div>
              
              <div className="p-6 space-y-4">
                <div>
                  <label className={`block text-sm font-semibold mb-2 ${isDarkMode ? 'text-slate-100' : 'text-gray-700'}`}>
                    Date
                  </label>
                  <input
                    type="date"
                    value={edit.date}
                    onChange={(e) => setEdit((s) => ({ ...s, date: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                
                <div>
                  <label className={`block text-sm font-semibold mb-2 ${isDarkMode ? 'text-slate-100' : 'text-gray-700'}`}>
                    Heure
                  </label>
                  <input
                    type="time"
                    value={edit.time}
                    onChange={(e) => setEdit((s) => ({ ...s, time: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className={`flex gap-3 p-6 border-t ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
                <button
                  onClick={() => setEdit((s) => ({ ...s, open: false }))}
                  className={`flex-1 ${btnGhost}`}
                >
                  Annuler
                </button>
                <button
                  onClick={applyReplanif}
                  disabled={!edit.date || !edit.time}
                  className={`flex-1 ${btnPrimary} ${(!edit.date || !edit.time) ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  Enregistrer
                </button>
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

        {meetStartModal.open && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className={`${isDarkMode ? 'bg-slate-800 text-slate-100' : 'bg-white'} rounded-2xl max-w-lg w-full p-6` }>
              <h3 className="text-lg font-bold mb-2">Démarrer la téléconsultation</h3>
              <p className="mb-3 text-sm">Organisateur attendu : <strong>{meetStartModal.organizerEmail || 'Compte praticien'}</strong></p>
              <p className="mb-4 text-sm">Pour être automatiquement reconnu comme hôte, ouvrez la réunion avec le compte Google indiqué (si nécessaire, utilisez le bouton "Se connecter en tant que ...").</p>
              <div className="mb-4 break-words">
                <a href={meetStartModal.meetLink} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">{meetStartModal.meetLink}</a>
              </div>
              <div className="flex gap-3">
                {meetStartModal.organizerEmail && (
                  <button
                    onClick={() => window.open(`https://accounts.google.com/AccountChooser?Email=${encodeURIComponent(meetStartModal.organizerEmail)}`, '_blank', 'noopener')}
                    className={btnGhost}
                  >
                    Se connecter en tant que {meetStartModal.organizerEmail}
                  </button>
                )}
                <button
                  onClick={() => {
                    try {
                      let url = meetStartModal.meetLink;
                      if (meetStartModal.organizerEmail) {
                        const sep = url.includes('?') ? '&' : '?';
                        url = `${url}${sep}authuser=${encodeURIComponent(meetStartModal.organizerEmail)}`;
                      }
                      window.open(url, '_blank', 'noopener');
                    } catch (e) {
                      window.open(meetStartModal.meetLink, '_blank', 'noopener');
                    }
                    setMeetStartModal({ open: false, meetLink: null, organizerEmail: null });
                  }}
                  className={btnPrimary}
                >
                  Ouvrir la réunion
                </button>
                <button onClick={() => setMeetStartModal({ open: false, meetLink: null, organizerEmail: null })} className={btnGhost}>Annuler</button>
              </div>
            </div>
          </div>
        )}

        {/* Prescription modal */}
        {prescriptionModal.open && (
          <React.Suspense fallback={null}>
            <PrescriptionModalLazy
              open={prescriptionModal.open}
              onClose={() => setPrescriptionModal({ open: false, rendezvous: null })}
              rendezvousId={prescriptionModal.rendezvous?.id}
              practicienId={practicienId}
              patient={prescriptionModal.rendezvous?.patient}
              isDarkMode={isDarkMode}
              onCreated={async () => { setSnack({ open: true, msg: 'Ordonnance créée', sev: 'success' }); await reload(); }}
            />
          </React.Suspense>
        )}

        {/* Prescriptions list modal (practitioner view/edit) */}
        {presListModal.open && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className={`${isDarkMode ? 'bg-slate-800 text-slate-100' : 'bg-white'} rounded-2xl max-w-2xl w-full p-6` }>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold">Ordonnances pour le rendez-vous</h3>
                <button onClick={() => setPresListModal({ open: false, rendezvous: null, list: [] })} className="text-sm px-3 py-1 rounded">✕</button>
              </div>
              <div className="space-y-3 max-h-72 overflow-auto mb-4">
                {presListModal.list.map((p) => (
                  <div key={p.id} className={`p-3 rounded ${isDarkMode ? 'bg-slate-700' : 'bg-gray-50'} border`}> 
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-semibold">Ordonnance #{p.id}</div>
                        <div className="text-sm text-gray-500">Créée le: {new Date(p.createdAt).toLocaleString()}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={async () => {
                          // open edit modal with this prescription
                          setEditingPrescription(p);
                        }} className={`${btnGhost}`}>Modifier</button>
                        <button onClick={async () => {
                          try {
                            setPresLoadingId(p.id);
                            const blob = await prescriptionsAPI.download(p.id);
                            const url = window.URL.createObjectURL(blob);
                            window.open(url, '_blank');
                          } catch (err) {
                            console.error('Download error', err);
                            if (p.fileUrl) window.open(p.fileUrl, '_blank');
                            else setSnack({ open: true, msg: 'Impossible de télécharger', sev: 'error' });
                          } finally { setPresLoadingId(null); }
                        }} className={`${btnPrimary}`}>{presLoadingId === p.id ? 'Téléchargement...' : 'Télécharger'}</button>
                      </div>
                    </div>
                    {p.notes && <p className="mt-2 text-sm">Notes: {p.notes}</p>}
                  </div>
                ))}
              </div>
              <div className="flex justify-end gap-3">
                <button onClick={() => setPresListModal({ open: false, rendezvous: null, list: [] })} className={btnGhost}>Fermer</button>
              </div>
            </div>
          </div>
        )}

        {/* Edit prescription modal (reuses PrescriptionModal but prefilled) */}
        {editingPrescription && (
          <React.Suspense fallback={null}>
            <PrescriptionModalLazy
              open={true}
              onClose={() => { setEditingPrescription(null); setPresListModal({ open: false, rendezvous: null, list: [] }); }}
              rendezvousId={presListModal.rendezvous?.id}
              practicienId={practicienId}
              patient={presListModal.rendezvous?.patient}
              isDarkMode={isDarkMode}
              initialPrescription={editingPrescription}
              onCreated={async () => { setSnack({ open: true, msg: 'Ordonnance mise à jour', sev: 'success' }); await reload(); setEditingPrescription(null); setPresListModal({ open: false, rendezvous: null, list: [] }); }}
            />
          </React.Suspense>
        )}
      </div>
    </div>
  );
}
// src/pages/rdv/RdvPatientPage.jsx
import React from "react";
import { rendezVousAPI, practiciensAPI, usersAPI, consultationsAPI, prescriptionsAPI } from "../../services/api";
import { getSocket } from '../../services/socket';
import { useNavigate } from "react-router-dom";
import { useAuth } from '../../context/AuthContext';

// Icônes SVG en ligne
const RefreshIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

const AddIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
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

const VideoIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
  </svg>
);

const UserIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const STATUS_CONFIG = {
  EN_ATTENTE: { color: "bg-blue-100 text-blue-800 border-blue-200", label: "En attente" },
  CONFIRMÉ: { color: "bg-green-100 text-green-800 border-green-200", label: "Confirmé" },
  REFUSÉ: { color: "bg-yellow-100 text-yellow-800 border-yellow-200", label: "Refusé" },
  ANNULÉ: { color: "bg-red-100 text-red-800 border-red-200", label: "Annulé" },
  TERMINÉ: { color: "bg-purple-100 text-purple-800 border-purple-200", label: "Terminé" },
};

// même orthographe que ton dossier "teleconsultion"
const TELECONSULT_ROUTE_BASE = "/patient/teleconsultation";

// ---- helpers ----
function fmtDT(v) {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });
}

/** "YYYY-MM-DD" + "HH:MM" (local) → ISO string */
function localDateTimeToISO(dateStr, timeStr) {
  if (!dateStr || !timeStr) return null;
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
  return dt.toISOString();
}

/** hh:mm → minutes depuis 00:00 */
const toMin = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return (h * 60) + (m || 0);
};

/** minutes → "HH:MM" */
const fromMin = (m) => {
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
};

/** Génère tous les HH:MM de [start,end) par pas step */
function genSeries(startHHMM, endHHMM, step) {
  const s = toMin(startHHMM), e = toMin(endHHMM);
  const out = [];
  for (let t = s; t + step <= e; t += step) {
    out.push(fromMin(t));
  }
  return out;
}

/** Extrait "HH:MM" local d'une date ISO */
function isoToLocalHHMM(iso) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export default function RdvPatientPage({ isDarkMode = false }) {
  const navigate = useNavigate();
  const { token } = useAuth();

  const [me, setMe] = React.useState(null);
  const [practiciens, setPracticiens] = React.useState([]);
  const [loadingSlots, setLoadingSlots] = React.useState(false);

  // Créneaux (matin/aprem) : { hhmm, label, status: 'FREE'|'BUSY' }
  const [morning, setMorning] = React.useState([]);
  const [afternoon, setAfternoon] = React.useState([]);

  const [myRv, setMyRv] = React.useState([]);
  const [snack, setSnack] = React.useState({ open: false, msg: "", sev: "success" });
  const [meetModal, setMeetModal] = React.useState({ open: false, link: null });
  const [presLoadingId, setPresLoadingId] = React.useState(null);
  const [showFormModal, setShowFormModal] = React.useState(false);

  // Formulaire de réservation
  const [form, setForm] = React.useState({
    practicienId: "",
    date: "",
    time: "",   // HH:MM local
    duree: 30,
  });

  const toast = (msg, sev = "success") => setSnack({ open: true, msg, sev });

  React.useEffect(() => { bootstrap(); }, []);

  React.useEffect(() => {
    if (!token) return;
    const sock = getSocket({ apiOrigin: import.meta.env.VITE_API_ORIGIN || 'http://localhost:3001', token });

    function onRdvCreated(payload) {
      try {
        const json = payload;
        if (json && json.meetLink) {
          setSnack({ open: true, msg: json.message || 'Rendez-vous confirmé — visioconférence disponible', sev: 'success' });
          setMyRv((arr) => arr.map(rv => rv.id === json.rendezvousId ? { ...rv, meetLink: json.meetLink } : rv));
        }
      } catch (e) { console.warn('rendezvous created handler error', e); }
    }

    function onPrescriptionCreated(payload) {
      try {
        const pres = payload?.prescription || payload;
        if (!pres) return;
        setSnack({ open: true, msg: 'Nouvelle ordonnance disponible', sev: 'success' });
        if (pres.fileUrl) {
          try { window.open((import.meta.env.VITE_API_ORIGIN || 'http://localhost:3001') + pres.fileUrl, '_blank', 'noopener'); } catch (e) {}
        }
      } catch (e) { console.warn('prescription created handler error', e); }
    }

    sock.on('rendezvous:created', onRdvCreated);
  sock.on('prescription:created', onPrescriptionCreated);

    // announce authenticated user to socket server when profile known
    if (me && me.id) {
      try { sock.emit('auth:init', { userId: me.id, role: me.role || 'patient' }); } catch (e) {}
    }

    return () => {
      try { sock.off('rendezvous:created', onRdvCreated); } catch (e) {}
      try { sock.off('prescription:created', onPrescriptionCreated); } catch (e) {}
    };
  }, [token, me]);

  async function bootstrap() {
    try {
      const profile = await usersAPI.getProfile().catch(() => null);
      setMe(profile?.data || profile || null);
    } catch (_) {}
    await loadPracticiens();
    await loadMyRv();
  }

  async function loadPracticiens() {
    try {
      const pr = await practiciensAPI.getPublic();
      const arr = Array.isArray(pr?.data) ? pr.data : pr;
      setPracticiens(arr || []);
    } catch {
      toast("Impossible de charger les praticiens", "error");
    }
  }

  async function loadMyRv() {
    try {
      const profile = me || (await usersAPI.getProfile().catch(() => null))?.data;
      if (!profile?.id) return;
      const res = await rendezVousAPI.getByUser(profile.id);
      setMyRv(Array.isArray(res?.data) ? res.data : res);
    } catch (e) {
      console.warn("rendezVousAPI.getByUser error:", e?.message || e);
    }
  }

  // Fetch des créneaux libres pour chaque plage, puis "complétion" avec BUSY
  async function fetchSlots() {
    if (!form.practicienId || !form.date) return;
    setLoadingSlots(true);
    try {
      const slot = Math.max(5, Number(form.duree) || 30);

      // rendezVousAPI.getAvailability already returns the data object ({ slots: [...] })
      const [amDataRaw, pmDataRaw] = await Promise.all([
        rendezVousAPI.getAvailability({
          practicienId: Number(form.practicienId),
          day: form.date,
          slotMinutes: slot,
          start: localDateTimeToISO(form.date, '08:00'),
          end: localDateTimeToISO(form.date, '12:00'),
        }).catch(() => ({ slots: [] })),
        rendezVousAPI.getAvailability({
          practicienId: Number(form.practicienId),
          day: form.date,
          slotMinutes: slot,
          start: localDateTimeToISO(form.date, '14:00'),
          end: localDateTimeToISO(form.date, '18:00'),
        }).catch(() => ({ slots: [] })),
      ]);

      // API can return either { slots: [...] } or { success:true, data: { slots: [...] } }
      const unwrapSlots = (raw) => {
        if (!raw) return [];
        if (Array.isArray(raw)) return raw; // defensive
        if (Array.isArray(raw.slots)) return raw.slots;
        if (raw?.data && Array.isArray(raw.data.slots)) return raw.data.slots;
        return [];
      };

      // Convert server-provided ISO slots to minutes since midnight (local)
      const amFreeMinutes = unwrapSlots(amDataRaw).map((s) => {
        const d = new Date(s.start); return d.getHours() * 60 + d.getMinutes();
      });
      const pmFreeMinutes = unwrapSlots(pmDataRaw).map((s) => {
        const d = new Date(s.start); return d.getHours() * 60 + d.getMinutes();
      });

      const amAll = genSeries("08:00", "12:00", slot);
      const pmAll = genSeries("14:00", "18:00", slot);

      const amList = amAll.map((hhmm) => ({
        hhmm,
        label: hhmm,
        status: amFreeMinutes.includes(toMin(hhmm)) ? "FREE" : "BUSY",
      }));
      const pmList = pmAll.map((hhmm) => ({
        hhmm,
        label: hhmm,
        status: pmFreeMinutes.includes(toMin(hhmm)) ? "FREE" : "BUSY",
      }));

      setMorning(amList);
      setAfternoon(pmList);
      setForm((s) => ({ ...s, time: "" }));
    } catch (e) {
      toast(e?.message || "Erreur de disponibilité", "error");
    } finally {
      setLoadingSlots(false);
    }
  }

  async function create() {
    const iso = localDateTimeToISO(form.date, form.time);
    if (!iso || !form.practicienId) {
      toast("Veuillez compléter tous les champs", "warning");
      return;
    }
    const role = (me?.role || "").toLowerCase();
    if (role !== "patient" && role !== "admin") {
      toast("Connectez-vous en tant que patient pour réserver.", "warning");
      return;
    }
    try {
      await rendezVousAPI.create({
        practicienId: Number(form.practicienId),
        dateheure: iso,
        dureeMinutes: Number(form.duree) || 30,
      });
      toast("Rendez-vous réservé avec succès !", "success");
      setMorning([]); setAfternoon([]);
      setForm((s) => ({ ...s, time: "" }));
      await loadMyRv();
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || "Réservation impossible";
      toast(msg, "error");
    }
  }

  // ---- Rejoindre téléconsultation (redirection interne) ----
  async function joinTeleconsultation(rv) {
    try {
      // Prefer Google Meet link if available
      if (rv?.meetLink) {
        setMeetModal({ open: true, link: rv.meetLink });
        return;
      }

      const res = await consultationsAPI.join({ rendezVousId: rv.id });
      const payload = res?.data ?? res;

      // If backend returned a Google Meet link, show modal so patient can copy/open as guest
      if (payload?.meetLink) {
        setMeetModal({ open: true, link: payload.meetLink });
        return;
      }

      const room = payload?.roomName;
      if (!room) throw new Error("Lien d'appel introuvable");
      navigate(`${TELECONSULT_ROUTE_BASE}/${encodeURIComponent(room)}?rv=${rv.id}`);
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || "Impossible de rejoindre";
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
        toast('Aucune ordonnance pour ce rendez-vous', 'info');
        return;
      }
      // choose newest
      list.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
      const pres = list[0];
      if (!pres?.id) {
        toast('Ordonnance introuvable', 'error');
        return;
      }

      try {
        const blob = await prescriptionsAPI.download(pres.id);
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
      } catch (err) {
        console.error('Erreur téléchargement ordonnance', err);
        if (pres.fileUrl) {
          try { window.open((import.meta.env.VITE_API_ORIGIN || 'http://localhost:3001') + pres.fileUrl, '_blank', 'noopener'); return; } catch (e) {}
        }
        toast('Impossible d\'ouvrir l\'ordonnance', 'error');
      }
    } catch (e) {
      console.error('viewPrescription error', e);
      toast(e?.message || 'Erreur lors de la récupération des ordonnances', 'error');
    } finally {
      setPresLoadingId(null);
    }
  }

  // Theme helpers
  const pageBg = isDarkMode ? 'bg-slate-900' : 'bg-gradient-to-br from-green-50 via-white to-emerald-50';
  const pageText = isDarkMode ? 'text-slate-100' : 'text-gray-900';
  const panelBg = isDarkMode ? 'bg-slate-800/70 backdrop-blur-sm' : 'bg-white/80 backdrop-blur-sm';
  const panelBorder = isDarkMode ? 'border-slate-700' : 'border-green-100';
  const headingText = isDarkMode ? 'text-slate-100' : 'text-gray-900';
  const subText = isDarkMode ? 'text-slate-300' : 'text-gray-600';
  const labelText = isDarkMode ? 'text-slate-300' : 'text-gray-700';
  const inputClass = isDarkMode ? 'w-full px-4 py-3 border border-slate-600 rounded-xl bg-slate-700 text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-300' : 'w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300';
  const primaryBtn = 'w-full bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white py-3 px-4 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2';

  function getStatusConfig(status) {
    const base = STATUS_CONFIG[status] || { color: 'bg-gray-100 text-gray-800 border-gray-200', label: status };
    if (!isDarkMode) return base;
    switch (status) {
      case 'EN_ATTENTE': return { label: base.label, color: 'bg-blue-900 text-blue-200 border-blue-800' };
      case 'CONFIRMÉ': return { label: base.label, color: 'bg-green-900 text-green-200 border-green-800' };
      case 'REFUSÉ': return { label: base.label, color: 'bg-yellow-900 text-yellow-200 border-yellow-800' };
      case 'ANNULÉ': return { label: base.label, color: 'bg-rose-900 text-rose-200 border-rose-800' };
      case 'TERMINÉ': return { label: base.label, color: 'bg-purple-900 text-purple-200 border-purple-800' };
      default: return { label: base.label, color: 'bg-slate-800 text-slate-300 border-slate-700' };
    }
  }

  return (
    <div className={`min-h-screen py-8 px-4 sm:px-6 lg:px-8 ${pageBg} ${pageText}`}>
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className={`absolute -inset-4 ${isDarkMode ? 'bg-gradient-to-r from-emerald-700 to-emerald-800 opacity-10' : 'bg-gradient-to-r from-green-500 via-green-600 to-green-700 opacity-20'} rounded-full blur-lg animate-pulse`}></div>
              <div className={`relative p-4 rounded-2xl shadow-2xl ${isDarkMode ? 'bg-gradient-to-br from-emerald-700 to-emerald-600 text-white' : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white'}`}>
                <CalendarIcon />
              </div>
            </div>
          </div>
          
          <h1 className={`text-4xl font-bold bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 bg-clip-text text-transparent mb-4 ${headingText}`}>
            Mes Rendez-vous
          </h1>
          <p className={`${subText} text-lg max-w-2xl mx-auto`}>
            Réservez vos consultations et gérez vos rendez-vous en ligne
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Colonne liste RDV (moved to left) */}
          <div className="space-y-6">
            <div className={`${panelBg} rounded-2xl border ${panelBorder} p-6 shadow-lg`}>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
                    <CalendarIcon />
                  </div>
                  <h2 className={`text-2xl font-bold ${headingText}`}>Mes rendez-vous</h2>
                </div>
                <button
                  onClick={loadMyRv}
                  className={`p-2 rounded-lg transition-colors ${isDarkMode ? 'bg-slate-700 hover:bg-slate-600' : 'bg-gray-100 hover:bg-gray-200'}`}
                  title="Actualiser"
                >
                  <RefreshIcon />
                </button>
              </div>

              <div className="space-y-4">
                {myRv.length === 0 ? (
                  <div className="text-center py-12">
                    <div className={`${isDarkMode ? 'w-24 h-24 bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4' : 'w-24 h-24 bg-gradient-to-br from_green-100 to-green-200 rounded-full flex items-center justify-center mx-auto mb-4'}`}>
                      <CalendarIcon />
                    </div>
                    <p className={`${subText} text-lg`}>Aucun rendez-vous pour le moment.</p>
                    <p className={`${subText} text-sm mt-2`}>Réservez votre premier rendez-vous !</p>
                  </div>
                ) : (
                  myRv.map((rv) => {
                    const p = rv.practicien?.utilisateur || {};
                    const isConfirmed = rv.statut === "CONFIRMÉ";
                    const statusConfig = getStatusConfig(rv.statut);
                    
                    return (
                      <div
                        key={rv.id}
                        className={`${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white'} rounded-xl p-4 shadow-sm hover:shadow-md transform hover:scale-105 transition-all duration-300 group`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                          <h3 className={`font-bold ${headingText} text-lg`}>
                            {fmtDT(rv.dateheure)}
                          </h3>
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusConfig.color}`}>
                            {statusConfig.label}
                          </span>
                        </div>

                        <div className={`${subText} text-sm space-y-2`}>
                          <p>
                            <strong>Praticien :</strong> Dr {p.prenom || ""} {p.nom || ""}
                            {rv.practicien?.specialite && ` (${rv.practicien.specialite})`}
                          </p>
                            {rv?.organizerEmail && (
                              <p className="text-xs text-gray-500">Organisateur: {rv.organizerEmail}</p>
                            )}
                          
                          {/* Bouton téléconsultation visible UNIQUEMENT si CONFIRMÉ */}
                          {isConfirmed && (
                            <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-2">
                              {/* If a Google Meet link exists, show an explicit Join Meet button */}
                              {rv?.meetLink && (
                                <button
                                  onClick={() => window.open(rv.meetLink, '_blank', 'noopener')}
                                  className={primaryBtn}
                                  title="Rejoindre sur Google Meet"
                                  aria-label="Rejoindre Meet"
                                >
                                  <VideoIcon />
                                  Rejoindre Meet
                                </button>
                              )}

                              <button
                                onClick={() => joinTeleconsultation(rv)}
                                className={primaryBtn}
                              >
                                <VideoIcon />
                                Rejoindre
                              </button>
                            </div>
                          )}
                          {rv.statut === 'TERMINÉ' && (
                            <div className="pt-2">
                              <button
                                onClick={() => viewPrescription(rv)}
                                className={`${primaryBtn} bg-blue-600`}
                              >
                                {presLoadingId === rv.id ? 'Téléchargement...' : 'Télécharger l\'ordonnance'}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Colonne réservation (moved to right) */}
          <div className="space-y-6">
            <div className={`${panelBg} rounded-2xl border ${panelBorder} p-6 shadow-lg`}>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
                  <AddIcon />
                </div>
                <h2 className={`text-2xl font-bold ${headingText}`}>Réserver un créneau</h2>
              </div>
              <div>
                <p className={`${subText}`}>Cliquez sur le bouton pour ouvrir le formulaire de réservation.</p>
                <div className="mt-4">
                  <button onClick={() => setShowFormModal(true)} className={primaryBtn}>
                    <AddIcon />
                    Nouveau rendez-vous
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Snackbar/Toast */}
        {snack.open && (
          <div className={`fixed bottom-4 right-4 px-6 py-4 rounded-xl shadow-2xl transform transition-all duration-300 ${isDarkMode ? 'text-slate-100' : 'text-white'} ${
            snack.sev === 'success' ? (isDarkMode ? 'bg-emerald-600' : 'bg-green-500') :
            snack.sev === 'error' ? (isDarkMode ? 'bg-rose-600' : 'bg-red-500') :
            snack.sev === 'warning' ? (isDarkMode ? 'bg-amber-600' : 'bg-yellow-500') : (isDarkMode ? 'bg-slate-700' : 'bg-blue-500')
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
        {/* Meet modal for patients (copy/open as guest) */}
        {meetModal.open && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className={`${isDarkMode ? 'bg-slate-800 text-slate-100' : 'bg-white'} rounded-2xl max-w-lg w-full p-6` }>
              <h3 className="text-lg font-bold mb-3">Lien de visioconférence</h3>
              <p className="text-sm mb-4">Cliquez sur « Ouvrir » pour rejoindre la réunion. Si vous êtes connecté avec le compte Google du praticien, ouvrez le lien en navigation privée pour rejoindre en invité.</p>
              <div className="mb-4 break-words">
                <a href={meetModal.link} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">{meetModal.link}</a>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => { navigator.clipboard?.writeText(meetModal.link); setSnack({ open: true, msg: 'Lien copié', sev: 'success' }); setMeetModal({ open: false, link: null }); }}
                  className={primaryBtn}
                >
                  Copier le lien
                </button>
                <button
                  onClick={() => { window.open(meetModal.link, '_blank', 'noopener'); setMeetModal({ open: false, link: null }); }}
                  className={primaryBtn}
                >
                  Ouvrir
                </button>
                <button
                  onClick={() => setMeetModal({ open: false, link: null })}
                  className="px-4 py-2 rounded-xl border"
                >
                  Annuler
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Reservation Form Modal */}
        {showFormModal && (
          <div className={`fixed inset-0 flex items-center justify-center z-50 p-4 ${isDarkMode ? 'bg-slate-900/40' : 'bg-white/60 backdrop-blur-sm'}`}>
            <div className={`${isDarkMode ? 'bg-slate-800 text-slate-100/95' : 'bg-white text-gray-900'} rounded-2xl max-w-3xl w-full p-6 shadow-lg` }>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold">Nouveau rendez-vous</h3>
                <button onClick={() => setShowFormModal(false)} className="text-sm px-3 py-1 rounded-lg">✕</button>
              </div>

              <div className="space-y-4">
                {/* Praticien */}
                <div>
                  <label className={`block text-sm font-semibold ${labelText} mb-2`}>Praticien *</label>
                  <select
                    value={form.practicienId}
                    onChange={(e) => setForm((s) => ({ ...s, practicienId: e.target.value }))}
                    className={inputClass}
                  >
                    <option value="">— Choisir un praticien —</option>
                    {practiciens.map((p) => {
                      const u = p.utilisateur || {};
                      const label = `Dr ${u.prenom || ""} ${u.nom || ""}${p.specialite ? ` — ${p.specialite}` : ""}`.trim();
                      return (<option key={p.id} value={p.id}>{label}</option>);
                    })}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-sm font-semibold ${labelText} mb-2`}>Date *</label>
                    <input type="date" value={form.date} onChange={(e) => setForm((s) => ({ ...s, date: e.target.value }))} className={inputClass} />
                  </div>
                  <div>
                    <label className={`block text-sm font-semibold ${labelText} mb-2`}>Durée (min)</label>
                    <input type="number" value={form.duree} onChange={(e) => setForm((s) => ({ ...s, duree: e.target.value }))} min="10" step="5" className={inputClass} />
                  </div>
                </div>

                <div className="flex gap-3">
                  <button onClick={fetchSlots} disabled={!form.practicienId || !form.date || loadingSlots} className={primaryBtn}>{loadingSlots ? 'Chargement...' : 'Voir les créneaux disponibles'}</button>
                  <button onClick={() => { setShowFormModal(false); setForm({ practicienId: '', date: '', time: '', duree: 30 }); }} className="px-4 py-2 rounded-xl border">Annuler</button>
                </div>

                {(morning.length > 0 || afternoon.length > 0) && (
                  <div className={`space-y-4 pt-4 border-t ${isDarkMode ? 'border-slate-700' : 'border-gray-200'}`}>
                    {morning.length > 0 && (
                      <div>
                        <h4 className={`text-sm font-semibold ${labelText} mb-2`}>Matin</h4>
                        <div className="flex flex-wrap gap-2">
                          {morning.map((slot) => (
                            <button key={slot.hhmm} onClick={() => setForm((f) => ({ ...f, time: slot.hhmm }))} disabled={slot.status !== 'FREE'} className={`px-3 py-2 rounded-lg ${form.time === slot.hhmm ? 'bg-green-600 text-white' : slot.status === 'FREE' ? 'bg-green-100' : 'bg-gray-100 text-gray-400'}`}>
                              {slot.hhmm}{slot.status !== 'FREE' && ' (occupé)'}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {afternoon.length > 0 && (
                      <div>
                        <h4 className={`text-sm font-semibold ${labelText} mb-2`}>Après-midi</h4>
                        <div className="flex flex-wrap gap-2">
                          {afternoon.map((slot) => (
                            <button key={slot.hhmm} onClick={() => setForm((f) => ({ ...f, time: slot.hhmm }))} disabled={slot.status !== 'FREE'} className={`px-3 py-2 rounded-lg ${form.time === slot.hhmm ? 'bg-green-600 text-white' : slot.status === 'FREE' ? 'bg-green-100' : 'bg-gray-100 text-gray-400'}`}>
                              {slot.hhmm}{slot.status !== 'FREE' && ' (occupé)'}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                  <div>
                    <label className={`block text-sm font-semibold ${labelText} mb-2`}>Heure choisie *</label>
                    <input type="time" value={form.time} onChange={(e) => setForm((s) => ({ ...s, time: e.target.value }))} className={inputClass} />
                  </div>
                  <div className="flex items-end">
                    <button onClick={async () => { await create(); setShowFormModal(false); }} disabled={!form.practicienId || !form.date || !form.time} className={primaryBtn}><AddIcon /> Réserver</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
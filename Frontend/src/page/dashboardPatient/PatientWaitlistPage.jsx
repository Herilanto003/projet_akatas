// src/pages/fileattente/PatientWaitlistPage.jsx
import React from "react";
import { fileAttenteAPI, practiciensAPI, usersAPI, unbox } from "../../services/api";

// Icônes SVG en ligne
const SendIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
  </svg>
);

const DeleteIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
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

const STATUS_CONFIG = {
  EN_ATTENTE: { color: "bg-blue-100 text-blue-800 border-blue-200", label: "En attente" },
  NOTIFIE: { color: "bg-yellow-100 text-yellow-800 border-yellow-200", label: "Notifié" },
  ACCEPTE: { color: "bg-green-100 text-green-800 border-green-200", label: "Accepté" },
  REFUSE: { color: "bg-red-100 text-red-800 border-red-200", label: "Refusé" },
  EXPIRE: { color: "bg-gray-100 text-gray-800 border-gray-200", label: "Expiré" },
};

export default function PatientWaitlistPage({ isDarkMode = false }) {
  const [snack, setSnack] = React.useState({ open: false, msg: "", sev: "success" });
  const [items, setItems] = React.useState([]);
  const [practs, setPracts] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [form, setForm] = React.useState({
    practicienId: "",
    dateKey: "",       // YYYY-MM-DD (file du jour) – optionnel
    pourQuand: "",     // HH:mm – optionnel
    note: "",
  });

  React.useEffect(() => { bootstrap(); }, []);

  function toast(msg, sev = "success") { 
    setSnack({ open: true, msg, sev }); 
  }

  async function bootstrap() {
    try {
      setLoading(true);
      // profil utilisateur (pour s'assurer que token ok)
      await usersAPI.getProfile();
      // liste publique des praticiens
      const pub = unbox(await practiciensAPI.getPublic());
      setPracts(Array.isArray(pub) ? pub : []);
      await loadMine();
    } catch {
      toast("Impossible de charger vos inscriptions", "error");
    } finally {
      setLoading(false);
    }
  }

  async function loadMine() {
    try {
      const r = unbox(await fileAttenteAPI.myList());
      setItems(Array.isArray(r) ? r : []);
    } catch (e) {
      toast(e?.response?.data?.message || "Impossible de charger vos inscriptions", "error");
    }
  }

  function hhmmToISO(dateKey, hhmm) {
    if (!dateKey || !hhmm) return null;
    const [y, m, d] = dateKey.split("-").map(Number);
    const [hh, mm] = hhmm.split(":").map(Number);
    return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0).toISOString();
  }

  async function submit() {
    if (!form.practicienId) return toast("Choisissez un praticien", "warning");

    try {
      setLoading(true);
      const payload = {
        practicienId: Number(form.practicienId),
        dateKey: form.dateKey || undefined, // null → file "générale"
        pourQuand: form.dateKey && form.pourQuand ? hhmmToISO(form.dateKey, form.pourQuand) : undefined,
        note: form.note || undefined,
      };
      await fileAttenteAPI.create(payload);
      toast("Ajouté à la file d'attente avec succès !");
      setForm({ practicienId: "", dateKey: "", pourQuand: "", note: "" });
      await loadMine();
    } catch (e) {
      toast(e?.response?.data?.message || "Échec de l'inscription", "error");
    } finally {
      setLoading(false);
    }
  }

  async function cancel(id) {
    try {
      setLoading(true);
      await fileAttenteAPI.cancel(id);
      toast("Inscription supprimée avec succès");
      await loadMine();
    } catch (e) {
      toast(e?.response?.data?.message || "Suppression impossible", "error");
    } finally {
      setLoading(false);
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
  const inputClass = isDarkMode ? 'w-full px-4 py-3 border border-slate-600 rounded-xl bg-slate-700 text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-300' : 'w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300 bg-white';
  const primaryBtn = 'bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white px-8 py-3 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center gap-2';

  function getStatusColor(status) {
    if (!isDarkMode) return (STATUS_CONFIG[status] || STATUS_CONFIG.EN_ATTENTE).color;
    switch (status) {
      case 'EN_ATTENTE': return 'bg-blue-900 text-blue-200 border-blue-800';
      case 'NOTIFIE': return 'bg-yellow-900 text-yellow-200 border-yellow-800';
      case 'ACCEPTE': return 'bg-green-900 text-green-200 border-green-800';
      case 'REFUSE': return 'bg-rose-900 text-rose-200 border-rose-800';
      case 'EXPIRE': return 'bg-slate-800 text-slate-300 border-slate-700';
      default: return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  }

  return (
    <div className={`min-h-screen py-8 px-4 sm:px-6 lg:px-8 ${pageBg} ${pageText}`}>
      <div className="max-w-4xl mx-auto">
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
          
          <h1 className="text-4xl font-bold bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 bg-clip-text text-transparent mb-4">
            File d'Attente
          </h1>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            Inscrivez-vous dans la file d'attente de vos praticiens préférés
          </p>
        </div>

        {/* Formulaire d'inscription */}
        <div className={`${panelBg} rounded-2xl border ${panelBorder} p-6 shadow-lg mb-8 transform hover:shadow-xl transition-all duration-300`}>
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
              <SendIcon />
            </div>
            <h2 className={`text-2xl font-bold ${headingText}`}>Nouvelle inscription</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            {/* Praticien */}
            <div className="md:col-span-2">
              <label className={`block text-sm font-semibold ${labelText} mb-2`}>
                Praticien *
              </label>
              <select
                value={form.practicienId}
                onChange={(e) => setForm((s) => ({ ...s, practicienId: e.target.value }))}
                className={inputClass}
              >
                <option value="">— Choisir un praticien —</option>
                {practs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.utilisateur?.prenom || ""} {p.utilisateur?.nom || ""} • {p.specialite || ""}
                  </option>
                ))}
              </select>
            </div>

            {/* Date et heure */}
            <div>
              <label className={`block text-sm font-semibold ${labelText} mb-2`}>
                <CalendarIcon className="inline w-4 h-4 mr-1" />
                Jour (optionnel)
              </label>
              <input
                type="date"
                value={form.dateKey}
                onChange={(e) => setForm((s) => ({ ...s, dateKey: e.target.value }))}
                className={inputClass}
              />
            </div>

            <div>
              <label className={`block text-sm font-semibold ${labelText} mb-2`}>
                Heure souhaitée (optionnel)
              </label>
              <input
                type="time"
                value={form.pourQuand}
                onChange={(e) => setForm((s) => ({ ...s, pourQuand: e.target.value }))}
                className={inputClass}
              />
            </div>

            {/* Note */}
            <div className="md:col-span-2">
              <label className={`block text-sm font-semibold ${labelText} mb-2`}>
                Note (optionnel)
              </label>
              <textarea
                value={form.note}
                onChange={(e) => setForm((s) => ({ ...s, note: e.target.value }))}
                rows={3}
                placeholder="Ajoutez une note pour le praticien..."
                className={`${isDarkMode ? 'w-full px-4 py-3 border border-slate-600 rounded-xl bg-slate-700 text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500' : 'w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500'} transition-all duration-300 resize-none`}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={submit}
              disabled={loading || !form.practicienId}
              className={primaryBtn}
            >
              <SendIcon />
              {loading ? "Inscription..." : "S'inscrire"}
            </button>
          </div>
        </div>

        {/* Liste des inscriptions */}
        <div className={`${panelBg} rounded-2xl border ${panelBorder} p-6 shadow-lg`}>
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
              <CalendarIcon />
            </div>
            <h2 className={`text-2xl font-bold ${headingText}`}>Mes inscriptions</h2>
          </div>

          {items.length === 0 ? (
            <div className="text-center py-12">
              <div className={`${isDarkMode ? 'w-24 h-24 bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4' : 'w-24 h-24 bg-gradient-to-br from-green-100 to-green-200 rounded-full flex items-center justify-center mx-auto mb-4'}`}>
                <UserIcon />
              </div>
              <p className={`${subText} text-lg`}>Aucune inscription pour le moment.</p>
              <p className={`${subText} text-sm mt-2`}>Inscrivez-vous dans une file d'attente ci-dessus.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((it) => {
                const prac = it.practicien?.utilisateur || {};
                const jour = it.dateKey ? new Date(it.dateKey).toLocaleDateString("fr-FR") : "Générale";
                const statusConfig = STATUS_CONFIG[it.statut] || STATUS_CONFIG.EN_ATTENTE;
                const badgeColor = getStatusColor(it.statut);
                
                return (
                  <div
                    key={it.id}
                    className={`${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-gray-200'} rounded-xl p-4 shadow-sm hover:shadow-md transform hover:scale-105 transition-all duration-300 group`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-bold text-gray-900 text-lg">
                            {prac.prenom || ""} {prac.nom || ""}
                          </h3>
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${badgeColor}`}>
                            {statusConfig.label}
                          </span>
                        </div>
                        
                        <div className={`${subText} text-sm space-y-1`}>
                          <p>📅 File du {jour}</p>
                          <p>📍 Position: {it.position}</p>
                          {it.pourQuand && (
                            <p>⏰ Souhait: {new Date(it.pourQuand).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</p>
                          )}
                          {it.note && (
                            <p className={`${subText} italic`}>" {it.note} "</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => cancel(it.id)}
                          disabled={loading}
                          className="bg-red-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-600 transform hover:scale-105 active:scale-95 transition-all duration-300 disabled:opacity-50 flex items-center gap-2"
                        >
                          <DeleteIcon />
                          Annuler
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Snackbar/Toast */}
        {snack.open && (
          <div className={`fixed bottom-4 right-4 px-6 py-4 rounded-xl shadow-2xl transform transition-all duration-300 ${
            snack.sev === 'success' ? 'bg-green-500 text-white' :
            snack.sev === 'error' ? 'bg-red-500 text-white' :
            snack.sev === 'warning' ? 'bg-yellow-500 text-white' : 'bg-blue-500 text-white'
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

        {/* Overlay de chargement */}
        {loading && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-2xl shadow-2xl flex items-center gap-3">
              <div className="w-6 h-6 border-2 border-green-500 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-gray-700 font-semibold">Chargement...</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
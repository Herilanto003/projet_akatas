// src/pages/practicien/PracticienProfilePage.jsx
import React from "react";
import { usersAPI, practiciensAPI, authAPI } from "../../services/api";

// Icônes SVG en ligne
const PersonIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const LockIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
  </svg>
);

const HospitalIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
  </svg>
);

const CameraIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9zM15 13a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const SaveIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);

// Déballe { success, data } → data (ou renvoie l'objet tel quel)
const unbox = (r) => (r && typeof r === "object" && "data" in r ? r.data : r);
// Origin pour servir /uploads/... dans l'Avatar
const API_ORIGIN = (import.meta.env.VITE_API_URL || "http://localhost:3001/api").replace(/\/api$/, "");

export default function PracticienProfilePage({ isDarkMode = false }) {
  // Snackbar (feedback)
  const [snack, setSnack] = React.useState({ open: false, msg: "", sev: "success" });

  // Utilisateur courant (infos personnelles)
  const [me, setMe] = React.useState(null);
  const [perso, setPerso] = React.useState({ nom: "", prenom: "", email: "", telephone: "" });

  // Changement de mot de passe
  const [pwd, setPwd] = React.useState({ cur: "", next: "", conf: "" });

  // Profil practicien
  const [pract, setPract] = React.useState(null);
  const [prForm, setPrForm] = React.useState({
    adresse: "",
    specialite: "",
    photo: null,      // File (si l'utilisateur en choisit une)
    preview: "",      // URL pour l'Avatar (soit blob local, soit /uploads/....)
  });

  // Chargement initial : utilisateur + profil practicien
  React.useEffect(() => {
    bootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function bootstrap() {
    try {
      // 1) Infos utilisateur (profil de base)
      const u = unbox(await usersAPI.getProfile());
      setMe(u);
      setPerso({
        nom: u?.nom || "",
        prenom: u?.prenom || "",
        email: u?.email || "",
        telephone: u?.telephone || "",
      });

      // 2) Profil practicien (peut ne pas exister si premier enregistrement)
      const r = unbox(await safe(() => practiciensAPI.getMe()));
      setPract(r || null);
      if (r) {
        setPrForm({
          adresse: r.adresse || "",
          specialite: r.specialite || "",
          photo: null,
          preview: r.photo ? fullUrl(r.photo) : "",
        });
      } else {
        setPrForm({ adresse: "", specialite: "", photo: null, preview: "" });
      }
    } catch {
      toast("Impossible de charger le profil", "error");
    }
  }

  // Utilitaires
  async function safe(fn) { try { return await fn(); } catch { return null; } }
  function toast(msg, sev = "success") { setSnack({ open: true, msg, sev }); }
  function fullUrl(path) { return path?.startsWith("/uploads/") ? `${API_ORIGIN}${path}` : (path || ""); }

  // Theme helpers (visual-only)
  const rootClass = isDarkMode
    ? 'min-h-screen bg-slate-900 text-slate-100 py-8 px-4 sm:px-6 lg:px-8'
    : 'min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 py-8 px-4 sm:px-6 lg:px-8';

  const cardClass = isDarkMode
    ? 'bg-slate-800/60 backdrop-blur-sm rounded-2xl border border-gray-700 p-6 shadow-lg'
    : 'bg-white/80 backdrop-blur-sm rounded-2xl border border-green-100 p-6 shadow-lg';

  const inputClass = isDarkMode
    ? 'w-full px-4 py-3 rounded-xl bg-slate-800 border border-gray-700 text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-emerald-400 transition-all duration-300'
    : 'w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300';

  const btnPrimary = isDarkMode
    ? 'w-full bg-emerald-600 text-slate-900 py-3 px-4 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2'
    : 'w-full bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white py-3 px-4 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2';

  const secondaryCardClass = isDarkMode ? 'bg-slate-800 border border-slate-700 rounded-2xl p-6' : 'bg-blue-50 border border-blue-200 rounded-2xl p-6';

  const textPrimary = isDarkMode ? 'text-slate-100' : 'text-gray-900';
  const textMuted = isDarkMode ? 'text-slate-300' : 'text-gray-600';

  // ------------------ Infos personnelles (Utilisateur) ------------------
  async function savePerso() {
    try {
      const updated = unbox(await usersAPI.updateProfile({
        nom: perso.nom,
        prenom: perso.prenom,
        email: perso.email,
        telephone: perso.telephone,
      }));
      setMe(updated || { ...me, ...perso });
      toast("Informations personnelles enregistrées avec succès !");
    } catch (e) {
      toast(e?.message || "Échec de la mise à jour du profil", "error");
    }
  }

  // ------------------ Changement de mot de passe ------------------
  async function changePassword() {
    if (!pwd.cur || !pwd.next || !pwd.conf) return toast("Remplis tous les champs de mot de passe", "error");
    if (pwd.next !== pwd.conf) return toast("La confirmation ne correspond pas", "error");

    try {
      await authAPI.changePassword({ currentPassword: pwd.cur, newPassword: pwd.next });
      toast("Mot de passe modifié avec succès");
      setPwd({ cur: "", next: "", conf: "" });
    } catch (e) {
      const status = e?.response?.status;
      if (status === 404) {
        try {
          await usersAPI.updateProfile({ motDePasse: pwd.next, currentPassword: pwd.cur });
          toast("Mot de passe modifié avec succès");
          setPwd({ cur: "", next: "", conf: "" });
        } catch (e2) {
          toast(e2?.message || "Échec de la modification du mot de passe", "error");
        }
      } else {
        toast(e?.message || "Échec de la modification du mot de passe", "error");
      }
    }
  }

  // ------------------ Profil Practicien ------------------
  function onPickPract(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPrForm((s) => ({ ...s, photo: file, preview: URL.createObjectURL(file) }));
  }

  async function savePract() {
    try {
      const fd = new FormData();
      fd.append("adresse", prForm.adresse || "");
      fd.append("specialite", prForm.specialite || "");
      if (prForm.photo) fd.append("photo", prForm.photo);

      let r;
      if (pract) r = await practiciensAPI.updateMe(fd);
      else r = await practiciensAPI.createMe(fd);

      const saved = unbox(r);
      setPract(saved);
      setPrForm((s) => ({
        ...s,
        preview: saved?.photo ? fullUrl(saved.photo) : s.preview,
        photo: null,
      }));
      toast("Profil praticien enregistré avec succès !");
    } catch (e) {
      toast(e?.message || "Échec de l'enregistrement du profil praticien", "error");
    }
  }

  // ------------------ Google Calendar connect ------------------
  async function connectGoogle() {
    try {
      // Request the auth URL from backend (protected)
      const res = await authAPI.getGoogleAuthUrl();
      const url = res?.url || (res && res.data && res.data.url);
      if (!url) return toast('Impossible de générer l\'URL Google', 'error');
      // Redirect the browser to Google consent
      window.location.href = url;
    } catch (e) {
      console.error('connectGoogle error', e);
      toast('Erreur lors de la connexion à Google', 'error');
    }
  }

  const SkeletonLoader = () => (
    <div className="space-y-4">
      <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
      <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4"></div>
      <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2"></div>
    </div>
  );

  return (
    <div className={rootClass}>
      <div className="max-w-4xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="absolute -inset-4 bg-gradient-to-r from-green-500 via-green-600 to-green-700 rounded-full blur-lg opacity-20 animate-pulse"></div>
              <div className="relative bg-gradient-to-br from-green-500 via-green-600 to-green-700 p-4 rounded-2xl shadow-2xl">
                <PersonIcon />
              </div>
            </div>
          </div>
          
          <h1 className={`text-4xl font-bold mb-4 ${isDarkMode ? 'bg-gradient-to-r from-emerald-500 to-emerald-700 bg-clip-text text-transparent' : 'bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 bg-clip-text text-transparent'}`}>
            Mon Profil
          </h1>
          <p className={`${textMuted} text-lg max-w-2xl mx-auto`}>
            Gérez vos informations personnelles et votre profil professionnel
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Colonne Informations Personnelles */}
          <div className="space-y-6">
            {/* Carte Informations Personnelles */}
            <div className={cardClass}>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
                  <PersonIcon />
                </div>
                <h2 className={`text-2xl font-bold ${textPrimary}`}>Informations Personnelles</h2>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Prénom *</label>
                    <input
                      type="text"
                      value={perso.prenom}
                      onChange={(e) => setPerso((s) => ({ ...s, prenom: e.target.value }))}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Nom *</label>
                    <input
                      type="text"
                      value={perso.nom}
                      onChange={(e) => setPerso((s) => ({ ...s, nom: e.target.value }))}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Email *</label>
                    <input
                      type="email"
                      value={perso.email}
                      onChange={(e) => setPerso((s) => ({ ...s, email: e.target.value }))}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Téléphone</label>
                    <input
                      type="tel"
                      value={perso.telephone}
                      onChange={(e) => setPerso((s) => ({ ...s, telephone: e.target.value }))}
                      className={inputClass}
                    />
                  </div>
                </div>
                <button
                  onClick={savePerso}
                  className={btnPrimary}
                >
                  <SaveIcon />
                  Enregistrer les informations
                </button>
              </div>
            </div>

            {/* Carte Mot de Passe */}
            <div className={cardClass}>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
                  <LockIcon />
                </div>
                <h2 className={`text-2xl font-bold ${textPrimary}`}>Sécurité</h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Mot de passe actuel *</label>
                  <input
                    type="password"
                    value={pwd.cur}
                    onChange={(e) => setPwd((s) => ({ ...s, cur: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Nouveau mot de passe *</label>
                  <input
                    type="password"
                    value={pwd.next}
                    onChange={(e) => setPwd((s) => ({ ...s, next: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Confirmer le mot de passe *</label>
                  <input
                    type="password"
                    value={pwd.conf}
                    onChange={(e) => setPwd((s) => ({ ...s, conf: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <button
                  onClick={changePassword}
                  className={btnPrimary}
                >
                  Modifier le mot de passe
                </button>
              </div>
            </div>
          </div>

          {/* Colonne Profil Practicien */}
          <div className="space-y-6">
            <div className={cardClass}>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
                  <HospitalIcon />
                </div>
                <div>
                  <h2 className={`text-2xl font-bold ${textPrimary}`}>Profil Professionnel</h2>
                  <p className={`${textMuted} text-sm`}>
                    {pract ? "Profil existant" : "Créez votre profil professionnel"}
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                {/* Photo de profil */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                  <div className="flex-shrink-0">
                      <div className="relative">
                        <div className={`${isDarkMode ? 'w-24 h-24 rounded-full bg-slate-800 flex items-center justify-center overflow-hidden border-4 border-slate-700 shadow-lg' : 'w-24 h-24 rounded-full bg-gradient-to-br from-green-100 to-green-200 flex items-center justify-center overflow-hidden border-4 border-white shadow-lg'}`}>
                          {prForm.preview ? (
                            <img
                              src={prForm.preview}
                              alt="Photo de profil"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <PersonIcon className={`w-8 h-8 ${isDarkMode ? 'text-emerald-300' : 'text-green-600'}`} />
                          )}
                        </div>
                        <label className={`${isDarkMode ? 'absolute -bottom-2 -right-2 bg-emerald-600 text-slate-900' : 'absolute -bottom-2 -right-2 bg-gradient-to-br from-green-500 to-green-600 text-white'} p-2 rounded-full shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-300 cursor-pointer`}>
                          <CameraIcon />
                          <input
                            type="file"
                            accept="image/*"
                            onChange={onPickPract}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  <div className="flex-1">
                    <p className={`${textMuted} text-sm`}>
                      Cliquez sur l'icône pour modifier votre photo de profil professionnelle
                    </p>
                    <p className={`${textMuted} text-xs mt-1`}>
                      Formats supportés : JPG, PNG • Max 5MB
                    </p>
                  </div>
                </div>

                {/* Informations professionnelles */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Adresse du cabinet *
                    </label>
                    <textarea
                      value={prForm.adresse}
                      onChange={(e) => setPrForm((s) => ({ ...s, adresse: e.target.value }))}
                      placeholder="Adresse complète de votre cabinet médical..."
                      rows={3}
                      className={`${inputClass} resize-none`}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Spécialité médicale *
                    </label>
                    <input
                      type="text"
                      value={prForm.specialite}
                      onChange={(e) => setPrForm((s) => ({ ...s, specialite: e.target.value }))}
                      placeholder="Ex: Cardiologie, Pédiatrie, Médecine générale..."
                      className={inputClass}
                    />
                  </div>
                </div>

                <button
                  onClick={savePract}
                  className={btnPrimary}
                >
                  <SaveIcon />
                  {pract ? "Mettre à jour le profil" : "Créer le profil professionnel"}
                </button>
              </div>
            </div>

            {/* Informations de statut */}
            <div className={secondaryCardClass}>
              <div className="flex items-start gap-3">
                <div className={isDarkMode ? 'p-2 bg-slate-700 rounded-xl' : 'p-2 bg-blue-100 rounded-xl'}>
                  <HospitalIcon className={isDarkMode ? 'text-emerald-300' : 'text-blue-600'} />
                </div>
                <div>
                  <h3 className={`font-semibold mb-2 ${isDarkMode ? 'text-emerald-200' : 'text-blue-900'}`}>Profil Professionnel</h3>
                  <p className={`${isDarkMode ? 'text-slate-300' : 'text-blue-700'} text-sm`}>
                    Votre profil praticien est essentiel pour que les patients puissent vous trouver 
                    et prendre rendez-vous. Complétez toutes les informations pour une meilleure visibilité.
                  </p>
                </div>
              </div>
            </div>

            {/* Google Calendar connect */}
            <div className={`${secondaryCardClass} mt-4`}>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-semibold">Intégration Google Calendar</h4>
                  <p className="text-sm text-gray-600">Connectez votre compte Google pour créer automatiquement des liens Meet lors de l'acceptation des rendez-vous.</p>
                </div>
                <div className="ml-4">
                  {pract && pract.googleRefreshToken ? (
                    <div className="flex items-center gap-3">
                      <span className="px-3 py-2 bg-green-100 text-green-800 rounded">Connecté</span>
                      <button
                        onClick={() => toast('Pour vous déconnecter, supprimez le token côté serveur (admin).', 'warning')}
                        className="px-3 py-2 bg-red-100 text-red-800 rounded"
                      >Déconnecter</button>
                    </div>
                  ) : (
                    <button
                      onClick={connectGoogle}
                      className="px-4 py-2 bg-blue-600 text-white rounded shadow hover:brightness-95"
                    >Connecter Google</button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Snackbar/Toast */}
        {snack.open && (
          <div className={`fixed bottom-4 right-4 px-6 py-4 rounded-xl shadow-2xl transform transition-all duration-300 ${
            snack.sev === 'success' ? (isDarkMode ? 'bg-emerald-500 text-slate-900' : 'bg-green-500 text-white') :
            snack.sev === 'error' ? (isDarkMode ? 'bg-red-700 text-white' : 'bg-red-500 text-white') :
            snack.sev === 'warning' ? (isDarkMode ? 'bg-yellow-700 text-slate-900' : 'bg-yellow-500 text-white') : (isDarkMode ? 'bg-slate-700 text-slate-100' : 'bg-blue-500 text-white')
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
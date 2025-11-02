// src/pages/patient/PatientProfilePage.jsx
import React from "react";
import { usersAPI, patientsAPI, authAPI } from "../../services/api";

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

const ProfileIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
  </svg>
);

const UploadIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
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

// Déballe { success, data } → data (ou renvoie l'objet tel quel)
const unbox = (r) => (r && typeof r === "object" && "data" in r ? r.data : r);

// Origin pour servir /uploads/... dans l'Avatar
const API_ORIGIN = (import.meta.env.VITE_API_URL || "http://localhost:3001/api").replace(/\/api$/, "");

// Helpers dates
const toYMD = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};
const fromYMD = (ymd) => {
  if (!ymd) return null;
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
};
const fullUrl = (path) =>
  path?.startsWith("/uploads/") ? `${API_ORIGIN}${path}` : (path || "");

export default function PatientProfilePage({ isDarkMode = false }) {
  // Snackbar (feedback)
  const [snack, setSnack] = React.useState({ open: false, msg: "", sev: "success" });

  // Loading flags
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  // Utilisateur courant (infos personnelles)
  const [me, setMe] = React.useState(null);
  const [perso, setPerso] = React.useState({ nom: "", prenom: "", email: "", telephone: "" });

  // Changement de mot de passe
  const [pwd, setPwd] = React.useState({ cur: "", next: "", conf: "" });

  // Profil patient
  const [patient, setPatient] = React.useState(null);
  const [ptForm, setPtForm] = React.useState({
    dateNaissance: "",
    adresse: "",
    antecedentMed: "",
    photoFile: null,   // File si choisi
    preview: "",       // URL pour Avatar (blob local OU /uploads/.. renvoyé par back)
  });

  React.useEffect(() => {
    bootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function bootstrap() {
    setLoading(true);
    try {
      // 1) Profil utilisateur
      const u = unbox(await usersAPI.getProfile());
      setMe(u);
      setPerso({
        nom: u?.nom || "",
        prenom: u?.prenom || "",
        email: u?.email || "",
        telephone: u?.telephone || "",
      });

      // 2) Profil patient (peut ne pas exister)
      const existing = await safe(() => patientsAPI.getMe());
      const p = unbox(existing);
      setPatient(p || null);

      if (p) {
        setPtForm({
          dateNaissance: toYMD(p.dateNaissance),
          adresse: p.adresse || "",
          antecedentMed: p.antecedentMed || "",
          photoFile: null,
          preview: p.photo ? fullUrl(p.photo) : "",
        });
      } else {
        setPtForm({
          dateNaissance: "",
          adresse: "",
          antecedentMed: "",
          photoFile: null,
          preview: "",
        });
      }
    } catch {
      toast("Impossible de charger le profil", "error");
    } finally {
      setLoading(false);
    }
  }

  // Utils
  async function safe(fn) { try { return await fn(); } catch { return null; } }
  function toast(msg, sev = "success") { setSnack({ open: true, msg, sev }); }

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
      toast(e?.response?.data?.message || e?.message || "Échec de la mise à jour du profil", "error");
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
      // Fallback si route absente : on tente via updateProfile
      const status = e?.response?.status;
      if (status === 404) {
        try {
          await usersAPI.updateProfile({ motDePasse: pwd.next, currentPassword: pwd.cur });
          toast("Mot de passe modifié avec succès");
          setPwd({ cur: "", next: "", conf: "" });
        } catch (e2) {
          toast(e2?.response?.data?.message || e2?.message || "Échec de la modification du mot de passe", "error");
        }
      } else {
        toast(e?.response?.data?.message || e?.message || "Échec de la modification du mot de passe", "error");
      }
    }
  }

  // ------------------ Profil Patient ------------------
  function onPickPhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPtForm((s) => ({ ...s, photoFile: file, preview: URL.createObjectURL(file) }));
  }
  function removePhoto() {
    setPtForm((s) => ({ ...s, photoFile: null, preview: "" }));
  }

  function validatePatient() {
    if (!ptForm.dateNaissance) return "La date de naissance est requise";
    if (!ptForm.adresse || ptForm.adresse.trim().length === 0) return "L'adresse est requise";
    return null;
  }

  async function savePatient() {
    const err = validatePatient();
    if (err) return toast(err, "warning");

    setSaving(true);
    try {
      const payload = {
        dateNaissance: fromYMD(ptForm.dateNaissance)?.toISOString(),
        adresse: ptForm.adresse,
        antecedentMed: ptForm.antecedentMed ?? "",
      };
      if (ptForm.photoFile) payload.photo = ptForm.photoFile;
      else if (!ptForm.preview) payload.photo = ""; // effacement éventuel

      let r;
      if (patient) r = await patientsAPI.updateMe(payload);
      else r = await patientsAPI.createMe(payload);

      const saved = unbox(r);
      setPatient(saved);
      setPtForm((s) => ({
        ...s,
        dateNaissance: toYMD(saved.dateNaissance),
        adresse: saved.adresse || "",
        antecedentMed: saved.antecedentMed || "",
        photoFile: null,
        preview: saved.photo ? fullUrl(saved.photo) : s.preview,
      }));
      toast("Profil patient enregistré avec succès !");
    } catch (e) {
      toast(e?.response?.data?.message || e?.message || "Échec de l'enregistrement du profil patient", "error");
    } finally {
      setSaving(false);
    }
  }

  const SkeletonLoader = () => (
    <div className="space-y-4">
      <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
      <div className="h-4 bg-gray-200 rounded animate-pulse w-3/4"></div>
      <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2"></div>
    </div>
  );

  // Theme helpers
  const pageBg = isDarkMode ? 'bg-slate-900' : 'bg-gradient-to-br from-green-50 via-white to-emerald-50';
  const pageText = isDarkMode ? 'text-slate-100' : 'text-gray-900';
  const panelBg = isDarkMode ? 'bg-slate-800/70 backdrop-blur-sm' : 'bg-white/80 backdrop-blur-sm';
  const panelBorder = isDarkMode ? 'border-slate-700' : 'border-green-100';
  const headingText = isDarkMode ? 'text-slate-100' : 'text-gray-900';
  const subText = isDarkMode ? 'text-slate-300' : 'text-gray-600';
  const labelText = isDarkMode ? 'text-slate-300' : 'text-gray-700';
  const inputClass = isDarkMode ? 'w-full px-4 py-3 border border-slate-600 rounded-xl bg-slate-700 text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500' : 'w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 text-gray-900 bg-white';
  const primaryBtn = 'w-full bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white py-3 px-4 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300';

  return (
    <div className={`min-h-screen py-8 px-4 sm:px-6 lg:px-8 ${pageBg} ${pageText}`}>
      <div className="max-w-4xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className={`absolute -inset-4 ${isDarkMode ? 'bg-gradient-to-r from-emerald-700 to-emerald-800 opacity-10' : 'bg-gradient-to-r from-green-500 via-green-600 to-green-700 opacity-20'} rounded-full blur-lg animate-pulse`}></div>
              <div className={`relative p-4 rounded-2xl shadow-2xl ${isDarkMode ? 'bg-gradient-to-br from-emerald-700 to-emerald-600 text-white' : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white'}`}>
                <PersonIcon />
              </div>
            </div>
          </div>
          
          <h1 className={`text-4xl font-bold bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 bg-clip-text text-transparent mb-4 ${headingText}`}>
            Mon Profil
          </h1>
          <p className={`${subText || 'text-gray-600'} text-lg max-w-2xl mx-auto`}>
            Gérez vos informations personnelles et votre profil médical
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Colonne Informations Personnelles */}
          <div className="space-y-6">
            {/* Carte Informations Personnelles */}
            <div className={`${panelBg} rounded-2xl border ${panelBorder} p-6 shadow-lg`}>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
                    <PersonIcon />
                  </div>
                  <h2 className={`text-2xl font-bold ${headingText}`}>Informations Personnelles</h2>
                </div>
                <button
                  onClick={bootstrap}
                  className={`p-2 rounded-lg transition-colors ${isDarkMode ? 'bg-slate-700 hover:bg-slate-600' : 'bg-gray-100 hover:bg-gray-200'}`}
                  title="Actualiser"
                >
                  <RefreshIcon />
                </button>
              </div>

              {loading ? (
                <SkeletonLoader />
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={`block text-sm font-semibold ${labelText} mb-2`}>Prénom *</label>
                      <input
                        type="text"
                        value={perso.prenom}
                        onChange={(e) => setPerso((s) => ({ ...s, prenom: e.target.value }))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={`block text-sm font-semibold ${labelText} mb-2`}>Nom *</label>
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
                      <label className={`block text-sm font-semibold ${labelText} mb-2`}>Email *</label>
                      <input
                        type="email"
                        value={perso.email}
                        onChange={(e) => setPerso((s) => ({ ...s, email: e.target.value }))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={`block text-sm font-semibold ${labelText} mb-2`}>Téléphone</label>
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
                    className={primaryBtn}
                  >
                    Enregistrer les informations
                  </button>
                </div>
              )}
            </div>

            {/* Carte Mot de Passe */}
            <div className={`${panelBg} rounded-2xl border ${panelBorder} p-6 shadow-lg`}>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
                  <LockIcon />
                </div>
                <h2 className={`text-2xl font-bold ${headingText}`}>Sécurité</h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label className={`block text-sm font-semibold ${labelText} mb-2`}>Mot de passe actuel *</label>
                  <input
                    type="password"
                    value={pwd.cur}
                    onChange={(e) => setPwd((s) => ({ ...s, cur: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={`block text-sm font-semibold ${labelText} mb-2`}>Nouveau mot de passe *</label>
                  <input
                    type="password"
                    value={pwd.next}
                    onChange={(e) => setPwd((s) => ({ ...s, next: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={`block text-sm font-semibold ${labelText} mb-2`}>Confirmer le mot de passe *</label>
                  <input
                    type="password"
                    value={pwd.conf}
                    onChange={(e) => setPwd((s) => ({ ...s, conf: e.target.value }))}
                    className={inputClass}
                  />
                </div>

                <button
                  onClick={changePassword}
                  className={primaryBtn}
                >
                  Modifier le mot de passe
                </button>
              </div>
            </div>
          </div>

          {/* Colonne Profil Patient */}
          <div className="space-y-6">
            <div className={`${panelBg} rounded-2xl border ${panelBorder} p-6 shadow-lg`}>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
                  <ProfileIcon />
                </div>
                <div>
                  <h2 className={`text-2xl font-bold ${headingText}`}>Profil Médical</h2>
                  <p className={`${subText} text-sm`}>
                    {patient ? "Profil existant" : "Créez votre profil médical"}
                  </p>
                </div>
              </div>

              {loading ? (
                <SkeletonLoader />
              ) : (
                <div className="space-y-6">
                  {/* Photo de profil */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                    <div className="flex-shrink-0">
                      <div className={`w-24 h-24 rounded-full ${isDarkMode ? 'bg-slate-700 border-slate-800' : 'bg-gradient-to-br from-green-100 to-green-200'} flex items-center justify-center overflow-hidden border-4 border-white shadow-lg`}>
                        {ptForm.preview ? (
                          <img
                            src={ptForm.preview}
                            alt="Photo de profil"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <PersonIcon className={`w-8 h-8 ${isDarkMode ? 'text-emerald-300' : 'text-green-600'}`} />
                        )}
                      </div>
                    </div>
                    <div className="flex-1 space-y-3">
                      <div className="flex flex-wrap gap-3">
                        <label className={`px-4 py-2 rounded-xl font-semibold shadow-lg transition-all duration-300 cursor-pointer ${isDarkMode ? 'bg-emerald-600 text-white hover:brightness-95' : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white hover:shadow-2xl transform hover:scale-105 active:scale-95'}`}>
                          <UploadIcon className="inline w-4 h-4 mr-2" />
                          Choisir une photo
                          <input
                            type="file"
                            accept="image/*"
                            onChange={onPickPhoto}
                            className="hidden"
                          />
                        </label>
                        {ptForm.preview && (
                          <button
                            onClick={removePhoto}
                            className={`px-4 py-2 rounded-xl font-semibold shadow-lg transition-all duration-300 flex items-center gap-2 ${isDarkMode ? 'bg-rose-600 text-white hover:brightness-95' : 'bg-red-500 text-white hover:bg-red-600 transform hover:scale-105 active:scale-95'}`}
                          >
                            <DeleteIcon />
                            Retirer
                          </button>
                        )}
                      </div>
                      <p className={`${subText} text-xs`}>
                        Formats supportés : JPG, PNG, GIF • Max 5MB
                      </p>
                    </div>
                  </div>

                  {/* Informations médicales */}
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label className={`block text-sm font-semibold ${labelText} mb-2`}>
                        Date de naissance *
                      </label>
                      <input
                        type="date"
                        value={ptForm.dateNaissance}
                        onChange={(e) => setPtForm((s) => ({ ...s, dateNaissance: e.target.value }))}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={`block text-sm font-semibold ${labelText} mb-2`}>
                        Adresse complète *
                      </label>
                      <input
                        type="text"
                        value={ptForm.adresse}
                        onChange={(e) => setPtForm((s) => ({ ...s, adresse: e.target.value }))}
                        placeholder="Votre adresse postale complète"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label className={`block text-sm font-semibold ${labelText} mb-2`}>
                        Antécédents médicaux
                      </label>
                      <textarea
                        value={ptForm.antecedentMed}
                        onChange={(e) => setPtForm((s) => ({ ...s, antecedentMed: e.target.value }))}
                        placeholder="Allergies, traitements en cours, opérations chirurgicales, maladies chroniques..."
                        rows={4}
                        className={`${isDarkMode ? 'w-full px-4 py-3 border border-slate-600 rounded-xl bg-slate-700 text-slate-100 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500' : 'w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500'} transition-all duration-300 resize-none`}
                      />
                    </div>
                  </div>

                  <button
                    onClick={savePatient}
                    disabled={saving}
                    className={`${primaryBtn} disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none`}
                  >
                    {saving ? "Enregistrement..." : (patient ? "Mettre à jour le profil" : "Créer le profil médical")}
                  </button>
                </div>
              )}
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
      </div>
    </div>
  );
}
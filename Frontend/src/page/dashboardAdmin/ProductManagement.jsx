import React, { useEffect, useMemo, useState } from "react";
import { produitsAPI, fournisseursAPI, matieresAPI } from "../../services/api";

/* ================================
   Helpers / Constantes
================================ */
const API_ORIGIN = (() => {
  const base = import.meta.env.VITE_API_URL || "http://localhost:3001/api";
  return base.replace(/\/api$/, "");
})();

/* Icônes minimalistes (inline SVG) */
const Icons = {
  Plus: () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v6m-3-3h6M12 4a8 8 0 110 16 8 8 0 010-16z" />
    </svg>
  ),
  Edit: () => (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536M4 13.5V19h5.5L20 8.5a2.5 2.5 0 00-3.536-3.536L6 15.5" />
    </svg>
  ),
  Trash: () => (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-1 12a2 2 0 01-2 2H8a2 2 0 01-2-2L5 7m5 4v6m4-6v6M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2m-9 0h10" />
    </svg>
  ),
  Photo: () => (
    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16l3-3a2 2 0 012 2v3a2 2 0 01-2 2H6a2 2 0 01-2-2v-2z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11a2 2 0 100-4 2 2 0 000 4z" />
    </svg>
  ),
  Reload: () => (
    <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.6M20 12a8 8 0 10-7 7" />
    </svg>
  ),
  Search: () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M10 17a7 7 0 110-14 7 7 0 010 14z" />
    </svg>
  ),
  Close: () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  ),
};

/* ================================
   Composant principal
================================ */
export default function ProductManagement({ isDarkMode = false }) {
  /* ----- State ----- */
  const [produits, setProduits] = useState([]);
  const [fournisseurs, setFournisseurs] = useState([]);
  const [matieres, setMatieres] = useState([]);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [imagePreview, setImagePreview] = useState(null);

  // Low stock state
  const [lowStock, setLowStock] = useState([]);
  const [lowThreshold, setLowThreshold] = useState(10);

  // Toast notification state
  const [toast, setToast] = useState({ visible: false, message: "", variant: "success" });

  // Delete confirmation modal state
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const showToast = (message, variant = "success") => {
    setToast({ visible: true, message, variant });
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => {
      setToast((s) => ({ ...s, visible: false }));
    }, 2500);
  };

  // formulaire produit
  const [formData, setFormData] = useState({
    nomProduit: "",
    description: "",
    prix: "",
    stock: "",
    fournisseurId: "",
    image: null,
  });

  // matières sélectionnées (multi)
  const [selectedMatieres, setSelectedMatieres] = useState([]); // tableau d'ids (string)

  const buildImageUrl = (img) => {
    const v = String(img || '').trim();
    if (!v) return '';
    if (/^https?:\/\//i.test(v)) return v;
    // Cases:
    // 1) '/uploads/produits/xxxx.png' → OK
    // 2) '/uploads/xxxx.png' → still OK
    // 3) 'xxxx.png' → fallback to '/uploads/produits/xxxx.png'
    const path = v.startsWith('/uploads') ? v : `/uploads/produits/${v}`;
    return `${API_ORIGIN}${path}`;
  };

  // Theme helpers
  const pageBg = isDarkMode
    ? 'min-h-screen bg-gradient-to-br from-neutral-900 via-slate-900 to-neutral-800 text-gray-100 p-6 overflow-hidden'
    : 'min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-green-100 p-6 overflow-hidden';
  const panelBg = isDarkMode ? 'bg-gray-800/70 rounded-3xl p-6 shadow-2xl border border-gray-700' : 'bg-white/90 rounded-3xl p-6 shadow-2xl border-2 border-green-100';
  const headerBg = isDarkMode ? 'bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-800 text-gray-100 rounded-3xl p-8 mb-6 shadow-2xl' : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white rounded-3xl p-8 mb-6 shadow-2xl';
  const cardBg = isDarkMode ? 'bg-gray-800/60 border border-gray-700 rounded-2xl p-3 hover:shadow-xl transition' : 'bg-gradient-to-br from-green-50 via-white to-emerald-50 border-2 border-green-200 rounded-2xl p-3 hover:shadow-xl transition';
  const headingText = isDarkMode ? 'text-gray-100' : 'text-gray-900';
  const subText = isDarkMode ? 'text-gray-300' : 'text-gray-600';
  const inputBg = isDarkMode ? 'bg-gray-700 text-gray-100' : 'bg-white';
  const inputBorder = isDarkMode ? 'border border-gray-600 focus:ring-0 focus:border-emerald-400' : 'border-2 border-green-200 focus:ring-4 focus:ring-emerald-300 focus:border-emerald-500';
  const neutralBtn = isDarkMode ? 'bg-gray-700 text-gray-100 border border-gray-600 hover:bg-gray-600 shadow' : 'bg-white text-green-700 border border-green-300 hover:bg-green-50 shadow';
  const primaryBtn = isDarkMode ? 'bg-gradient-to-r from-emerald-700 via-green-700 to-teal-700 text-white' : 'bg-gradient-to-tr from-green-500 via-green-600 to-green-700 text-white';
  const dangerBtn = isDarkMode ? 'bg-red-700 text-white hover:bg-red-600' : 'bg-red-600 text-white hover:bg-red-700';
  const mutedBg = isDarkMode ? 'bg-gray-700' : 'bg-emerald-100';

  /* ----- Memo: Filtre client ----- */
  const filteredProduits = useMemo(() => {
    if (!searchTerm) return produits;
    const q = searchTerm.toLowerCase();
    return produits.filter((p) => {
      const fNom = p?.fournisseur?.nom || "";
      return (
        String(p.nomProduit || "").toLowerCase().includes(q) ||
        String(p.description || "").toLowerCase().includes(q) ||
        String(fNom).toLowerCase().includes(q)
      );
    });
  }, [searchTerm, produits]);

  /* ----- Effects: initial load ----- */
  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      await Promise.all([fetchProduits(), fetchFournisseurs(), fetchMatieres(), fetchLowStock(lowThreshold)]);
    } finally {
      setLoading(false);
    }
  };

  /* ================================
     API calls
  ================================= */
  const fetchProduits = async () => {
    try {
      const res = await produitsAPI.getAll(); // { success, items, total } ou data
      setProduits(res?.items || res?.data || []);
    } catch (e) {
      console.error("Erreur produits:", e);
    }
  };

  const fetchFournisseurs = async () => {
    try {
      const res = await fournisseursAPI.getAll();
      const arr = res?.items || res?.data || res;
      setFournisseurs(Array.isArray(arr) ? arr : []);
    } catch (e) {
      console.error("Erreur fournisseurs:", e);
    }
  };

  const fetchMatieres = async () => {
    try {
      const res = await matieresAPI.list({ page: 1, pageSize: 1000, inStock: 0 });
      setMatieres(res?.items || res?.data || []);
    } catch (e) {
      console.error("Erreur matières premières:", e);
    }
  };

  const fetchLowStock = async (threshold = 10) => {
    try {
      const res = await produitsAPI.getLowStock(Number(threshold));
      const arr = res?.items || res?.data || [];
      setLowStock(Array.isArray(arr) ? arr : []);
    } catch (e) {
      console.error("Erreur low-stock:", e);
    }
  };

  /* ================================
     Handlers Form / CRUD
  ================================= */
  const openAddModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      nomProduit: "",
      description: "",
      prix: "",
      stock: "",
      fournisseurId: "",
      image: null,
    });
    setEditingId(null);
    setImagePreview(null);
    setSelectedMatieres([]); // reset multi
  };

  const handleChange = (e) => {
    const { name, value, files } = e.target;

    if (name === "image") {
      const file = files?.[0];
      setFormData((s) => ({ ...s, image: file || null }));
      if (file) {
        const reader = new FileReader();
        reader.onloadend = () => setImagePreview(reader.result);
        reader.readAsDataURL(file);
      } else {
        setImagePreview(null);
      }
      return;
    }

    setFormData((s) => ({ ...s, [name]: value }));
  };

  const handleEdit = (p) => {
    setEditingId(p.id);
    setFormData({
      nomProduit: p.nomProduit || "",
      description: p.description || "",
      prix: `${p.prix ?? ""}`,
      stock: `${p.stock ?? ""}`,
      fournisseurId: p.fournisseur?.id ? String(p.fournisseur.id) : "",
      image: null,
    });
    setImagePreview(p.image ? `${API_ORIGIN}${p.image}` : null);

    // Pré-sélectionner toutes les matières liées
    const preset = (p.matieres || [])
      .map((x) => (x?.matierePremiere?.id ? String(x.matierePremiere.id) : null))
      .filter(Boolean);
    setSelectedMatieres(preset);

    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    setConfirmDeleteId(id);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // Ne pas envoyer les matières ici ; provenance via endpoint dédié
      const payload = {
        nomProduit: formData.nomProduit,
        description: formData.description,
        prix: String(formData.prix),   // Decimal => string ok
        stock: String(formData.stock), // Decimal => string ok
        fournisseurId: Number(formData.fournisseurId),
        image: formData.image || undefined,
      };

      let res;
      if (editingId) {
        res = await produitsAPI.update(editingId, payload);
      } else {
        res = await produitsAPI.create(payload);
      }

      // ID du produit
      const produitId = editingId || res?.data?.id || res?.id;
      // Pousser la provenance complète (ajoute/supprime)
      if (produitId) {
        const matieresPayload = (selectedMatieres || []).map((id) => ({
          matiereId: Number(id),
        }));
        await produitsAPI.setProvenance(produitId, matieresPayload);
      }

      await fetchProduits();
      await fetchLowStock(lowThreshold);
      closeModal();
      showToast(editingId ? "Produit mis à jour avec succès" : "Produit créé avec succès", "success");
    } catch (e) {
      console.error("Erreur enregistrement produit:", e);
      showToast("Enregistrement impossible", "error");
    } finally {
      setSubmitting(false);
    }
  };

  // gestion de la multi-sélection
  const handleMatieresChange = (e) => {
    const options = Array.from(e.target.selectedOptions || []);
    setSelectedMatieres(options.map((o) => o.value));
  };

  /* ================================
     Render
  ================================= */
  return (
    <div className={pageBg}>
      <div className="max-w-7xl mx-auto">
        {/* En-tête */}
        <div className="mb-8 text-center">
          <div className={headerBg}>
            <h1 className="text-4xl font-extrabold mb-2">Gestion des Produits</h1>
            <p className="text-green-100">Créez, modifiez et suivez votre catalogue</p>
              <div className="mt-4 flex items-center justify-center gap-3">
                <span className={`text-sm ${isDarkMode ? 'bg-gray-700/40 text-gray-200' : 'bg-white/10'} px-3 py-1 rounded-full`}>Seuil alerte</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={lowThreshold}
                  onChange={async (e) => {
                    const v = Number(e.target.value || 0);
                    setLowThreshold(v);
                    await fetchLowStock(v);
                  }}
                  className={`w-20 text-sm px-2 py-1 rounded ${inputBg} ${isDarkMode ? 'border border-gray-600 text-gray-100' : ''}`}
                  title="Seuil"
                />
                {lowStock.length > 0 && (
                  <span className="text-sm bg-red-500/90 px-3 py-1 rounded-full font-bold">{lowStock.length} alerte(s)</span>
                )}
              </div>
          </div>
        </div>

        {/* Barre d’actions */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8 items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
              <Icons.Search />
            </div>
            <input
              type="text"
              placeholder="Rechercher un produit…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full pl-10 pr-10 py-3 rounded-2xl shadow-md ${inputBg} ${inputBorder}`}
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                className={`absolute inset-y-0 right-0 pr-3 flex items-center ${isDarkMode ? 'text-gray-300 hover:text-red-400' : 'text-gray-400 hover:text-red-500'}`}
              >
                <Icons.Close />
              </button>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={fetchAll}
              className={`flex items-center gap-2 px-5 py-3 rounded-2xl ${neutralBtn}`}
            >
              <Icons.Reload />
              Actualiser
            </button>

            <button
              onClick={openAddModal}
              className={`flex items-center gap-2 px-6 py-3 rounded-2xl shadow ${primaryBtn} hover:opacity-95`}
            >
              <Icons.Plus />
              Ajouter un produit
            </button>
          </div>
        </div>

        {/* Toast notification */}
        {toast.visible && (
          <div className="fixed top-4 right-4 z-[1000]">
            <div className={`px-4 py-3 rounded-lg shadow-lg ${toast.variant === 'success' ? (isDarkMode ? 'bg-emerald-600 text-gray-900' : 'bg-emerald-600 text-white') : (isDarkMode ? 'bg-red-600 text-white' : 'bg-red-600 text-white')}`}>
              {toast.message}
            </div>
          </div>
        )}

        {/* Contenu */}
        <div className={panelBg}>
          <div className="flex items-center justify-between mb-6">
            <h2 className={`text-2xl font-bold ${headingText}`}>Liste des produits</h2>
            <span className="bg-green-600 text-white text-sm px-3 py-1 rounded-full font-bold">
              {filteredProduits.length} produit(s)
            </span>
          </div>

          {loading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="animate-spin rounded-full h-14 w-14 border-b-4 border-emerald-600"></div>
                <span className={`mt-4 font-semibold ${subText}`}>Chargement…</span>
              </div>
          ) : filteredProduits.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredProduits.map((p) => {
                const provenance =
                  p?.matieres?.length
                    ? p.matieres
                        .map((x) => x?.matierePremiere?.nom)
                        .filter(Boolean)
                        .join(", ")
                    : "-";
                return (
                  <div
                    key={p.id}
                    className={cardBg}
                  >
                    {/* Image */}
                    <div className="mb-3 relative">
                      {p.image ? (
                        <img
                          src={buildImageUrl(p.image)}
                          alt={p.nomProduit}
                          className={`w-full h-32 object-cover rounded-xl ${isDarkMode ? 'border border-gray-700' : 'border border-emerald-200'}`}
                          onError={(e) => {
                            // fallback: try plain '/uploads/...' if initial was produits
                            const raw = String(p.image || '');
                            if (!raw.startsWith('/uploads') && !e.currentTarget.dataset.fallback) {
                              e.currentTarget.dataset.fallback = '1';
                              e.currentTarget.src = `${API_ORIGIN}/uploads/${raw.replace(/^.*[\\/]/,'')}`;
                            } else {
                              e.currentTarget.style.display = "none";
                            }
                          }}
                        />
                      ) : (
                        <div className={`${isDarkMode ? 'w-full h-32 bg-gray-700 rounded-xl flex items-center justify-center border border-gray-700' : 'w-full h-32 bg-emerald-100 rounded-xl flex items-center justify-center border border-emerald-200'}`}>
                          <Icons.Photo />
                        </div>
                      )}
                      <div className={`absolute top-2 right-2 text-white px-2 py-0.5 rounded text-xs font-bold ${Number(p.stock) <= lowThreshold ? (isDarkMode ? 'bg-red-700' : 'bg-red-600') : (isDarkMode ? 'bg-green-700' : 'bg-green-600')}`}>
                        {p.stock}
                      </div>
                    </div>

                    {/* Infos */}
                    <div className="mb-3">
                      <h3 className={`font-bold text-sm mb-1 line-clamp-1 ${headingText}`}>
                        {p.nomProduit}
                      </h3>
                      <p className={`text-xs mb-2 line-clamp-2 ${subText}`}>
                        {p.description}
                      </p>
                      <div className={`${isDarkMode ? 'text-emerald-300' : 'text-green-600'} font-extrabold text-lg`}>
                        {p.prix} Ar
                      </div>
                      <div className={`text-xs mt-1 ${subText}`}>
                        <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-400'}`}>Fourni :</span>{" "}
                        <span className="font-medium">{p.fournisseur?.nom || "-"}</span>
                      </div>
                      <div className={`text-xs ${subText}`}>
                        <span className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-400'}`}>Provenance :</span>{" "}
                        <span className="font-medium">{provenance}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(p)}
                        className="flex-1 bg-amber-500 text-white p-2 rounded-xl hover:bg-amber-600 transition flex items-center justify-center"
                        title="Modifier"
                      >
                        <Icons.Edit />
                      </button>
                      <button
                        onClick={() => handleDelete(p.id)}
                        className={`flex-1 p-2 rounded-xl transition flex items-center justify-center ${isDarkMode ? 'bg-red-700 text-white hover:bg-red-600' : 'bg-red-500 text-white hover:bg-red-600'}`}
                        title="Supprimer"
                      >
                        <Icons.Trash />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-20">
              <div className={`w-24 h-24 rounded-full ${mutedBg} flex items-center justify-center mx-auto mb-4`}>
                <Icons.Photo />
              </div>
              <p className={`font-bold text-xl ${headingText}`}>
                {searchTerm ? "Aucun produit trouvé" : "Aucun produit"}
              </p>
              <p className={`${subText}`}>
                {searchTerm ? "Essayez d'autres termes" : "Ajoutez votre premier produit"}
              </p>
            </div>
          )}
        </div>

        {/* Sidebar low stock */}
        <div className="mt-6">
          <div className={panelBg.replace('p-6','p-6').replace('rounded-3xl','rounded-3xl') + ' border-red-100'}>
            <h3 className={`text-xl font-bold mb-4 ${isDarkMode ? 'text-red-300' : 'text-red-700'}`}>Stock faible</h3>
            <p className={`text-sm ${subText} mb-3`}>Produits proches de la rupture</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {lowStock.length === 0 && (
                <div className={`text-sm ${subText}`}>Aucune alerte.</div>
              )}
              {lowStock.map((p) => (
                <div key={p.id} className={`${isDarkMode ? 'flex items-center justify-between p-3 rounded-lg bg-red-900/20 border border-red-700' : 'flex items-center justify-between p-3 rounded-lg bg-red-50 border border-red-100'}`}>
                  <div>
                    <div className={`${isDarkMode ? 'font-medium text-red-300' : 'font-medium text-red-900'}`}>{p.nomProduit}</div>
                    <div className={`${isDarkMode ? 'text-xs text-red-300' : 'text-xs text-red-700'}`}>Stock: {Number(p.stock)}</div>
                  </div>
                  <button
                    onClick={() => handleEdit(p)}
                    className={`text-xs px-3 py-1 rounded-lg ${isDarkMode ? 'bg-red-700 text-white hover:bg-red-600' : 'bg-red-600 text-white rounded-lg hover:bg-red-700'}`}
                  >
                    Réappro
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ---------------- Modal Création / Edition ---------------- */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className={`${isDarkMode ? 'bg-gray-900 text-gray-100' : 'bg-white'} rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto`}> 
            {/* Header */}
            <div className={isDarkMode ? 'bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 text-gray-100 p-6 rounded-t-3xl flex items-center justify-between' : 'bg-gradient-to-r from-green-600 via-emerald-600 to-teal-600 text-white p-6 rounded-t-3xl flex items-center justify-between'}>
              <h2 className="text-2xl font-extrabold">
                {editingId ? "Modifier le produit" : "Ajouter un produit"}
              </h2>
              <button onClick={closeModal} className="hover:text-green-200">
                <Icons.Close />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className={`block text-sm font-bold mb-2 ${headingText}`}>
                  Nom du produit *
                </label>
                <input
                  name="nomProduit"
                  value={formData.nomProduit}
                  onChange={handleChange}
                  required
                  className={`w-full px-4 py-3 rounded-xl ${inputBg} ${inputBorder}`}
                  placeholder="Ex: Vitamine C 500mg"
                />
              </div>

              <div>
                <label className={`block text-sm font-bold mb-2 ${headingText}`}>
                  Description *
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  required
                  rows={3}
                  className={`w-full px-4 py-3 rounded-xl ${inputBg} ${inputBorder}`}
                  placeholder="Décrivez votre produit…"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-bold mb-2 ${headingText}`}>
                    Prix (Ariary) *
                  </label>
                  <input
                    type="number"
                    name="prix"
                    value={formData.prix}
                    onChange={handleChange}
                    required
                    min="0"
                    step="0.01"
                    className={`w-full px-4 py-3 rounded-xl ${inputBg} ${inputBorder}`}
                    placeholder="1000"
                  />
                </div>
                <div>
                  <label className={`block text-sm font-bold mb-2 ${headingText}`}>
                    Stock *
                  </label>
                  <input
                    type="number"
                    name="stock"
                    value={formData.stock}
                    onChange={handleChange}
                    required
                    min="0"
                    step="0.001"
                    className={`w-full px-4 py-3 rounded-xl ${inputBg} ${inputBorder}`}
                    placeholder="100"
                  />
                </div>
              </div>

              <div>
                <label className={`block text-sm font-bold mb-2 ${headingText}`}>
                  Fournisseur *
                </label>
                <select
                  name="fournisseurId"
                  value={formData.fournisseurId}
                  onChange={handleChange}
                  required
                  className={`w-full px-4 py-3 rounded-xl ${inputBg} ${inputBorder}`}
                >
                  <option value="">— Sélectionner —</option>
                  {fournisseurs.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.nom}
                    </option>
                  ))}
                </select>
              </div>

              {/* ======= Sélection multi des matières premières ======= */}
              <div>
                <label className={`block text-sm font-bold mb-2 ${headingText}`}>
                  Matières premières d’origine (multi)
                </label>
                <select
                  multiple
                  size={6}
                  value={selectedMatieres}
                  onChange={handleMatieresChange}
                  className={`w-full px-3 py-2 rounded-xl ${inputBg} ${inputBorder}`}
                >
                  {matieres.map((m) => (
                    <option key={m.id} value={String(m.id)}>
                      {m.nom} {m.origine ? `• ${m.origine}` : ""}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedMatieres([])}
                    className={`px-3 py-1 text-sm rounded-lg ${isDarkMode ? 'border border-gray-600 text-gray-100 hover:bg-gray-700' : 'border border-green-300 text-green-700 hover:bg-green-50'}`}
                  >
                    Effacer la sélection
                  </button>
                  {selectedMatieres.length > 0 && (
                    <span className={`text-sm self-center ${subText}`}>
                      {selectedMatieres.length} matière(s) sélectionnée(s)
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  (Traçabilité seulement — vous pouvez associer 0, 1 ou plusieurs matières)
                </p>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Image du produit
                </label>

                {imagePreview && (
                  <div className="mb-3">
                    <img
                      src={imagePreview}
                      alt="Aperçu"
                      className={`w-40 h-40 object-cover rounded-2xl shadow ${isDarkMode ? 'border-4 border-gray-700' : 'border-4 border-emerald-300'}`}
                    />
                  </div>
                )}

                <label className={`flex flex-col items-center justify-center w-full h-36 rounded-2xl cursor-pointer ${inputBg} border-dashed ${isDarkMode ? 'border border-gray-600 hover:border-gray-500' : 'border-2 border-dashed border-emerald-300 hover:border-emerald-500'}`}>
                  <div className="flex flex-col items-center justify-center">
                    <Icons.Photo />
                    <p className="text-sm text-emerald-600 mt-2 font-semibold">
                      {formData.image ? formData.image.name : "Cliquez pour choisir une image"}
                    </p>
                  </div>
                  <input
                    type="file"
                    name="image"
                    accept="image/*"
                    onChange={handleChange}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className={`flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-2xl shadow hover:opacity-95 disabled:opacity-60 ${primaryBtn}`}
                >
                  {submitting ? <Icons.Reload /> : <Icons.Plus />}
                  {editingId ? "Enregistrer" : "Ajouter le produit"}
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  className={`px-6 py-3 rounded-2xl ${isDarkMode ? 'border border-gray-600 text-gray-100 hover:bg-gray-700' : 'border-2 border-emerald-400 text-emerald-700 hover:bg-emerald-50'}`}
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------- Modal Confirmation Suppression ---------------- */}
      {confirmDeleteId !== null && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full">
            <div className="p-6 border-b">
              <h3 className="text-xl font-bold text-gray-900">Confirmer la suppression</h3>
              <p className="text-gray-600 mt-2">Voulez-vous vraiment supprimer ce produit ? Cette action est irréversible.</p>
            </div>
            <div className="p-6 flex items-center justify-end gap-3">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="px-5 py-2 border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={async () => {
                  try {
                    const id = confirmDeleteId;
                    setConfirmDeleteId(null);
                    await produitsAPI.delete(id);
                    await fetchProduits();
                    await fetchLowStock(lowThreshold);
                    showToast("Produit supprimé", "success");
                  } catch (e) {
                    console.error("Erreur suppression produit:", e);
                    showToast("Suppression impossible", "error");
                  }
                }}
                className="px-5 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

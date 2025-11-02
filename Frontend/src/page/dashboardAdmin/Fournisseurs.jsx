import React, { useEffect, useState } from "react";
import { fournisseursAPI } from "../../services/api";
import { Edit, Trash2, AlertCircle, RefreshCw, Plus, X, Search, Package, MapPin, Phone } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const emptyForm = {
  nom: "",
  adresse: "", // <-- corrigé ici
  contact: "",
  typeProduit: ""
};

export default function Fournisseur({ isDarkMode = false }) {
  const [fournisseurs, setFournisseurs] = useState([]);
  const [filteredFournisseurs, setFilteredFournisseurs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editFournisseur, setEditFournisseur] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchFournisseurs();
  }, []);

  useEffect(() => {
    filterFournisseurs();
  }, [fournisseurs, searchTerm]);

  const fetchFournisseurs = async () => {
    try {
      setLoading(true);
      setError(null);

      const res = await fournisseursAPI.getAll();
      console.log("Réponse backend (fournisseurs):", res);

      if (res.success && res.data) {
        setFournisseurs(res.data);
      } else {
        setError(res.message || "Impossible de charger les fournisseurs");
      }
    } catch (err) {
      console.error("Erreur récupération fournisseurs:", err);
      setError(err.response?.data?.message || "Erreur serveur");
    } finally {
      setLoading(false);
    }
  };

  const filterFournisseurs = () => {
    let filtered = fournisseurs;

    if (searchTerm) {
      filtered = filtered.filter(fournisseur =>
        fournisseur.nom.toLowerCase().includes(searchTerm.toLowerCase()) ||
        fournisseur.adresse.toLowerCase().includes(searchTerm.toLowerCase()) || // <-- corrigé ici
        fournisseur.contact.toLowerCase().includes(searchTerm.toLowerCase()) ||
        fournisseur.typeProduit.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredFournisseurs(filtered);
  };

  const openModal = (fournisseur = null) => {
    setEditFournisseur(fournisseur);
    setForm(fournisseur ? { ...fournisseur } : { ...emptyForm });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditFournisseur(null);
    setForm(emptyForm);
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editFournisseur) {
        const res = await fournisseursAPI.update(editFournisseur.id, form);
        if (res.success) {
          setFournisseurs(fournisseurs.map(f => f.id === editFournisseur.id ? res.data : f));
          closeModal();
        } else {
          alert(res.message || "Erreur lors de la modification");
        }
      } else {
        const res = await fournisseursAPI.create(form);
        if (res.success && res.data) {
          setFournisseurs([...fournisseurs, res.data]);
          closeModal();
        } else {
          alert(res.message || "Erreur lors de la création");
        }
      }
    } catch (err) {
      console.error("Erreur:", err);
      alert(err.response?.data?.message || "Erreur serveur");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Voulez-vous vraiment supprimer ce fournisseur ?")) {
      return;
    }
    try {
      const res = await fournisseursAPI.delete(id);
      if (res.success) {
        setFournisseurs(fournisseurs.filter((f) => f.id !== id));
      } else {
        alert(res.message || "Erreur lors de la suppression");
      }
    } catch (err) {
      alert(err.response?.data?.message || "Erreur serveur");
    }
  };

  const getTypeProduitStyle = (type) => {
    switch (type.toLowerCase()) {
      case "médicament":
        return "bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg";
      case "équipement":
        return "bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-lg";
      case "consommable":
        return "bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg";
      default:
        return "bg-gradient-to-r from-gray-500 to-slate-500 text-white shadow-lg";
    }
  };

  // Theme helpers (dark mode friendly)
  const pageBg = isDarkMode
    ? "bg-gradient-to-br from-neutral-900 via-neutral-800 to-slate-900 text-gray-100"
    : "bg-gradient-to-br from-gray-50 via-amber-50 to-indigo-100 text-gray-900";

  const panelBg = isDarkMode ? "bg-gray-800/60 border-gray-700" : "bg-white/90 border-orange-100";
  const cardBg = isDarkMode ? "bg-gray-800 border-gray-700" : "bg-white";
  const headingText = isDarkMode ? "text-gray-100" : "text-gray-900";
  const subText = isDarkMode ? "text-gray-300" : "text-gray-600";
  const inputBg = isDarkMode ? "bg-gray-700 text-gray-100" : "bg-white";
  const inputBorder = isDarkMode
    ? "border-gray-600 focus:ring-0 focus:border-amber-400"
    : "border-orange-200 focus:ring-4 focus:ring-orange-300 focus:border-orange-500";
  const btnPrimary = isDarkMode
    ? "bg-gradient-to-r from-amber-600 to-orange-600 text-gray-900 hover:from-amber-500 hover:to-orange-500"
    : "bg-white text-black/60 hover:bg-gray-100";
  const btnAccent = isDarkMode
    ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md hover:from-orange-600"
    : "bg-gradient-to-r from-green-400 via-green-600 to-green-700 text-white shadow-2xl";

  if (loading) {
    return (
      <div className={`min-h-screen p-6 flex justify-center items-center ${pageBg}`}>
        <motion.div 
          className="text-center"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="relative">
            <RefreshCw className="w-16 h-16 text-orange-600 mx-auto mb-4 animate-spin" />
            <div className="absolute inset-0 w-16 h-16 mx-auto animate-ping">
              <RefreshCw className="w-16 h-16 text-orange-400 opacity-40" />
            </div>
          </div>
          <p className="text-gray-700 font-semibold text-xl animate-pulse">Chargement des fournisseurs...</p>
        </motion.div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`min-h-screen p-6 ${pageBg}`}>
        {/* error UI wraps use panelBg/cardBg classes */}
        <motion.div className="max-w-2xl mx-auto">
          <div className={`${cardBg} rounded-3xl shadow-2xl p-8 border-4 ${isDarkMode ? "border-red-700" : "border-red-200"}`}>
            <AlertCircle className="w-20 h-20 text-red-500 mx-auto mb-6 animate-bounce" />
            <h3 className="text-2xl font-bold text-red-800 mb-3">Erreur</h3>
            <p className="text-red-700 mb-6 text-lg">{error}</p>
            <button
              onClick={fetchFournisseurs}
              className="bg-gradient-to-r from-red-500 to-orange-500 text-white px-8 py-3 rounded-2xl hover:from-red-600 hover:to-orange-600 transition-all duration-300 shadow-xl hover:shadow-2xl hover:scale-110 transform flex items-center justify-center mx-auto font-bold"
            >
              <RefreshCw className="w-5 h-5 mr-2" />
              Réessayer
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen p-6 relative overflow-hidden ${pageBg}`}>
      {/* background particles left as-is but colors will blend with pageBg */}

      <div className="max-w-7xl mx-auto relative">
        {/* Header */}
        <motion.div 
          className="mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className={`${isDarkMode ? "bg-emerald-700/10 text-gray-100" : "bg-gradient-to-r from-green-400 via-green-600 to-green-700 text-white"} rounded-3xl p-8 shadow-2xl transition-colors`}>
            <div className="flex justify-between items-center flex-wrap gap-4">
              <div>
                <motion.h2
                  className={`text-4xl font-extrabold mb-2 flex items-center gap-3 ${headingText}`}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <Package className="w-10 h-10" />
                  Gestion des Fournisseurs
                </motion.h2>
                <motion.p
                  className={`${isDarkMode ? "text-gray-300" : "text-orange-100"} text-lg`}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  Gérez vos partenaires et fournisseurs
                </motion.p>
              </div>
              
              <motion.div 
                className="flex space-x-3 flex-wrap gap-2"
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
              >
                <button
                  onClick={fetchFournisseurs}
                  className={`${isDarkMode ? "bg-gray-700/60 text-gray-100" : "bg-white/20 text-white"} px-5 py-3 rounded-2xl transition-all duration-300 flex items-center shadow-md`}
                >
                  <RefreshCw className="w-5 h-5 mr-2" />
                  Actualiser
                </button>
                
                <button
                  onClick={() => openModal()}
                  className={`${btnPrimary} px-6 py-3 rounded-2xl transition-all duration-300 flex items-center font-bold`}
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Nouveau Fournisseur
                </button>
                
                <span className={`${isDarkMode ? "bg-gray-700/40 text-gray-200" : "bg-white text-black/50"} px-5 py-3 rounded-2xl text-sm font-bold shadow-lg`}>
                  {filteredFournisseurs.length} fournisseur{filteredFournisseurs.length !== 1 ? 's' : ''}
                </span>
              </motion.div>
            </div>
          </div>
        </motion.div>

        {/* Barre de recherche */}
        <motion.div 
          className={`${panelBg} backdrop-blur-sm p-6 rounded-3xl shadow-2xl border-2 ${isDarkMode ? "border-gray-700" : "border-orange-100"}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <div className="relative group">
            <Search className={`absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 ${isDarkMode ? "text-gray-400" : "text-gray-400"} `} />
            <input
              type="text"
              placeholder="Rechercher par nom, adresse, contact ou type de produit..."
              value={searchTerm}
              onChange={handleSearchChange}
              className={`w-full pl-12 pr-4 py-3 rounded-2xl transition-all duration-300 ${inputBg} ${inputBorder} ${isDarkMode ? "placeholder-gray-400" : ""}`}
            />
          </div>
        </motion.div>

        {/* Grille de cartes fournisseurs */}
        <motion.div 
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <AnimatePresence>
            {filteredFournisseurs.length > 0 ? (
              filteredFournisseurs.map((fournisseur, index) => (
                <motion.div
                  key={fournisseur.id}
                  className={`${cardBg} rounded-3xl p-6 shadow-xl transition-all duration-500 hover:-translate-y-3 transform cursor-pointer group relative overflow-hidden border ${isDarkMode ? "border-gray-700" : "border-orange-200"}`}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ scale: 1.02 }}
                >
                  {/* Badge type produit */}
                  <div className="mb-4">
                    <motion.span
                      className={`px-4 py-2 rounded-full text-xs font-bold inline-block ${getTypeProduitStyle(fournisseur.typeProduit)}`}
                      whileHover={{ scale: 1.1, rotate: 2 }}
                    >
                      {fournisseur.typeProduit}
                    </motion.span>
                  </div>

                  {/* Nom du fournisseur */}
                  <h3 className={`text-2xl font-extrabold mb-4 ${headingText} group-hover:text-emerald-400 transition-colors duration-300`}>
                    {fournisseur.nom}
                  </h3>

                  {/* Informations */}
                  <div className="space-y-3 mb-6">
                    <div className={`flex items-start gap-3 ${subText}`}>
                      <MapPin className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
                      <span className="text-sm">{fournisseur.adresse}</span>
                    </div>
                    <div className={`flex items-center gap-3 ${subText}`}>
                      <Phone className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                      <span className="text-sm font-medium">{fournisseur.contact}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 pt-4 border-t-2" style={{ borderColor: isDarkMode ? "rgba(255,255,255,0.04)" : "" }}>
                    <motion.button
                      onClick={() => openModal(fournisseur)}
                      className="flex-1 bg-gradient-to-r from-blue-500 to-blue-700 text-white p-3 rounded-xl hover:from-blue-600 hover:to-cyan-600 transition-all duration-300 shadow-md flex items-center justify-center gap-2 font-semibold"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      title="Modifier"
                    >
                      <Edit size={18} />
                      Modifier
                    </motion.button>

                    <motion.button
                      onClick={() => handleDelete(fournisseur.id)}
                      className="flex-1 bg-gradient-to-r from-red-500 to-red-700 text-white p-3 rounded-xl hover:from-red-600 hover:to-pink-600 transition-all duration-300 shadow-md flex items-center justify-center gap-2 font-semibold"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      title="Supprimer"
                    >
                      <Trash2 size={18} />
                    </motion.button>
                  </div>
                </motion.div>
              ))
            ) : (
              <motion.div className={`${cardBg} col-span-full rounded-3xl shadow-2xl p-12 text-center`} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
                <motion.div
                  animate={{ y: [0, -10, 0] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                >
                  <AlertCircle className="w-20 h-20 text-orange-400 mx-auto mb-6" />
                </motion.div>
                <p className={`text-2xl font-bold mb-3 ${headingText}`}>Aucun fournisseur trouvé</p>
                <p className={`${subText} text-lg`}>{searchTerm ? "Aucun résultat pour votre recherche." : "Les fournisseurs apparaîtront ici une fois ajoutés."}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Modal (création/édition) */}
        <AnimatePresence>
          {modalOpen && (
            <motion.div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <motion.div className={`${panelBg} rounded-3xl shadow-2xl w-full max-w-lg relative overflow-hidden border ${isDarkMode ? "border-gray-700" : ""}`} initial={{ scale: 0.8, y: 50 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.8, y: 50 }} transition={{ type: "spring", damping: 25 }}>
                {/* Header modal */}
                <div className={`${isDarkMode ? "bg-gradient-to-r from-orange-700 to-amber-700 text-white" : "bg-gradient-to-r from-orange-600 to-amber-600 text-white"} p-6 relative overflow-hidden`}>
                  <div className="relative flex items-center justify-between">
                    <h3 className="text-2xl font-extrabold flex items-center gap-3">
                      <Package className="w-7 h-7" />
                      {editFournisseur ? "Modifier le fournisseur" : "Créer un fournisseur"}
                    </h3>
                    <motion.button
                      className="text-white p-2"
                      onClick={closeModal}
                      whileHover={{ rotate: 90, scale: 1.2 }}
                      whileTap={{ scale: 0.9 }}
                    >
                      <X size={24} />
                    </motion.button>
                  </div>
                </div>

                {/* Form */}
                <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                  {[
                    { label: "Nom", name: "nom", type: "text", icon: Package },
                    { label: "Adresse", name: "adresse", type: "text", icon: MapPin }, // <-- corrigé ici
                    { label: "Contact", name: "contact", type: "text", icon: Phone },
                  ].map((field, index) => (
                    <motion.div
                      key={field.name}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <label className={`block text-sm font-bold mb-2 flex items-center gap-2 ${headingText}`}>
                        <field.icon className="w-4 h-4 text-orange-500" />
                        {field.label} *
                      </label>
                      <input
                        type={field.type}
                        name={field.name}
                        value={form[field.name]}
                        onChange={handleChange}
                        required
                        className={`w-full border-2 rounded-2xl px-4 py-3 transition-all duration-300 ${inputBg} ${inputBorder}`}
                      />
                    </motion.div>
                  ))}

                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    <label className={`block text-sm font-bold mb-2 ${headingText}`}>Type de Produit *</label>
                    <select
                      name="typeProduit"
                      value={form.typeProduit}
                      onChange={handleChange}
                      required
                      className={`w-full border-2 rounded-2xl px-4 py-3 transition-all duration-300 ${inputBg} ${inputBorder}`}
                    >
                      <option value="">Sélectionnez un type</option>
                      <option value="Médicament">Médicament</option>
                      <option value="Équipement">Équipement</option>
                      <option value="Consommable">Consommable</option>
                      <option value="Autre">Autre</option>
                    </select>
                  </motion.div>

                  <motion.div className="flex justify-end gap-3 pt-4" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                    <motion.button
                      type="button"
                      onClick={closeModal}
                      className="px-6 py-3 rounded-2xl bg-gray-200 hover:bg-gray-300 transition-all duration-300 font-semibold shadow-md hover:shadow-lg"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      Annuler
                    </motion.button>
                    <motion.button
                      type="button"
                      onClick={handleSubmit}
                      className="px-8 py-3 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 text-white hover:from-orange-700 hover:to-amber-700 transition-all duration-300 font-bold shadow-xl hover:shadow-2xl"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {editFournisseur ? "Enregistrer" : "Créer"}
                    </motion.button>
                  </motion.div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <style>{`
        @keyframes blob { 0%,100%{transform:translate(0,0) scale(1);} 25%{transform:translate(20px,-50px) scale(1.1);} 50%{transform:translate(-20px,20px) scale(0.9);} 75%{transform:translate(50px,50px) scale(1.05);} }
        @keyframes gradient-x { 0%,100%{background-position:0% 50%;} 50%{background-position:100% 50%;} }
        @keyframes shine { 0%{transform:translateX(-100%);} 100%{transform:translateX(100%);} }
        .animate-gradient-x{ background-size:200% 200%; animation: gradient-x 3s ease infinite; }
        .animate-blob{ animation: blob 7s infinite; }
        .animation-delay-2000{ animation-delay: 2s; }
        .animation-delay-4000{ animation-delay: 4s; }
        .animate-pulse-slow{ animation: pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
        .animate-shine{ animation: shine 1.5s ease-in-out; }
        @keyframes pulse{ 0%,100%{opacity:1;} 50%{opacity:.8;} }
      `}</style>
    </div>
  );
}
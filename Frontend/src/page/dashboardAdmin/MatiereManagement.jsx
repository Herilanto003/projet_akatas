import { useEffect, useMemo, useState } from 'react';
import { matieresAPI, fournisseursAPI } from '../../services/api';
import { Edit, Trash2, AlertCircle, RefreshCw, Plus, X, Search, Package, Calendar, TrendingUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const emptyForm = { nom: '', origine: '', stock: 0, dateExpiration: '', fournisseurId: '' };

export default function MatiereManagement({ isDarkMode = false }) {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [search, setSearch] = useState('');
  const [fournisseurs, setFournisseurs] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [err, setErr] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  // Theme helpers for dark mode
  const pageBg = isDarkMode
    ? 'bg-gradient-to-br from-neutral-900 via-neutral-800 to-slate-900 text-gray-100'
    : 'bg-gradient-to-br from-green-50 via-emerald-50 to-teal-100 text-gray-900';
  const headerBg = isDarkMode
    ? 'bg-gradient-to-r from-emerald-700 via-emerald-600 to-emerald-700 text-white'
    : 'bg-gradient-to-r from-green-500 via-green-600 to-green-700 text-white';
  const panelBg = isDarkMode ? 'bg-gray-800/70 border-gray-700' : 'bg-white/90 border-green-100';
  const tableBg = isDarkMode ? 'bg-gray-800/60' : 'bg-white/90';
  const inputBg = isDarkMode ? 'bg-gray-700 text-gray-100' : 'bg-white';
  const inputBorder = isDarkMode ? 'border-gray-600 focus:ring-0 focus:border-emerald-400' : 'border-green-200 focus:ring-4 focus:ring-green-300 focus:border-green-500';
  const headingText = isDarkMode ? 'text-gray-100' : 'text-gray-900';
  const subText = isDarkMode ? 'text-gray-300' : 'text-gray-600';
  const btnPrimary = isDarkMode
    ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white hover:from-emerald-500 hover:to-green-500'
    : 'bg-white text-green-600 hover:bg-gray-50';
  const badgeBgMap = {
    'text-red-600 bg-red-100': isDarkMode ? 'text-red-300 bg-red-900' : 'text-red-600 bg-red-100',
    'text-orange-600 bg-orange-100': isDarkMode ? 'text-orange-300 bg-orange-900' : 'text-orange-600 bg-orange-100',
    'text-green-600 bg-green-100': isDarkMode ? 'text-green-300 bg-green-900' : 'text-green-600 bg-green-100',
  };

  const load = async () => {
    setLoading(true);
    setErr('');
    try {
      const { items, total } = await matieresAPI.list({ page, pageSize, search });
      setRows(items || []);
      setTotal(total || 0);
    } catch (e) {
      setErr(e?.response?.data?.message || 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fournisseursAPI.getAll().then((r) => setFournisseurs(r?.data || r));
  }, []);
  
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [page, pageSize, search]);

  const onSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const payload = {
        ...form,
        stock: Number(form.stock || 0),
        fournisseurId: Number(form.fournisseurId),
        dateExpiration: form.dateExpiration || null,
      };
      if (editingId) {
        await matieresAPI.update(editingId, payload);
      } else {
        await matieresAPI.create(payload);
      }
      setForm(emptyForm);
      setEditingId(null);
      setModalOpen(false);
      await load();
    } catch (e) {
      const msg = e?.response?.data?.message || 'Erreur';
      if (msg === 'MATIERE_REFERENCEE') {
        setErr("Cette matière est liée à des produits. Retirez les liens avant suppression.");
      } else if (msg === 'VALIDATION_ERROR') {
        setErr('Validation invalide. Vérifie les champs.');
      } else {
        setErr(msg);
      }
    }
  };

  const onEdit = (row) => {
    setEditingId(row.id);
    setForm({
      nom: row.nom,
      origine: row.origine || '',
      stock: row.stock ?? 0,
      dateExpiration: row.dateExpiration ? row.dateExpiration.slice(0, 10) : '',
      fournisseurId: row.fournisseurId || '',
    });
    setModalOpen(true);
  };

  const onDelete = async (id) => {
    if (!window.confirm('Supprimer cette matière ?')) return;
    setErr('');
    try {
      await matieresAPI.remove(id);
      if (rows.length === 1 && page > 1) setPage((p) => p - 1);
      await load();
    } catch (e) {
      const msg = e?.response?.data?.message || 'Erreur';
      if (msg === 'MATIERE_REFERENCEE') {
        setErr("Impossible : matière liée à des produits (retirez les liens dans la provenance produit).");
      } else {
        setErr(msg);
      }
    }
  };

  const openModal = (matiere = null) => {
    if (matiere) {
      onEdit(matiere);
    } else {
      setEditingId(null);
      setForm(emptyForm);
      setModalOpen(true);
    }
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setErr('');
  };

  const pages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  const getStockStatus = (stock) => {
    if (stock <= 10) return { color: 'text-red-600 bg-red-100', label: 'Faible' };
    if (stock <= 50) return { color: 'text-orange-600 bg-orange-100', label: 'Moyen' };
    return { color: 'text-green-600 bg-green-100', label: 'Bon' };
  };

  if (loading && rows.length === 0) {
    return (
      <div className={`min-h-screen p-6 flex justify-center items-center ${pageBg}`}>
        <motion.div 
          className="text-center"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <div className="relative">
            <RefreshCw className={`w-16 h-16 mx-auto mb-4 ${isDarkMode ? 'text-emerald-400' : 'text-green-600'} animate-spin`} />
            <div className="absolute inset-0 w-16 h-16 mx-auto animate-ping">
              <RefreshCw className={`w-16 h-16 ${isDarkMode ? 'text-emerald-700 opacity-30' : 'text-green-400 opacity-40'}`} />
            </div>
          </div>
          <p className={`${isDarkMode ? 'text-gray-200' : 'text-gray-700'} font-semibold text-xl animate-pulse`}>Chargement des matières premières...</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen p-6 relative overflow-hidden ${pageBg}`}>
      {/* Particules de fond animées */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute w-96 h-96 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob ${isDarkMode ? 'bg-emerald-900' : 'bg-green-200'}`}></div>
        <div className={`absolute w-96 h-96 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000 top-20 right-20 ${isDarkMode ? 'bg-emerald-800' : 'bg-emerald-200'}`}></div>
        <div className={`absolute w-96 h-96 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000 bottom-20 ${isDarkMode ? 'bg-teal-900' : 'bg-teal-200'}`}></div>
      </div>

      <div className="max-w-7xl mx-auto relative">
        {/* Header */}
        <motion.div 
          className="mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className={`${headerBg} rounded-3xl p-8 shadow-2xl hover:shadow-3xl transition-all duration-500 animate-gradient-x`}>
            <div className="flex justify-between items-center flex-wrap gap-4">
              <div>
                <motion.h2
                  className={`text-4xl font-extrabold mb-2 flex items-center gap-3 ${headingText}`}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <Package className="w-10 h-10" />
                  Gestion des Matières Premières
                </motion.h2>
                <motion.p
                  className={`${isDarkMode ? 'text-emerald-200' : 'text-green-100'} text-lg`}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  Gérez vos stocks et approvisionnements
                </motion.p>
              </div>
              
              <motion.div 
                className="flex space-x-3 flex-wrap gap-2"
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
              >
                <button
                  onClick={load}
                  className={`${isDarkMode ? 'bg-white/6 text-gray-100' : 'bg-white/20 text-white'} backdrop-blur-sm px-5 py-3 rounded-2xl hover:bg-opacity-30 transition-all duration-300 flex items-center shadow-lg hover:shadow-xl hover:scale-110 transform`}
                >
                  <RefreshCw className="w-5 h-5 mr-2" />
                  Actualiser
                </button>
                
                <button
                  onClick={() => openModal()}
                  className={`${btnPrimary} px-6 py-3 rounded-2xl hover:bg-opacity-90 transition-all duration-300 flex items-center shadow-xl hover:shadow-2xl hover:scale-110 transform font-bold`}
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Nouvelle Matière
                </button>
                
                <span className={`${isDarkMode ? 'bg-white/6 text-gray-200' : 'bg-white text-green-600'} px-5 py-3 rounded-2xl text-sm font-bold shadow-lg animate-pulse-slow`}>
                  {total} matière{total !== 1 ? 's' : ''}
                </span>
              </motion.div>
            </div>
          </div>
        </motion.div>

        {/* Message d'erreur */}
        {err && (
          <motion.div 
            className={`mb-6 rounded-2xl p-4 flex items-start gap-3 ${isDarkMode ? 'bg-red-900 border-red-700' : 'bg-red-100 border-red-300'} border-2`}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <AlertCircle className={`w-6 h-6 ${isDarkMode ? 'text-red-300' : 'text-red-600'} flex-shrink-0 mt-0.5`} />
            <div className="flex-1">
              <p className={`${isDarkMode ? 'text-red-200' : 'text-red-800'} font-semibold`}>{err}</p>
            </div>
            <button onClick={() => setErr('')} className={`${isDarkMode ? 'text-red-300' : 'text-red-600'} hover:opacity-80`}>
              <X className="w-5 h-5" />
            </button>
          </motion.div>
        )}

        {/* Barre de recherche */}
        <motion.div 
          className={`mb-8 p-6 rounded-3xl shadow-2xl border-2 ${panelBg}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <div className="relative group">
            <Search className={`absolute left-4 top-1/2 transform -translate-y-1/2 ${isDarkMode ? 'text-gray-400' : 'text-gray-400'} w-5 h-5`} />
            <input
              type="text"
              placeholder="Rechercher par nom, origine ou fournisseur..."
              value={search}
              onChange={(e) => { setPage(1); setSearch(e.target.value); }}
              className={`w-full pl-12 pr-4 py-3 rounded-2xl transition-all duration-300 ${inputBg} ${inputBorder} ${isDarkMode ? 'placeholder-gray-400' : ''}`}
            />
          </div>
        </motion.div>

        {/* Tableau des matières */}
        <motion.div 
          className={`overflow-hidden ${tableBg} backdrop-blur-sm shadow-2xl rounded-3xl border-2 ${isDarkMode ? 'border-gray-700' : 'border-green-100'}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className={`${isDarkMode ? 'bg-gray-700/40' : 'bg-gradient-to-r from-green-100 to-emerald-100'}`}>
                  {["Nom", "Origine", "Stock", "Expiration", "Fournisseur", "Actions"].map((header, index) => (
                    <motion.th
                      key={header}
                      className={`p-4 font-bold ${isDarkMode ? 'text-gray-200' : 'text-gray-800'} text-left`}
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.6 + index * 0.05 }}
                    >
                      {header}
                    </motion.th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="p-8 text-center">
                        <div className="flex items-center justify-center">
                          <RefreshCw className={`w-8 h-8 animate-spin mr-3 ${isDarkMode ? 'text-emerald-300' : 'text-green-600'}`} />
                          <span className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Chargement...</span>
                        </div>
                      </td>
                    </tr>
                  ) : rows.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="p-12 text-center">
                        <motion.div
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="flex flex-col items-center"
                        >
                          <motion.div
                            animate={{ y: [0, -10, 0] }}
                            transition={{ repeat: Infinity, duration: 2 }}
                          >
                            <AlertCircle className={`w-16 h-16 mb-4 ${isDarkMode ? 'text-emerald-400' : 'text-green-400'}`} />
                          </motion.div>
                          <p className={`text-xl font-bold mb-2 ${isDarkMode ? 'text-gray-200' : 'text-gray-700'}`}>Aucune matière trouvée</p>
                          <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-500'}`}>
                            {search ? "Aucun résultat pour votre recherche." : "Commencez par ajouter votre première matière."}
                          </p>
                        </motion.div>
                      </td>
                    </tr>
                  ) : (
                    rows.map((r, index) => {
                      const stockStatus = getStockStatus(r.stock);
                      const stockClass = badgeBgMap[stockStatus.color] || stockStatus.color;
                      return (
                        <motion.tr
                          key={r.id}
                          className={`${isDarkMode ? 'border-b border-gray-700 hover:bg-gray-900/40' : 'border-b border-green-100 hover:bg-green-50/50'} transition-all duration-300 cursor-pointer`}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.05 }}
                          whileHover={{ scale: 1.01 }}
                        >
                          <td className={`p-4 font-bold ${isDarkMode ? 'text-gray-100' : 'text-gray-900'}`}>{r.nom}</td>
                          <td className={`p-4 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{r.origine || '—'}</td>
                          <td className="p-4">
                            <motion.div 
                              className="flex items-center gap-2"
                              whileHover={{ scale: 1.05 }}
                            >
                              <span className={`px-3 py-1 rounded-full text-sm font-bold ${stockClass}`}>
                                {r.stock}
                              </span>
                              <TrendingUp className={`w-4 h-4 ${r.stock > 50 ? (isDarkMode ? 'text-emerald-300' : 'text-green-500') : (isDarkMode ? 'text-red-300' : 'text-red-500')}`} />
                            </motion.div>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <Calendar className={`w-4 h-4 ${isDarkMode ? 'text-emerald-300' : 'text-green-500'}`} />
                              <span className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                {r.dateExpiration ? new Date(r.dateExpiration).toLocaleDateString() : '—'}
                              </span>
                            </div>
                          </td>
                          <td className={`p-4 font-medium ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>{r.fournisseur?.nom || '—'}</td>
                          <td className="p-4">
                            <div className="flex justify-center gap-3">
                              <motion.button
                                className={`${isDarkMode ? 'text-blue-300 hover:text-blue-100 hover:bg-blue-900/30' : 'text-blue-500 hover:text-blue-700 hover:bg-blue-100'} transition-colors p-3 rounded-2xl shadow-md hover:shadow-lg`}
                                onClick={() => onEdit(r)}
                                title="Modifier"
                                whileHover={{ scale: 1.2, rotate: 5 }}
                                whileTap={{ scale: 0.9 }}
                              >
                                <Edit size={20} />
                              </motion.button>

                              <motion.button
                                className={`${isDarkMode ? 'text-red-300 hover:text-red-100 hover:bg-red-900/30' : 'text-red-500 hover:text-red-700 hover:bg-red-100'} transition-colors p-3 rounded-2xl shadow-md hover:shadow-lg`}
                                onClick={() => onDelete(r.id)}
                                title="Supprimer"
                                whileHover={{ scale: 1.2, rotate: -5 }}
                                whileTap={{ scale: 0.9 }}
                              >
                                <Trash2 size={20} />
                              </motion.button>
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })
                  )}
                </AnimatePresence>
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {rows.length > 0 && (
            <div className={`p-6 flex items-center justify-between border-t-2 ${isDarkMode ? 'bg-gray-800/60 border-gray-700' : 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-100'}`}>
              <motion.button 
                disabled={page <= 1} 
                onClick={() => setPage((p) => p - 1)}
                className={`${isDarkMode ? 'bg-gray-700 text-gray-200 border-gray-600' : 'bg-white border-2 border-green-300 text-green-700'} px-6 py-3 rounded-2xl hover:bg-opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 font-semibold shadow-md hover:shadow-lg`}
                whileHover={{ scale: page > 1 ? 1.05 : 1 }}
                whileTap={{ scale: page > 1 ? 0.95 : 1 }}
              >
                ← Précédent
              </motion.button>
              
              <span className={`${isDarkMode ? 'text-gray-200' : 'text-gray-700'} font-bold text-lg`}>
                Page {page} / {pages}
              </span>
              
              <motion.button 
                disabled={page >= pages} 
                onClick={() => setPage((p) => p + 1)}
                className={`${isDarkMode ? 'bg-gray-700 text-gray-200 border-gray-600' : 'bg-white border-2 border-green-300 text-green-700'} px-6 py-3 rounded-2xl hover:bg-opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 font-semibold shadow-md hover:shadow-lg`}
                whileHover={{ scale: page < pages ? 1.05 : 1 }}
                whileTap={{ scale: page < pages ? 0.95 : 1 }}
              >
                Suivant →
              </motion.button>
            </div>
          )}
        </motion.div>

        {/* Modal création/édition */}
        <AnimatePresence>
          {modalOpen && (
            <motion.div 
              className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div 
                className={`${isDarkMode ? 'bg-gray-800 border-gray-700 text-gray-100' : 'bg-white'} rounded-3xl shadow-2xl w-full max-w-2xl relative overflow-hidden`}
                initial={{ scale: 0.8, y: 50 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.8, y: 50 }}
                transition={{ type: "spring", damping: 25 }}
              >
                {/* Header du modal */}
                <div className={`${isDarkMode ? 'bg-gradient-to-r from-emerald-700 to-emerald-600 text-white' : 'bg-gradient-to-r from-green-500 via-green-600 to-green-700 text-white'} p-6 relative overflow-hidden`}>
                  <div className="absolute inset-0 bg-gradient-to-r from-green-400 to-emerald-600 animate-gradient-x opacity-20"></div>
                  <div className="relative flex items-center justify-between">
                    <h3 className="text-2xl font-extrabold flex items-center gap-3">
                      <Package className="w-7 h-7" />
                      {editingId ? "Modifier la matière" : "Créer une matière"}
                    </h3>
                    <motion.button
                      className="text-white hover:text-green-200 transition-colors p-2"
                      onClick={closeModal}
                      whileHover={{ rotate: 90, scale: 1.2 }}
                      whileTap={{ scale: 0.9 }}
                    >
                      <X size={24} />
                    </motion.button>
                  </div>
                </div>

                {/* Formulaire */}
                <div className={`p-6 space-y-4 max-h-[70vh] overflow-y-auto ${isDarkMode ? 'bg-gray-800' : ''}`}>
                  {err && (
                    <motion.div 
                      className={`rounded-2xl p-4 flex items-start gap-3 ${isDarkMode ? 'bg-red-900 border-red-700' : 'bg-red-100 border-red-300'} border-2`}
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <AlertCircle className={`w-6 h-6 ${isDarkMode ? 'text-red-300' : 'text-red-600'} flex-shrink-0`} />
                      <p className={`${isDarkMode ? 'text-red-200' : 'text-red-800'} font-semibold flex-1`}>{err}</p>
                    </motion.div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <motion.div
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 }}
                    >
                      <label className={`block text-sm font-bold mb-2 ${headingText}`}>Nom *</label>
                      <input
                        value={form.nom}
                        onChange={(e) => setForm({ ...form, nom: e.target.value })}
                        required
                        className={`w-full border-2 rounded-2xl px-4 py-3 ${inputBg} ${inputBorder} transition-all duration-300 hover:border-green-300 hover:shadow-md`}
                      />
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.2 }}
                    >
                      <label className={`block text-sm font-bold mb-2 ${headingText}`}>Origine</label>
                      <input
                        value={form.origine}
                        onChange={(e) => setForm({ ...form, origine: e.target.value })}
                        className={`w-full border-2 rounded-2xl px-4 py-3 ${inputBg} ${inputBorder} transition-all duration-300 hover:border-green-300 hover:shadow-md`}
                      />
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 }}
                    >
                      <label className={`block text-sm font-bold mb-2 ${headingText}`}>Stock</label>
                      <input
                        type="number"
                        min="0"
                        value={form.stock}
                        onChange={(e) => setForm({ ...form, stock: e.target.value })}
                        className={`w-full border-2 rounded-2xl px-4 py-3 ${inputBg} ${inputBorder} transition-all duration-300 hover:border-green-300 hover:shadow-md`}
                      />
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.4 }}
                    >
                      <label className={`block text-sm font-bold mb-2 ${headingText}`}>Date d'expiration</label>
                      <input
                        type="date"
                        value={form.dateExpiration}
                        onChange={(e) => setForm({ ...form, dateExpiration: e.target.value })}
                        className={`w-full border-2 rounded-2xl px-4 py-3 ${inputBg} ${inputBorder} transition-all duration-300 hover:border-green-300 hover:shadow-md`}
                      />
                    </motion.div>
                  </div>

                  <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 }}
                  >
                    <label className={`block text-sm font-bold mb-2 ${headingText}`}>Fournisseur *</label>
                    <select
                      value={form.fournisseurId}
                      required
                      onChange={(e) => setForm({ ...form, fournisseurId: e.target.value })}
                      className={`w-full border-2 rounded-2xl px-4 py-3 ${inputBg} ${inputBorder} transition-all duration-300 hover:border-green-300 hover:shadow-md`}
                    >
                      <option value="">— Sélectionner —</option>
                      {fournisseurs.map((f) => (
                        <option key={f.id} value={f.id}>{f.nom}</option>
                      ))}
                    </select>
                  </motion.div>

                  <motion.div 
                    className="flex justify-end gap-3 pt-4"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 }}
                  >
                    <motion.button
                      type="button"
                      onClick={closeModal}
                      className={`px-6 py-3 rounded-2xl ${isDarkMode ? 'bg-gray-700 text-gray-200' : 'bg-gray-200'} hover:bg-opacity-90 transition-all duration-300 font-semibold shadow-md hover:shadow-lg`}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      Annuler
                    </motion.button>
                    <motion.button
                      type="button"
                      onClick={onSubmit}
                      className="px-8 py-3 rounded-2xl bg-gradient-to-r from-green-500 via-green-600 to-green-700 text-white hover:from-green-600 hover:via-green-700 hover:to-green-800 transition-all duration-300 font-bold shadow-xl hover:shadow-2xl"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {editingId ? "Enregistrer" : "Créer"}
                    </motion.button>
                  </motion.div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <style>{`
        @keyframes blob {
          0%, 100% {
            transform: translate(0, 0) scale(1);
          }
          25% {
            transform: translate(20px, -50px) scale(1.1);
          }
          50% {
            transform: translate(-20px, 20px) scale(0.9);
          }
          75% {
            transform: translate(50px, 50px) scale(1.05);
          }
        }

        @keyframes gradient-x {
          0%, 100% {
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
        }

        .animate-gradient-x {
          background-size: 200% 200%;
          animation: gradient-x 3s ease infinite;
        }

        .animate-blob {
          animation: blob 7s infinite;
        }

        .animation-delay-2000 {
          animation-delay: 2s;
        }

        .animation-delay-4000 {
          animation-delay: 4s;
        }

        .animate-pulse-slow {
          animation: pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }

        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: .8;
          }
        }
      `}</style>
    </div>
  );
}
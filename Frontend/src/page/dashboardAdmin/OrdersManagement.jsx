import React, { useEffect, useMemo, useState } from "react";
import { commandesAPI, produitsAPI, usersAPI, livraisonsAPI } from "../../services/api";

// Icônes SVG en ligne
const SearchIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const PackageIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
  </svg>
);

const UserIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </svg>
);

const TruckIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
  </svg>
);

const RefreshIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

const STATUS_CONFIG = {
  EN_ATTENTE: { color: "bg-yellow-100 text-yellow-800 border-yellow-200", label: "En attente" },
  PAYEE: { color: "bg-blue-100 text-blue-800 border-blue-200", label: "Payée" },
  EXPEDIEE: { color: "bg-purple-100 text-purple-800 border-purple-200", label: "Expédiée" },
  LIVREE: { color: "bg-green-100 text-green-800 border-green-200", label: "Livrée" },
  ANNULEE: { color: "bg-red-100 text-red-800 border-red-200", label: "Annulée" },
};

const STATUS_FLOW = ["EN_ATTENTE", "PAYEE", "EXPEDIEE", "LIVREE"];

export default function OrdersManagement({ isDarkMode = false }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    fetchList();
  }, [status]);

  async function fetchList() {
    setLoading(true);
    try {
      const res = await commandesAPI.adminList({ status: status || undefined });
      const arr = res?.items || res?.data || res || [];
      setItems(Array.isArray(arr) ? arr : []);
    } finally {
      setLoading(false);
    }
  }

  async function setOrderStatus(id, s) {
    try {
      await commandesAPI.updateStatus(id, s);
      await fetchList();
    } catch (error) {
      console.error("Erreur mise à jour statut:", error);
    }
  }

  async function createDelivery(o) {
    try {
      const now = new Date();
      const iso = new Date(now.getTime() + 24*60*60*1000).toISOString();
      await livraisonsAPI.create({
        commandeId: o.id,
        dateLivraison: iso,
        adresseLivraison: o.utilisateur?.adresse || 'Adresse non spécifiée',
        statut: 'EN_PREPARATION'
      });
      await fetchList();
      alert('✅ Livraison créée avec succès !');
    } catch (e) {
      console.error('Création livraison échouée', e?.response || e);
      alert("❌ Impossible de créer la livraison");
    }
  }

  const filtered = useMemo(() => {
    if (!q.trim()) return items;
    const n = q.toLowerCase();
    return items.filter((o) => {
      const anyItemMatch = Array.isArray(o?.items) && o.items.some((it) => String(it?.produit?.nomProduit || "").toLowerCase().includes(n));
      return (
        anyItemMatch ||
        String(o?.utilisateur?.prenom || "").toLowerCase().includes(n) ||
        String(o?.utilisateur?.nom || "").toLowerCase().includes(n)
      );
    });
  }, [q, items]);

  const SkeletonLoader = () => (
    <div className="space-y-4">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm animate-pulse">
          <div className="flex items-center justify-between mb-4">
            <div className="h-6 bg-gray-200 rounded w-32"></div>
            <div className="h-6 bg-gray-200 rounded w-24"></div>
          </div>
          <div className="space-y-2">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </div>
      ))}
    </div>
  );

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

  const getTotalItems = (order) => {
    return order.items?.reduce((sum, item) => sum + (item.quantite || 0), 0) || 0;
  };

  const getNextStatus = (currentStatus) => {
    const currentIndex = STATUS_FLOW.indexOf(currentStatus);
    return currentIndex < STATUS_FLOW.length - 1 ? STATUS_FLOW[currentIndex + 1] : null;
  };

  // Theme helpers (dark mode)
  const pageBg = isDarkMode
    ? 'bg-gradient-to-br from-neutral-900 via-neutral-800 to-slate-900 text-gray-100'
    : 'bg-gradient-to-br from-green-50 via-white to-emerald-50 text-gray-900';
  const headerBg = isDarkMode
    ? 'bg-gradient-to-r from-emerald-800 to-emerald-700 text-white'
    : 'bg-gradient-to-r from-green-500 via-green-600 to-green-700 text-white';
  const panelBg = isDarkMode
    ? 'bg-gray-800/60 border-gray-700'
    : 'bg-white/80 border border-green-100';
  const cardBg = isDarkMode ? 'bg-gray-800/50 border-gray-700' : 'bg-white/80 border border-green-100';
  const textPrimary = isDarkMode ? 'text-gray-100' : 'text-gray-900';
  const textMuted = isDarkMode ? 'text-gray-300' : 'text-gray-600';
  const btnPrimary = isDarkMode ? 'bg-gradient-to-br from-emerald-600 to-green-600 text-white' : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white';
  const neutralBtn = isDarkMode ? 'bg-gray-700 text-gray-100' : 'bg-white';

  const getStatusBadge = (key) => {
    // adapt badge for dark mode (use softer bg + border)
    const cfg = STATUS_CONFIG[key] || STATUS_CONFIG.EN_ATTENTE;
    if (!isDarkMode) return cfg.color;
    // map light color to darker equivalents
    const map = {
      'bg-yellow-100 text-yellow-800 border-yellow-200': 'bg-yellow-900 text-yellow-300 border-yellow-700',
      'bg-blue-100 text-blue-800 border-blue-200': 'bg-blue-900 text-blue-300 border-blue-700',
      'bg-purple-100 text-purple-800 border-purple-200': 'bg-purple-900 text-purple-300 border-purple-700',
      'bg-green-100 text-green-800 border-green-200': 'bg-green-900 text-green-300 border-green-700',
      'bg-red-100 text-red-800 border-red-200': 'bg-red-900 text-red-300 border-red-700',
    };
    return map[cfg.color] || 'bg-gray-800 text-gray-300 border-gray-700';
  };

  return (
    <div className={`min-h-screen py-8 px-4 sm:px-6 lg:px-8 ${pageBg}`}>
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className={`absolute -inset-4 rounded-full blur-lg opacity-20 ${isDarkMode ? 'bg-emerald-900' : 'bg-gradient-to-r from-green-500 via-green-600 to-green-700'}`}></div>
              <div className={`relative p-4 rounded-2xl shadow-2xl ${isDarkMode ? 'bg-gray-800/60' : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700'}`}>
                <PackageIcon />
              </div>
            </div>
          </div>

          <h1 className={`text-4xl font-bold mb-4 ${isDarkMode ? 'bg-gradient-to-r from-emerald-300 to-emerald-200 bg-clip-text text-transparent' : 'bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 bg-clip-text text-transparent'}`}>
            Gestion des Commandes
          </h1>
          <p className={`${textMuted} text-lg max-w-2xl mx-auto`}>
            Gérez et suivez l'ensemble des commandes de votre plateforme
          </p>
        </div>

        {/* Search and Filters */}
        <div className={`${panelBg} backdrop-blur-sm rounded-2xl p-6 shadow-lg mb-8`}>
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2">
              <div className="relative">
                <div className="absolute left-4 top-1/2 transform -translate-y-1/2">
                  <SearchIcon />
                </div>
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Rechercher par produit ou nom du client..."
                  className={`w-full pl-12 pr-4 py-3 rounded-xl transition-all duration-300 ${isDarkMode ? 'bg-gray-700 text-gray-100 border border-gray-600' : 'border border-gray-300 bg-white'} focus:${isDarkMode ? 'ring-0' : 'ring-2 ring-green-500'}`}
                />
              </div>
            </div>

            <div>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className={`w-full px-4 py-3 rounded-xl transition-all duration-300 ${isDarkMode ? 'bg-gray-700 text-gray-100 border border-gray-600' : 'bg-white border border-gray-300'} focus:${isDarkMode ? 'ring-0' : 'ring-2 ring-green-500'}`}
              >
                <option value="">Tous les statuts</option>
                {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                  <option key={key} value={key}>{config.label}</option>
                ))}
              </select>
            </div>

            <div>
              <button 
                onClick={fetchList}
                className={`${btnPrimary} py-3 px-4 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2`}
              >
                <RefreshIcon />
                Actualiser
              </button>
            </div>
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
          {Object.entries(STATUS_CONFIG).map(([key, config]) => (
            <div key={key} className={`${cardBg} backdrop-blur-sm rounded-2xl p-6 ${isDarkMode ? 'shadow-lg border' : 'shadow-lg'} transform hover:scale-105 transition duration-300`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'} text-sm`}>{config.label}</p>
                  <p className={`text-3xl font-bold ${isDarkMode ? 'text-gray-100' : config.color.split(' ')[1]}`}>
                    {items.filter(item => item.statut === key).length}
                  </p>
                </div>
                <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-gray-700/40' : config.color.split(' ')[0]}`}>
                  <PackageIcon />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Orders List */}
        {loading ? (
          <SkeletonLoader />
        ) : filtered.length === 0 ? (
          <div className={`text-center py-20 ${isDarkMode ? 'text-gray-300' : ''}`}>
            <div className="max-w-md mx-auto">
              <div className={`${isDarkMode ? 'bg-gray-800/60' : 'bg-gradient-to-br from-green-100 to-green-200'} w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6`}>
                <PackageIcon />
              </div>
              <h3 className={`text-2xl font-bold mb-2 ${textPrimary}`}>
                {q || status ? "Aucune commande trouvée" : "Aucune commande"}
              </h3>
              <p className={`${textMuted} mb-6`}>
                {q || status ? "Aucune commande ne correspond à vos critères de recherche." : "Aucune commande n'a été passée pour le moment."}
              </p>
              {(q || status) && (
                <button
                  onClick={() => { setQ(""); setStatus(""); }}
                  className={`${btnPrimary} px-6 py-3 rounded-2xl font-semibold hover:shadow-2xl transform hover:scale-105 transition-all duration-300`}
                >
                  Voir toutes les commandes
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {filtered.map((order) => {
              const statusConfig = STATUS_CONFIG[order.statut] || STATUS_CONFIG.EN_ATTENTE;
              const totalItems = getTotalItems(order);
              const nextStatus = getNextStatus(order.statut);

              return (
                <div
                  key={order.id}
                  className={`${cardBg} backdrop-blur-sm rounded-2xl p-6 ${isDarkMode ? 'border border-gray-700' : 'border border-green-100'} shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 group`}
                >
                  {/* Order Header */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-4">
                      <div className={`${isDarkMode ? 'p-3 bg-gray-700/40' : 'p-3 bg-gradient-to-br from-green-500 to-green-600'} rounded-xl`}>
                        <PackageIcon />
                      </div>
                      <div>
                        <h3 className={`text-xl font-bold ${textPrimary}`}>
                          Commande #{order.id}
                        </h3>
                        <p className={`${textMuted} text-sm`}>
                          Passée le {formatDate(order.createdAt)}
                        </p>
                        {order.utilisateur && (
                          <div className={`flex items-center gap-2 mt-1 text-sm ${textMuted}`}>
                            <UserIcon />
                            <span>{order.utilisateur.prenom} {order.utilisateur.nom}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <span className={`px-4 py-2 rounded-full text-sm font-semibold border ${getStatusBadge(order.statut)}`}>
                        {statusConfig.label}
                      </span>
                      <div className="text-right">
                        <p className={`text-2xl font-bold bg-clip-text text-transparent ${isDarkMode ? 'bg-gradient-to-r from-emerald-300 to-emerald-200' : 'bg-gradient-to-r from-green-600 to-emerald-700'}`}>
                          {order.totalTTC?.toLocaleString('fr-FR')} Ar
                        </p>
                        <p className={`${textMuted} text-sm`}>{totalItems} article{totalItems > 1 ? 's' : ''}</p>
                      </div>
                    </div>
                  </div>

                  {/* Order Items */}
                  {Array.isArray(order.items) && order.items.length > 0 && (
                    <div className={`${isDarkMode ? 'border-t border-gray-700 pt-6' : 'border-t border-gray-200 pt-6'}`}>
                      <h4 className={`text-lg font-semibold mb-4 ${textPrimary}`}>Articles commandés</h4>
                      <div className="space-y-3">
                        {order.items.map((item) => (
                          <div
                            key={item.id}
                            className={`${isDarkMode ? 'bg-gray-800/40' : 'bg-gray-50'} flex items-center justify-between p-4 rounded-xl transition-colors duration-200`}
                          >
                            <div className="flex-1">
                              <p className={`font-medium ${textPrimary}`}>
                                {item?.produit?.nomProduit || 'Produit'}
                              </p>
                              <p className={`${textMuted} text-sm`}>
                                Référence: {item?.produit?.id || 'N/A'}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className={`font-semibold ${textPrimary}`}>
                                {item.quantite} × {item.prixUnitaire?.toLocaleString('fr-FR')} Ar
                              </p>
                              <p className={`${isDarkMode ? 'text-emerald-300' : 'text-green-600'} text-sm font-bold`}>
                                Sous-total: {(item.quantite * item.prixUnitaire)?.toLocaleString('fr-FR')} Ar
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className={`${isDarkMode ? 'border-t border-gray-700 pt-6 mt-6' : 'border-t border-gray-200 pt-6 mt-6'}`}>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div className="flex flex-wrap gap-2">
                        {/* Status progression buttons */}
                        {nextStatus && (
                          <button
                            onClick={() => setOrderStatus(order.id, nextStatus)}
                            className={`${btnPrimary} px-4 py-2 rounded-lg font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300`}
                          >
                            Marquer comme {STATUS_CONFIG[nextStatus].label}
                          </button>
                        )}

                        {/* Delivery creation */}
                        {order.statut === "PAYEE" && (
                          <button
                            onClick={() => createDelivery(order)}
                            className={`${isDarkMode ? 'bg-blue-700 text-white' : 'bg-gradient-to-br from-blue-500 to-blue-600 text-white'} px-4 py-2 rounded-lg font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center gap-2`}
                          >
                            <TruckIcon />
                            Créer livraison
                          </button>
                        )}

                        {/* Cancel order */}
                        {order.statut !== "ANNULEE" && order.statut !== "LIVREE" && (
                          <button
                            onClick={() => setOrderStatus(order.id, "ANNULEE")}
                            className="bg-red-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-600 transform hover:scale-105 active:scale-95 transition-all duration-300"
                          >
                            Annuler
                          </button>
                        )}
                      </div>

                      {order.note && (
                        <div className={`${isDarkMode ? 'bg-yellow-900 border-yellow-800 text-yellow-200' : 'bg-yellow-50 border border-yellow-200'} rounded-lg p-3 max-w-md`}>
                          <p className="text-sm font-semibold">{isDarkMode ? 'Note client' : 'Note du client:'}</p>
                          <p className={`${isDarkMode ? 'text-yellow-200' : 'text-yellow-700'} text-sm`}>{order.note}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer */}
        {!loading && filtered.length > 0 && (
          <div className={`text-center mt-12 pt-8 ${isDarkMode ? 'border-t border-gray-700 text-gray-300' : 'border-t border-gray-200'}`}>
            <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'} text-sm`}>
              {filtered.length} commande{filtered.length > 1 ? 's' : ''} affichée{filtered.length > 1 ? 's' : ''} • 
              Dernière mise à jour : {new Date().toLocaleTimeString('fr-FR')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
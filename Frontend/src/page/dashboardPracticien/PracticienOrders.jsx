import React, { useEffect, useMemo, useState } from "react";
import { commandesAPI } from "../../services/api";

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

const ShoppingCartIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
  </svg>
);

const STATUS_CONFIG = {
  EN_ATTENTE: { color: "bg-yellow-100 text-yellow-800 border-yellow-200", label: "En attente" },
  CONFIRMÉ: { color: "bg-blue-100 text-blue-800 border-blue-200", label: "Confirmé" },
  EN_PREPARATION: { color: "bg-purple-100 text-purple-800 border-purple-200", label: "En préparation" },
  EXPÉDIÉ: { color: "bg-indigo-100 text-indigo-800 border-indigo-200", label: "Expédié" },
  LIVRÉ: { color: "bg-green-100 text-green-800 border-green-200", label: "Livré" },
  ANNULÉ: { color: "bg-red-100 text-red-800 border-red-200", label: "Annulé" },
  REFUSÉ: { color: "bg-red-100 text-red-800 border-red-200", label: "Refusé" },
};

export default function PracticienOrders({ isDarkMode = false }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");

  // Theme helpers (visual-only)
  const rootClass = isDarkMode
    ? 'min-h-screen bg-slate-900 text-slate-100 py-8 px-4 sm:px-6 lg:px-8'
    : 'min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 py-8 px-4 sm:px-6 lg:px-8';

  const textPrimary = isDarkMode ? 'text-slate-100' : 'text-gray-900';
  const textMuted = isDarkMode ? 'text-slate-300' : 'text-gray-600';
  const cardClass = isDarkMode
    ? 'bg-slate-800/60 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-gray-700 transform hover:scale-105 transition duration-300'
    : 'bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-green-100 transform hover:scale-105 transition duration-300';

  const inputClass = isDarkMode
    ? 'w-full pl-12 pr-6 py-4 text-lg rounded-2xl bg-slate-800/60 text-slate-100 shadow-sm focus:ring-2 focus:ring-emerald-400 transition-all duration-300'
    : 'w-full pl-12 pr-6 py-4 text-lg border-0 rounded-2xl bg-white/80 backdrop-blur-sm shadow-xl focus:ring-2 focus:ring-green-500 focus:bg-white transition-all duration-300';

  const itemBg = isDarkMode ? 'bg-slate-800 hover:bg-slate-700' : 'bg-gray-50 hover:bg-gray-100';
  const panelBorder = isDarkMode ? 'border-gray-700' : 'border-gray-200';
  const priceClass = isDarkMode ? 'text-2xl font-bold text-emerald-300' : 'text-2xl font-bold bg-gradient-to-r from-green-600 to-emerald-700 bg-clip-text text-transparent';

  useEffect(() => {
    let isMounted = true;
    (async () => {
      setLoading(true);
      try {
        const res = await commandesAPI.myList();
        const arr = res?.data || res || [];
        if (isMounted) setOrders(Array.isArray(arr) ? arr : []);
      } catch (e) {
        console.error("Chargement commandes (praticien) échoué", e?.response || e);
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => { isMounted = false; };
  }, []);

  const filtered = useMemo(() => {
    if (!q.trim()) return orders;
    const n = q.toLowerCase();
    return orders.filter((o) => {
      const anyItemMatch = Array.isArray(o?.items) && o.items.some((it) => String(it?.produit?.nomProduit || "").toLowerCase().includes(n));
      return (
        anyItemMatch ||
        String(o?.statut || "").toLowerCase().includes(n) ||
        String(o?.id || "").includes(n)
      );
    });
  }, [q, orders]);

  const SkeletonLoader = () => (
    <div className="space-y-4">
      {[...Array(3)].map((_, i) => (
        <div key={i} className={`${isDarkMode ? 'bg-slate-800 border-gray-700' : 'bg-white'} rounded-2xl border p-6 shadow-sm animate-pulse`}>
          <div className="flex items-center justify-between mb-4">
            <div className={`${isDarkMode ? 'h-6 bg-slate-700 rounded w-32' : 'h-6 bg-gray-200 rounded w-32'}`}></div>
            <div className={`${isDarkMode ? 'h-6 bg-slate-700 rounded w-24' : 'h-6 bg-gray-200 rounded w-24'}`}></div>
          </div>
          <div className="space-y-2">
            <div className={`${isDarkMode ? 'h-4 bg-slate-700 rounded' : 'h-4 bg-gray-200 rounded'}`}></div>
            <div className={`${isDarkMode ? 'h-4 bg-slate-700 rounded w-3/4' : 'h-4 bg-gray-200 rounded w-3/4'}`}></div>
            <div className={`${isDarkMode ? 'h-4 bg-slate-700 rounded w-1/2' : 'h-4 bg-gray-200 rounded w-1/2'}`}></div>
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

  const getStatusConfig = (status, dark = false) => {
    const base = STATUS_CONFIG[status] || { color: "bg-gray-100 text-gray-800 border-gray-200", label: status };
    if (!dark) return base;
    // map light bg classes to darker variants for dark mode
    const color = base.color
      .replace('bg-yellow-100', 'bg-yellow-900')
      .replace('text-yellow-800', 'text-yellow-200')
      .replace('border-yellow-200', 'border-yellow-800')
      .replace('bg-blue-100', 'bg-blue-900')
      .replace('text-blue-800', 'text-blue-200')
      .replace('border-blue-200', 'border-blue-800')
      .replace('bg-purple-100', 'bg-purple-900')
      .replace('text-purple-800', 'text-purple-200')
      .replace('border-purple-200', 'border-purple-800')
      .replace('bg-indigo-100', 'bg-indigo-900')
      .replace('text-indigo-800', 'text-indigo-200')
      .replace('border-indigo-200', 'border-indigo-800')
      .replace('bg-green-100', 'bg-emerald-900')
      .replace('text-green-800', 'text-emerald-200')
      .replace('border-green-200', 'border-emerald-800')
      .replace('bg-gray-100', 'bg-slate-700')
      .replace('text-gray-800', 'text-slate-200')
      .replace('border-gray-200', 'border-gray-700');

    return { ...base, color };
  };

  const getTotalItems = (order) => {
    return order.items?.reduce((sum, item) => sum + (item.quantite || 0), 0) || 0;
  };

  return (
    <div className={rootClass}>
      <div className="max-w-6xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="absolute -inset-4 bg-gradient-to-r from-green-500 via-green-600 to-green-700 rounded-full blur-lg opacity-20 animate-pulse"></div>
              <div className="relative bg-gradient-to-br from-green-500 via-green-600 to-green-700 p-4 rounded-2xl shadow-2xl">
                <PackageIcon />
              </div>
            </div>
          </div>
          
          <h1 className={`text-4xl font-bold mb-4 ${isDarkMode ? 'bg-gradient-to-r from-emerald-500 to-emerald-700 bg-clip-text text-transparent' : 'bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 bg-clip-text text-transparent'}`}>
            Mes Commandes
          </h1>
          <p className={`${textMuted} text-lg max-w-2xl mx-auto`}>
            Suivez et gérez toutes vos commandes en un seul endroit
          </p>
        </div>

        {/* Search Bar */}
        <div className="max-w-2xl mx-auto mb-12">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-green-500 to-green-600 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000"></div>
            <div className="relative">
              <div className="absolute left-4 top-1/2 transform -translate-y-1/2">
                <SearchIcon />
              </div>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Rechercher par produit, statut ou numéro de commande..."
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
          <div className={cardClass}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Commandes</p>
                <p className={`text-3xl font-bold ${textPrimary}`}>{orders.length}</p>
              </div>
              <PackageIcon />
            </div>
          </div>
          <div className={cardClass}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">En Attente</p>
                <p className="text-3xl font-bold text-yellow-600">
                  {orders.filter(o => o.statut === "EN_ATTENTE").length}
                </p>
              </div>
              <ShoppingCartIcon />
            </div>
          </div>
          <div className={cardClass}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Confirmées</p>
                <p className="text-3xl font-bold text-blue-600">
                  {orders.filter(o => o.statut === "CONFIRMÉ").length}
                </p>
              </div>
              <SearchIcon />
            </div>
          </div>
          <div className={cardClass}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Livrées</p>
                <p className="text-3xl font-bold text-green-600">
                  {orders.filter(o => o.statut === "LIVRÉ").length}
                </p>
              </div>
              <PackageIcon />
            </div>
          </div>
        </div>

        {/* Orders List */}
        {loading ? (
          <SkeletonLoader />
        ) : filtered.length === 0 ? (
          <div className={`text-center py-20 ${isDarkMode ? 'text-slate-200' : ''}`}>
            <div className="max-w-md mx-auto">
              <div className={`${isDarkMode ? 'w-24 h-24 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6' : 'w-24 h-24 bg-gradient-to-br from-green-100 to-green-200 rounded-full flex items-center justify-center mx-auto mb-6'}`}>
                <PackageIcon />
              </div>
              <h3 className={`text-2xl font-bold mb-2 ${textPrimary}`}>
                {q ? "Aucune commande trouvée" : "Aucune commande"}
              </h3>
              <p className={`${textMuted} mb-6`}>
                {q ? "Aucune commande ne correspond à votre recherche." : "Vous n'avez pas encore de commande."}
              </p>
              {q && (
                <button
                  onClick={() => setQ("")}
                  className={`px-6 py-3 rounded-2xl font-semibold hover:shadow-2xl transform hover:scale-105 transition-all duration-300 ${isDarkMode ? 'bg-emerald-600 text-white' : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white'}`}
                >
                  Voir toutes les commandes
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {filtered.map((order) => {
              const statusConfig = getStatusConfig(order.statut, isDarkMode);
              const totalItems = getTotalItems(order);
              
              // adapt badge colors for dark mode
              const badgeColor = isDarkMode
                ? (order.statut === 'EN_ATTENTE' ? 'bg-yellow-900 text-yellow-200 border-yellow-800' : statusConfig.color.replace(/bg-[^ ]+/, (m) => m))
                : statusConfig.color;

              return (
                <div
                  key={order.id}
                  className={`${isDarkMode ? 'bg-slate-800/60 border-gray-700' : 'bg-white/80 border-green-100'} rounded-2xl p-6 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300 group`}
                >
                  {/* Order Header */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
                        <PackageIcon />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">
                          Commande #{order.id}
                        </h3>
                        <p className={`${textMuted} text-sm`}>
                          Passée le {formatDate(order.createdAt || order.date)}
                        </p>
                        {order.updatedAt && order.updatedAt !== order.createdAt && (
                          <p className={`${textMuted} text-xs`}>
                            Mise à jour: {formatDate(order.updatedAt)}
                          </p>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <span className={`px-4 py-2 rounded-full text-sm font-semibold border ${isDarkMode ? badgeColor : statusConfig.color}`}>
                        {statusConfig.label}
                      </span>
                      <div className="text-right">
                        <p className={priceClass}>
                          {order.totalTTC?.toLocaleString('fr-FR')} Ar
                        </p>
                        <p className={`${textMuted} text-sm`}>{totalItems} article{totalItems > 1 ? 's' : ''}</p>
                      </div>
                    </div>
                  </div>

                  {/* Order Items */}
                  {Array.isArray(order.items) && order.items.length > 0 && (
                    <div className={`border-t ${panelBorder} pt-6`}>
                      <h4 className={`text-lg font-semibold ${textPrimary} mb-4`}>Détails de la commande</h4>
                      <div className="space-y-3">
                        {order.items.map((item) => (
                          <div
                            key={item.id}
                            className={`flex items-center justify-between p-4 rounded-xl transition-colors duration-200 ${itemBg}`}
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
                              <p className={`text-sm font-bold ${isDarkMode ? 'text-emerald-300' : 'text-green-600'}`}>
                                Sous-total: {(item.quantite * item.prixUnitaire)?.toLocaleString('fr-FR')} Ar
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Order Footer */}
                  <div className={`border-t ${panelBorder} pt-4 mt-4`}>
                    <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm ${textMuted}`}>
                      <div>
                        {order.note && (
                          <div className={`${isDarkMode ? 'bg-yellow-900 border-yellow-800 text-yellow-200' : 'bg-yellow-50 border-yellow-200 text-yellow-800'} rounded-lg p-3`}>
                            <p className={`${isDarkMode ? 'font-semibold text-yellow-200' : 'font-semibold text-yellow-800'}`}>Note:</p>
                            <p className={`${isDarkMode ? 'text-yellow-200' : 'text-yellow-700'}`}>{order.note}</p>
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <p className={`font-semibold ${textPrimary}`}>
                          Total TTC: <span className={`${isDarkMode ? 'text-emerald-300' : 'text-green-600'}`}>{order.totalTTC?.toLocaleString('fr-FR')} Ar</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer */}
        {!loading && filtered.length > 0 && (
          <div className={`text-center mt-12 pt-8 border-t ${panelBorder}`}>
            <p className={`${textMuted} text-sm`}>
              {filtered.length} commande{filtered.length > 1 ? 's' : ''} affichée{filtered.length > 1 ? 's' : ''} • 
              Dernière mise à jour : {new Date().toLocaleTimeString('fr-FR')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
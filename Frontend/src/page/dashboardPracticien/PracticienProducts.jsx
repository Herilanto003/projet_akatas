import React, { useEffect, useMemo, useState } from "react";
import { produitsAPI } from "../../services/api";
import { useCart } from "../../context/CartContext";

const API_ORIGIN = (() => {
  const base = import.meta.env.VITE_API_URL || "http://localhost:3001/api";
  return base.replace(/\/api$/, "");
})();

// Icônes SVG en ligne pour éviter les dépendances externes
const SearchIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const ShoppingCartIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
  </svg>
);

const StarIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
  </svg>
);

const SparklesIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
  </svg>
);

const TagIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
  </svg>
);

export default function PracticienProducts({ isDarkMode = false }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const { addItem } = useCart();
  const [addedItemId, setAddedItemId] = useState(null);

  // Theme helpers (visual only)
  const rootClass = isDarkMode
    ? 'min-h-screen bg-slate-900 text-slate-100 py-8 px-4 sm:px-6 lg:px-8'
    : 'min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 py-8 px-4 sm:px-6 lg:px-8';

  const inputClass = isDarkMode
    ? 'w-full pl-12 pr-6 py-4 text-lg rounded-2xl bg-slate-800/60 text-slate-100 shadow-sm focus:ring-2 focus:ring-emerald-400 transition-all duration-300'
    : 'w-full pl-12 pr-6 py-4 text-lg border-0 rounded-2xl bg-white/80 backdrop-blur-sm shadow-xl focus:ring-2 focus:ring-green-500 focus:bg-white transition-all duration-300';

  const cardClass = isDarkMode
    ? 'group bg-slate-800/60 rounded-2xl border border-gray-700 p-4 shadow-lg hover:shadow-2xl transform hover:scale-105 transition-all duration-500 ease-out'
    : 'group bg-white rounded-2xl border border-gray-100 p-4 shadow-lg hover:shadow-2xl transform hover:scale-105 transition-all duration-500 ease-out';

  const skeletonBg = isDarkMode ? 'bg-slate-800' : 'bg-gray-200';
  const textPrimary = isDarkMode ? 'text-slate-100' : 'text-gray-900';
  const textMuted = isDarkMode ? 'text-slate-300' : 'text-gray-600';
  const itemBg = isDarkMode ? 'bg-slate-800 hover:bg-slate-700' : 'bg-gray-50 hover:bg-gray-100';
  const priceClass = isDarkMode ? 'text-2xl font-bold text-emerald-300' : 'text-2xl font-bold bg-gradient-to-r from-green-600 to-emerald-700 bg-clip-text text-transparent';
  const btnPrimary = isDarkMode ? 'w-full bg-emerald-600 text-white py-3 px-4 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 relative overflow-hidden' : 'w-full bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white py-3 px-4 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 group relative overflow-hidden';

  useEffect(() => {
    (async () => {
      try {
        const res = await produitsAPI.getAll();
        const arr = res?.items || res?.data || res || [];
        setItems(Array.isArray(arr) ? arr : []);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((p) =>
      String(p.nomProduit || "").toLowerCase().includes(needle) ||
      String(p.description || "").toLowerCase().includes(needle) ||
      String(p?.fournisseur?.nom || "").toLowerCase().includes(needle)
    );
  }, [q, items]);

  const handleAddToCart = (product) => {
    addItem(product, 1);
    setAddedItemId(product.id);
    setTimeout(() => setAddedItemId(null), 2000);
  };

  const SkeletonLoader = () => (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
      {[...Array(8)].map((_, i) => (
        <div key={i} className={`rounded-2xl border p-4 shadow-sm animate-pulse ${isDarkMode ? 'border-gray-700 bg-slate-800' : 'bg-white border-gray-100'}`}>
          <div className={`w-full h-32 ${skeletonBg} rounded-xl mb-3`}></div>
          <div className={`${skeletonBg} h-4 rounded mb-2`}></div>
          <div className={`${skeletonBg} h-3 rounded mb-1`}></div>
          <div className={`${skeletonBg} h-3 rounded w-2/3`}></div>
          <div className={`${skeletonBg} h-6 rounded mt-2 w-1/2`}></div>
          <div className={`${skeletonBg} h-10 rounded mt-3`}></div>
        </div>
      ))}
    </div>
  );

  return (
    <div className={rootClass}>
      {/* Header Section */}
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <div className="relative">
              <div className="absolute -inset-4 bg-gradient-to-r from-green-500 via-green-600 to-green-700 rounded-full blur-lg opacity-20 animate-pulse"></div>
              <div className="relative bg-gradient-to-br from-green-500 via-green-600 to-green-700 p-4 rounded-2xl shadow-2xl">
                <ShoppingCartIcon />
              </div>
            </div>
          </div>
              <h1 className={`text-4xl font-bold mb-4 ${isDarkMode ? 'bg-gradient-to-r from-emerald-500 to-emerald-700 bg-clip-text text-transparent' : 'bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 bg-clip-text text-transparent'}`}>
            Catalogue Produits
          </h1>
          <p className={`${textMuted} text-lg max-w-2xl mx-auto`}>
            Découvrez notre sélection exclusive de produits de qualité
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
                placeholder="Rechercher un produit, une description ou un fournisseur…"
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className={`${isDarkMode ? 'bg-slate-800/60 border-gray-700' : 'bg-white/80 border-green-100'} backdrop-blur-sm rounded-2xl p-6 shadow-lg transform hover:scale-105 transition duration-300`}>            
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Produits</p>
                <p className={`text-3xl font-bold ${textPrimary}`}>{items.length}</p>
              </div>
              <TagIcon />
            </div>
          </div>
          <div className={`${isDarkMode ? 'bg-slate-800/60 border-gray-700' : 'bg-white/80 border-green-100'} backdrop-blur-sm rounded-2xl p-6 shadow-lg transform hover:scale-105 transition duration-300`}>            
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Produits Trouvés</p>
                <p className={`text-3xl font-bold ${textPrimary}`}>{filtered.length}</p>
              </div>
              <SparklesIcon />
            </div>
          </div>
          <div className={`${isDarkMode ? 'bg-slate-800/60 border-gray-700' : 'bg-white/80 border-green-100'} backdrop-blur-sm rounded-2xl p-6 shadow-lg transform hover:scale-105 transition duration-300`}>            
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">En Stock</p>
                <p className={`text-3xl font-bold ${textPrimary}`}>{items.length}</p>
              </div>
              <StarIcon />
            </div>
          </div>
        </div>

        {/* Products Grid */}
        {loading ? (
          <SkeletonLoader />
        ) : filtered.length === 0 ? (
          <div className={`text-center py-20 ${isDarkMode ? 'text-slate-200' : ''}`}>
            <div className="max-w-md mx-auto">
              <div className={`${isDarkMode ? 'w-24 h-24 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6' : 'w-24 h-24 bg-gradient-to-br from-green-100 to-green-200 rounded-full flex items-center justify-center mx-auto mb-6'}`}>
                <SearchIcon />
              </div>
              <h3 className={`text-2xl font-bold mb-2 ${textPrimary}`}>Aucun produit trouvé</h3>
              <p className={`${textMuted} mb-6`}>
                {q ? "Aucun produit ne correspond à votre recherche." : "Le catalogue est actuellement vide."}
              </p>
              {q && (
                <button
                  onClick={() => setQ("")}
                  className={`${isDarkMode ? 'px-6 py-3 rounded-2xl font-semibold bg-emerald-600 text-white hover:shadow-xl transform hover:scale-105 transition-all duration-300' : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white px-6 py-3 rounded-2xl font-semibold hover:shadow-2xl transform hover:scale-105 transition-all duration-300'}`}
                >
                  Voir tous les produits
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {filtered.map((p) => (
              <div
                key={p.id}
                className={cardClass}
              >
                {/* Image Container */}
                <div className="relative mb-4 overflow-hidden rounded-xl">
                  {p.image ? (
                    <img
                      src={`${API_ORIGIN}${p.image}`}
                      alt={p.nomProduit}
                      className="w-full h-40 object-cover group-hover:scale-110 transition duration-700 ease-in-out"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                        e.currentTarget.nextSibling.style.display = "block";
                      }}
                    />
                  ) : null}
                  <div 
                    className={`${p.image ? 'hidden' : 'block'} w-full h-40 rounded-xl flex items-center justify-center ${isDarkMode ? 'bg-slate-800' : 'bg-gradient-to-br from-green-100 to-green-200'}`}
                  >
                    <ShoppingCartIcon />
                  </div>
                  
                  {/* Added to Cart Badge */}
                  {addedItemId === p.id && (
                    <div className={`absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-semibold animate-bounce ${isDarkMode ? 'bg-emerald-500 text-slate-900' : 'bg-green-500 text-white'}`}>
                      Ajouté !
                    </div>
                  )}
                </div>

                {/* Product Info */}
                <div className="space-y-3">
                  <h3 className={`font-bold line-clamp-2 transition-colors ${textPrimary} group-hover:text-emerald-300`}>
                    {p.nomProduit}
                  </h3>
                  
                  <p className={`${textMuted} text-sm line-clamp-2 leading-relaxed`}>
                    {p.description}
                  </p>

                  {p.fournisseur?.nom && (
                    <div className="flex items-center text-xs">
                      <span className={`${isDarkMode ? 'bg-emerald-900 text-emerald-200' : 'bg-green-100 text-green-700'} px-2 py-1 rounded-full`}>
                        {p.fournisseur.nom}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2">
                    <span className={priceClass}>
                      {p.prix} Ar
                    </span>
                  </div>

                  <button
                    onClick={() => handleAddToCart(p)}
                    className={btnPrimary}
                  >
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      <ShoppingCartIcon />
                      Ajouter au panier
                    </span>
                    <div className={`absolute inset-0 ${isDarkMode ? 'bg-emerald-600' : 'bg-gradient-to-r from-green-600 to-emerald-700'} opacity-0 group-hover:opacity-100 transition-opacity duration-300`}></div>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        {!loading && filtered.length > 0 && (
          <div className={`text-center mt-12 pt-8 border-t ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <p className={`${textMuted}`}>
              {filtered.length} produit{filtered.length > 1 ? 's' : ''} trouvé{filtered.length > 1 ? 's' : ''} • 
              Dernière mise à jour : {new Date().toLocaleTimeString('fr-FR')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
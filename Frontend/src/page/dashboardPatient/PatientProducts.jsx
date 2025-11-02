import React, { useEffect, useState, useMemo } from "react";
import { produitsAPI } from "../../services/api";
import { useCart } from "../../context/CartContext";

const API_ORIGIN = (() => {
  const base = import.meta.env.VITE_API_URL || "http://localhost:3001/api";
  return base.replace(/\/api$/, "");
})();

// Icônes SVG en ligne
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

const PackageIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
  </svg>
);

const SparklesIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
  </svg>
);

export default function PatientProducts({ isDarkMode = false }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const { addItem } = useCart();
  const [addedItemId, setAddedItemId] = useState(null);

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

  // Theme helpers
  const pageBg = isDarkMode ? 'bg-slate-900' : 'bg-gradient-to-br from-green-50 via-white to-emerald-50';
  const pageText = isDarkMode ? 'text-slate-100' : 'text-gray-900';
  const panelBg = isDarkMode ? 'bg-slate-800/80 backdrop-blur-sm' : 'bg-white/80 backdrop-blur-sm';
  const panelBorder = isDarkMode ? 'border-slate-700' : 'border-green-100';
  const inputBg = isDarkMode ? 'bg-slate-700 text-slate-100 placeholder-slate-400' : 'bg-white/80 text-gray-900';
  const headingText = isDarkMode ? 'text-slate-100' : 'text-gray-900';
  const subText = isDarkMode ? 'text-slate-300' : 'text-gray-600';

  const handleAddToCart = (product) => {
    addItem(product, 1);
    setAddedItemId(product.id);
    setTimeout(() => setAddedItemId(null), 2000);
  };

  const SkeletonLoader = () => (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
      {[...Array(10)].map((_, i) => (
        <div key={i} className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm animate-pulse">
          <div className="w-full h-40 bg-gray-200 rounded-xl mb-4"></div>
          <div className="h-5 bg-gray-200 rounded mb-3"></div>
          <div className="h-4 bg-gray-200 rounded mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-3"></div>
          <div className="h-10 bg-gray-200 rounded"></div>
        </div>
      ))}
    </div>
  );

  return (
    <div className={`min-h-screen py-8 px-4 sm:px-6 lg:px-8 ${pageBg} ${pageText}`}>
      <div className="max-w-7xl mx-auto">
        {/* Header avec recherche */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className={`absolute -inset-4 ${isDarkMode ? 'bg-gradient-to-r from-emerald-700 to-emerald-800 opacity-10' : 'bg-gradient-to-r from-green-500 via-green-600 to-green-700 opacity-20'} rounded-full blur-lg animate-pulse`}></div>
              <div className={`relative p-4 rounded-2xl shadow-2xl ${isDarkMode ? 'bg-gradient-to-br from-emerald-700 to-emerald-600 text-white' : 'bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white'}`}>
                <PackageIcon />
              </div>
            </div>
          </div>
          
          <h1 className={`text-4xl font-bold bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 bg-clip-text text-transparent mb-4 ${headingText}`}>
            Boutique Produits
          </h1>
          <p className={`${subText} text-lg max-w-2xl mx-auto mb-8`}>
            Découvrez nos produits de santé et bien-être
          </p>

          {/* Barre de recherche améliorée */}
          <div className="max-w-2xl mx-auto">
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
                  className={`w-full pl-12 pr-6 py-4 text-lg border-0 rounded-2xl ${inputBg} backdrop-blur-sm shadow-xl focus:ring-2 focus:ring-green-500 focus:bg-white transition-all duration-300`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className={`${panelBg} rounded-2xl p-6 shadow-lg border ${panelBorder} transform hover:scale-105 transition duration-300`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`${subText} text-sm`}>Total Produits</p>
                <p className={`text-3xl font-bold ${headingText}`}>{items.length}</p>
              </div>
              <PackageIcon />
            </div>
          </div>
          <div className={`${panelBg} rounded-2xl p-6 shadow-lg border ${panelBorder} transform hover:scale-105 transition duration-300`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`${subText} text-sm`}>Résultats</p>
                <p className={`text-3xl font-bold ${headingText}`}>{filtered.length}</p>
              </div>
              <SparklesIcon />
            </div>
          </div>
          <div className={`${panelBg} rounded-2xl p-6 shadow-lg border ${panelBorder} transform hover:scale-105 transition duration-300`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`${subText} text-sm`}>En Stock</p>
                <p className={`text-3xl font-bold ${headingText}`}>{items.length}</p>
              </div>
              <ShoppingCartIcon />
            </div>
          </div>
        </div>

        {/* Grille de produits */}
        {loading ? (
          <SkeletonLoader />
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <div className="max-w-md mx-auto">
              <div className={`${isDarkMode ? 'w-24 h-24 bg-emerald-800' : 'w-24 h-24 bg-gradient-to-br from-green-100 to-green-200'} rounded-full flex items-center justify-center mx-auto mb-6`}>
                <SearchIcon />
              </div>
              <h3 className={`text-2xl font-bold mb-2 ${headingText}`}>Aucun produit trouvé</h3>
              <p className={`${subText} mb-6`}>
                {q ? "Aucun produit ne correspond à votre recherche." : "La boutique est actuellement vide."}
              </p>
              {q && (
                <button
                  onClick={() => setQ("")}
                  className="bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white px-6 py-3 rounded-2xl font-semibold hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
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
                className={`${isDarkMode ? 'group bg-slate-800/80 border-slate-700 text-slate-100' : 'group bg-white border border-gray-100'} rounded-2xl p-4 shadow-lg hover:shadow-2xl transform hover:scale-105 transition-all duration-500 ease-out`}
              >
                {/* Container image */}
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
                    className={`w-full h-40 bg-gradient-to-br from-green-100 to-green-200 rounded-xl flex items-center justify-center ${
                      p.image ? "hidden" : "block"
                    }`}
                  >
                    <PackageIcon />
                  </div>
                  
                  {/* Badge d'ajout au panier */}
                  {addedItemId === p.id && (
                    <div className="absolute top-2 right-2 bg-green-500 text-white px-3 py-1 rounded-full text-xs font-semibold animate-bounce shadow-lg">
                      ✓ Ajouté
                    </div>
                  )}
                </div>

                {/* Informations produit */}
                <div className="space-y-3">
                  <h3 className={`font-bold line-clamp-2 transition-colors text-sm leading-tight ${isDarkMode ? 'text-slate-100 group-hover:text-emerald-300' : 'text-gray-900 group-hover:text-green-700'}`}>
                    {p.nomProduit}
                  </h3>
                  
                  <p className={`text-xs line-clamp-3 leading-relaxed ${isDarkMode ? 'text-slate-300' : 'text-gray-600'}`}>
                    {p.description}
                  </p>

                  {/* Fournisseur */}
                    {p.fournisseur?.nom && (
                    <div className="flex items-center">
                      <span className={`${isDarkMode ? 'bg-emerald-900 text-emerald-200 border-emerald-800' : 'bg-green-50 text-green-700 border border-green-200'} px-2 py-1 rounded-full text-xs`}>
                        {p.fournisseur.nom}
                      </span>
                    </div>
                  )}

                  {/* Prix et bouton */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <span className={`text-xl font-bold bg-clip-text text-transparent ${isDarkMode ? 'bg-gradient-to-r from-emerald-400 to-emerald-600' : 'bg-gradient-to-r from-green-600 to-emerald-700'}`}>
                        {p.prix} Ar
                      </span>
                    </div>

                    <button
                      onClick={() => handleAddToCart(p)}
                      className="w-full bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white py-3 px-4 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 group relative overflow-hidden"
                    >
                      <span className="relative z-10 flex items-center justify-center gap-2">
                        <ShoppingCartIcon />
                        Ajouter au panier
                      </span>
                      <div className="absolute inset-0 bg-gradient-to-r from-green-600 to-emerald-700 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer informatif */}
        {!loading && filtered.length > 0 && (
          <div className={`text-center mt-12 pt-8 border-t ${isDarkMode ? 'border-slate-700' : 'border-gray-200'}`}>
            <p className={`${isDarkMode ? 'text-slate-300' : 'text-gray-600'} text-sm`}>
              {filtered.length} produit{filtered.length > 1 ? 's' : ''} disponible{filtered.length > 1 ? 's' : ''} • 
              Actualisé à {new Date().toLocaleTimeString('fr-FR')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
import React, { useState } from "react";
import { useCart } from "../../context/CartContext";
import { commandesAPI } from "../../services/api";

// Icônes SVG en ligne
const ShoppingCartIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
  </svg>
);

const TrashIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const CheckIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
  </svg>
);

const PlusIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
  </svg>
);

const MinusIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
  </svg>
);

export default function PracticienCartPage({ isDarkMode = false }) {
  const { items, setQty, removeItem, totals, clear } = useCart();
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // Theme helpers (visual-only)
  const rootClass = isDarkMode
    ? "min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-gray-800 py-8 px-4 sm:px-6 lg:px-8 text-gray-100"
    : "min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 py-8 px-4 sm:px-6 lg:px-8";

  const panelClass = isDarkMode
    ? "bg-gray-800/70 backdrop-blur-sm rounded-2xl border border-gray-700 p-6 shadow-lg"
    : "bg-white/80 backdrop-blur-sm rounded-2xl border border-green-100 p-6 shadow-lg";

  const cardClass = panelClass;
  const titleClass = isDarkMode ? "text-2xl font-bold text-gray-100 mb-2" : "text-2xl font-bold text-gray-900 mb-2";
  const descClass = isDarkMode ? "text-sm text-gray-300 mt-1 line-clamp-2" : "text-sm text-gray-600 mt-1 line-clamp-2";
  const priceClass = isDarkMode
    ? "text-2xl font-bold bg-gradient-to-r from-green-400 to-teal-300 bg-clip-text text-transparent"
    : "text-2xl font-bold bg-gradient-to-r from-green-600 to-emerald-700 bg-clip-text text-transparent";

  const qtyControlClass = isDarkMode ? "flex items-center gap-2 bg-gray-700 rounded-xl p-1" : "flex items-center gap-2 bg-gray-100 rounded-xl p-1";
  const qtyBtnClass = isDarkMode ? "p-1 rounded-lg hover:bg-gray-600 transition-colors" : "p-1 rounded-lg hover:bg-gray-200 transition-colors";
  const qtyValueClass = isDarkMode ? "w-12 text-center font-semibold text-gray-100" : "w-12 text-center font-semibold text-gray-900";

  const subTotalBorder = isDarkMode ? "flex justify-between items-center mt-4 pt-4 border-t border-gray-700" : "flex justify-between items-center mt-4 pt-4 border-t border-gray-200";

  const recapPanelClass = panelClass + " sticky top-8";

  const labelClass = isDarkMode ? "block text-sm font-semibold text-gray-200 mb-2" : "block text-sm font-semibold text-gray-700 mb-2";
  const textareaClass = isDarkMode
    ? "w-full px-4 py-3 border border-gray-700 rounded-xl focus:ring-2 focus:ring-green-400 focus:border-green-400 transition-all duration-300 resize-none bg-gray-900 text-gray-100"
    : "w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-300 resize-none";

  const primaryBtn = isDarkMode
    ? "w-full bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white py-4 px-6 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
    : "w-full bg-gradient-to-br from-green-500 via-green-600 to-green-700 text-white py-4 px-6 rounded-xl font-semibold shadow-lg hover:shadow-2xl transform hover:scale-105 active:scale-95 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2";

  const secondaryBtn = isDarkMode
    ? "w-full bg-gray-700 text-gray-200 py-3 px-6 rounded-xl font-semibold hover:bg-gray-600 transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2"
    : "w-full bg-gray-100 text-gray-700 py-3 px-6 rounded-xl font-semibold hover:bg-gray-200 transform hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2";

  const successModalInner = isDarkMode
    ? "bg-gray-900 rounded-2xl max-w-md w-full transform scale-95 animate-scaleIn text-gray-100"
    : "bg-white rounded-2xl max-w-md w-full transform scale-95 animate-scaleIn";

  const successBadge = isDarkMode
    ? "w-20 h-20 bg-gradient-to-br from-green-600 to-green-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg"
    : "w-20 h-20 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg";

  async function submitOrder() {
    if (items.length === 0) return;
    setLoading(true);
    try {
      const payload = {
        items: items.map((i) => ({
          produitId: i.produit.id,
          productId: i.produit.id,
          qty: Number(i.qty || 0),
          quantity: Number(i.qty || 0),
        })),
        note: note || undefined,
      };
      console.log('🧾 Envoi de la commande (practicien) avec payload:', payload);
      const res = await commandesAPI.create(payload);
      const created = res?.data || res || [];
      const createdArray = Array.isArray(created) ? created : [created];
      
      // Paiement simulé: on valide immédiatement la commande côté API
      for (const o of createdArray) {
        if (o?.id) {
          try { await commandesAPI.updateStatus(o.id, 'VALIDÉE'); } catch {}
        }
      }
      
      clear();
      setShowSuccessModal(true);
    } catch (e) {
      const serverMsg = e?.response?.data?.message || e?.response?.data?.error || e?.message;
      console.error('❌ Erreur lors de l\'envoi de la commande (practicien):', e?.response || e);
      alert(`Impossible d'envoyer la commande. ${serverMsg ? `\nDétail: ${serverMsg}` : ''}`);
    } finally {
      setLoading(false);
    }
  }

  const SuccessModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className={successModalInner}>
        <div className="p-8 text-center">
          <div className={successBadge}>
            <CheckIcon />
          </div>
          
          <h3 className={isDarkMode ? 'text-2xl font-bold text-gray-100 mb-2' : 'text-2xl font-bold text-gray-900 mb-2'}>
            Commande Validée !
          </h3>
          
          <p className={isDarkMode ? 'text-gray-300 mb-6 leading-relaxed' : 'text-gray-600 mb-6 leading-relaxed'}>
            Votre commande a été enregistrée avec succès et le paiement a été accepté. 
            Vous pouvez suivre son statut dans votre espace commandes.
          </p>

          <div className={isDarkMode ? 'bg-green-900 border border-green-800 rounded-xl p-4 mb-6' : 'bg-green-50 border border-green-200 rounded-xl p-4 mb-6'}>
            <p className={isDarkMode ? 'text-sm text-green-200 font-semibold' : 'text-sm text-green-800 font-semibold'}>
              ✅ Commande #{Math.floor(Math.random() * 1000)} créée avec succès
            </p>
          </div>

          <button
            onClick={() => setShowSuccessModal(false)}
            className={primaryBtn}
          >
            Parfait, merci !
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className={rootClass}>
      <div className="max-w-4xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className={isDarkMode ? "absolute -inset-4 bg-gradient-to-r from-green-700 via-green-600 to-green-500 rounded-full blur-lg opacity-10 animate-pulse" : "absolute -inset-4 bg-gradient-to-r from-green-500 via-green-600 to-green-700 rounded-full blur-lg opacity-20 animate-pulse"}></div>
              <div className={isDarkMode ? "relative bg-gradient-to-br from-green-700 via-green-600 to-green-500 p-4 rounded-2xl shadow-2xl" : "relative bg-gradient-to-br from-green-500 via-green-600 to-green-700 p-4 rounded-2xl shadow-2xl"}>
                <ShoppingCartIcon />
              </div>
            </div>
          </div>
          
          <h1 className="text-4xl font-bold bg-gradient-to-r from-green-600 via-green-700 to-emerald-800 bg-clip-text text-transparent mb-4">
            Mon Panier
          </h1>
          <p className={isDarkMode ? 'text-gray-300 text-lg max-w-2xl mx-auto' : 'text-gray-600 text-lg max-w-2xl mx-auto'}>
            Vérifiez vos articles et finalisez votre commande professionnelle
          </p>
        </div>

        {items.length === 0 ? (
          <div className={isDarkMode ? 'text-center py-20 text-gray-200' : 'text-center py-20'}>
            <div className="max-w-md mx-auto">
              <div className={isDarkMode ? 'w-24 h-24 bg-gradient-to-br from-green-900 to-green-800 rounded-full flex items-center justify-center mx-auto mb-6' : 'w-24 h-24 bg-gradient-to-br from-green-100 to-green-200 rounded-full flex items-center justify-center mx-auto mb-6'}>
                <ShoppingCartIcon />
              </div>
              <h3 className={isDarkMode ? 'text-2xl font-bold text-gray-100 mb-2' : 'text-2xl font-bold text-gray-900 mb-2'}>Panier vide</h3>
              <p className={isDarkMode ? 'text-gray-300 mb-6' : 'text-gray-600 mb-6'}>
                Votre panier est vide. Ajoutez des produits pour continuer.
              </p>
              <button
                onClick={() => window.history.back()}
                className={primaryBtn}
              >
                ← Retour aux produits
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Liste des articles */}
            <div className="lg:col-span-2 space-y-4">
              {items.map((item) => (
                <div
                  key={item.produit.id}
                  className={cardClass + " hover:shadow-xl transform hover:scale-105 transition-all duration-300 group"}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <h3 className={titleClass}>
                        {item.produit.nomProduit}
                      </h3>
                      <p className={priceClass}>
                        {item.produit.prix?.toLocaleString('fr-FR')} Ar
                      </p>
                      {item.produit.description && (
                        <p className={descClass}>
                          {item.produit.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-4">
                      {/* Contrôle quantité */}
                      <div className={qtyControlClass}>
                        <button
                          onClick={() => setQty(item.produit.id, Math.max(1, item.qty - 1))}
                          className={qtyBtnClass}
                        >
                          <MinusIcon />
                        </button>
                        <span className={qtyValueClass}>
                          {item.qty}
                        </span>
                        <button
                          onClick={() => setQty(item.produit.id, item.qty + 1)}
                          className={qtyBtnClass}
                        >
                          <PlusIcon />
                        </button>
                      </div>

                      {/* Bouton supprimer */}
                      <button
                        onClick={() => removeItem(item.produit.id)}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-colors duration-200 group-hover:scale-110"
                        title="Supprimer"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>

                  {/* Sous-total */}
                  <div className={subTotalBorder}>
                    <span className={isDarkMode ? 'text-sm text-gray-300' : 'text-sm text-gray-600'}>Sous-total</span>
                    <span className="font-bold text-green-600">
                      {(item.qty * item.produit.prix)?.toLocaleString('fr-FR')} Ar
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Récapitulatif de commande */}
            <div className="lg:col-span-1">
              <div className={recapPanelClass}>
                <h2 className={isDarkMode ? 'text-xl font-bold text-gray-100 mb-6' : 'text-xl font-bold text-gray-900 mb-6'}>Récapitulatif</h2>

                {/* Détails de la commande */}
                <div className="space-y-3 mb-6">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Articles</span>
                    <span className="font-semibold">{totals.totalQty}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Sous-total</span>
                    <span className="font-semibold">{totals.totalAmount?.toLocaleString('fr-FR')} Ar</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Livraison</span>
                    <span className="font-semibold text-green-600">Gratuite</span>
                  </div>
                  <div className="border-t pt-3">
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total</span>
                      <span className="bg-gradient-to-r from-green-600 to-emerald-700 bg-clip-text text-transparent">
                        {totals.totalAmount?.toLocaleString('fr-FR')} Ar
                      </span>
                    </div>
                  </div>
                </div>

                {/* Note optionnelle */}
                <div className="mb-6">
                  <label className={labelClass}>
                    Instructions spéciales (optionnel)
                  </label>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Notes pour la préparation de la commande..."
                    rows={3}
                    className={textareaClass}
                  />
                </div>

                {/* Boutons d'action */}
                <div className="space-y-3">
                  <button
                    disabled={loading}
                    onClick={submitOrder}
                    className={primaryBtn}
                  >
                    {loading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Traitement en cours...
                      </>
                    ) : (
                      <>
                        <CheckIcon />
                        Confirmer la commande
                      </>
                    )}
                  </button>

                  <button
                    onClick={clear}
                    className={secondaryBtn}
                  >
                    <TrashIcon />
                    Vider le panier
                  </button>
                </div>

                {/* Sécurité et informations */}
                <div className="mt-6 space-y-3">
                  <div className={isDarkMode ? 'p-3 bg-green-900 border border-green-800 rounded-xl' : 'p-3 bg-green-50 border border-green-200 rounded-xl'}>
                    <p className={isDarkMode ? 'text-xs text-green-200 text-center' : 'text-xs text-green-800 text-center'}>
                      🔒 Commande sécurisée • Livraison professionnelle
                    </p>
                  </div>
                  <div className={isDarkMode ? 'p-3 bg-blue-900 border border-blue-800 rounded-xl' : 'p-3 bg-blue-50 border border-blue-200 rounded-xl'}>
                    <p className={isDarkMode ? 'text-xs text-blue-200 text-center' : 'text-xs text-blue-800 text-center'}>
                      📦 Stock vérifié • Qualité garantie
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal de succès */}
        {showSuccessModal && <SuccessModal />}
      </div>
    </div>
  );
}
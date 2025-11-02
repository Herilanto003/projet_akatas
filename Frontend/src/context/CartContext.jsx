import React, { createContext, useContext, useMemo, useState } from "react";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]); // [{ produit, qty }]

  const addItem = (produit, qty = 1) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.produit.id === produit.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + qty };
        return next;
      }
      return [...prev, { produit, qty }];
    });
  };

  const removeItem = (produitId) => setItems((prev) => prev.filter((i) => i.produit.id !== produitId));
  const setQty = (produitId, qty) => setItems((prev) => prev.map((i) => (i.produit.id === produitId ? { ...i, qty: Math.max(1, qty) } : i)));
  const clear = () => setItems([]);

  const totals = useMemo(() => {
    const totalQty = items.reduce((s, i) => s + i.qty, 0);
    const totalAmount = items.reduce((s, i) => s + Number(i.produit.prix || 0) * i.qty, 0);
    return { totalQty, totalAmount };
  }, [items]);

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, setQty, clear, totals }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}



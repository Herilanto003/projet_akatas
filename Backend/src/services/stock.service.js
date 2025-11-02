const prisma = require('../config/db');

/**
 * Validate that each item has enough stock.
 * items: Array<{ produitId:number, quantite:number }>
 * Throws if any item has insufficient stock.
 */
async function assertStockAvailability(items = []) {
  if (!Array.isArray(items) || items.length === 0) return;
  const ids = [...new Set(items.map(i => Number(i.produitId)))];
  const produits = await prisma.produit.findMany({ where: { id: { in: ids } }, select: { id: true, nomProduit: true, stock: true } });
  const idToStock = new Map(produits.map(p => [p.id, Number(p.stock)]));

  for (const it of items) {
    const stock = idToStock.get(Number(it.produitId));
    const needed = Number(it.quantite);
    if (stock == null) throw new Error(`Produit ${it.produitId} introuvable`);
    if (needed > stock) {
      throw new Error(`Stock insuffisant pour le produit ${it.produitId}: demandé ${needed}, dispo ${stock}`);
    }
  }
}

/**
 * Decrement stock when an order is paid.
 * Ensures atomicity; if any stock would go negative, aborts.
 */
async function decrementStockForCommande(commandeId) {
  return await prisma.$transaction(async (tx) => {
    const commande = await tx.commande.findUnique({
      where: { id: Number(commandeId) },
      include: { items: true },
    });
    if (!commande) throw new Error('Commande not found');

    // Lock rows by updating with no-op pattern is not available; rely on transaction constraints
    for (const item of commande.items) {
      const produit = await tx.produit.findUnique({ where: { id: item.produitId }, select: { id: true, stock: true, nomProduit: true } });
      const current = Number(produit?.stock || 0);
      const q = Number(item.quantite);
      if (q > current) {
        throw new Error(`Stock insuffisant pour ${produit?.nomProduit || item.produitId}`);
      }
      await tx.produit.update({
        where: { id: item.produitId },
        data: { stock: (current - q).toFixed(3) },
      });
    }

    return true;
  });
}

/**
 * Restock items when an order is cancelled (optional behavior).
 */
async function restockForCommande(commandeId) {
  return await prisma.$transaction(async (tx) => {
    const commande = await tx.commande.findUnique({
      where: { id: Number(commandeId) },
      include: { items: true },
    });
    if (!commande) throw new Error('Commande not found');

    for (const item of commande.items) {
      const produit = await tx.produit.findUnique({ where: { id: item.produitId }, select: { id: true, stock: true } });
      const current = Number(produit?.stock || 0);
      const q = Number(item.quantite);
      await tx.produit.update({
        where: { id: item.produitId },
        data: { stock: (current + q).toFixed(3) },
      });
    }
    return true;
  });
}

/**
 * Return products whose stock is below or equal to threshold.
 */
async function listLowStockProducts(threshold = 10) {
  const t = Number(threshold);
  return await prisma.produit.findMany({
    where: { stock: { lte: t } },
    select: { id: true, nomProduit: true, stock: true, fournisseurId: true },
    orderBy: { stock: 'asc' },
  });
}

/**
 * Optionally write an admin broadcast message when a product hits threshold.
 */
async function notifyLowStockProducts(threshold = 10) {
  const low = await listLowStockProducts(threshold);
  if (low.length === 0) return 0;
  // Create a single broadcast message (destType ADMIN) summarizing low stock
  const contentLines = low.slice(0, 10).map(p => `• ${p.nomProduit} (stock: ${Number(p.stock)})`).join('\n');
  const contenu = `Alerte stock faible (≤ ${threshold})\n${contentLines}${low.length > 10 ? `\n… et ${low.length - 10} autres.` : ''}`;
  await prisma.message.create({
    data: {
      contenu,
      senderId: 1, // système (assume id=1 admin or system); change if needed
      destType: 'ADMIN',
      threadKey: 'low-stock',
      status: 'SENT',
    }
  });
  return low.length;
}

module.exports = {
  assertStockAvailability,
  decrementStockForCommande,
  restockForCommande,
  listLowStockProducts,
  notifyLowStockProducts,
};



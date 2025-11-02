// src/services/produit.service.js
const prisma = require("../config/db");

/* ------------------------- Helpers ------------------------- */
const toInt = (v, d = 0) =>
  v === undefined || v === null || v === "" ? d : parseInt(v, 10);

const toDecStr = (v, d = "0") => {
  if (v === undefined || v === null || v === "") return d;
  // Prisma Decimal accepte string/number ; on privilégie string pour éviter les imprécisions float
  return String(v);
};

const isTruthy = (v) => v === true || v === "1" || v === "true";

/**
 * Force les chemins d'image produits au format '/uploads/produits/<fichier>'
 */
const normalizeImagePath = (image) => {
  const raw = String(image || '').trim();
  if (!raw) return '';
  // Si déjà correct
  if (raw.startsWith('/uploads/produits/')) return raw;
  // Si autre chemin '/uploads/...', ne garder que le nom de fichier
  const base = raw.startsWith('/uploads/') ? raw.replace(/^.*\//, '') : raw.replace(/^.*[\\\/]/, '');
  return `/uploads/produits/${base}`;
};

/* ------------------------- Create -------------------------- */
/**
 * Créer un produit (fournisseurId requis)
 * @param {object} produitData
 * @returns {object} produit + fournisseur
 */
const createProduit = async (produitData = {}) => {
  const {
    nomProduit,
    description = "",
    image = "",
    prix,
    stock,
    fournisseurId,
  } = produitData;

  const fId = toInt(fournisseurId);
  if (!fId) {
    const err = new Error("Fournisseur not found");
    err.status = 400;
    throw err;
  }

  const fournisseur = await prisma.fournisseur.findUnique({
    where: { id: fId },
  });
  if (!fournisseur) {
    const err = new Error("Fournisseur not found");
    err.status = 404;
    throw err;
  }

  return prisma.produit.create({
    data: {
      nomProduit: String(nomProduit || "").trim(),
      description: String(description || ""),
      image: normalizeImagePath(image),
      prix: toDecStr(prix),   // Decimal -> string OK
      stock: toDecStr(stock), // Decimal -> string OK
      fournisseurId: fId,
    },
    include: {
      fournisseur: true,
      matieres: { include: { matierePremiere: true } },
    },
  });
};

/* -------------------------- List --------------------------- */
/**
 * Lister les produits avec pagination & recherche
 * @param {object} q { page, pageSize, search, fournisseurId, inStock }
 * @returns {object} { items, total, page, pageSize }
 */
const getAllProduits = async (q = {}) => {
  const page = Math.max(1, toInt(q.page, 1));
  const pageSize = Math.min(100, toInt(q.pageSize, 50));

  const where = {
    ...(q.search
      ? {
          OR: [
            // MySQL: PAS de `mode: 'insensitive'`
            { nomProduit: { contains: q.search } },
            { description: { contains: q.search } },
            { fournisseur: { is: { nom: { contains: q.search } } } },
          ],
        }
      : {}),
    ...(q.fournisseurId ? { fournisseurId: toInt(q.fournisseurId) } : {}),
    ...(isTruthy(q.inStock) ? { stock: { gt: "0" } } : {}), // Decimal en string
  };

  const [items, total] = await Promise.all([
    prisma.produit.findMany({
      where,
      include: {
        fournisseur: true,
        matieres: { include: { matierePremiere: true } },
      },
      orderBy: [{ id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.produit.count({ where }),
  ]);

  return { items, total, page, pageSize };
};

/* ------------------------ Get by id ------------------------ */
/**
 * Récupérer un produit avec fournisseur + provenance
 * @param {number} id
 * @returns {object} produit
 */
const getProduitById = async (id) => {
  const pid = toInt(id);
  const produit = await prisma.produit.findUnique({
    where: { id: pid },
    include: {
      fournisseur: true,
      matieres: { include: { matierePremiere: true } },
    },
  });

  if (!produit) {
    const err = new Error("Produit not found");
    err.status = 404;
    throw err;
  }
  return produit;
};

/* ------------------------- Update -------------------------- */
/**
 * Modifier un produit
 * @param {number} id
 * @param {object} updateData
 * @returns {object} produit mis à jour
 */
const updateProduit = async (id, updateData = {}) => {
  const pid = toInt(id);
  const produit = await prisma.produit.findUnique({ where: { id: pid } });
  if (!produit) {
    const err = new Error("Produit not found");
    err.status = 404;
    throw err;
  }

  const data = {};
  if (updateData.nomProduit !== undefined)
    data.nomProduit = String(updateData.nomProduit || "").trim();
  if (updateData.description !== undefined)
    data.description = String(updateData.description || "");
  if (updateData.image !== undefined)
    data.image = normalizeImagePath(updateData.image);

  if (updateData.prix !== undefined) data.prix = toDecStr(updateData.prix);
  if (updateData.stock !== undefined) data.stock = toDecStr(updateData.stock);

  if (updateData.fournisseurId !== undefined) {
    const fId = toInt(updateData.fournisseurId);
    if (!fId) {
      const err = new Error("Fournisseur not found");
      err.status = 400;
      throw err;
    }
    const fournisseur = await prisma.fournisseur.findUnique({
      where: { id: fId },
    });
    if (!fournisseur) {
      const err = new Error("Fournisseur not found");
      err.status = 404;
      throw err;
    }
    data.fournisseurId = fId;
  }

  return prisma.produit.update({
    where: { id: pid },
    data,
    include: {
      fournisseur: true,
      matieres: { include: { matierePremiere: true } },
    },
  });
};

/* ------------------------- Delete -------------------------- */
/**
 * Supprimer un produit (409 si référencé ailleurs)
 * @param {number} id
 * @returns {object} produit supprimé
 */
const deleteProduit = async (id) => {
  const pid = toInt(id);
  try {
    // Les liens ProduitMatierePremiere sont en onDelete: Cascade → OK
    // Mais CommandeItem → onDelete: Restrict (FK) → peut lever P2003
    return await prisma.produit.delete({ where: { id: pid } });
  } catch (e) {
    if (e && e.code === "P2003") {
      const err = new Error("PRODUIT_REFERENCE"); // ex: items de commande existants
      err.status = 409;
      throw err;
    }
    if (e && e.code === "P2025") {
      const err = new Error("Produit not found");
      err.status = 404;
      throw err;
    }
    throw e;
  }
};

/* ---------------------- Provenance (N–N) ---------------------- */
/**
 * Remplacer entièrement la provenance d’un produit
 * @param {number} produitId
 * @param {Array<{ matiereId: number }>} matieres
 * @returns {object} produit avec fournisseur + matieres.matierePremiere
 */
const setProvenance = async (produitId, matieres = []) => {
  const id = toInt(produitId);
  if (!id) {
    const err = new Error("INVALID_ID");
    err.status = 400;
    throw err;
  }

  const produit = await prisma.produit.findUnique({ where: { id } });
  if (!produit) {
    const err = new Error("Produit not found");
    err.status = 404;
    throw err;
  }

  // Normalise & dédoublonne
  const ids = [
    ...new Set(
      (Array.isArray(matieres) ? matieres : [])
        .map((m) => toInt(m?.matiereId))
        .filter((n) => n > 0)
    ),
  ];

  // Vérifie l’existence des matières
  if (ids.length) {
    const found = await prisma.matierePremiere.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });
    const foundIds = new Set(found.map((f) => f.id));
    const missing = ids.filter((n) => !foundIds.has(n));
    if (missing.length) {
      const err = new Error("MATIERES_INVALIDES");
      err.status = 400;
      err.details = { missing };
      throw err;
    }
  }

  // Transaction: on remplace tout
  await prisma.$transaction([
    prisma.produitMatierePremiere.deleteMany({ where: { produitId: id } }),
    ...ids.map((mId) =>
      prisma.produitMatierePremiere.create({
        data: { produitId: id, matiereId: mId },
      })
    ),
  ]);

  // Retourne le produit mis à jour
  return prisma.produit.findUnique({
    where: { id },
    include: {
      fournisseur: true,
      matieres: { include: { matierePremiere: true } },
    },
  });
};

/* ------------------------- Exports ------------------------- */
module.exports = {
  createProduit,
  getAllProduits,
  getProduitById,
  updateProduit,
  deleteProduit,
  setProvenance, // ← pour PUT /api/produits/:id/provenance
};

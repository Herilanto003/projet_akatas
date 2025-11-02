// src/services/matierepremiere.service.js
const prisma = require('../config/db');

/* Helpers */
const toInt = (v, d = 0) =>
  v === undefined || v === null || v === '' ? d : parseInt(v, 10);
const toDateOrNull = (v) => (v ? new Date(v) : null);
const isTruthy = (v) => v === true || v === '1' || v === 'true';

/** CREATE */
const createMatierePremiere = async (payload) => {
  const data = {
    nom: String(payload.nom).trim(),
    origine: String(payload.origine || '').trim(),
    stock: toInt(payload.stock, 0),
    dateExpiration: toDateOrNull(payload.dateExpiration),
    fournisseurId: toInt(payload.fournisseurId),
  };

  return prisma.matierePremiere.create({
    data,
    include: { fournisseur: true },
  });
};

/** LIST (admin) ?page=&pageSize=&search=&fournisseurId=&inStock=&expiringIn=
 *  IMPORTANT: MySQL ne supporte pas `mode: 'insensitive'` → on enlève `mode`
 */
const getAllMatierePremieres = async (q = {}) => {
  const page = Math.max(1, toInt(q.page, 1));
  const pageSize = Math.min(100, toInt(q.pageSize, 20));

  const where = {
    ...(q.search
      ? {
          OR: [
            // ⚠️ PAS de `mode` en MySQL
            { nom: { contains: q.search } },
            { origine: { contains: q.search } },
            // Filtre relationnel 1–1 correct avec `is`
            { fournisseur: { is: { nom: { contains: q.search } } } },
          ],
        }
      : {}),
    ...(q.fournisseurId ? { fournisseurId: toInt(q.fournisseurId) } : {}),
    ...(isTruthy(q.inStock) ? { stock: { gt: 0 } } : {}),
    ...(q.expiringIn
      ? { dateExpiration: { lte: new Date(Date.now() + toInt(q.expiringIn) * 24 * 3600 * 1000) } }
      : {}),
  };

  const [items, total] = await Promise.all([
    prisma.matierePremiere.findMany({
      where,
      include: { fournisseur: true },
      orderBy: [{ id: 'desc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.matierePremiere.count({ where }),
  ]);

  return { items, total, page, pageSize };
};

/** GET BY ID (avec produits liés) */
const getMatierePremiereById = async (id) => {
  const data = await prisma.matierePremiere.findUnique({
    where: { id: toInt(id) },
    include: {
      fournisseur: true,
      produits: {
        include: {
          produit: { select: { id: true, nomProduit: true, prix: true, image: true } },
        },
      },
    },
  });
  return data;
};

/** UPDATE */
const updateMatierePremiere = async (id, update) => {
  const mat = await prisma.matierePremiere.findUnique({ where: { id: toInt(id) } });
  if (!mat) return null;

  const data = {};
  if (update.nom !== undefined) data.nom = String(update.nom).trim();
  if (update.origine !== undefined) data.origine = String(update.origine || '').trim();
  if (update.stock !== undefined) data.stock = toInt(update.stock, 0);
  if (update.dateExpiration !== undefined) data.dateExpiration = toDateOrNull(update.dateExpiration);
  if (update.fournisseurId !== undefined) data.fournisseurId = toInt(update.fournisseurId);

  return prisma.matierePremiere.update({
    where: { id: toInt(id) },
    data,
    include: { fournisseur: true },
  });
};

/** DELETE (409 si liée à des produits) */
const deleteMatierePremiere = async (id) => {
  try {
    return await prisma.matierePremiere.delete({ where: { id: toInt(id) } });
  } catch (e) {
    // Prisma FK constraint
    if (e && e.code === 'P2003') {
      const err = new Error('MATIERE_REFERENCEE');
      err.status = 409;
      throw err;
    }
    if (e && e.code === 'P2025') {
      const err = new Error('NOT_FOUND');
      err.status = 404;
      throw err;
    }
    throw e;
  }
};

module.exports = {
  createMatierePremiere,
  getAllMatierePremieres,
  getMatierePremiereById,
  updateMatierePremiere,
  deleteMatierePremiere,
};

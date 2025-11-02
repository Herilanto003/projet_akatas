// src/middleware/authorize.middleware.js
function normalizeRole(r) {
  const val = String(r || '').trim().toLowerCase();
  if (!val) return '';
  // normalisation de quelques synonymes/variantes
  if (['praticien', 'practicien', 'doctor', 'docteur', 'medecin', 'médecin'].includes(val)) {
    return 'praticien';
  }
  return val;
}

function flatten(arr) {
  return arr.reduce((acc, x) => acc.concat(Array.isArray(x) ? flatten(x) : x), []);
}

/**
 * Middleware d'autorisation par rôle.
 * Usage recommandé : authorize('praticien', 'practicien', 'admin')
 * (Accepte aussi authorize(['praticien','practicien','admin']) grâce au flatten)
 */
function authorize(...allowedRolesInput) {
  const flat = flatten(allowedRolesInput).filter(Boolean);
  const whitelist = flat.map(normalizeRole);

  return (req, res, next) => {
    const rawRole =
      req.user?.role ??
      req.user?.utilisateur?.role ??
      req.user?.utilisateur?.Role ??
      '';

    const userRole = normalizeRole(rawRole);

    // Logs utiles pour comprendre rapidement
    try {
      console.log('→ authorize | whitelist =', whitelist, '| userRole =', userRole, '| rawRole =', rawRole);
    } catch {}

    if (!userRole || !whitelist.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé: rôle non autorisé',
        details: { userRole, required: whitelist }
      });
    }

    next();
  };
}

module.exports = { authorize };

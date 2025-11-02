// src/middleware/permit-media.js
/**
 * Délègue l’accès micro/cam à la page visio et à l’iframe Jitsi.
 * À utiliser UNIQUEMENT sur la/les routes qui servent la page de visioconférence.
 */
module.exports = function permitMedia(allowedOrigins = []) {
  // Origines 8x8/JaaS à autoriser explicitement (tu peux en ajouter)
  const defaults = [
    'https://8x8.vc',
    // remplace ci-dessous par ton tenant exact :
    'https://vpaas-magic-cookie-81434d89581340609ac99958a7f20894.8x8.vc'
  ];
  const origins = Array.from(new Set([...defaults, ...allowedOrigins]));

  // Permissions-Policy moderne (ex-Feature-Policy)
  // On autorise micro/cam pour self ET pour les iframes Jitsi (origines ci-dessus)
  const pp = [
    `microphone=(self ${origins.map(o => `"${o}"`).join(' ')})`,
    `camera=(self ${origins.map(o => `"${o}"`).join(' ')})`,
    `fullscreen=(self ${origins.map(o => `"${o}"`).join(' ')})`,
    `display-capture=(self ${origins.map(o => `"${o}"`).join(' ')})`,
    `autoplay=(self ${origins.map(o => `"${o}"`).join(' ')})`,
    `clipboard-write=(self ${origins.map(o => `"${o}"`).join(' ')})`,
  ].join(', ');

  return function permitMediaMiddleware(req, res, next) {
    res.setHeader('Permissions-Policy', pp);

    // (Optionnel) certains proxys ou navigateurs plus vieux lisent encore l’ancienne entête
    res.setHeader('Feature-Policy', pp);

    next();
  };
};

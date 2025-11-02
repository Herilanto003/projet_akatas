// Wrappe un contrôleur async pour envoyer les erreurs à next()
// => plus besoin de try/catch partout
module.exports = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

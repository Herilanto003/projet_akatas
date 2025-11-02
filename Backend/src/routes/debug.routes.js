// src/routes/debug.routes.js
const router = require('express').Router();
const { signJaasJwt, JAAS_DOMAIN } = require('../config/jaas');

router.get('/jaas-token', async (req, res) => {
  try {
    const room = req.query.room || 'debug-room';
    const jwt = await signJaasJwt({
      room,
      user: { name: 'Debug User', email: 'debug@example.com' },
      moderator: true
    });
    res.json({ ok: true, domain: JAAS_DOMAIN, room, jwt });
  } catch (e) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

module.exports = router;

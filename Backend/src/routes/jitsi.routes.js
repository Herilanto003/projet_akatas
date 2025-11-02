const express = require('express');
const router = express.Router();
const { signJaasJwt } = require('../config/jaas');

router.post('/token', async (req, res) => {
  try {
    const { room, user, moderator } = req.body;
    const token = await signJaasJwt({ room, user, moderator });
    res.json({ token });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
require('dotenv').config();
const { readFileSync } = require('fs');
const jwt = require('jsonwebtoken');

function getKey() {
  if (process.env.JAAS_PRIVATE_KEY_PATH) {
    return readFileSync(process.env.JAAS_PRIVATE_KEY_PATH, 'utf8');
  }
  if (process.env.JAAS_PRIVATE_KEY) {
    return process.env.JAAS_PRIVATE_KEY.replace(/\\n/g, '\n');
  }
  throw new Error('No key found');
}

const now = Math.floor(Date.now() / 1000);
const payload = {
  aud: 'jitsi',
  iss: 'chat',
  sub: process.env.JAAS_APP_ID,
  room: '*',
  nbf: now - 10,
  exp: now + 3600,
  context: {
    user: { id: 'test', name: 'Tester', moderator: 'true' },
    features: { recording: 'true' }
  }
};

const token = jwt.sign(payload, getKey(), {
  algorithm: 'RS256',
  header: { kid: process.env.JAAS_KID }
});

console.log('OK — token length:', token.length);

// test-jwt.js
require('dotenv').config();
const { signJaasJwt } = require('./src/config/jaas');

async function testJWT() {
  try {
    console.log('🧪 Test de génération JWT...\n');
    
    const token = await signJaasJwt({
      room: 'test-room',
      user: {
        id: 'test-user-123',
        name: 'Test User'
      },
      moderator: true
    });

    console.log('\n🎉 SUCCÈS - JWT généré:');
    console.log(token);
    console.log('\n📝 Longueur du token:', token.length, 'caractères');
    
    // Décoder le token pour vérifier le header
    const parts = token.split('.');
    const header = JSON.parse(Buffer.from(parts[0], 'base64').toString());
    console.log('\n📋 Header JWT:');
    console.log(header);

  } catch (error) {
    console.log('\n❌ ERREUR:', error.message);
    console.log('\n💡 Solution:');
    console.log('1. Vérifiez que JAAS_KID est seulement "7b7ad7"');
    console.log('2. Regénérez la clé API si le problème persiste');
  }
}

testJWT();
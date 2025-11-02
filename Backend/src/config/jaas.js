// src/config/jaas.js - VERSION ROBUSTE
const { SignJWT, importPKCS8 } = require('jose');
const fs = require('fs');

const APP_ID = process.env.JAAS_APP_ID;
const KID = process.env.JAAS_KID;
const DOMAIN = process.env.JITSI_DOMAIN;
const EXPIRES_IN_S = Number(process.env.JAAS_EXPIRES_IN_S || 3600);

console.log('🔧 Configuration JAAS chargée:');
console.log('   APP_ID:', APP_ID);
console.log('   KID:', KID);
console.log('   DOMAIN:', DOMAIN);

async function getPrivateKey() {
  let pem;
  
  if (process.env.JAAS_PRIVATE_KEY) {
    pem = process.env.JAAS_PRIVATE_KEY.trim();
  } else if (process.env.JAAS_PRIVATE_KEY_PATH) {
    pem = fs.readFileSync(process.env.JAAS_PRIVATE_KEY_PATH, 'utf8').trim();
  } else {
    throw new Error('JAAS_PRIVATE_KEY ou JAAS_PRIVATE_KEY_PATH requis');
  }

  // ⚠️ CORRECTION ROBUSTE - Nettoyage approfondi
  pem = pem.replace(/\\n/g, '\n');
  pem = pem.replace(/\r\n/g, '\n');
  
  // Vérifier que la clé est complète
  if (!pem.includes('-----BEGIN PRIVATE KEY-----')) {
    throw new Error('En-tête BEGIN PRIVATE KEY manquant');
  }
  
  if (!pem.includes('-----END PRIVATE KEY-----')) {
    console.log('⚠️  Ajout automatique de END PRIVATE KEY manquant');
    pem += '\n-----END PRIVATE KEY-----\n';
  }
  
  console.log('🔑 Clé nettoyée - Format PKCS#8');
  
  try {
    return await importPKCS8(pem, 'RS256');
  } catch (importError) {
    console.log('❌ Erreur import PKCS8:', importError.message);
    throw new Error('Clé privée invalide. Essayez de regénérer une nouvelle clé API.');
  }
}

async function signJaasJwt({ room, user, moderator = false }) {
  try {
    const privateKey = await getPrivateKey();
    const now = Math.floor(Date.now() / 1000);
    const exp = now + EXPIRES_IN_S;

    const payload = {
      aud: 'jitsi',
      iss: 'chat',
      sub: APP_ID,
      room: room ? room.toLowerCase() : '*',
      exp: exp,
      nbf: now - 10,
      context: {
        user: {
          id: user?.id || `user-${Date.now()}`,
          name: user?.name || 'Utilisateur',
        },
        features: {
          livestreaming: 'true',
          recording: 'true',
        }
      }
    };

    const cleanKid = KID.includes('/') ? KID.split('/').pop() : KID;
    
    console.log('🎯 Génération JWT...');
    
    const token = await new SignJWT(payload)
      .setProtectedHeader({ alg: 'RS256', kid: cleanKid, typ: 'JWT' })
      .sign(privateKey);

    console.log('✅ JWT généré avec succès!');
    return token;
    
  } catch (error) {
    console.log('❌ Erreur génération JWT:', error.message);
    throw error;
  }
}

function getJaasConfig() {
  return {
    APP_ID,
    KID, 
    DOMAIN,
    PRIVATE_KEY_LOADED: !!process.env.JAAS_PRIVATE_KEY
  };
}

module.exports = { signJaasJwt, JAAS_DOMAIN: DOMAIN, getJaasConfig };
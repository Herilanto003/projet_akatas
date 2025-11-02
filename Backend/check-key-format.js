// check-key-format.js
const fs = require('fs');

console.log('🔍 Analyse de la clé privée...\n');

try {
  const keyContent = fs.readFileSync('./jaas_private_key.pem', 'utf8');
  
  console.log('📄 Contenu de la clé (premières 200 caractères):');
  console.log(keyContent.substring(0, 200) + '...');
  console.log('\n---');
  
  if (keyContent.includes('BEGIN RSA PRIVATE KEY')) {
    console.log('✅ Format: RSA PRIVATE KEY (PKCS#1)');
  } else if (keyContent.includes('BEGIN PRIVATE KEY')) {
    console.log('✅ Format: PRIVATE KEY (PKCS#8)');
  } else {
    console.log('❌ Format inconnu');
  }
  
  console.log('\n📏 Lignes importantes:');
  const lines = keyContent.split('\n');
  console.log('Ligne 1:', lines[0]);
  console.log('Ligne 2:', lines[1].substring(0, 50) + '...');
  console.log('Dernière ligne:', lines[lines.length - 1]);
  
} catch (error) {
  console.log('❌ Erreur:', error.message);
}
// fix-key.js
const fs = require('fs');

console.log('🔧 Réparation de la clé privée...\n');

try {
  let keyContent = fs.readFileSync('./jaas_private_key.pem', 'utf8').trim();
  
  console.log('📏 Taille avant correction:', keyContent.length, 'caractères');
  
  // Vérifier et ajouter END si manquant
  if (!keyContent.includes('-----END PRIVATE KEY-----')) {
    console.log('⚠️  Ajout de END PRIVATE KEY manquant');
    keyContent += '\n-----END PRIVATE KEY-----\n';
  }
  
  // Nettoyer les retours à la ligne
  keyContent = keyContent.replace(/\r\n/g, '\n');
  
  // Sauvegarder la clé corrigée
  fs.writeFileSync('./jaas_private_key_fixed.pem', keyContent);
  
  console.log('✅ Clé corrigée sauvegardée: jaas_private_key_fixed.pem');
  console.log('📏 Taille après correction:', keyContent.length, 'caractères');
  console.log('\n📋 Dernières lignes:');
  const lines = keyContent.split('\n');
  console.log('...');
  console.log(lines[lines.length - 3] || '');
  console.log(lines[lines.length - 2] || '');
  console.log(lines[lines.length - 1] || '');
  
} catch (error) {
  console.log('❌ Erreur:', error.message);
}
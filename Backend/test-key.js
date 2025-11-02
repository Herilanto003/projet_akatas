// test-key.js
const fs = require('fs');
const crypto = require('crypto');

console.log('🔍 Test de la clé privée JAAS...\n');

try {
  // 1. Vérifier l'existence du fichier
  if (!fs.existsSync('./jaas_private_key.pem')) {
    console.log('❌ Fichier jaas_private_key.pem introuvable');
    console.log('📁 Dossier actuel:', process.cwd());
    console.log('📋 Contenu du dossier:');
    try {
      const files = fs.readdirSync('.');
      files.forEach(file => console.log('   -', file));
    } catch (e) {
      console.log('   Impossible de lire le dossier');
    }
    process.exit(1);
  }

  console.log('✅ Fichier jaas_private_key.pem trouvé');

  // 2. Lire le fichier
  const keyContent = fs.readFileSync('./jaas_private_key.pem', 'utf8');
  console.log('📏 Taille du fichier:', keyContent.length, 'caractères');

  // 3. Vérifier le format PEM
  if (!keyContent.includes('-----BEGIN') || !keyContent.includes('-----END')) {
    console.log('❌ Format PEM invalide - entêtes manquants');
    process.exit(1);
  }

  console.log('✅ Format PEM détecté');

  // 4. Identifier le type de clé
  if (keyContent.includes('BEGIN RSA PRIVATE KEY')) {
    console.log('🔑 Type: RSA PRIVATE KEY (PKCS#1)');
  } else if (keyContent.includes('BEGIN PRIVATE KEY')) {
    console.log('🔑 Type: PRIVATE KEY (PKCS#8)');
  } else if (keyContent.includes('BEGIN EC PRIVATE KEY')) {
    console.log('🔑 Type: EC PRIVATE KEY');
  } else {
    console.log('❌ Type de clé non reconnu');
  }

  // 5. Vérifier que la clé est valide
  try {
    const key = crypto.createPrivateKey(keyContent);
    console.log('✅ Clé privée valide - chargement réussi');

    // 6. Générer l'empreinte de la clé publique
    const publicKey = crypto.createPublicKey(key);
    const publicKeyDer = publicKey.export({ type: 'spki', format: 'der' });
    const fingerprint = crypto.createHash('md5').update(publicKeyDer).digest('hex');
    
    console.log('🔐 Empreinte MD5 de la clé publique:');
    console.log('   ', fingerprint.match(/.{2}/g).join(':'));
    
    // 7. Afficher des infos supplémentaires
    console.log('\n📋 Informations de la clé:');
    console.log('   Algorithme:', key.asymmetricKeyType);
    console.log('   Taille:', key.asymmetricKeySize, 'bits');
    
  } catch (keyError) {
    console.log('❌ Erreur de chargement de la clé:', keyError.message);
    console.log('\n💡 Solution possible:');
    console.log('   - Regénérez une nouvelle clé dans la console JAAS');
    console.log('   - Assurez-vous que le fichier n\'est pas corrompu');
  }

} catch (error) {
  console.log('❌ Erreur générale:', error.message);
}
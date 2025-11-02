#!/usr/bin/env node
/* eslint-disable no-console */
require('dotenv').config();
const { SignJWT, importPKCS8, importPKCS1, decodeJwt } = require('jose');

/* ─────────────── Utils ─────────────── */
function ok(msg)    { console.log(`✅  ${msg}`); }
function warn(msg)  { console.log(`⚠️   ${msg}`); }
function err(msg)   { console.error(`❌  ${msg}`); }
function info(msg)  { console.log(`ℹ️   ${msg}`); }

function cleanPem(raw = '') {
  let s = (raw || '').trim();
  if (!s) return s;
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    s = s.slice(1, -1);
  }
  if (s.includes('\\n')) s = s.replace(/\\n/g, '\n');
  s = s.replace(/\r\n/g, '\n').trim();
  return s;
}

function detectKey(pem) {
  if (pem.includes('BEGIN RSA PRIVATE KEY')) return { kind: 'pkcs1', alg: 'RS256' };
  if (pem.includes('BEGIN PRIVATE KEY'))     return { kind: 'pkcs8', alg: 'RS256' };
  if (pem.includes('BEGIN EC PRIVATE KEY'))  return { kind: 'ec',    alg: 'ES256' };
  return null;
}

function b64url(str) {
  return Buffer.from(str).toString('base64url');
}

/* ─────────────── Inputs ─────────────── */
const {
  JAAS_APP_ID,      // ex: vpaas-magic-cookie-xxxxxxxxxxxxxxxx
  JAAS_KID,         // ex: vpaas-magic-cookie-xxxx.../kid/yyyyyyyy-zzzz
  JAAS_PRIVATE_KEY, // clé privée PEM
  JITSI_DOMAIN,     // ex: vpaas-magic-cookie-xxxx....8x8.vc
  JAAS_EXPIRES_IN_S // optionnel
} = process.env;

const argv = process.argv.slice(2);
const decodeIdx = argv.indexOf('--decode');
const JWT_TO_DECODE = decodeIdx >= 0 ? argv[decodeIdx + 1] : null;

/* ─────────────── Checks ─────────────── */
let hasError = false;

console.log('\n🔎 Vérification de la configuration JaaS\n');

if (!JAAS_APP_ID) {
  err('JAAS_APP_ID manquant (ex: vpaas-magic-cookie-XXXXXXXXXXXX).');
  hasError = true;
} else if (!/^vpaas-magic-cookie-[a-z0-9-]+$/i.test(JAAS_APP_ID)) {
  warn(`JAAS_APP_ID a un format inhabituel: "${JAAS_APP_ID}".`);
} else {
  ok(`JAAS_APP_ID = ${JAAS_APP_ID}`);
}

if (!JAAS_KID) {
  err('JAAS_KID manquant (format attendu: "<APP_ID>/kid/<uuid>")');
  hasError = true;
} else if (!JAAS_KID.includes('/kid/')) {
  err(`JAAS_KID invalide: "${JAAS_KID}" (doit contenir "/kid/")`);
  hasError = true;
} else {
  ok(`JAAS_KID = ${JAAS_KID}`);
  if (JAAS_APP_ID && !JAAS_KID.startsWith(JAAS_APP_ID + '/kid/')) {
    err(`Incohérence: JAAS_KID doit commencer par "${JAAS_APP_ID}/kid/".`);
    hasError = true;
  } else if (JAAS_APP_ID) {
    ok('KID ↔ APP_ID : OK');
  }
}

if (!JITSI_DOMAIN) {
  err('JITSI_DOMAIN manquant (ex: <APP_ID>.8x8.vc)');
  hasError = true;
} else {
  ok(`JITSI_DOMAIN = ${JITSI_DOMAIN}`);
  if (!/\.8x8\.vc$/i.test(JITSI_DOMAIN)) {
    warn('JITSI_DOMAIN ne se termine pas par ".8x8.vc" — vérifie la valeur fournie dans 8x8/JaaS.');
  }
  if (JAAS_APP_ID) {
    const expected = `${JAAS_APP_ID}.8x8.vc`;
    if (JITSI_DOMAIN.toLowerCase() !== expected.toLowerCase()) {
      warn(`Domaine attendu d’après APP_ID: ${expected} (reçu: ${JITSI_DOMAIN}) — certains tenants utilisent un domaine régionalisé, mais vérifie dans la console JaaS.`);
    } else {
      ok('Domaine cohérent avec APP_ID.');
    }
  }
}

if (!JAAS_PRIVATE_KEY) {
  err('JAAS_PRIVATE_KEY manquante.');
  hasError = true;
} else {
  const pem = cleanPem(JAAS_PRIVATE_KEY);
  const sig = detectKey(pem);
  if (!sig) {
    err('JAAS_PRIVATE_KEY invalide: en-têtes PEM introuvables.');
    hasError = true;
  } else {
    ok(`Clé détectée: ${sig.kind.toUpperCase()} (${sig.alg})`);
  }
}

if (hasError) {
  console.log('\n🚫 Corrige d’abord les erreurs ci-dessus, puis relance le script.\n');
  process.exit(1);
}

/* ─────────────── Import de la clé ─────────────── */
(async () => {
  try {
    const pem = cleanPem(JAAS_PRIVATE_KEY);
    const sig = detectKey(pem);

    let key;
    if (sig.kind === 'pkcs1')       key = await importPKCS1(pem, sig.alg);
    else if (sig.kind === 'pkcs8')  key = await importPKCS8(pem, sig.alg);
    else if (sig.kind === 'ec') {
      // JaaS fournit généralement RSA; EC est rarement configuré
      err('Clé EC détectée — JaaS attend typiquement RSA/RS256. Préfère une clé RSA PKCS#8.');
      // on tente quand même l’import en PKCS8 ES256 :
      try { key = await importPKCS8(pem, 'ES256'); }
      catch {
        err('Import EC échoué. Regénère une clé RSA dans la console JaaS.');
        process.exit(1);
      }
    }

    ok('Clé privée importée avec succès.');

    /* ─────────────── Génération d’un JWT de test ─────────────── */
    const now = Math.floor(Date.now() / 1000);
    const exp = now + Number(JAAS_EXPIRES_IN_S || 5 * 60); // 5 min par défaut

    const payload = {
      aud: 'jitsi',
      iss: JAAS_APP_ID,       // IMPORTANT: pour JaaS c’est l’APP_ID
      sub: JITSI_DOMAIN,      // IMPORTANT: domaine <APP_ID>.8x8.vc
      room: '*',              // test “toutes salles”
      nbf: now - 10,
      exp,
      context: {
        user: {
          id: 'check-jaas',
          name: 'Config Checker',
          email: '',
          moderator: 'true'
        },
        features: {
          livestreaming: 'true',
          recording: 'true',
          transcription: 'true',
          'outbound-call': 'true'
        }
      }
    };

    const jwt = await new SignJWT(payload)
      .setProtectedHeader({ alg: 'RS256', kid: JAAS_KID, typ: 'JWT' })
      .sign(key);

    ok('JWT de test signé localement.');
    info('Header/Payload (décodés) :');
    const [h64, p64] = jwt.split('.'); // on n’affiche pas la signature
    try {
      const hdr = JSON.parse(Buffer.from(h64, 'base64url').toString('utf8'));
      const pay = JSON.parse(Buffer.from(p64, 'base64url').toString('utf8'));
      console.log('   header:', hdr);
      console.log('   payload:', pay);
    } catch {
      // ignore
    }

    console.log('\n🧪 Exemple d’URL (remplace <room> par une salle) :');
    console.log(`   https://${JITSI_DOMAIN}/<room>?jwt=${jwt.slice(0, 24)}...[tronc]`);

    /* ─────────────── Décodage optionnel d’un JWT fourni ─────────────── */
    if (JWT_TO_DECODE) {
      console.log('\n🔍 Décodage du JWT fourni via --decode …');
      let decoded;
      try {
        decoded = decodeJwt(JWT_TO_DECODE);
      } catch (e) {
        err(`JWT illisible: ${e.message}`);
        process.exit(1);
      }
      const [h, p] = JWT_TO_DECODE.split('.');
      let hdr = {};
      try { hdr = JSON.parse(Buffer.from(h, 'base64url').toString('utf8')); } catch {}

      console.log('   header:', hdr);
      console.log('   payload:', decoded);

      // Comparaisons utiles
      if (hdr.kid !== JAAS_KID) {
        err(`kid ≠ JAAS_KID : ${hdr.kid} vs ${JAAS_KID}`);
      } else {
        ok('kid correspond à JAAS_KID');
      }

      if (decoded.iss !== JAAS_APP_ID) {
        err(`iss ≠ JAAS_APP_ID : ${decoded.iss} vs ${JAAS_APP_ID}`);
      } else {
        ok('iss correspond à JAAS_APP_ID');
      }

      if (decoded.aud !== 'jitsi') {
        err(`aud attendu "jitsi" mais reçu: ${decoded.aud}`);
      } else {
        ok('aud = "jitsi"');
      }

      if (decoded.sub !== JITSI_DOMAIN) {
        err(`sub ≠ JITSI_DOMAIN : ${decoded.sub} vs ${JITSI_DOMAIN}`);
      } else {
        ok('sub correspond à JITSI_DOMAIN');
      }

      const nowS = Math.floor(Date.now() / 1000);
      if (decoded.exp && decoded.exp <= nowS) {
        err(`JWT expiré (exp=${decoded.exp}, now=${nowS})`);
      } else {
        ok('exp ok (non expiré)');
      }
      if (decoded.nbf && decoded.nbf > nowS) {
        err(`nbf dans le futur (nbf=${decoded.nbf}, now=${nowS})`);
      } else {
        ok('nbf ok');
      }
    }

    console.log('\n🎉 Tout semble correct côté format/clé.');
    console.log('   Si l’UI Jitsi affiche "could not obtain public key" ou "not allowed":');
    console.log('   • Vérifie que JAAS_KID existe bien dans la console JaaS (Keys) et qu’il est actif.');
    console.log('   • Assure-toi que le domaine utilisé correspond au tenant (JITSI_DOMAIN).');
    console.log('   • Regénère la clé RSA (PKCS#8) si doute, et mets à jour JAAS_PRIVATE_KEY/JAAS_KID.\n');

  } catch (e) {
    err(`Échec d’import/Signature: ${e.message}`);
    process.exit(1);
  }
})();

// test-consultation-flow.js
require('dotenv').config();

async function testConsultationFlow() {
  console.log('🧪 Test du flux consultation...\n');
  
  try {
    const { signJaasJwt, getJaasConfig } = require('./src/config/jaas');
    
    console.log('📋 Configuration JAAS:');
    const config = getJaasConfig();
    console.log('   APP_ID:', config.APP_ID);
    console.log('   KID:', config.KID);
    console.log('   DOMAIN:', config.DOMAIN);
    
    // Test token praticien
    console.log('\n🔧 Test token praticien:');
    const tokenPraticien = await signJaasJwt({
      room: 'AK-123',
      user: {
        id: 'praticien-1',
        name: 'Dr. Test Praticien',
        email: 'praticien@test.com'
      },
      moderator: true
    });
    console.log('✅ Token praticien généré');
    
    // Test token patient  
    console.log('\n🔧 Test token patient:');
    const tokenPatient = await signJaasJwt({
      room: 'AK-123',
      user: {
        id: 'patient-1', 
        name: 'Patient Test',
        email: 'patient@test.com'
      },
      moderator: false
    });
    console.log('✅ Token patient généré');
    
    console.log('\n🎉 Tous les tests passent!');
    
  } catch (error) {
    console.log('❌ Erreur:', error.message);
  }
}

testConsultationFlow();
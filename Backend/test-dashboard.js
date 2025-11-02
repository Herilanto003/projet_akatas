// Script de test pour les endpoints de dashboard
const axios = require('axios');

const API_BASE_URL = 'http://localhost:3001/api';

// Fonction pour tester un endpoint
async function testEndpoint(endpoint, token = null) {
  try {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const response = await axios.get(`${API_BASE_URL}${endpoint}`, { headers });
    console.log(`✅ ${endpoint}: ${response.status} - ${response.data.success ? 'Success' : 'Failed'}`);
    if (response.data.data) {
      console.log(`   Données reçues: ${Object.keys(response.data.data).length} sections`);
    }
  } catch (error) {
    console.log(`❌ ${endpoint}: ${error.response?.status || 'Error'} - ${error.message}`);
  }
}

// Test des endpoints
async function runTests() {
  console.log('🧪 Test des endpoints de dashboard...\n');
  
  // Test sans authentification (devrait échouer)
  console.log('📋 Test sans authentification:');
  await testEndpoint('/dashboard/admin');
  await testEndpoint('/dashboard/patient');
  await testEndpoint('/dashboard/practicien');
  
  console.log('\n📋 Test avec token invalide:');
  await testEndpoint('/dashboard/admin', 'invalid-token');
  
  console.log('\n✅ Tests terminés!');
  console.log('\n💡 Pour tester avec un vrai token:');
  console.log('1. Connectez-vous via l\'interface');
  console.log('2. Récupérez le token depuis localStorage');
  console.log('3. Modifiez ce script avec le token');
}

// Exécuter les tests
runTests().catch(console.error);

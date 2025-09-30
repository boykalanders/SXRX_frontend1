import React, { useState } from 'react';
import { shopifyAuthService } from '../services/shopifyAuth';
import { patientService } from '../services/patientService';
import { SHOPIFY_CONFIG } from '../config/shopify';

const ShopifyTest: React.FC = () => {
  const [testResults, setTestResults] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const addResult = (message: string) => {
    setTestResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const testShopifyConnection = async () => {
    setIsLoading(true);
    setTestResults([]);
    
    try {
      // Test 1: Check configuration
      addResult('🔧 Testing Shopify configuration...');
      addResult(`Store Domain: ${SHOPIFY_CONFIG.storeDomain}`);
      addResult(`API Version: ${SHOPIFY_CONFIG.apiVersion}`);
      addResult(`Access Token: ${SHOPIFY_CONFIG.storefrontAccessToken ? 'Set' : 'Not Set'}`);
      
      if (SHOPIFY_CONFIG.storeDomain === 'your-store.myshopify.com') {
        addResult('❌ Store domain not configured properly');
        return;
      }
      
      if (SHOPIFY_CONFIG.storefrontAccessToken === 'your-storefront-access-token') {
        addResult('❌ Storefront access token not configured properly');
        return;
      }

      // Test 2: Test basic API connection
      addResult('🌐 Testing basic API connection...');
      try {
        const response = await fetch(`https://${SHOPIFY_CONFIG.storeDomain}/api/${SHOPIFY_CONFIG.apiVersion}/graphql.json`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Shopify-Storefront-Access-Token': SHOPIFY_CONFIG.storefrontAccessToken,
          },
          body: JSON.stringify({
            query: '{ shop { name } }'
          })
        });

        if (response.ok) {
          const data = await response.json();
          if (data.data && data.data.shop) {
            addResult(`✅ Connected to store: ${data.data.shop.name}`);
          } else {
            addResult('❌ API response format unexpected');
            addResult(`Response: ${JSON.stringify(data)}`);
          }
        } else {
          addResult(`❌ API request failed: ${response.status} ${response.statusText}`);
        }
      } catch (error) {
        addResult(`❌ Network error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }

      // Test 3: Test customer creation
      addResult('👤 Testing customer creation...');
      const testEmail = `test-${Date.now()}@example.com`;
      const testPassword = 'TestPassword123!';
      
      try {
        const customer = await shopifyAuthService.register({
          email: testEmail,
          password: testPassword,
          firstName: 'Test',
          lastName: 'User',
          phone: '+1234567890',
          acceptsMarketing: false
        });
        
        addResult(`✅ Test customer created: ${customer.email}`);
        
        // Test 4: Test customer login
        addResult('🔐 Testing customer login...');
        try {
          const loginResult = await shopifyAuthService.login({
            email: testEmail,
            password: testPassword
          });
          
          addResult(`✅ Login successful! Access token received`);
          addResult(`✅ Customer data retrieved: ${loginResult.customer.firstName} ${loginResult.customer.lastName}`);
          
          // Test 5: Test patient creation
          if (loginResult.patient) {
            addResult(`✅ Patient record created/found: ${loginResult.patient.id}`);
            addResult(`✅ Patient email: ${loginResult.patient.email}`);
          } else {
            addResult(`⚠️ No patient record found or created`);
          }
          
        } catch (loginError) {
          addResult(`❌ Login failed: ${loginError instanceof Error ? loginError.message : 'Unknown error'}`);
        }
        
      } catch (registerError) {
        addResult(`❌ Customer creation failed: ${registerError instanceof Error ? registerError.message : 'Unknown error'}`);
      }

      // Test 6: Test patient service directly
      addResult('🏥 Testing patient service directly...');
      try {
        const testPatientData = {
          shopifyCustomerId: 'test-customer-id',
          email: 'test-patient@example.com',
          firstName: 'Test',
          lastName: 'Patient',
          phone: '+1234567890'
        };
        
        const patientResult = await patientService.createPatient(testPatientData);
        
        if (patientResult.success) {
          addResult(`✅ Patient service test successful: ${patientResult.patient?.id}`);
        } else {
          addResult(`⚠️ Patient service test failed: ${patientResult.error}`);
        }
      } catch (patientError) {
        addResult(`❌ Patient service test error: ${patientError instanceof Error ? patientError.message : 'Unknown error'}`);
      }

    } catch (error) {
      addResult(`❌ Test failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto bg-white shadow-lg rounded-lg">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">Shopify API Test</h2>
      
      <div className="mb-4">
        <button
          onClick={testShopifyConnection}
          disabled={isLoading}
          className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline disabled:opacity-50"
        >
          {isLoading ? 'Testing...' : 'Run Shopify Tests'}
        </button>
      </div>

      <div className="bg-gray-100 p-4 rounded-lg">
        <h3 className="text-lg font-semibold mb-2">Test Results:</h3>
        <div className="space-y-1 max-h-96 overflow-y-auto">
          {testResults.length === 0 ? (
            <p className="text-gray-500">Click "Run Shopify Tests" to start testing...</p>
          ) : (
            testResults.map((result, index) => (
              <div key={index} className="text-sm font-mono">
                {result}
              </div>
            ))
          )}
        </div>
      </div>

      <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <h3 className="text-lg font-semibold text-yellow-800 mb-2">Configuration Check:</h3>
        <ul className="text-sm text-yellow-700 space-y-1">
          <li>• Store Domain: {SHOPIFY_CONFIG.storeDomain}</li>
          <li>• Access Token: {SHOPIFY_CONFIG.storefrontAccessToken ? 'Configured' : 'Not Configured'}</li>
          <li>• API Version: {SHOPIFY_CONFIG.apiVersion}</li>
        </ul>
        <p className="text-xs text-yellow-600 mt-2">
          Make sure to set VITE_SHOPIFY_STORE_DOMAIN and VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN in your .env file
        </p>
      </div>
    </div>
  );
};

export default ShopifyTest;

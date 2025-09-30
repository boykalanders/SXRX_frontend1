// Backend Proxy Example for Tebra SOAP API
// This is an example of how you would create a backend proxy to handle SOAP calls
// since browsers cannot directly make SOAP calls to external services

const express = require('express');
const soap = require('soap');
const axios = require('axios');
const cors = require('cors');
const fetch = require('node-fetch');

const app = express();
app.use(cors());
app.use(express.json());

// Tebra SOAP configuration
const TEBRA_CONFIG = {
  wsdlUrl: process.env.TEBRA_SOAP_WSDL || 'https://webservice.kareo.com/services/soap/2.1/KareoServices.svc?wsdl',
  soapEndpoint: process.env.TEBRA_SOAP_ENDPOINT || 'https://webservice.kareo.com/services/soap/2.1/KareoServices.svc',
  customerKey: process.env.TEBRA_CUSTOMER_KEY,
  password: process.env.TEBRA_PASSWORD,
  user: process.env.TEBRA_USER,
  practiceName: process.env.TEBRA_PRACTICE_NAME || 'SXRX Healthcare',
  namespace: process.env.TEBRA_SOAP_NAMESPACE || 'http://www.kareo.com/api/schemas/',
  useRawSOAP: process.env.TEBRA_USE_RAW_SOAP === 'true'
};

// Shopify Storefront API configuration
const SHOPIFY_CONFIG = {
  storeDomain: process.env.SHOPIFY_STORE_DOMAIN || 'your-store.myshopify.com',
  storefrontAccessToken: process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN || 'your-storefront-access-token',
  apiVersion: '2025-07'
};

// Shopify GraphQL queries
const SHOPIFY_QUERIES = {
  CUSTOMER_ACCESS_TOKEN_CREATE: `
    mutation customerAccessTokenCreate($input: CustomerAccessTokenCreateInput!) {
      customerAccessTokenCreate(input: $input) {
        customerAccessToken {
          accessToken
          expiresAt
        }
        customerUserErrors {
          field
          message
        }
      }
    }
  `,
  CUSTOMER_CREATE: `
    mutation customerCreate($input: CustomerCreateInput!) {
      customerCreate(input: $input) {
        customer {
          id
          email
          firstName
          lastName
          phone
          acceptsMarketing
          createdAt
          updatedAt
        }
        customerUserErrors {
          field
          message
        }
      }
    }
  `,
  CUSTOMER_QUERY: `
    query customer($customerAccessToken: String!) {
      customer(customerAccessToken: $customerAccessToken) {
        id
        email
        firstName
        lastName
        phone
        acceptsMarketing
        createdAt
        updatedAt
        tags
        defaultAddress {
          id
          firstName
          lastName
          company
          address1
          address2
          city
          province
          country
          zip
          phone
        }
        addresses(first: 10) {
          edges {
            node {
              id
              firstName
              lastName
              company
              address1
              address2
              city
              province
              country
              zip
              phone
            }
          }
        }
      }
    }
  `,
  CUSTOMER_ACCESS_TOKEN_DELETE: `
    mutation customerAccessTokenDelete($customerAccessToken: String!) {
      customerAccessTokenDelete(customerAccessToken: $customerAccessToken) {
        deletedAccessToken
        deletedCustomerAccessTokenId
        userErrors {
          field
          message
        }
      }
    }
  `
};

// Initialize SOAP client
let tebraClient = null;

const initializeTebraClient = async () => {
  try {
    console.log('🔗 Initializing Tebra SOAP client...');
    tebraClient = await soap.createClientAsync(TEBRA_CONFIG.wsdlUrl);
    console.log('✅ Tebra SOAP client initialized successfully');
    return true;
  } catch (error) {
    console.error('❌ Failed to initialize Tebra SOAP client:', error.message);
    return false;
  }
};

// Helper function for Shopify API requests
const makeShopifyRequest = async (query, variables = {}) => {
  try {
    const response = await fetch(`https://${SHOPIFY_CONFIG.storeDomain}/api/${SHOPIFY_CONFIG.apiVersion}/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': SHOPIFY_CONFIG.storefrontAccessToken,
      },
      body: JSON.stringify({
        query,
        variables,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.errors) {
      throw new Error(data.errors[0].message);
    }

    return data.data;
  } catch (error) {
    console.error('Shopify API request failed:', error);
    throw error;
  }
};

// Test connection endpoint
app.get('/api/tebra-patient/test/connection', async (req, res) => {
  try {
    
    if (!tebraClient) {
      const initialized = await initializeTebraClient();
      if (!initialized) {
        return res.json({
          success: false,
          error: 'Failed to initialize SOAP client'
        });
      }
    }

    // Test connection by calling a simple method
    const testResult = await tebraClient.testConnectionAsync();
    
    res.json({
      success: true,
      mode: 'soap',
      client: !!tebraClient
    });
  } catch (error) {
    console.error('❌ Connection test failed:', error.message);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// Create patient endpoint
app.post('/api/tebra-patient/create', async (req, res) => {
  try {
    const { config, patientData } = req.body;
    
    if (!tebraClient) {
      return res.status(500).json({
        success: false,
        error: 'Tebra client not initialized'
      });
    }

    // Build the request structure for CreatePatient
    const args = {
      request: {
        RequestHeader: {
          CustomerKey: TEBRA_CONFIG.customerKey,
          Password: TEBRA_CONFIG.password,
          User: TEBRA_CONFIG.user
        },
        Patient: {
          FirstName: patientData.firstName,
          LastName: patientData.lastName,
          EmailAddress: patientData.email,
          HomePhone: patientData.phone,
          MobilePhone: patientData.mobilePhone,
          DateofBirth: patientData.dateOfBirth,
          Gender: patientData.gender,
          AddressLine1: patientData.address?.street,
          City: patientData.address?.city,
          State: patientData.address?.state,
          ZipCode: patientData.address?.zipCode,
          Country: patientData.address?.country || 'US',
          PatientExternalID: patientData.email,
          Practice: {
            PracticeName: TEBRA_CONFIG.practiceName
          }
        }
      }
    };

    // Remove undefined/null values
    const cleanArgs = JSON.parse(JSON.stringify(args, (key, value) => 
      value === null || value === undefined ? undefined : value
    ));

    console.log('📤 Creating patient in Tebra:', patientData.firstName, patientData.lastName);
    const [result] = await tebraClient.CreatePatientAsync(cleanArgs);
    
    if (result && result.CreatePatientResult && result.CreatePatientResult.PatientID) {
      res.json({
        success: true,
        patientId: result.CreatePatientResult.PatientID
      });
    } else {
      res.json({
        success: false,
        error: 'Failed to create patient - no ID returned'
      });
    }
  } catch (error) {
    console.error('❌ Error creating patient:', error.message);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// Search patients endpoint
app.post('/api/tebra-patient/search', async (req, res) => {
  try {
    const { config, searchOptions } = req.body;
    
    if (!tebraClient) {
      return res.status(500).json({
        success: false,
        error: 'Tebra client not initialized'
      });
    }

    // Build the request structure for GetPatients
    const args = {
      request: {
        RequestHeader: {
          CustomerKey: TEBRA_CONFIG.customerKey,
          Password: TEBRA_CONFIG.password,
          User: TEBRA_CONFIG.user
        },
        Fields: {
          ID: 1,
          FirstName: 1,
          LastName: 1,
          PatientFullName: 1,
          EmailAddress: 1,
          HomePhone: 1,
          MobilePhone: 1,
          DOB: 1,
          Gender: 1,
          AddressLine1: 1,
          City: 1,
          State: 1,
          ZipCode: 1,
          Country: 1,
          PatientExternalID: 1
        },
        Filter: {
          PatientExternalID: searchOptions.email,
          FirstName: searchOptions.firstName,
          LastName: searchOptions.lastName,
          EmailAddress: searchOptions.email
        }
      }
    };

    // Remove undefined/null values
    const cleanArgs = JSON.parse(JSON.stringify(args, (key, value) => 
      value === null || value === undefined ? undefined : value
    ));

    console.log('🔍 Searching patients in Tebra:', searchOptions);
    const [result] = await tebraClient.GetPatientsAsync(cleanArgs);
    
    if (result && result.GetPatientsResult && result.GetPatientsResult.Patients) {
      const patients = Array.isArray(result.GetPatientsResult.Patients) 
        ? result.GetPatientsResult.Patients 
        : [result.GetPatientsResult.Patients];
        
      res.json({
        success: true,
        patients: patients,
        totalCount: patients.length
      });
    } else {
      res.json({
        success: true,
        patients: [],
        totalCount: 0
      });
    }
  } catch (error) {
    console.error('❌ Error searching patients:', error.message);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// Get availability endpoint
app.post('/api/tebra-appointment/get-availability', async (req, res) => {
  try {
    const { config, availabilityOptions } = req.body;
    
    if (!tebraClient) {
      return res.status(500).json({
        success: false,
        error: 'Tebra client not initialized'
      });
    }

    // Build the request structure for GetAvailability
    const args = {
      request: {
        RequestHeader: {
          CustomerKey: TEBRA_CONFIG.customerKey,
          Password: TEBRA_CONFIG.password,
          User: TEBRA_CONFIG.user
        },
        Fields: {
          ID: 1,
          StartTime: 1,
          EndTime: 1,
          Duration: 1,
          IsAvailable: 1,
          ProviderID: 1,
          ProviderName: 1,
          ServiceLocationID: 1,
          ServiceLocationName: 1
        },
        Filter: {
          StartDate: availabilityOptions.startDate,
          EndDate: availabilityOptions.endDate,
          ProviderID: availabilityOptions.providerId,
          ServiceLocationID: availabilityOptions.serviceLocationId,
          IsAvailable: availabilityOptions.isAvailable
        }
      }
    };

    // Remove undefined/null values
    const cleanArgs = JSON.parse(JSON.stringify(args, (key, value) => 
      value === null || value === undefined ? undefined : value
    ));

    console.log('📅 Getting availability from Tebra:', availabilityOptions);
    const [result] = await tebraClient.GetAvailabilityAsync(cleanArgs);
    
    if (result && result.GetAvailabilityResult && result.GetAvailabilityResult.Availability) {
      const availability = Array.isArray(result.GetAvailabilityResult.Availability) 
        ? result.GetAvailabilityResult.Availability 
        : [result.GetAvailabilityResult.Availability];
        
      res.json({
        success: true,
        availability: availability,
        totalCount: availability.length
      });
    } else {
      res.json({
        success: true,
        availability: [],
        totalCount: 0
      });
    }
  } catch (error) {
    console.error('❌ Error getting availability:', error.message);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// Create appointment endpoint
app.post('/api/tebra-appointment/create', async (req, res) => {
  try {
    const { config, appointmentData } = req.body;
    
    if (!tebraClient) {
      return res.status(500).json({
        success: false,
        error: 'Tebra client not initialized'
      });
    }

    // Build the request structure for CreateAppointment
    const args = {
      request: {
        RequestHeader: {
          CustomerKey: TEBRA_CONFIG.customerKey,
          Password: TEBRA_CONFIG.password,
          User: TEBRA_CONFIG.user
        },
        Appointment: {
          PatientId: appointmentData.patientId,
          StartTime: appointmentData.startTime,
          EndTime: appointmentData.endTime,
          ProviderId: appointmentData.providerId,
          ServiceLocationId: appointmentData.serviceLocationId,
          AppointmentType: appointmentData.appointmentType,
          AppointmentReason: appointmentData.appointmentReason,
          Notes: appointmentData.notes,
          AppointmentStatus: appointmentData.status || 'Scheduled',
          ConfirmationStatus: appointmentData.confirmationStatus || 'Pending'
        }
      }
    };

    // Remove undefined/null values
    const cleanArgs = JSON.parse(JSON.stringify(args, (key, value) => 
      value === null || value === undefined ? undefined : value
    ));

    console.log('📅 Creating appointment in Tebra:', appointmentData.patientId);
    const [result] = await tebraClient.CreateAppointmentAsync(cleanArgs);
    
    if (result && result.CreateAppointmentResult && result.CreateAppointmentResult.AppointmentID) {
      res.json({
        success: true,
        appointmentId: result.CreateAppointmentResult.AppointmentID
      });
    } else {
      res.json({
        success: false,
        error: 'Failed to create appointment - no ID returned'
      });
    }
  } catch (error) {
    console.error('❌ Error creating appointment:', error.message);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// Get providers endpoint
app.post('/api/tebra-provider/get', async (req, res) => {
  try {
    const { config } = req.body;
    
    if (!tebraClient) {
      return res.status(500).json({
        success: false,
        error: 'Tebra client not initialized'
      });
    }

    // Build the request structure for GetProviders
    const args = {
      request: {
        RequestHeader: {
          CustomerKey: TEBRA_CONFIG.customerKey,
          Password: TEBRA_CONFIG.password,
          User: TEBRA_CONFIG.user
        },
        Fields: {
          ID: 1,
          FirstName: 1,
          LastName: 1,
          FullName: 1,
          Active: 1,
          Specialty: 1,
          NPI: 1
        },
        Filter: {
          Active: 1
        }
      }
    };

    console.log('👨‍⚕️ Getting providers from Tebra');
    const [result] = await tebraClient.GetProvidersAsync(args);
    
    if (result && result.GetProvidersResult && result.GetProvidersResult.Providers) {
      const providers = Array.isArray(result.GetProvidersResult.Providers) 
        ? result.GetProvidersResult.Providers 
        : [result.GetProvidersResult.Providers];
        
      res.json({
        success: true,
        providers: providers,
        totalCount: providers.length
      });
    } else {
      res.json({
        success: true,
        providers: [],
        totalCount: 0
      });
    }
  } catch (error) {
    console.error('❌ Error getting providers:', error.message);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// Additional Tebra endpoints that frontend expects

// Update patient endpoint
app.put('/api/tebra-patient/update/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;
    const { config, updates } = req.body;
    
    if (!tebraClient) {
      return res.status(500).json({
        success: false,
        error: 'Tebra client not initialized'
      });
    }

    // For now, return success - implement actual update logic later
    res.json({
      success: true,
      message: 'Patient update endpoint - implementation pending'
    });
  } catch (error) {
    console.error('❌ Error updating patient:', error.message);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// Search appointments endpoint
app.post('/api/tebra-appointment/search', async (req, res) => {
  try {
    const { config, searchOptions } = req.body;
    
    if (!tebraClient) {
      return res.status(500).json({
        success: false,
        error: 'Tebra client not initialized'
      });
    }

    // For now, return empty results - implement actual search logic later
    res.json({
      success: true,
      appointments: [],
      totalCount: 0
    });
  } catch (error) {
    console.error('❌ Error searching appointments:', error.message);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// Update appointment endpoint
app.put('/api/tebra-appointment/update/:appointmentId', async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { config, updates } = req.body;
    
    if (!tebraClient) {
      return res.status(500).json({
        success: false,
        error: 'Tebra client not initialized'
      });
    }

    // For now, return success - implement actual update logic later
    res.json({
      success: true,
      message: 'Appointment update endpoint - implementation pending'
    });
  } catch (error) {
    console.error('❌ Error updating appointment:', error.message);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// Delete appointment endpoint
app.delete('/api/tebra-appointment/delete/:appointmentId', async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { config } = req.body;
    
    if (!tebraClient) {
      return res.status(500).json({
        success: false,
        error: 'Tebra client not initialized'
      });
    }

    // For now, return success - implement actual delete logic later
    res.json({
      success: true,
      message: 'Appointment delete endpoint - implementation pending'
    });
  } catch (error) {
    console.error('❌ Error deleting appointment:', error.message);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// Get appointment reasons endpoint
app.post('/api/tebra-appointment-reason/get', async (req, res) => {
  try {
    const { config } = req.body;
    
    if (!tebraClient) {
      return res.status(500).json({
        success: false,
        error: 'Tebra client not initialized'
      });
    }

    // For now, return empty results - implement actual logic later
    res.json({
      success: true,
      appointmentReasons: [],
      totalCount: 0
    });
  } catch (error) {
    console.error('❌ Error getting appointment reasons:', error.message);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// Create document endpoint
app.post('/api/tebra-document/create', async (req, res) => {
  try {
    const { config, documentData } = req.body;
    
    if (!tebraClient) {
      return res.status(500).json({
        success: false,
        error: 'Tebra client not initialized'
      });
    }

    // For now, return success - implement actual create logic later
    res.json({
      success: true,
      documentId: 'temp-doc-id',
      message: 'Document create endpoint - implementation pending'
    });
  } catch (error) {
    console.error('❌ Error creating document:', error.message);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// Delete document endpoint
app.delete('/api/tebra/documents/:documentId', async (req, res) => {
  try {
    const { documentId } = req.params;
    const { config } = req.body;
    
    if (!tebraClient) {
      return res.status(500).json({
        success: false,
        error: 'Tebra client not initialized'
      });
    }

    // For now, return success - implement actual delete logic later
    res.json({
      success: true,
      message: 'Document delete endpoint - implementation pending'
    });
  } catch (error) {
    console.error('❌ Error deleting document:', error.message);
    res.json({
      success: false,
      error: error.message
    });
  }
});

// ===== SHOPIFY STOREFRONT API ENDPOINTS =====

// Customer login endpoint
app.post('/api/shopify-storefront/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required'
      });
    }

    const variables = {
      input: {
        email,
        password,
      },
    };

    const data = await makeShopifyRequest(SHOPIFY_QUERIES.CUSTOMER_ACCESS_TOKEN_CREATE, variables);
    
    if (data.customerAccessTokenCreate.customerUserErrors.length > 0) {
      const error = data.customerAccessTokenCreate.customerUserErrors[0];
      
      // Provide more specific error messages
      if (error.message === "Unidentified customer") {
        return res.status(401).json({
          success: false,
          error: "No account found with this email address. Please register first or check your email."
        });
      } else if (error.message.includes("password") || error.message.includes("Password")) {
        return res.status(401).json({
          success: false,
          error: "Incorrect password. Please try again."
        });
      } else if (error.message.includes("email") || error.message.includes("Email")) {
        return res.status(400).json({
          success: false,
          error: "Invalid email address format."
        });
      } else {
        return res.status(400).json({
          success: false,
          error: error.message
        });
      }
    }

    const accessToken = data.customerAccessTokenCreate.customerAccessToken.accessToken;
    const expiresAt = data.customerAccessTokenCreate.customerAccessToken.expiresAt;

    // Get customer data
    const customerData = await makeShopifyRequest(SHOPIFY_QUERIES.CUSTOMER_QUERY, {
      customerAccessToken: accessToken
    });
    
    if (!customerData.customer) {
      return res.status(401).json({
        success: false,
        error: 'Customer not found or access token expired'
      });
    }

    // Transform addresses from edges format
    const addresses = customerData.customer.addresses.edges.map(edge => edge.node);
    const customer = {
      ...customerData.customer,
      addresses,
    };

    res.json({
      success: true,
      accessToken,
      expiresAt,
      customer
    });
  } catch (error) {
    console.error('❌ Error in customer login:', error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Customer registration endpoint
app.post('/api/shopify-storefront/register', async (req, res) => {
  try {
    const { email, password, firstName, lastName, phone, acceptsMarketing } = req.body;
    
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({
        success: false,
        error: 'Email, password, first name, and last name are required'
      });
    }

    const variables = {
      input: {
        email,
        password,
        firstName,
        lastName,
        phone,
        acceptsMarketing: acceptsMarketing || false,
      },
    };

    const data = await makeShopifyRequest(SHOPIFY_QUERIES.CUSTOMER_CREATE, variables);
    
    if (data.customerCreate.customerUserErrors.length > 0) {
      const error = data.customerCreate.customerUserErrors[0];
      
      // Provide more specific error messages for common registration issues
      if (error.message.includes("Email has already been taken") || error.message.includes("already exists")) {
        return res.status(409).json({
          success: false,
          error: "An account with this email address already exists. Please try logging in instead."
        });
      } else if (error.message.includes("Password") && error.message.includes("too short")) {
        return res.status(400).json({
          success: false,
          error: "Password must be at least 5 characters long."
        });
      } else if (error.message.includes("Email") && error.message.includes("invalid")) {
        return res.status(400).json({
          success: false,
          error: "Please enter a valid email address."
        });
      } else if (error.field === "email") {
        return res.status(400).json({
          success: false,
          error: "Invalid email address format."
        });
      } else if (error.field === "password") {
        return res.status(400).json({
          success: false,
          error: "Password does not meet requirements."
        });
      } else {
        return res.status(400).json({
          success: false,
          error: error.message || "Registration failed. Please try again."
        });
      }
    }

    if (!data.customerCreate.customer) {
      return res.status(500).json({
        success: false,
        error: "Registration failed. Please try again."
      });
    }

    res.json({
      success: true,
      customer: data.customerCreate.customer
    });
  } catch (error) {
    console.error('❌ Error in customer registration:', error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Customer logout endpoint
app.post('/api/shopify-storefront/logout', async (req, res) => {
  try {
    const { accessToken } = req.body;
    
    if (!accessToken) {
      return res.status(400).json({
        success: false,
        error: 'Access token is required'
      });
    }

    const variables = {
      customerAccessToken: accessToken,
    };

    await makeShopifyRequest(SHOPIFY_QUERIES.CUSTOMER_ACCESS_TOKEN_DELETE, variables);
    
    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    console.error('❌ Error in customer logout:', error.message);
    // Even if logout fails on Shopify side, we consider it successful
    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  }
});

// Get current customer details endpoint
app.get('/api/shopify-storefront/me', async (req, res) => {
  try {
    const accessToken = req.headers.authorization?.replace('Bearer ', '') || req.query.accessToken;
    
    if (!accessToken) {
      return res.status(401).json({
        success: false,
        error: 'Access token is required'
      });
    }

    const data = await makeShopifyRequest(SHOPIFY_QUERIES.CUSTOMER_QUERY, {
      customerAccessToken: accessToken
    });
    
    if (!data.customer) {
      return res.status(401).json({
        success: false,
        error: 'Customer not found or access token expired'
      });
    }

    // Transform addresses from edges format
    const addresses = data.customer.addresses.edges.map(edge => edge.node);
    const customer = {
      ...data.customer,
      addresses,
    };

    res.json({
      success: true,
      customer
    });
  } catch (error) {
    console.error('❌ Error getting customer details:', error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Initialize Tebra client on startup
initializeTebraClient().then(success => {
  if (success) {
    console.log('✅ Tebra service ready');
  } else {
    console.log('⚠️ Tebra service not available - app will continue with limited functionality');
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🚀 Backend proxy server running on port ${PORT}`);
  console.log(`📡 Tebra SOAP endpoint: ${TEBRA_CONFIG.soapEndpoint}`);
  console.log(`🏥 Practice: ${TEBRA_CONFIG.practiceName}`);
});

module.exports = app;

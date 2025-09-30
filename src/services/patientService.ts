import Cookies from 'js-cookie';
import type { CreatePatientData, PatientServiceResponse } from '../types/patient';

class PatientService {
  private baseUrl: string;
  private tebraService: any;

  constructor() {
    // In a real application, this would be your backend API URL
    this.baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    
    // Initialize Tebra service if available (this would be injected in a real app)
    this.tebraService = null;
  }

  // Set Tebra service instance (to be called from backend integration)
  setTebraService(tebraService: any) {
    this.tebraService = tebraService;
  }

  private async makeRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
    try {
      // Get shopify access token from cookie
      const shopifyAccessToken = Cookies.get('shopify_access_token');
      console.log('🍪 PatientService - Retrieved shopify_access_token:', shopifyAccessToken ? 'Present' : 'Not found');
      
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(shopifyAccessToken && { 'shopify_access_token': shopifyAccessToken }),
          ...options.headers,
        },
        ...options,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Patient API request failed:', error);
      throw error;
    }
  }

  // Create patient using Tebra SOAP API
  private async createPatientViaTebra(patientData: CreatePatientData): Promise<PatientServiceResponse> {
    if (!this.tebraService) {
      throw new Error('Tebra service not available');
    }

    try {
      console.log('Creating patient via Tebra SOAP API:', patientData);
      
      // Map our patient data to Tebra format
      const tebraPatientData = {
        firstName: patientData.firstName,
        lastName: patientData.lastName,
        email: patientData.email,
        phone: patientData.phone,
        mobilePhone: patientData.phone, // Use same phone for mobile if not specified
        dateOfBirth: patientData.dateOfBirth,
        gender: patientData.gender,
        address: patientData.address ? {
          street: patientData.address.street,
          city: patientData.address.city,
          state: patientData.address.state,
          zipCode: patientData.address.zipCode,
          country: patientData.address.country || 'US'
        } : undefined,
        practice: {
          practiceName: import.meta.env.VITE_TEBRA_PRACTICE_NAME || 'SXRX Healthcare'
        }
      };

      const result = await this.tebraService.createPatient(tebraPatientData);
      
      if (result && result.id) {
        console.log('Patient created successfully in Tebra:', result.id);
        
        // Return normalized response
        return {
          success: true,
          patient: {
            id: result.id,
            email: patientData.email,
            firstName: patientData.firstName,
            lastName: patientData.lastName,
            phone: patientData.phone,
            dateOfBirth: patientData.dateOfBirth,
            gender: patientData.gender,
            address: patientData.address,
            emergencyContact: patientData.emergencyContact,
            medicalHistory: [],
            allergies: [],
            medications: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }
        };
      } else {
        throw new Error('Failed to create patient in Tebra - no ID returned');
      }
    } catch (error) {
      console.error('Tebra patient creation failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create patient in Tebra'
      };
    }
  }

  // Check if patient exists in Tebra
  private async checkPatientExistsInTebra(shopifyCustomerEmail: string): Promise<boolean> {
    if (!this.tebraService) {
      console.warn('Tebra service not available, cannot check patient existence');
      return false;
    }

    try {
      // Search for patient by external ID (Shopify customer ID)
      const patients = await this.tebraService.getPatients({
        email: shopifyCustomerEmail
      });

      return patients && patients.patients && patients.patients.length > 0;
    } catch (error) {
      console.error('Error checking patient existence in Tebra:', error);
      return false;
    }
  }

  async createPatient(patientData: CreatePatientData): Promise<PatientServiceResponse> {
    // Try Tebra first if available
    if (this.tebraService) {
      console.log('Using Tebra service for patient creation');
      return await this.createPatientViaTebra(patientData);
    }

    // Fallback to REST API
    try {
      const response = await this.makeRequest('/patients', {
        method: 'POST',
        body: JSON.stringify(patientData),
      });

      return {
        success: true,
        patient: response.patient,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create patient';
      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  async getPatientByShopifyEmail(shopifyCustomerEmail: string): Promise<PatientServiceResponse> {
    // Try Tebra first if available
    if (this.tebraService) {
      try {
        console.log('Searching for patient in Tebra by Shopify email:', shopifyCustomerEmail);
        
        const patients = await this.tebraService.getPatients({
          email: shopifyCustomerEmail
        });

        if (patients && patients.patients && patients.patients.length > 0) {
          const tebraPatient = patients.patients[patients.patients.length - 1];
          
          // Map Tebra patient data to our format
          const patient = {
            id: tebraPatient.ID,
            email: shopifyCustomerEmail,
            firstName: tebraPatient.first_name,
            lastName: tebraPatient.LastName,
            fullName: tebraPatient.PatientFullName,
            phone: tebraPatient.home_phone || tebraPatient.mobile_phone,
            dateOfBirth: tebraPatient.date_of_birth,
            gender: tebraPatient.gender,
            address: tebraPatient.address,
            emergencyContact: tebraPatient.emergency_contact,
            medicalHistory: [],
            allergies: [],
            medications: [],
            createdAt: tebraPatient.created_at || new Date().toISOString(),
            updatedAt: tebraPatient.updated_at || new Date().toISOString()
          };

          return {
            success: true,
            patient: patient
          };
        } else {
          return {
            success: false,
            error: 'Patient not found in Tebra'
          };
        }
      } catch (error) {
        console.error('Error fetching patient from Tebra:', error);
        return {
          success: false,
          error: error instanceof Error ? error.message : 'Failed to fetch patient from Tebra'
        };
      }
    }

    // Fallback to REST API
    try {
      const response = await this.makeRequest(`/patients/shopify/${shopifyCustomerEmail}`);
      
      return {
        success: true,
        patient: response.patient,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch patient';
      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  async checkPatientExists(shopifyCustomerEmail: string): Promise<boolean> {
    // Try Tebra first if available
    if (this.tebraService) {
      return await this.checkPatientExistsInTebra(shopifyCustomerEmail);
    }

    // Fallback to REST API
    try {
      const response = await this.getPatientByShopifyEmail(shopifyCustomerEmail);
      return response.success && !!response.patient;
    } catch (error) {
      console.error('Error checking patient existence:', error);
      return false;
    }
  }

  async createPatientFromShopifyCustomer(shopifyCustomer: any): Promise<PatientServiceResponse> {
    const patientData: CreatePatientData = {
      email: shopifyCustomer.email,
      firstName: shopifyCustomer.firstName,
      lastName: shopifyCustomer.lastName,
      phone: shopifyCustomer.phone,
      address: shopifyCustomer.defaultAddress ? {
        street: shopifyCustomer.defaultAddress.address1,
        city: shopifyCustomer.defaultAddress.city,
        state: shopifyCustomer.defaultAddress.province,
        zipCode: shopifyCustomer.defaultAddress.zip,
        country: shopifyCustomer.defaultAddress.country,
      } : undefined,
    };

    return this.createPatient(patientData);
  }


  // Additional utility methods for Tebra integration
  async testTebraConnection(): Promise<{ success: boolean; error?: string }> {
    if (!this.tebraService) {
      return {
        success: false,
        error: 'Tebra service not available'
      };
    }

    try {
      const result = await this.tebraService.testConnection();
      return {
        success: result.success,
        error: result.error
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  async getTebraConfig(): Promise<any> {
    if (!this.tebraService) {
      return null;
    }

    return this.tebraService.getConfig();
  }

  // Method to update patient in Tebra
  async updatePatientInTebra(patientId: string, updates: any): Promise<PatientServiceResponse> {
    if (!this.tebraService) {
      return {
        success: false,
        error: 'Tebra service not available'
      };
    }

    try {
      const result = await this.tebraService.updatePatient(patientId, updates);
      
      if (result && result.id) {
        return {
          success: true,
          patient: result
        };
      } else {
        return {
          success: false,
          error: 'Failed to update patient in Tebra'
        };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update patient in Tebra'
      };
    }
  }

  // Method to get appointments from Tebra
  async getTebraAppointments(options: any = {}): Promise<any> {
    if (!this.tebraService) {
      throw new Error('Tebra service not available');
    }

    try {
      return await this.tebraService.getAppointments(options);
    } catch (error) {
      console.error('Error fetching appointments from Tebra:', error);
      throw error;
    }
  }

  // Method to create appointment in Tebra
  async createTebraAppointment(appointmentData: any): Promise<any> {
    if (!this.tebraService) {
      throw new Error('Tebra service not available');
    }

    try {
      return await this.tebraService.createAppointment(appointmentData);
    } catch (error) {
      console.error('Error creating appointment in Tebra:', error);
      throw error;
    }
  }
}

export const patientService = new PatientService();

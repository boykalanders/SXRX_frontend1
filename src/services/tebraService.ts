// Tebra SOAP Service Implementation
// This is a frontend-compatible version of the Tebra service

import Cookies from 'js-cookie';

export interface TebraConfig {
  wsdlUrl?: string;
  soapEndpoint?: string;
  customerKey?: string;
  password?: string;
  user?: string;
  practiceName?: string;
  namespace?: string;
  useRawSOAP?: boolean;
}

export interface TebraPatient {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  mobilePhone?: string;
  dateOfBirth?: string;
  gender?: string;
  address?: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  practice?: {
    practiceName: string;
  };
}

export interface TebraAppointment {
  id: string;
  startTime: string;
  endTime: string;
  patientId: string;
  providerId?: string;
  serviceLocationId?: string;
  appointmentType?: string;
  appointmentReason?: string;
  notes?: string;
  status?: string;
  confirmationStatus?: string;
}

export interface TebraAvailability {
  id: string;
  startTime: string;
  endTime: string;
  providerId: string;
  providerName: string;
  serviceLocationId: string;
  serviceLocationName: string;
  appointmentType?: string;
  isAvailable: boolean;
}

export interface TebraProvider {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  active: boolean;
  specialty?: string;
  npi?: string;
}

export interface TebraDocument {
  id: string;
  name: string;
  fileName: string;
  documentDate: string;
  status: string;
  patientId: string;
  practiceId: string;
  createdAt: string;
}

class TebraService {
  private config: TebraConfig;
  private baseUrl: string;

  constructor(config?: TebraConfig) {
    this.config = {
      wsdlUrl: config?.wsdlUrl || import.meta.env.VITE_TEBRA_WSDL_URL,
      soapEndpoint: config?.soapEndpoint || import.meta.env.VITE_TEBRA_SOAP_ENDPOINT,
      customerKey: config?.customerKey || import.meta.env.VITE_TEBRA_CUSTOMER_KEY,
      password: config?.password || import.meta.env.VITE_TEBRA_PASSWORD,
      user: config?.user || import.meta.env.VITE_TEBRA_USER,
      practiceName: config?.practiceName || import.meta.env.VITE_TEBRA_PRACTICE_NAME || 'SXRX Healthcare',
      namespace: config?.namespace || import.meta.env.VITE_TEBRA_SOAP_NAMESPACE || 'http://www.kareo.com/api/schemas/',
      useRawSOAP: config?.useRawSOAP || import.meta.env.VITE_TEBRA_USE_RAW_SOAP === 'true',
    };
    
    // For frontend, we'll use a proxy endpoint to handle SOAP calls
    this.baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
  }

  // Helper method to get authentication headers
  private getAuthHeaders(): HeadersInit {
    const shopifyAccessToken = Cookies.get('shopify_access_token');
    console.log('🍪 TebraService - Retrieved shopify_access_token:', shopifyAccessToken ? 'Present' : 'Not found');
    return {
      'Content-Type': 'application/json',
      ...(shopifyAccessToken && { 'shopify_access_token': shopifyAccessToken }),
    };
  }

  // Test connection
  async testConnection(): Promise<{ success: boolean; error?: string; mode?: string }> {
    try {
      console.log('🔗 Testing Tebra connection');
      console.log('📍 SOAP Endpoint:', this.config.soapEndpoint);
      console.log('🏥 Practice:', this.config.practiceName);
      console.log('👤 User:', this.config.user);
      
      // Test via proxy endpoint
      const response = await fetch(`${this.baseUrl}/tebra-patient/test/connection`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log('✅ Tebra connection test result:', result);
      
      return {
        success: result.success || false,
        error: result.error,
        mode: result.mode || 'proxy'
      };
    } catch (error) {
      console.error('❌ Tebra connection test failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Connection test failed'
      };
    }
  }

  // Get configuration
  getConfig(): TebraConfig & { hasCredentials: boolean } {
    return {
      ...this.config,
      hasCredentials: !!(this.config.customerKey && this.config.password && this.config.user)
    };
  }

  // Create patient
  async createPatient(patientData: TebraPatient): Promise<{ id: string }> {
    try {
      console.log('👤 Creating patient in Tebra:', patientData);
      
      const response = await fetch(`${this.baseUrl}/tebra-patient/create`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          config: this.config,
          patientData
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success && result.patientId) {
        console.log('✅ Patient created successfully:', result.patientId);
        return { id: result.patientId };
      } else {
        throw new Error(result.error || 'Failed to create patient');
      }
    } catch (error) {
      console.error('❌ Error creating patient:', error);
      throw error;
    }
  }

  // Get patients
  async getPatients(options: {
    email?: string;
    firstName?: string;
    lastName?: string;
  } = {}): Promise<{ patients: any[]; totalCount: number }> {
    try {
      console.log('🔍 Searching patients in Tebra:', options);
      
      const response = await fetch(`${this.baseUrl}/tebra-patient/search`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          config: this.config,
          searchOptions: options
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Found patients:', result.patients?.length || 0);
        return {
          patients: result.patients || [],
          totalCount: result.totalCount || 0
        };
      } else {
        throw new Error(result.error || 'Failed to search patients');
      }
    } catch (error) {
      console.error('❌ Error searching patients:', error);
      throw error;
    }
  }

  // Update patient
  async updatePatient(patientId: string, updates: Partial<TebraPatient>): Promise<{ id: string }> {
    try {
      console.log('✏️ Updating patient in Tebra:', patientId, updates);
      
      const response = await fetch(`${this.baseUrl}/tebra-patient/update/${patientId}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          config: this.config,
          updates
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Patient updated successfully:', patientId);
        return { id: patientId };
      } else {
        throw new Error(result.error || 'Failed to update patient');
      }
    } catch (error) {
      console.error('❌ Error updating patient:', error);
      throw error;
    }
  }

  // Get available slots
  async getAvailability(options: {
    startDate: string;
    endDate: string;
    providerId?: string;
    serviceLocationId?: string;
    appointmentType?: string;
    isAvailable?: boolean;
  }): Promise<{ availability: TebraAvailability[]; totalCount: number }> {
    try {
      console.log('📅 Getting availability from Tebra:', options);
      
      const response = await fetch(`${this.baseUrl}/tebra-appointment/get-availability`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          config: this.config,
          availabilityOptions: options
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Found availability slots:', result.availability?.length || 0);
        return {
          availability: result.availability || [],
          totalCount: result.totalCount || 0
        };
      } else {
        throw new Error(result.error || 'Failed to get availability');
      }
    } catch (error) {
      console.error('❌ Error getting availability:', error);
      throw error;
    }
  }

  // Create appointment
  async createAppointment(appointmentData: TebraAppointment): Promise<{ id: string }> {
    try {
      console.log('📅 Creating appointment in Tebra:', appointmentData);
      
      const response = await fetch(`${this.baseUrl}/tebra-appointment/create`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          config: this.config,
          appointmentData
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success && result.appointmentId) {
        console.log('✅ Appointment created successfully:', result.appointmentId);
        return { id: result.appointmentId };
      } else {
        throw new Error(result.error || 'Failed to create appointment');
      }
    } catch (error) {
      console.error('❌ Error creating appointment:', error);
      throw error;
    }
  }

  // Get appointments
  async getAppointments(options: {
    patientId?: string;
    startDate?: string;
    endDate?: string;
    providerId?: string;
    appointmentId?: string;
  } = {}): Promise<{ appointments: any[]; totalCount: number }> {
    try {
      console.log('📋 Getting appointments from Tebra:', options);
      
      const response = await fetch(`${this.baseUrl}/tebra-appointment/search`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          config: this.config,
          searchOptions: options
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Found appointments:', result.appointments?.length || 0);
        return {
          appointments: result.appointments || [],
          totalCount: result.totalCount || 0
        };
      } else {
        throw new Error(result.error || 'Failed to get appointments');
      }
    } catch (error) {
      console.error('❌ Error getting appointments:', error);
      throw error;
    }
  }

  // Update appointment
  async updateAppointment(appointmentId: string, updates: Partial<TebraAppointment>): Promise<{ id: string }> {
    try {
      console.log('✏️ Updating appointment in Tebra:', appointmentId, updates);
      
      const response = await fetch(`${this.baseUrl}/tebra-appointment/update/${appointmentId}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          config: this.config,
          updates
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Appointment updated successfully:', appointmentId);
        return { id: appointmentId };
      } else {
        throw new Error(result.error || 'Failed to update appointment');
      }
    } catch (error) {
      console.error('❌ Error updating appointment:', error);
      throw error;
    }
  }

  // Delete appointment
  async deleteAppointment(appointmentId: string): Promise<{ success: boolean }> {
    try {
      console.log('❌ Deleting appointment in Tebra:', appointmentId);
      
      const response = await fetch(`${this.baseUrl}/tebra-appointment/delete/${appointmentId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          config: this.config
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Appointment deleted successfully:', appointmentId);
        return { success: true };
      } else {
        throw new Error(result.error || 'Failed to delete appointment');
      }
    } catch (error) {
      console.error('❌ Error deleting appointment:', error);
      throw error;
    }
  }

  // Get providers
  async getProviders(): Promise<{ providers: TebraProvider[]; totalCount: number }> {
    try {
      console.log('👨‍⚕️ Getting providers from Tebra');
      
      const response = await fetch(`${this.baseUrl}/tebra-provider/get`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          config: this.config
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Found providers:', result.providers?.length || 0);
        return {
          providers: result.providers || [],
          totalCount: result.totalCount || 0
        };
      } else {
        throw new Error(result.error || 'Failed to get providers');
      }
    } catch (error) {
      console.error('❌ Error getting providers:', error);
      throw error;
    }
  }

  // Get appointment reasons
  async getAppointmentReasons(practiceId: string): Promise<{ appointmentReasons: any[]; totalCount: number }> {
    try {
      console.log('📝 Getting appointment reasons from Tebra');
      
      const response = await fetch(`${this.baseUrl}/tebra-appointment-reason/get`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          config: this.config,
          practiceId
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Found appointment reasons:', result.appointmentReasons?.length || 0);
        return {
          appointmentReasons: result.appointmentReasons || [],
          totalCount: result.totalCount || 0
        };
      } else {
        throw new Error(result.error || 'Failed to get appointment reasons');
      }
    } catch (error) {
      console.error('❌ Error getting appointment reasons:', error);
      throw error;
    }
  }

  // Create document
  async createDocument(documentData: {
    patientId: string;
    documentDate: string;
    documentNotes?: string;
    fileContent: string;
    fileName: string;
    label: string;
    name: string;
    practiceId?: string;
    status: string;
  }): Promise<{ id: string }> {
    try {
      console.log('📄 Creating document in Tebra:', documentData.name);
      
      const response = await fetch(`${this.baseUrl}/tebra-document/create`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          config: this.config,
          documentData
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success && result.documentId) {
        console.log('✅ Document created successfully:', result.documentId);
        return { id: result.documentId };
      } else {
        throw new Error(result.error || 'Failed to create document');
      }
    } catch (error) {
      console.error('❌ Error creating document:', error);
      throw error;
    }
  }

  // Delete document
  async deleteDocument(documentId: string): Promise<{ success: boolean }> {
    try {
      console.log('🗑️ Deleting document in Tebra:', documentId);
      
      const response = await fetch(`${this.baseUrl}/tebra/documents/${documentId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          config: this.config
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Document deleted successfully:', documentId);
        return { success: true };
      } else {
        throw new Error(result.error || 'Failed to delete document');
      }
    } catch (error) {
      console.error('❌ Error deleting document:', error);
      throw error;
    }
  }

  // Get service locations (mock implementation)
  async getServiceLocations(): Promise<{ locations: any[]; totalCount: number }> {
    try {
      console.log('🏥 Getting service locations from Tebra');
      
      // For now, return mock data since this might not be available in all Tebra implementations
      const mockLocations = [
        {
          id: '1',
          name: 'Main Clinic',
          address: '123 Healthcare St, Medical City, MC 12345',
          phone: '(555) 123-4567'
        }
      ];

      return {
        locations: mockLocations,
        totalCount: mockLocations.length
      };
    } catch (error) {
      console.error('❌ Error getting service locations:', error);
      throw error;
    }
  }
}

export default TebraService;

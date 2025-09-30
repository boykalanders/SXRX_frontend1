import { patientService } from './patientService';
import { appointmentService } from './appointmentService';
import { documentService } from './documentService';
import TebraService from './tebraService';

export interface TebraServiceManagerConfig {
  wsdlUrl?: string;
  soapEndpoint?: string;
  customerKey?: string;
  password?: string;
  user?: string;
  practiceName?: string;
  namespace?: string;
  useRawSOAP?: boolean;
}

class TebraServiceManager {
  private tebraService: TebraService | null = null;
  private isInitialized = false;
  private config: TebraServiceManagerConfig = {};

  constructor() {
    this.initializeServices();
  }

  // Initialize all services with Tebra service
  private initializeServices() {
    console.log('🔄 Initializing Tebra service manager');
    this.initializeFromEnv();
  }

  // Create and set the Tebra service instance
  createTebraService(config?: TebraServiceManagerConfig): TebraService {
    console.log('🔧 Creating Tebra service instance');
    
    const serviceConfig = config || this.config;
    const tebraService = new TebraService(serviceConfig);
    
    this.setTebraService(tebraService, serviceConfig);
    
    return tebraService;
  }

  // Set the Tebra service instance and configure all services
  setTebraService(tebraService: TebraService, config?: TebraServiceManagerConfig) {
    console.log('🔧 Setting up Tebra service for all services');
    
    this.tebraService = tebraService;
    this.config = config || {};
    this.isInitialized = true;

    // Configure all services with the Tebra service
    patientService.setTebraService(tebraService);
    appointmentService.setTebraService(tebraService);
    documentService.setTebraService(tebraService);

    console.log('✅ Tebra service configured for all services');
  }

  // Test connection to Tebra
  async testConnection(): Promise<{ success: boolean; error?: string; services?: any }> {
    if (!this.isInitialized || !this.tebraService) {
      return {
        success: false,
        error: 'Tebra service not initialized'
      };
    }

    try {
      console.log('🔍 Testing Tebra connection for all services');
      
      const results = await Promise.allSettled([
        patientService.testTebraConnection(),
        appointmentService.testTebraConnection(),
        documentService.testTebraConnection()
      ]);

      const patientResult = results[0].status === 'fulfilled' ? results[0].value : { success: false, error: 'Failed' };
      const appointmentResult = results[1].status === 'fulfilled' ? results[1].value : { success: false, error: 'Failed' };
      const documentResult = results[2].status === 'fulfilled' ? results[2].value : { success: false, error: 'Failed' };

      const allSuccessful = patientResult.success && appointmentResult.success && documentResult.success;

      return {
        success: allSuccessful,
        error: allSuccessful ? undefined : 'One or more services failed connection test',
        services: {
          patient: patientResult,
          appointment: appointmentResult,
          document: documentResult
        }
      };
    } catch (error) {
      console.error('❌ Error testing Tebra connection:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Get configuration info
  getConfig(): TebraServiceManagerConfig & { isInitialized: boolean } {
    return {
      ...this.config,
      isInitialized: this.isInitialized
    };
  }

  // Get service instances
  getServices() {
    return {
      patient: patientService,
      appointment: appointmentService,
      document: documentService,
      tebra: this.tebraService
    };
  }

  // Get the Tebra service instance
  getTebraService(): TebraService | null {
    return this.tebraService;
  }

  // Initialize with environment variables
  initializeFromEnv() {
    const config: TebraServiceManagerConfig = {
      wsdlUrl: import.meta.env.VITE_TEBRA_WSDL_URL,
      soapEndpoint: import.meta.env.VITE_TEBRA_SOAP_ENDPOINT,
      customerKey: import.meta.env.VITE_TEBRA_CUSTOMER_KEY,
      password: import.meta.env.VITE_TEBRA_PASSWORD,
      user: import.meta.env.VITE_TEBRA_USER,
      practiceName: import.meta.env.VITE_TEBRA_PRACTICE_NAME,
      namespace: import.meta.env.VITE_TEBRA_SOAP_NAMESPACE,
      useRawSOAP: import.meta.env.VITE_TEBRA_USE_RAW_SOAP === 'true'
    };

    console.log('🔧 Initializing Tebra service manager from environment variables');
    this.config = config;

    // If we have a Tebra service instance, configure it
    if (this.tebraService) {
      this.setTebraService(this.tebraService, config);
    }
  }

  // Health check for all services
  async healthCheck(): Promise<{
    healthy: boolean;
    services: {
      patient: boolean;
      appointment: boolean;
      document: boolean;
    };
    errors: string[];
  }> {
    const errors: string[] = [];
    const services = {
      patient: false,
      appointment: false,
      document: false
    };

    try {
      // Test patient service
      try {
        const patientTest = await patientService.testTebraConnection();
        services.patient = patientTest.success;
        if (!patientTest.success) {
          errors.push(`Patient service: ${patientTest.error}`);
        }
      } catch (error) {
        errors.push(`Patient service: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }

      // Test appointment service
      try {
        const appointmentTest = await appointmentService.testTebraConnection();
        services.appointment = appointmentTest.success;
        if (!appointmentTest.success) {
          errors.push(`Appointment service: ${appointmentTest.error}`);
        }
      } catch (error) {
        errors.push(`Appointment service: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }

      // Test document service
      try {
        const documentTest = await documentService.testTebraConnection();
        services.document = documentTest.success;
        if (!documentTest.success) {
          errors.push(`Document service: ${documentTest.error}`);
        }
      } catch (error) {
        errors.push(`Document service: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }

      const healthy = services.patient && services.appointment && services.document;

      return {
        healthy,
        services,
        errors
      };
    } catch (error) {
      console.error('❌ Error during health check:', error);
      return {
        healthy: false,
        services,
        errors: [...errors, `Health check failed: ${error instanceof Error ? error.message : 'Unknown error'}`]
      };
    }
  }

  // Get status summary
  getStatus(): {
    initialized: boolean;
    config: TebraServiceManagerConfig;
    services: {
      patient: boolean;
      appointment: boolean;
      document: boolean;
    };
  } {
    return {
      initialized: this.isInitialized,
      config: this.config,
      services: {
        patient: !!patientService,
        appointment: !!appointmentService,
        document: !!documentService
      }
    };
  }
}

// Export singleton instance
export const tebraServiceManager = new TebraServiceManager();

// Initialize from environment variables if available
if (typeof window !== 'undefined') {
  tebraServiceManager.initializeFromEnv();
}

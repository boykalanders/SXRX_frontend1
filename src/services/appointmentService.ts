import type { Appointment } from '../types/appointment';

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

export interface AvailableSlot {
  startTime: string;
  endTime: string;
  providerId: string;
  providerName: string;
  serviceLocationId: string;
  serviceLocationName: string;
  appointmentType?: string;
  isAvailable: boolean;
}

export interface AppointmentServiceResponse {
  success: boolean;
  appointment?: any;
  error?: string;
}

export interface AvailabilityResponse {
  success: boolean;
  slots?: AvailableSlot[];
  error?: string;
}

class AppointmentService {
  // private baseUrl: string; // Reserved for future REST API fallback
  private tebraService: any;

  constructor() {
    // this.baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    this.tebraService = null;
  }

  // Set Tebra service instance
  setTebraService(tebraService: any) {
    this.tebraService = tebraService;
  }

  // Note: makeRequest method kept for future REST API fallback implementation
  // private async makeRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
  //   // Implementation for REST API fallback
  // }

  // Get available appointment slots from Tebra
  async getAvailableSlots(options: {
    startDate: string;
    endDate: string;
    providerId?: string;
    serviceLocationId?: string;
    appointmentType?: string;
  }): Promise<AvailabilityResponse> {
    if (!this.tebraService) {
      return {
        success: false,
        error: 'Tebra service not available'
      };
    }

    try {
      console.log('🔍 Fetching available slots from Tebra:', options);
      
      const availability = await this.tebraService.getAvailability({
        startDate: options.startDate,
        endDate: options.endDate,
        providerId: options.providerId,
        serviceLocationId: options.serviceLocationId,
        appointmentType: options.appointmentType,
        isAvailable: true
      });

      if (availability && availability.availability) {
        const slots: AvailableSlot[] = availability.availability.map((slot: any) => ({
          startTime: slot.startTime,
          endTime: slot.endTime,
          providerId: slot.provider?.id || '',
          providerName: slot.provider?.name || '',
          serviceLocationId: slot.serviceLocation?.id || '',
          serviceLocationName: slot.serviceLocation?.name || '',
          appointmentType: slot.appointmentType,
          isAvailable: slot.isAvailable
        }));

        console.log('✅ Found available slots:', slots.length);
        return {
          success: true,
          slots: slots
        };
      } else {
        console.log('ℹ️ No available slots found');
        return {
          success: true,
          slots: []
        };
      }
    } catch (error) {
      console.error('❌ Error fetching available slots:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch available slots'
      };
    }
  }

  // Create appointment using Tebra
  async createAppointment(appointmentData: {
    patientId: string;
    startTime: string;
    endTime: string;
    providerId?: string;
    serviceLocationId?: string;
    appointmentType?: string;
    appointmentReason?: string;
    notes?: string;
  }): Promise<AppointmentServiceResponse> {
    if (!this.tebraService) {
      return {
        success: false,
        error: 'Tebra service not available'
      };
    }

    try {
      console.log('📅 Creating appointment in Tebra:', appointmentData);

      const tebraAppointmentData = {
        patientId: appointmentData.patientId,
        startTime: appointmentData.startTime,
        endTime: appointmentData.endTime,
        providerId: appointmentData.providerId,
        serviceLocationId: appointmentData.serviceLocationId,
        appointmentType: appointmentData.appointmentType,
        appointmentReason: appointmentData.appointmentReason,
        notes: appointmentData.notes,
        appointmentStatus: 'Scheduled',
        confirmationStatus: 'Pending'
      };

      const result = await this.tebraService.createAppointment(tebraAppointmentData);

      if (result && result.id) {
        console.log('✅ Appointment created successfully in Tebra:', result.id);
        
        // Convert Tebra appointment to our format
        const appointment: Appointment = {
          id: result.id,
          title: appointmentData.appointmentType || 'Appointment',
          description: appointmentData.notes,
          startTime: new Date(appointmentData.startTime),
          endTime: new Date(appointmentData.endTime),
          category: this.mapAppointmentTypeToCategory(appointmentData.appointmentType),
          patientName: '', // Will be filled by patient service
          patientEmail: '', // Will be filled by patient service
          patientPhone: '', // Will be filled by patient service
          status: 'scheduled'
        };

        return {
          success: true,
          appointment: appointment
        };
      } else {
        throw new Error('Failed to create appointment in Tebra - no ID returned');
      }
    } catch (error) {
      console.error('❌ Error creating appointment in Tebra:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create appointment in Tebra'
      };
    }
  }

  // Get a specific appointment by ID from Tebra
  async getAppointment(appointmentId: string): Promise<AppointmentServiceResponse> {
    if (!this.tebraService) {
      return {
        success: false,
        error: 'Tebra service not available'
      };
    }

    try {
      console.log('📋 Fetching appointment details from Tebra:', appointmentId);

      // For now, we'll use the search method to find the specific appointment
      // In a real implementation, there might be a direct getAppointment method
      const appointments = await this.tebraService.getAppointments({
        appointmentId: appointmentId
      });

      if (appointments && appointments.appointments && appointments.appointments.length > 0) {
        const tebraAppointment = appointments.appointments[0];
        
        // Map Tebra appointment to our format
        const appointment = {
          id: tebraAppointment.id,
          title: tebraAppointment.appointmentType || 'Appointment',
          description: tebraAppointment.notes || '',
          startTime: new Date(tebraAppointment.startTime),
          endTime: new Date(tebraAppointment.endTime),
          category: this.mapAppointmentTypeToCategory(tebraAppointment.appointmentType),
          patientName: tebraAppointment.patient?.fullName || '',
          patientEmail: tebraAppointment.patient?.email || '',
          patientPhone: tebraAppointment.patient?.phone || '',
          status: this.mapTebraStatusToAppointmentStatus(tebraAppointment.confirmationStatus)
        };

        console.log('✅ Appointment details loaded successfully:', appointment.id);
        return {
          success: true,
          appointment: appointment
        };
      } else {
        console.log('ℹ️ Appointment not found in Tebra:', appointmentId);
        return {
          success: false,
          error: 'Appointment not found'
        };
      }
    } catch (error) {
      console.error('❌ Error fetching appointment details:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch appointment details'
      };
    }
  }

  // Get appointments for a patient from Tebra
  async getPatientAppointments(patientId: string, options: {
    startDate?: string;
    endDate?: string;
  } = {}): Promise<AppointmentServiceResponse> {
    if (!this.tebraService) {
      return {
        success: false,
        error: 'Tebra service not available'
      };
    }

    try {
      console.log('📋 Fetching appointments for patient:', patientId);

      const appointments = await this.tebraService.getAppointments({
        patientId: patientId,
        startDate: options.startDate,
        endDate: options.endDate
      });

      if (appointments && appointments.appointments) {
        const mappedAppointments = appointments.appointments.map((apt: any) => ({
          id: apt.id,
          title: apt.type || 'Appointment',
          description: apt.notes,
          startTime: new Date(apt.startTime),
          endTime: new Date(apt.endTime),
          category: this.mapAppointmentTypeToCategory(apt.type),
          patientName: apt.patient?.fullName || '',
          patientEmail: '',
          patientPhone: '',
          status: this.mapTebraStatusToAppointmentStatus(apt.confirmationStatus)
        }));

        return {
          success: true,
          appointment: mappedAppointments
        };
      } else {
        return {
          success: true,
          appointment: []
        };
      }
    } catch (error) {
      console.error('❌ Error fetching patient appointments:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch patient appointments'
      };
    }
  }

  // Update appointment in Tebra
  async updateAppointment(appointmentId: string, updates: {
    startTime?: string;
    endTime?: string;
    providerId?: string;
    serviceLocationId?: string;
    appointmentType?: string;
    notes?: string;
    status?: string;
  }): Promise<AppointmentServiceResponse> {
    if (!this.tebraService) {
      return {
        success: false,
        error: 'Tebra service not available'
      };
    }

    try {
      console.log('✏️ Updating appointment in Tebra:', appointmentId, updates);

      const result = await this.tebraService.updateAppointment(appointmentId, updates);

      if (result && result.id) {
        console.log('✅ Appointment updated successfully in Tebra:', result.id);
        return {
          success: true,
          appointment: result
        };
      } else {
        throw new Error('Failed to update appointment in Tebra');
      }
    } catch (error) {
      console.error('❌ Error updating appointment in Tebra:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update appointment in Tebra'
      };
    }
  }

  // Cancel appointment in Tebra
  async cancelAppointment(appointmentId: string): Promise<AppointmentServiceResponse> {
    if (!this.tebraService) {
      return {
        success: false,
        error: 'Tebra service not available'
      };
    }

    try {
      console.log('❌ Cancelling appointment in Tebra:', appointmentId);

      const result = await this.tebraService.deleteAppointment(appointmentId);

      if (result && result.success) {
        console.log('✅ Appointment cancelled successfully in Tebra');
        return {
          success: true,
          appointment: { id: appointmentId, status: 'cancelled' }
        };
      } else {
        throw new Error('Failed to cancel appointment in Tebra');
      }
    } catch (error) {
      console.error('❌ Error cancelling appointment in Tebra:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to cancel appointment in Tebra'
      };
    }
  }

  // Get providers from Tebra
  async getProviders(): Promise<any> {
    if (!this.tebraService) {
      throw new Error('Tebra service not available');
    }

    try {
      console.log('👨‍⚕️ Fetching providers from Tebra');
      const providers = await this.tebraService.getProviders();
      return providers;
    } catch (error) {
      console.error('❌ Error fetching providers:', error);
      throw error;
    }
  }

  // Get service locations from Tebra
  async getServiceLocations(): Promise<any> {
    if (!this.tebraService) {
      throw new Error('Tebra service not available');
    }

    try {
      console.log('🏥 Fetching service locations from Tebra');
      // This would need to be implemented in the Tebra service
      // For now, return a mock response
      return {
        success: true,
        locations: [
          {
            id: '1',
            name: 'Main Clinic',
            address: '123 Healthcare St, Medical City, MC 12345'
          }
        ]
      };
    } catch (error) {
      console.error('❌ Error fetching service locations:', error);
      throw error;
    }
  }

  // Get appointment reasons from Tebra
  async getAppointmentReasons(practiceId: string): Promise<any> {
    if (!this.tebraService) {
      throw new Error('Tebra service not available');
    }

    try {
      console.log('📝 Fetching appointment reasons from Tebra');
      const reasons = await this.tebraService.getAppointmentReasons(practiceId);
      return reasons;
    } catch (error) {
      console.error('❌ Error fetching appointment reasons:', error);
      throw error;
    }
  }

  // Helper methods
  private mapAppointmentTypeToCategory(appointmentType?: string): 'womens-health' | 'mens-health' | 'mental-health' {
    if (!appointmentType) return 'womens-health';
    
    const type = appointmentType.toLowerCase();
    if (type.includes('mental') || type.includes('psych')) return 'mental-health';
    if (type.includes('men') || type.includes('male')) return 'mens-health';
    return 'womens-health';
  }

  private mapTebraStatusToAppointmentStatus(tebraStatus?: string): 'scheduled' | 'completed' | 'cancelled' {
    if (!tebraStatus) return 'scheduled';
    
    const status = tebraStatus.toLowerCase();
    if (status.includes('complete') || status.includes('done')) return 'completed';
    if (status.includes('cancel') || status.includes('no-show')) return 'cancelled';
    return 'scheduled';
  }

  // Test Tebra connection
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
}

export const appointmentService = new AppointmentService();

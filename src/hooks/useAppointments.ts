import { useState, useCallback, useEffect } from 'react';
import { appointmentService } from '../services/appointmentService';
// import { patientService } from '../services/patientService'; // Currently unused
import type { Appointment } from '../types/appointment';
import type { AvailableSlot } from '../services/appointmentService';

export interface UseAppointmentsReturn {
  // State
  appointments: Appointment[];
  availableSlots: AvailableSlot[];
  providers: any[];
  serviceLocations: any[];
  appointmentReasons: any[];
  loading: boolean;
  error: string | null;
  
  // Actions
  loadAppointments: (patientId: string, startDate?: string, endDate?: string) => Promise<void>;
  loadAvailableSlots: (options: {
    startDate: string;
    endDate: string;
    providerId?: string;
    serviceLocationId?: string;
    appointmentType?: string;
  }) => Promise<void>;
  createAppointment: (appointmentData: {
    patientId: string;
    startTime: string;
    endTime: string;
    providerId?: string;
    serviceLocationId?: string;
    appointmentType?: string;
    appointmentReason?: string;
    notes?: string;
  }) => Promise<{ success: boolean; appointment?: Appointment; error?: string }>;
  updateAppointment: (appointmentId: string, updates: any) => Promise<{ success: boolean; error?: string }>;
  cancelAppointment: (appointmentId: string) => Promise<{ success: boolean; error?: string }>;
  loadProviders: () => Promise<void>;
  loadServiceLocations: () => Promise<void>;
  loadAppointmentReasons: (practiceId: string) => Promise<void>;
  clearError: () => void;
  clearAvailableSlots: () => void;
}

export const useAppointments = (): UseAppointmentsReturn => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [availableSlots, setAvailableSlots] = useState<AvailableSlot[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [serviceLocations, setServiceLocations] = useState<any[]>([]);
  const [appointmentReasons, setAppointmentReasons] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const clearAvailableSlots = useCallback(() => {
    setAvailableSlots([]);
  }, []);

  const loadAppointments = useCallback(async (patientId: string, startDate?: string, endDate?: string) => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('📋 Loading appointments for patient:', patientId);
      const result = await appointmentService.getPatientAppointments(patientId, {
        startDate,
        endDate
      });

      if (result.success) {
        setAppointments(Array.isArray(result.appointment) ? result.appointment : []);
        console.log('✅ Loaded appointments:', result.appointment?.length || 0);
      } else {
        setError(result.error || 'Failed to load appointments');
        setAppointments([]);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load appointments';
      setError(errorMessage);
      setAppointments([]);
      console.error('❌ Error loading appointments:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAvailableSlots = useCallback(async (options: {
    startDate: string;
    endDate: string;
    providerId?: string;
    serviceLocationId?: string;
    appointmentType?: string;
  }) => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('🔍 Loading available slots:', options);
      const result = await appointmentService.getAvailableSlots(options);

      if (result.success) {
        setAvailableSlots(result.slots || []);
        console.log('✅ Loaded available slots:', result.slots?.length || 0);
      } else {
        setError(result.error || 'Failed to load available slots');
        setAvailableSlots([]);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load available slots';
      setError(errorMessage);
      setAvailableSlots([]);
      console.error('❌ Error loading available slots:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const createAppointment = useCallback(async (appointmentData: {
    patientId: string;
    startTime: string;
    endTime: string;
    providerId?: string;
    serviceLocationId?: string;
    appointmentType?: string;
    appointmentReason?: string;
    notes?: string;
  }) => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('📅 Creating appointment:', appointmentData);
      const result = await appointmentService.createAppointment(appointmentData);

      if (result.success && result.appointment) {
        // Add the new appointment to the list
        setAppointments(prev => [...prev, result.appointment!]);
        console.log('✅ Appointment created successfully:', result.appointment.id);
        return { success: true, appointment: result.appointment };
      } else {
        const errorMessage = result.error || 'Failed to create appointment';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create appointment';
      setError(errorMessage);
      console.error('❌ Error creating appointment:', err);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const updateAppointment = useCallback(async (appointmentId: string, updates: any) => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('✏️ Updating appointment:', appointmentId, updates);
      const result = await appointmentService.updateAppointment(appointmentId, updates);

      if (result.success) {
        // Update the appointment in the list
        setAppointments(prev => prev.map(apt => 
          apt.id === appointmentId 
            ? { ...apt, ...updates }
            : apt
        ));
        console.log('✅ Appointment updated successfully');
        return { success: true };
      } else {
        const errorMessage = result.error || 'Failed to update appointment';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update appointment';
      setError(errorMessage);
      console.error('❌ Error updating appointment:', err);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const cancelAppointment = useCallback(async (appointmentId: string) => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('❌ Cancelling appointment:', appointmentId);
      const result = await appointmentService.cancelAppointment(appointmentId);

      if (result.success) {
        // Remove the appointment from the list or mark as cancelled
        setAppointments(prev => prev.map(apt => 
          apt.id === appointmentId 
            ? { ...apt, status: 'cancelled' as const }
            : apt
        ));
        console.log('✅ Appointment cancelled successfully');
        return { success: true };
      } else {
        const errorMessage = result.error || 'Failed to cancel appointment';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to cancel appointment';
      setError(errorMessage);
      console.error('❌ Error cancelling appointment:', err);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, []);

  const loadProviders = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('👨‍⚕️ Loading providers');
      const result = await appointmentService.getProviders();
      
      if (result && result.providers) {
        setProviders(result.providers);
        console.log('✅ Loaded providers:', result.providers.length);
      } else {
        setProviders([]);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load providers';
      setError(errorMessage);
      setProviders([]);
      console.error('❌ Error loading providers:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadServiceLocations = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('🏥 Loading service locations');
      const result = await appointmentService.getServiceLocations();
      
      if (result && result.success && result.locations) {
        setServiceLocations(result.locations);
        console.log('✅ Loaded service locations:', result.locations.length);
      } else {
        setServiceLocations([]);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load service locations';
      setError(errorMessage);
      setServiceLocations([]);
      console.error('❌ Error loading service locations:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAppointmentReasons = useCallback(async (practiceId: string) => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('📝 Loading appointment reasons');
      const result = await appointmentService.getAppointmentReasons(practiceId);
      
      if (result && result.appointmentReasons) {
        setAppointmentReasons(result.appointmentReasons);
        console.log('✅ Loaded appointment reasons:', result.appointmentReasons.length);
      } else {
        setAppointmentReasons([]);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load appointment reasons';
      setError(errorMessage);
      setAppointmentReasons([]);
      console.error('❌ Error loading appointment reasons:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initialize services when hook is first used
  useEffect(() => {
    // Set Tebra service if available (this would typically be done in a higher-level component)
    // For now, we'll assume it's set elsewhere
    console.log('🔄 Initializing appointment service');
  }, []);

  return {
    // State
    appointments,
    availableSlots,
    providers,
    serviceLocations,
    appointmentReasons,
    loading,
    error,
    
    // Actions
    loadAppointments,
    loadAvailableSlots,
    createAppointment,
    updateAppointment,
    cancelAppointment,
    loadProviders,
    loadServiceLocations,
    loadAppointmentReasons,
    clearError,
    clearAvailableSlots,
  };
};

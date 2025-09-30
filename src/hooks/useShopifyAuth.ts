import { useState, useEffect, useCallback } from 'react';
import { shopifyAuthService } from '../services/shopifyAuth';
import { tebraServiceManager } from '../services/tebraServiceManager';
import { patientStorageService } from '../services/patientStorage';
import { 
  ShopifyAuthState, 
  ShopifyLoginCredentials, 
  ShopifyRegisterData 
} from '../types/shopify';

const initialState: ShopifyAuthState = {
  isAuthenticated: false,
  customer: null,
  patient: null,
  accessToken: null,
  loading: true,
  error: null,
  needsPatientRegistration: false,
};

export const useShopifyAuth = (onAppointmentsLoaded?: (appointments: any[]) => void) => {
  const [authState, setAuthState] = useState<ShopifyAuthState>(initialState);

  // Function to load appointments for a patient
  const loadPatientAppointments = useCallback(async (patientId: string) => {
    console.log('🔍 loadPatientAppointments called with patientId:', patientId);
    console.log('🔍 onAppointmentsLoaded callback available:', !!onAppointmentsLoaded);
    
    if (!onAppointmentsLoaded) {
      console.log('ℹ️ No appointment loading callback provided, skipping GetAppointments call');
      return;
    }
    
    try {
      console.log('📋 Loading appointments for patient after /me endpoint success:', patientId);
      const services = tebraServiceManager.getServices();
      const appointmentService = services.appointment;
      
      console.log('🔍 Tebra services available:', {
        hasServices: !!services,
        hasAppointmentService: !!appointmentService,
        tebraServiceManagerStatus: tebraServiceManager.getStatus()
      });
      
      if (appointmentService) {
        const result = await appointmentService.getPatientAppointments(patientId);
        
        if (result.success && result.appointment) {
          const appointments = Array.isArray(result.appointment) ? result.appointment : [];
          console.log('✅ Appointments loaded after /me endpoint success:', appointments.length);
          onAppointmentsLoaded(appointments);
        } else {
          console.log('ℹ️ No appointments found after /me endpoint success');
          onAppointmentsLoaded([]);
        }
      } else {
        console.log('ℹ️ No appointment service available after /me endpoint success');
        onAppointmentsLoaded([]);
      }
    } catch (error) {
      console.error('❌ Error loading appointments after /me endpoint success:', error);
      onAppointmentsLoaded([]);
    }
  }, [onAppointmentsLoaded]);

  // Initialize authentication state
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const storedToken = shopifyAuthService.getStoredAccessToken();
        
        if (storedToken && shopifyAuthService.isTokenValid(storedToken)) {
          const customer = await shopifyAuthService.getCustomer(storedToken);
          
          // /me endpoint returned successfully - now call GetAppointments
          console.log('✅ /me endpoint returned successfully, customer verified:', customer.email);
          
          // Check for stored patient data first
          const storedPatientData = patientStorageService.getPatientData();
          let patientResult = null;
          
          if (storedPatientData && patientStorageService.isPatientDataRecent()) {
            console.log('📖 Using stored patient data:', storedPatientData.id);
            patientResult = storedPatientData;
          } else {
            console.log('🔍 No recent stored patient data, checking Tebra...');
            // Ensure patient record exists for existing customers
            patientResult = await shopifyAuthService.ensurePatientExists(customer);
            
            // Store patient data if found
            if (patientResult && !patientResult.needsRegistration) {
              console.log('💾 Storing patient data for future use:', patientResult.id);
              patientStorageService.storePatientData(patientResult);
              patientStorageService.storePatientSession(patientResult);
            }
          }
          
          if (patientResult && patientResult.needsRegistration) {
            setAuthState({
              isAuthenticated: true,
              customer,
              patient: null,
              accessToken: storedToken,
              loading: false,
              error: null,
              needsPatientRegistration: true,
            });
          } else {
            setAuthState({
              isAuthenticated: true,
              customer,
              patient: patientResult || null,
              accessToken: storedToken,
              loading: false,
              error: null,
              needsPatientRegistration: false,
            });
            
            // Call GetAppointments after successful /me endpoint verification
            console.log('🔍 Patient result details:', {
              hasPatientResult: !!patientResult,
              patientId: patientResult?.id,
              needsRegistration: patientResult?.needsRegistration,
              patientResult: patientResult
            });
            
            if (patientResult?.id) {
              console.log('📋 /me endpoint success - calling GetAppointments for patient:', patientResult.id);
              loadPatientAppointments(patientResult.id);
            } else {
              console.log('ℹ️ /me endpoint success but no patient ID available for GetAppointments');
              console.log('🔍 Patient result was:', patientResult);
            }
          }
        } else {
          setAuthState({
            ...initialState,
            loading: false,
            needsPatientRegistration: false,
          });
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        setAuthState({
          ...initialState,
          loading: false,
          error: error instanceof Error ? error.message : 'Authentication failed',
          needsPatientRegistration: false,
        });
      }
    };

    initializeAuth();
  }, []);

  const login = useCallback(async (credentials: ShopifyLoginCredentials) => {
    setAuthState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const loginResult = await shopifyAuthService.login(credentials);
      
      if (loginResult.patient && loginResult.patient.needsRegistration) {
        setAuthState({
          isAuthenticated: true,
          customer: loginResult.customer,
          patient: null,
          accessToken: loginResult.accessToken,
          loading: false,
          error: null,
          needsPatientRegistration: true,
        });
        
        return { 
          success: true, 
          customer: loginResult.customer, 
          patient: null,
          needsPatientRegistration: true 
        };
      } else {
        setAuthState({
          isAuthenticated: true,
          customer: loginResult.customer,
          patient: loginResult.patient || null,
          accessToken: loginResult.accessToken,
          loading: false,
          error: null,
          needsPatientRegistration: false,
        });
        
        // Store patient data if available
        if (loginResult.patient && !loginResult.patient.needsRegistration) {
          console.log('💾 Storing patient data after login:', loginResult.patient.id);
          patientStorageService.storePatientData(loginResult.patient);
          patientStorageService.storePatientSession(loginResult.patient);
        }
        
        // Call GetAppointments after successful login (which calls /me endpoint)
        console.log('🔍 Login result details:', {
          hasPatient: !!loginResult.patient,
          patientId: loginResult.patient?.id,
          needsRegistration: loginResult.patient?.needsRegistration,
          loginResult: loginResult
        });
        
        if (loginResult.patient?.id) {
          console.log('📋 Login success - calling GetAppointments for patient:', loginResult.patient.id);
          loadPatientAppointments(loginResult.patient.id);
        } else {
          console.log('ℹ️ Login success but no patient ID available for GetAppointments');
        }
        
        return { success: true, customer: loginResult.customer, patient: loginResult.patient };
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed';
      setAuthState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage,
        needsPatientRegistration: false,
      }));
      
      return { success: false, error: errorMessage };
    }
  }, []);

  const register = useCallback(async (userData: ShopifyRegisterData) => {
    setAuthState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      // First, create the customer account
      await shopifyAuthService.register(userData);
      
      // After successful registration, automatically log in the user
      const loginResult = await shopifyAuthService.login({
        email: userData.email,
        password: userData.password,
      });
      
      // Update auth state with the logged-in user
      if (loginResult.patient && loginResult.patient.needsRegistration) {
        setAuthState({
          isAuthenticated: true,
          customer: loginResult.customer,
          patient: null,
          accessToken: loginResult.accessToken,
          loading: false,
          error: null,
          needsPatientRegistration: true,
        });
        
        return { 
          success: true, 
          customer: loginResult.customer, 
          patient: null,
          needsPatientRegistration: true 
        };
      } else {
        setAuthState({
          isAuthenticated: true,
          customer: loginResult.customer,
          patient: loginResult.patient || null,
          accessToken: loginResult.accessToken,
          loading: false,
          error: null,
          needsPatientRegistration: false,
        });
        
        // Store patient data if available
        if (loginResult.patient && !loginResult.patient.needsRegistration) {
          console.log('💾 Storing patient data after registration:', loginResult.patient.id);
          patientStorageService.storePatientData(loginResult.patient);
          patientStorageService.storePatientSession(loginResult.patient);
        }
        
        // Call GetAppointments after successful registration (which calls /me endpoint)
        console.log('🔍 Registration result details:', {
          hasPatient: !!loginResult.patient,
          patientId: loginResult.patient?.id,
          needsRegistration: loginResult.patient?.needsRegistration,
          loginResult: loginResult
        });
        
        if (loginResult.patient?.id) {
          console.log('📋 Registration success - calling GetAppointments for patient:', loginResult.patient.id);
          loadPatientAppointments(loginResult.patient.id);
        } else {
          console.log('ℹ️ Registration success but no patient ID available for GetAppointments');
        }
        
        return { success: true, customer: loginResult.customer, patient: loginResult.patient };
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Registration failed';
      setAuthState(prev => ({
        ...prev,
        loading: false,
        error: errorMessage,
        needsPatientRegistration: false,
      }));
      
      return { success: false, error: errorMessage };
    }
  }, []);

  const logout = useCallback(async () => {
    if (authState.accessToken) {
      await shopifyAuthService.logout(authState.accessToken);
    }
    
    // Clear patient data from storage on logout
    patientStorageService.clearPatientData();
    
    setAuthState({
      ...initialState,
      loading: false,
      needsPatientRegistration: false,
    });
  }, [authState.accessToken]);

  const clearError = useCallback(() => {
    setAuthState(prev => ({ ...prev, error: null }));
  }, []);

  const completePatientRegistration = useCallback((patient: any) => {
    // Store patient data when registration is completed
    if (patient) {
      console.log('💾 Storing patient data after registration completion:', patient.id);
      patientStorageService.storePatientData(patient);
      patientStorageService.storePatientSession(patient);
    }
    
    setAuthState(prev => ({
      ...prev,
      patient,
      needsPatientRegistration: false,
    }));
  }, []);

  const dismissPatientRegistration = useCallback(() => {
    setAuthState(prev => ({
      ...prev,
      needsPatientRegistration: false,
    }));
  }, []);

  return {
    ...authState,
    login,
    register,
    logout,
    clearError,
    completePatientRegistration,
    dismissPatientRegistration,
  };
};
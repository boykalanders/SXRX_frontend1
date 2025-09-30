import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import AuthModal from './components/AuthModal';
import CalendarHeader from './components/CalendarHeader';
import MonthView from './components/MonthView';
import WeekView from './components/WeekView';
import DayView from './components/DayView';
import AppointmentModal from './components/AppointmentModal';
import { Appointment, CalendarView, CalendarState } from './types/appointment';
import { useShopifyAuth } from './hooks/useShopifyAuth';
import { tebraServiceManager } from './services/tebraServiceManager';
import TebraStatus from './components/TebraStatus';
import ShopifyTest from './components/ShopifyTest';

// Sample data for demonstration
const sampleAppointments: Appointment[] = [
  {
    id: '1',
    title: 'Annual Physical Exam',
    description: 'Routine annual checkup and health screening',
    startTime: new Date(2025, 0, 15, 9, 0),
    endTime: new Date(2025, 0, 15, 10, 0),
    category: 'womens-health',
    patientName: 'Sarah Johnson',
    patientEmail: 'sarah.j@email.com',
    patientPhone: '(555) 123-4567',
    status: 'scheduled',
  },
  {
    id: '2',
    title: 'Therapy Session',
    description: 'Weekly cognitive behavioral therapy',
    startTime: new Date(2025, 0, 16, 14, 0),
    endTime: new Date(2025, 0, 16, 15, 0),
    category: 'mental-health',
    patientName: 'Michael Chen',
    patientEmail: 'mchen@email.com',
    patientPhone: '(555) 987-6543',
    status: 'scheduled',
  },
  {
    id: '3',
    title: 'Cardiology Consultation',
    description: 'Follow-up for recent EKG results',
    startTime: new Date(2025, 0, 17, 11, 0),
    endTime: new Date(2025, 0, 17, 12, 0),
    category: 'mens-health',
    patientName: 'David Rodriguez',
    patientEmail: 'drodriguez@email.com',
    patientPhone: '(555) 456-7890',
    status: 'scheduled',
  },
];

function App() {
  const [tebraInitialized, setTebraInitialized] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Handle appointment loading callback from useShopifyAuth
  // This is called when the /me endpoint returns successfully and GetAppointments is triggered
  const handleAppointmentsLoaded = (appointments: Appointment[]) => {
    console.log('🎯 handleAppointmentsLoaded callback called with appointments:', appointments.length);
    console.log('🎯 Appointments data:', appointments);
    setCalendarState(prev => {
      // Filter out any existing appointments to avoid duplicates
      const existingIds = new Set(prev.appointments.map(apt => apt.id));
      const newAppointments = appointments.filter(apt => !existingIds.has(apt.id));
      
      console.log('🎯 Adding new appointments to calendar:', newAppointments.length);
      
      return {
        ...prev,
        appointments: [...prev.appointments, ...newAppointments],
      };
    });
  };

  const { 
    isAuthenticated, 
    loading: authLoading, 
    customer,
    needsPatientRegistration
  } = useShopifyAuth(handleAppointmentsLoaded);

  // Initialize Tebra service on app startup
  useEffect(() => {
    const initializeTebra = async () => {
      try {
        console.log('🚀 Initializing Tebra service...');
        
        // Create Tebra service instance
        const tebraService = tebraServiceManager.createTebraService();
        
        // Test connection
        const connectionTest = await tebraServiceManager.testConnection();
        
        if (connectionTest.success) {
          console.log('✅ Tebra service initialized successfully');
          setTebraInitialized(true);
        } else {
          console.warn('⚠️ Tebra service initialization failed:', connectionTest.error);
          // Continue without Tebra - the app will still work with fallback services
          setTebraInitialized(false);
        }
      } catch (error) {
        console.error('❌ Error initializing Tebra service:', error);
        // Continue without Tebra - the app will still work with fallback services
        setTebraInitialized(false);
      }
    };

    initializeTebra();
  }, []);

  // Test Tebra connection handler
  const handleTestTebraConnection = async () => {
    try {
      const result = await tebraServiceManager.testConnection();
      if (result.success) {
        console.log('✅ Tebra connection test successful');
        setTebraInitialized(true);
      } else {
        console.error('❌ Tebra connection test failed:', result.error);
        setTebraInitialized(false);
      }
    } catch (error) {
      console.error('❌ Error testing Tebra connection:', error);
      setTebraInitialized(false);
    }
  };

  const [calendarState, setCalendarState] = useState<CalendarState>({
    currentDate: new Date(),
    view: 'month',
    selectedDate: null,
    appointments: sampleAppointments,
    showBookingModal: false,
    editingAppointment: null,
  });

  const [selectedTime, setSelectedTime] = useState<string | undefined>();
  
  const userAppointments = isAuthenticated && customer
    ? calendarState.appointments.filter(apt => (
        apt.patientEmail === customer.email || 
        apt.patientName === `${customer.firstName} ${customer.lastName}`
      ))
    : calendarState.appointments;

  const handleDateChange = (date: Date) => {
    setCalendarState(prev => ({
      ...prev,
      currentDate: date,
    }));
  };

  const handleViewChange = (view: CalendarView) => {
    setCalendarState(prev => ({
      ...prev,
      view,
    }));
  };

  const handleDateSelect = (date: Date) => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }

    setCalendarState(prev => ({
      ...prev,
      selectedDate: date,
      showBookingModal: true,
      editingAppointment: null,
    }));
    setSelectedTime(undefined);
  };

  const handleTimeSlotClick = (time: string) => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }

    setSelectedTime(time);
    setCalendarState(prev => ({
      ...prev,
      showBookingModal: true,
      editingAppointment: null,
    }));
  };

  const handleAppointmentClick = async (appointment: Appointment) => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    
    // Show loading state immediately
    setCalendarState(prev => ({
      ...prev,
      editingAppointment: appointment,
      showBookingModal: true,
    }));
    
    // Fetch the latest appointment details from Tebra
    try {
      console.log('📋 Fetching latest appointment details for:', appointment.id);
      const services = tebraServiceManager.getServices();
      const appointmentService = services.appointment;
      
      if (appointmentService) {
        const result = await appointmentService.getAppointment(appointment.id);
        
        if (result.success && result.appointment) {
          console.log('✅ Latest appointment details loaded:', result.appointment);
          setCalendarState(prev => ({
            ...prev,
            editingAppointment: result.appointment,
          }));
        } else {
          console.log('ℹ️ Using local appointment data (Tebra fetch failed):', result.error);
          // Keep the local appointment data that was already set
        }
      } else {
        console.log('ℹ️ No appointment service available, using local data');
        // Keep the local appointment data that was already set
      }
    } catch (error) {
      console.error('❌ Error fetching appointment details:', error);
      // Keep the local appointment data that was already set
    }
  };

  const handleNewAppointment = () => {
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    
    if (!isAuthenticated) {
      setShowAuthModal(true);
      return;
    }

    setCalendarState(prev => ({
      ...prev,
      selectedDate: new Date(),
      showBookingModal: true,
      editingAppointment: null,
    }));
    setSelectedTime(undefined);
  };

  const handleSaveAppointment = async (appointmentData: Omit<Appointment, 'id'>) => {
    setCalendarState(prev => {
      const newAppointments = [...prev.appointments];
      
      if (prev.editingAppointment) {
        // Update existing appointment
        const index = newAppointments.findIndex(apt => apt.id === prev.editingAppointment!.id);
        if (index !== -1) {
          newAppointments[index] = {
            ...appointmentData,
            id: prev.editingAppointment.id,
          };
        }
      } else {
        // Create new appointment
        const newAppointment: Appointment = {
          ...appointmentData,
          id: Date.now().toString(),
        };
        newAppointments.push(newAppointment);
      }

      return {
        ...prev,
        appointments: newAppointments,
        showBookingModal: false,
        editingAppointment: null,
        selectedDate: null,
      };
    });
    setSelectedTime(undefined);

    // If we updated an appointment, fetch the latest data from Tebra to ensure consistency
    if (calendarState.editingAppointment) {
      try {
        console.log('🔄 Refreshing appointment data after update:', calendarState.editingAppointment.id);
        const services = tebraServiceManager.getServices();
        const appointmentService = services.appointment;
        
        if (appointmentService) {
          const result = await appointmentService.getAppointment(calendarState.editingAppointment.id);
          
          if (result.success && result.appointment) {
            console.log('✅ Appointment data refreshed from Tebra');
            // Update the appointment in the calendar state with the latest data
            setCalendarState(prev => ({
              ...prev,
              appointments: prev.appointments.map(apt => 
                apt.id === calendarState.editingAppointment!.id 
                  ? result.appointment 
                  : apt
              ),
            }));
          }
        }
      } catch (error) {
        console.error('❌ Error refreshing appointment data:', error);
        // Continue without refreshing - the local update is still valid
      }
    }
  };

  const handleCloseModal = () => {
    setCalendarState(prev => ({
      ...prev,
      showBookingModal: false,
      editingAppointment: null,
      selectedDate: null,
    }));
    setSelectedTime(undefined);
  };

  // Show loading state while authentication is being checked
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 bg-gradient-to-r from-pink-500 via-blue-400 to-blue-600 rounded-lg flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-sm">SX</span>
          </div>
          <p className="text-gray-600">Loading your healthcare dashboard...</p>
        </div>
      </div>
    );
  }

  // Show patient registration modal if needed
  if (isAuthenticated && needsPatientRegistration) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6 text-center">
            <div className="w-16 h-16 bg-pink-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-pink-500 text-2xl">🏥</span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Complete Your Patient Profile</h2>
            <p className="text-gray-600 mb-6">
              To access your appointments and healthcare services, please complete your patient registration.
            </p>
            <button
              onClick={() => setShowAuthModal(true)}
              className="px-6 py-3 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-colors font-medium"
            >
              Complete Registration
            </button>
          </div>
        </div>
      </div>
    );
  }

  const renderCalendarView = () => {
    switch (calendarState.view) {
      case 'month':
        return (
          <MonthView
            currentDate={calendarState.currentDate}
            appointments={userAppointments}
            onDateSelect={handleDateSelect}
            onAppointmentClick={handleAppointmentClick}
          />
        );
      case 'week':
        return (
          <WeekView
            currentDate={calendarState.currentDate}
            appointments={userAppointments}
            onDateSelect={handleDateSelect}
            onAppointmentClick={handleAppointmentClick}
          />
        );
      case 'day':
        return (
          <DayView
            currentDate={calendarState.currentDate}
            appointments={userAppointments}
            onAppointmentClick={handleAppointmentClick}
            onTimeSlotClick={handleTimeSlotClick}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header onAuthClick={() => setShowAuthModal(true)} />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {!isAuthenticated && (
          <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-blue-900 mb-1">
                  Welcome to SXRX Healthcare
                </h3>
                <p className="text-blue-700">
                  Sign in to book appointments and manage your healthcare schedule
                </p>
              </div>
              <button
                onClick={() => setShowAuthModal(true)}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                Sign In
              </button>
            </div>
          </div>
        )}
        
        {isAuthenticated && customer && (
          <div className="mb-6 bg-gradient-to-r from-pink-50 to-blue-50 border border-pink-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  Welcome back, {customer.firstName}!
                </h3>
                <p className="text-gray-600">
                  Manage your healthcare appointments and schedule new consultations
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">Your appointments</p>
                <p className="text-2xl font-bold text-pink-500">{userAppointments.length}</p>
              </div>
            </div>
          </div>
        )}
        
        <CalendarHeader
          currentDate={calendarState.currentDate}
          view={calendarState.view}
          onDateChange={handleDateChange}
          onViewChange={handleViewChange}
          onNewAppointment={handleNewAppointment}
        />
        
        <div className="mt-6">
          {renderCalendarView()}
        </div>
      </main>

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onAppointmentsLoaded={handleAppointmentsLoaded}
        startWithPatientRegistration={isAuthenticated && needsPatientRegistration}
      />
      
      <AppointmentModal
        isOpen={calendarState.showBookingModal}
        onClose={handleCloseModal}
        onSave={handleSaveAppointment}
        appointment={calendarState.editingAppointment}
        selectedDate={calendarState.selectedDate || undefined}
        selectedTime={selectedTime}
      />

      <TebraStatus 
        isInitialized={tebraInitialized}
        onTestConnection={handleTestTebraConnection}
      />

      {/* Development: Shopify Test Component - Remove in production */}
      {!isAuthenticated && (
        <div className="fixed bottom-20 right-4 z-50">
          <button
            onClick={() => {
              // Simple way to show Shopify test - you can enhance this
              const testComponent = document.createElement('div');
              testComponent.innerHTML = `
                <div style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 9999; display: flex; align-items: center; justify-content: center;">
                  <div style="background: white; padding: 20px; border-radius: 8px; max-width: 80%; max-height: 80%; overflow: auto;">
                    <h2>Shopify API Test</h2>
                    <p>Check the console for test results or use the troubleshooting guide.</p>
                    <button onclick="this.parentElement.parentElement.remove()" style="margin-top: 10px; padding: 8px 16px; background: #3b82f6; color: white; border: none; border-radius: 4px;">Close</button>
                  </div>
                </div>
              `;
              document.body.appendChild(testComponent);
            }}
            className="px-3 py-2 bg-yellow-500 hover:bg-yellow-600 text-white text-sm rounded-lg shadow-lg"
          >
            Test Shopify
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
import React, { useEffect, useState } from 'react';
import { useShopifyAuth } from '../hooks/useShopifyAuth';
import { useAppointments } from '../hooks/useAppointments';
import { tebraServiceManager } from '../services/tebraServiceManager';
import { documentService } from '../services/documentService';
// This is an example component showing how to integrate Tebra services
// You would integrate this logic into your existing App.tsx and components

const TebraIntegrationExample: React.FC = () => {
  const { isAuthenticated, patient } = useShopifyAuth();
  const {
    appointments,
    availableSlots,
    providers,
    serviceLocations,
    // appointmentReasons, // Currently unused
    loading,
    error,
    loadAppointments,
    loadAvailableSlots,
    createAppointment,
    loadProviders,
    loadServiceLocations,
    loadAppointmentReasons
  } = useAppointments();

  const [tebraStatus, setTebraStatus] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedProvider, setSelectedProvider] = useState<string>('');
  const [selectedServiceLocation, setSelectedServiceLocation] = useState<string>('');

  // Initialize Tebra services when component mounts
  useEffect(() => {
    const initializeTebra = async () => {
      try {
        console.log('🚀 Initializing Tebra services...');
        
        // In a real application, you would inject the Tebra service here
        // For example: tebraServiceManager.setTebraService(tebraServiceInstance);
        
        // Test connection
        const connectionTest = await tebraServiceManager.testConnection();
        setTebraStatus(connectionTest);
        
        if (connectionTest.success) {
          console.log('✅ Tebra services initialized successfully');
          
          // Load initial data
          await loadProviders();
          await loadServiceLocations();
          await loadAppointmentReasons(import.meta.env.VITE_TEBRA_PRACTICE_ID || '1');
        } else {
          console.error('❌ Tebra services initialization failed:', connectionTest.error);
        }
      } catch (error) {
        console.error('❌ Error initializing Tebra services:', error);
      }
    };

    initializeTebra();
  }, [loadProviders, loadServiceLocations, loadAppointmentReasons]);

  // Load patient appointments when authenticated
  useEffect(() => {
    if (isAuthenticated && patient?.id) {
      console.log('📋 Loading appointments for patient:', patient.id);
      loadAppointments(patient.id);
    }
  }, [isAuthenticated, patient?.id, loadAppointments]);

  // Load available slots when date is selected
  useEffect(() => {
    if (selectedDate && patient?.id) {
      const startDate = new Date(selectedDate);
      const endDate = new Date(selectedDate);
      endDate.setDate(endDate.getDate() + 1);

      loadAvailableSlots({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        providerId: selectedProvider || undefined,
        serviceLocationId: selectedServiceLocation || undefined
      });
    }
  }, [selectedDate, selectedProvider, selectedServiceLocation, patient?.id, loadAvailableSlots]);

  const handleBookAppointment = async (slot: any) => {
    if (!patient?.id) {
      alert('Patient information not available');
      return;
    }

    try {
      const result = await createAppointment({
        patientId: patient.id,
        startTime: slot.startTime,
        endTime: slot.endTime,
        providerId: slot.providerId,
        serviceLocationId: slot.serviceLocationId,
        appointmentType: 'General Consultation',
        notes: 'Booked via SXRX platform'
      });

      if (result.success) {
        alert('Appointment booked successfully!');
        // Refresh appointments
        loadAppointments(patient.id);
      } else {
        alert(`Failed to book appointment: ${result.error}`);
      }
    } catch (error) {
      console.error('Error booking appointment:', error);
      alert('Error booking appointment');
    }
  };

  const handleDocumentUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !patient?.id) return;

    try {
      const result = await documentService.uploadDocument(
        patient.id,
        file,
        'Medical Records',
        'Uploaded via SXRX platform'
      );

      if (result.success) {
        alert('Document uploaded successfully!');
      } else {
        alert(`Failed to upload document: ${result.error}`);
      }
    } catch (error) {
      console.error('Error uploading document:', error);
      alert('Error uploading document');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="p-6 text-center">
        <h2 className="text-xl font-semibold mb-4">Please sign in to access Tebra services</h2>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Tebra Integration Example</h1>
      
      {/* Tebra Status */}
      <div className="mb-6 p-4 bg-gray-100 rounded-lg">
        <h3 className="text-lg font-semibold mb-2">Tebra Service Status</h3>
        {tebraStatus ? (
          <div className={`p-2 rounded ${tebraStatus.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
            {tebraStatus.success ? '✅ Connected' : `❌ ${tebraStatus.error}`}
          </div>
        ) : (
          <div className="p-2 rounded bg-yellow-100 text-yellow-800">🔄 Initializing...</div>
        )}
      </div>

      {/* Patient Information */}
      {patient && (
        <div className="mb-6 p-4 bg-blue-50 rounded-lg">
          <h3 className="text-lg font-semibold mb-2">Patient Information</h3>
          <p><strong>Name:</strong> {patient.firstName} {patient.lastName}</p>
          <p><strong>Email:</strong> {patient.email}</p>
          <p><strong>Phone:</strong> {patient.phone}</p>
          <p><strong>Patient ID:</strong> {patient.id}</p>
        </div>
      )}

      {/* Appointment Booking */}
      <div className="mb-6 p-4 bg-white border rounded-lg">
        <h3 className="text-lg font-semibold mb-4">Book Appointment</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1">Date</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full p-2 border rounded"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">Provider</label>
            <select
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value)}
              className="w-full p-2 border rounded"
            >
              <option value="">Any Provider</option>
              {providers.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.fullName}
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">Service Location</label>
            <select
              value={selectedServiceLocation}
              onChange={(e) => setSelectedServiceLocation(e.target.value)}
              className="w-full p-2 border rounded"
            >
              <option value="">Any Location</option>
              {serviceLocations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Available Slots */}
        {loading && <div className="text-center py-4">Loading available slots...</div>}
        {error && <div className="text-red-600 py-4">Error: {error}</div>}
        
        {availableSlots.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {availableSlots.map((slot, index) => (
              <div key={index} className="p-3 border rounded-lg hover:bg-gray-50">
                <p><strong>Time:</strong> {new Date(slot.startTime).toLocaleTimeString()} - {new Date(slot.endTime).toLocaleTimeString()}</p>
                <p><strong>Provider:</strong> {slot.providerName}</p>
                <p><strong>Location:</strong> {slot.serviceLocationName}</p>
                <button
                  onClick={() => handleBookAppointment(slot)}
                  className="mt-2 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                >
                  Book This Slot
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Current Appointments */}
      <div className="mb-6 p-4 bg-white border rounded-lg">
        <h3 className="text-lg font-semibold mb-4">Your Appointments</h3>
        {appointments.length > 0 ? (
          <div className="space-y-3">
            {appointments.map((appointment) => (
              <div key={appointment.id} className="p-3 border rounded">
                <p><strong>Date:</strong> {appointment.startTime.toLocaleDateString()}</p>
                <p><strong>Time:</strong> {appointment.startTime.toLocaleTimeString()} - {appointment.endTime.toLocaleTimeString()}</p>
                <p><strong>Type:</strong> {appointment.title}</p>
                <p><strong>Status:</strong> {appointment.status}</p>
                {appointment.description && <p><strong>Notes:</strong> {appointment.description}</p>}
              </div>
            ))}
          </div>
        ) : (
          <p>No appointments found.</p>
        )}
      </div>

      {/* Document Upload */}
      <div className="mb-6 p-4 bg-white border rounded-lg">
        <h3 className="text-lg font-semibold mb-4">Upload Document</h3>
        <input
          type="file"
          onChange={handleDocumentUpload}
          accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.txt"
          className="w-full p-2 border rounded"
        />
        <p className="text-sm text-gray-600 mt-2">
          Supported formats: PDF, Images, Word documents, Text files (Max 10MB)
        </p>
      </div>
    </div>
  );
};

export default TebraIntegrationExample;

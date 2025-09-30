import React, { useState, useEffect } from 'react';
import { X, User, Clock, Phone, Mail, FileText, AlertTriangle, CheckCircle } from 'lucide-react';
import { Appointment } from '../types/appointment';
import { useShopifyAuth } from '../hooks/useShopifyAuth';
import { tebraServiceManager } from '../services/tebraServiceManager';
import { appointmentService } from '../services/appointmentService';

interface AppointmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (appointment: Omit<Appointment, 'id'>) => void;
  appointment?: Appointment | null;
  selectedDate?: Date;
  selectedTime?: string;
}

const AppointmentModal: React.FC<AppointmentModalProps> = ({
  isOpen,
  onClose,
  onSave,
  appointment,
  selectedDate,
  selectedTime,
}) => {
  const { isAuthenticated, customer, patient } = useShopifyAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'womens-health' as Appointment['category'],
    patientName: '',
    patientEmail: '',
    patientPhone: '',
    date: '',
    startTime: '',
    endTime: '',
    status: 'scheduled' as Appointment['status'],
  });

  useEffect(() => {
    if (appointment) {
      setFormData({
        title: appointment.title,
        description: appointment.description || '',
        category: appointment.category,
        patientName: appointment.patientName,
        patientEmail: appointment.patientEmail || '',
        patientPhone: appointment.patientPhone || '',
        date: appointment.startTime.toISOString().split('T')[0],
        startTime: appointment.startTime.toTimeString().slice(0, 5),
        endTime: appointment.endTime.toTimeString().slice(0, 5),
        status: appointment.status,
      });
    } else if (selectedDate) {
      const dateStr = selectedDate.toISOString().split('T')[0];
      const startTimeStr = selectedTime || '09:00';
      const endTime = new Date();
      const [hours, minutes] = startTimeStr.split(':').map(Number);
      endTime.setHours(hours + 1, minutes, 0, 0);
      
      setFormData({
        title: '',
        description: '',
        category: 'womens-health',
        patientName: customer ? `${customer.firstName} ${customer.lastName}` : '',
        patientEmail: customer?.email || '',
        patientPhone: customer?.phone || '',
        date: dateStr,
        startTime: startTimeStr,
        endTime: endTime.toTimeString().slice(0, 5),
        status: 'scheduled',
      });
    }
  }, [appointment, selectedDate, selectedTime, customer]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    // Debug: Log current state
    console.log('🔍 AppointmentModal Debug Info:', {
      patient: patient,
      patientId: patient?.id,
      customer: customer,
      appointment: appointment,
      appointmentId: appointment?.id,
      formData: formData,
      isUpdate: !!appointment,
      hasTebraService: !!tebraServiceManager.getTebraService()
    });

    try {
      const startDateTime = new Date(`${formData.date}T${formData.startTime}`);
      const endDateTime = new Date(`${formData.date}T${formData.endTime}`);

      // Create appointment data for local state
      const appointmentData: Omit<Appointment, 'id'> & { id?: string } = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        patientName: formData.patientName,
        patientEmail: formData.patientEmail,
        patientPhone: formData.patientPhone,
        startTime: startDateTime,
        endTime: endDateTime,
        status: formData.status,
      };

      // Try to sync with Tebra if patient exists
      console.log('🔍 Checking patient and Tebra service:', {
        hasPatient: !!patient,
        patientId: patient?.id,
        hasTebraService: !!tebraServiceManager.getTebraService()
      });

      // Always try to create appointment in Tebra if service is available
      if (tebraServiceManager.getTebraService()) {
        try {
          const tebraService = tebraServiceManager.getTebraService();
          console.log('🔍 Tebra service available:', !!tebraService);
          if (tebraService) {
            const tebraAppointmentData = {
              id: appointment?.id || '', // Use existing ID for updates, empty for new appointments
              startTime: startDateTime.toISOString(),
              endTime: endDateTime.toISOString(),
              patientId: patient?.id || '', // Leave empty if no patient - Tebra might handle this
              appointmentType: formData.category,
              appointmentReason: formData.title,
              notes: formData.description,
              status: formData.status === 'scheduled' ? 'Scheduled' : formData.status,
              confirmationStatus: 'Pending'
            };

            if (appointment && appointment.id) {
              // Update existing appointment using appointment service
              console.log('✏️ Updating appointment via appointment service:', appointment.id);
              console.log('📤 Sending update data:', tebraAppointmentData);
              
              const updateResult = await appointmentService.updateAppointment(appointment.id, {
                startTime: startDateTime.toISOString(),
                endTime: endDateTime.toISOString(),
                appointmentType: formData.category,
                notes: formData.description,
                status: formData.status === 'scheduled' ? 'Scheduled' : formData.status
              });
              
              if (updateResult.success) {
                console.log('✅ Appointment updated successfully via appointment service:', appointment.id);
                appointmentData.id = appointment.id;
              } else {
                console.warn('⚠️ Appointment service update failed, trying direct Tebra update:', updateResult.error);
                // Fallback to direct Tebra service call
                await tebraService.updateAppointment(appointment.id, tebraAppointmentData);
                console.log('✅ Tebra appointment updated successfully (fallback):', appointment.id);
                appointmentData.id = appointment.id;
              }
            } else {
              // Create new appointment using appointment service
              if (patient?.id) {
                console.log('📅 Creating appointment via appointment service for patient:', patient.id);
              } else {
                console.log('📅 Creating appointment via appointment service without patient ID (new patient)');
              }
              console.log('📤 Sending create data:', tebraAppointmentData);
              
              const createResult = await appointmentService.createAppointment({
                patientId: patient?.id || '',
                startTime: startDateTime.toISOString(),
                endTime: endDateTime.toISOString(),
                appointmentType: formData.category,
                appointmentReason: formData.title,
                notes: formData.description
              });
              
              if (createResult.success && createResult.appointment) {
                console.log('✅ Appointment created successfully via appointment service:', createResult.appointment.id);
                appointmentData.id = createResult.appointment.id;
              } else {
                console.warn('⚠️ Appointment service creation failed, trying direct Tebra creation:', createResult.error);
                // Fallback to direct Tebra service call
                const tebraResult = await tebraService.createAppointment(tebraAppointmentData);
                console.log('✅ Tebra appointment created successfully (fallback):', tebraResult.id);
                appointmentData.id = tebraResult.id;
              }
            }
          }
        } catch (tebraError) {
          console.warn('⚠️ Failed to sync appointment with Tebra, continuing with local operation:', tebraError);
          // Continue with local appointment creation/update even if Tebra fails
        }
      } else {
        console.log('ℹ️ No Tebra service available, performing local appointment operation only');
        console.log('🔍 Tebra service check details:', {
          hasTebraService: !!tebraServiceManager.getTebraService(),
          patient: patient,
          patientId: patient?.id
        });
      }

      // Save to local state (remove id if it exists since onSave expects Omit<Appointment, 'id'>)
      const { id, ...appointmentDataWithoutId } = appointmentData;
      onSave(appointmentDataWithoutId);
      
      // Show success message
      setSuccess(true);
      
      // Close modal after a brief delay
      setTimeout(() => {
        onClose();
        setSuccess(false);
      }, 1500);

    } catch (err) {
      console.error('❌ Error creating appointment:', err);
      setError(err instanceof Error ? err.message : 'Failed to create appointment');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  if (!isAuthenticated) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6 text-center">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Sign In Required</h3>
          <p className="text-gray-600 mb-6">Please sign in to your SXRX account to book appointments.</p>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            {appointment ? 'Edit Appointment' : 'New Appointment'}
          </h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center">
                <AlertTriangle className="w-5 h-5 text-red-600 mr-2" />
                <p className="text-sm text-red-600">{error}</p>
              </div>
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center">
                <CheckCircle className="w-5 h-5 text-green-600 mr-2" />
                <p className="text-sm text-green-600">
                  {appointment ? 'Appointment updated successfully!' : 'Appointment created successfully!'} {patient ? 'Synced with Tebra.' : 'Local appointment saved.'}
                </p>
              </div>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Appointment Title
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              placeholder="e.g., Annual Checkup"
              required
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category
            </label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value as Appointment['category'] })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
            >
              <option value="womens-health">Women's Health</option>
              <option value="mens-health">Men's Health</option>
              <option value="mental-health">Mental Health</option>
            </select>
          </div>

          {/* Patient Information */}
          <div className="space-y-4">
            <h4 className="flex items-center text-sm font-medium text-gray-700">
              <User className="w-4 h-4 mr-2" />
              Patient Information
            </h4>
            
            <input
              type="text"
              value={formData.patientName}
              onChange={(e) => !customer && setFormData({ ...formData, patientName: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              placeholder="Patient Name"
              disabled={!!customer}
              required
            />
            
            <div className="flex space-x-2">
              <div className="relative flex-1">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="email"
                  value={formData.patientEmail}
                  onChange={(e) => !customer && setFormData({ ...formData, patientEmail: e.target.value })}
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                  placeholder="Email"
                  disabled={!!customer}
                />
              </div>
              
              <div className="relative flex-1">
                <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="tel"
                  value={formData.patientPhone}
                  onChange={(e) => !customer && setFormData({ ...formData, patientPhone: e.target.value })}
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                  placeholder="Phone"
                  disabled={!!customer}
                />
              </div>
            </div>
          </div>

          {/* DateTime */}
          <div className="space-y-4">
            <h4 className="flex items-center text-sm font-medium text-gray-700">
              <Clock className="w-4 h-4 mr-2" />
              Schedule
            </h4>
            
            <div className="grid grid-cols-3 gap-3">
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                required
              />
              
              <input
                type="time"
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                required
              />
              
              <input
                type="time"
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                required
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
              <FileText className="w-4 h-4 mr-2" />
              Notes (Optional)
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              rows={3}
              placeholder="Additional notes or instructions..."
            />
          </div>

          {/* Status */}
          {appointment && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as Appointment['status'] })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              >
                <option value="scheduled">Scheduled</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          )}

          {/* Actions */}
          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || success}
              className="flex-1 px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  {appointment 
                    ? (patient ? 'Updating in Tebra...' : 'Updating...')
                    : (patient ? 'Creating in Tebra...' : 'Creating...')
                  }
                </>
              ) : success ? (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Success!
                </>
              ) : (
                <>
                  {appointment ? 'Update' : 'Book'} Appointment
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AppointmentModal;
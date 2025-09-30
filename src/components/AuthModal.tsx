import React, { useState, useEffect } from 'react';
import { X, User, Mail, Lock, Phone, Eye, EyeOff, Heart, AlertTriangle } from 'lucide-react';
import { useShopifyAuth } from '../hooks/useShopifyAuth';
import { patientService } from '../services/patientService';
import { appointmentService } from '../services/appointmentService';
import { patientStorageService } from '../services/patientStorage';
import { CreatePatientData } from '../types/patient';
import { Appointment } from '../types/appointment';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAppointmentsLoaded?: (appointments: Appointment[]) => void;
  startWithPatientRegistration?: boolean;
}

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onAppointmentsLoaded, startWithPatientRegistration = false }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showPatientRegistration, setShowPatientRegistration] = useState(false);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    phone: '',
    acceptsMarketing: false,
  });
  const [patientData, setPatientData] = useState<CreatePatientData>({
    email: '',
    firstName: '',
    lastName: '',
    phone: '',
    dateOfBirth: '',
    gender: 'prefer-not-to-say',
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'US'
    },
    emergencyContact: {
      name: '',
      relationship: '',
      phone: '',
      email: ''
    }
  });

  const { login, register, loading, error, clearError, completePatientRegistration, customer } = useShopifyAuth();

  // Set up patient registration when modal opens with startWithPatientRegistration prop
  useEffect(() => {
    if (isOpen && startWithPatientRegistration && customer) {
      // Pre-populate patient data with customer information
      setPatientData(prev => ({
        ...prev,
        email: customer.email,
        firstName: customer.firstName || '',
        lastName: customer.lastName || '',
        phone: customer.phone || '',
      }));
      setShowPatientRegistration(true);
    }
  }, [isOpen, startWithPatientRegistration, customer]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    if (isLogin) {
      const result = await login({
        email: formData.email,
        password: formData.password,
      });
      
      if (result.success) {
        if (result.needsPatientRegistration) {
          // Debug: Log the customer data received
          console.log('Login - Customer data received:', result.customer);
          console.log('Login - Form data:', formData);
          
          // User needs to complete patient registration
          setPatientData(prev => ({
            ...prev,
            email: formData.email,
            firstName: result.customer?.firstName || '',
            lastName: result.customer?.lastName || '',
            phone: result.customer?.phone || formData.phone,
          }));
          setShowPatientRegistration(true);
        } else {
          // User is fully registered, close modal
          onClose();
          resetForm();
        }
      }
    } else {
      const result = await register({
        email: formData.email,
        password: formData.password,
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
        acceptsMarketing: formData.acceptsMarketing,
      });
      
      if (result.success) {
        if (result.needsPatientRegistration) {
          // Debug: Log the customer data received
          console.log('Register - Customer data received:', result.customer);
          console.log('Register - Form data:', formData);
          
          // New user needs to complete patient registration
          setPatientData(prev => ({
            ...prev,
            email: formData.email,
            firstName: result.customer?.firstName || formData.firstName,
            lastName: result.customer?.lastName || formData.lastName,
            phone: result.customer?.phone || formData.phone,
          }));
          setShowPatientRegistration(true);
        } else {
          // User is fully registered, close modal
          onClose();
          resetForm();
        }
      }
    }
  };

  const resetForm = () => {
    setFormData({
      email: '',
      password: '',
      firstName: '',
      lastName: '',
      phone: '',
      acceptsMarketing: false,
    });
    setPatientData({
      email: '',
      firstName: '',
      lastName: '',
      phone: '',
      dateOfBirth: '',
      gender: 'prefer-not-to-say',
      address: {
        street: '',
        city: '',
        state: '',
        zipCode: '',
        country: 'US'
      },
      emergencyContact: {
        name: '',
        relationship: '',
        phone: '',
        email: ''
      }
    });
    setShowPatientRegistration(false);
    setRegistrationSuccess(false);
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    clearError();
    resetForm();
  };

  const handlePatientInputChange = (field: string, value: any) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setPatientData(prev => ({
        ...prev,
        [parent]: {
          ...(prev[parent as keyof CreatePatientData] as any),
          [child]: value
        }
      }));
    } else {
      setPatientData(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  const handlePatientRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    // Debug: Log the patient data being sent
    console.log('Patient registration data:', patientData);
    console.log('Required fields check:', {
      firstName: patientData.firstName,
      lastName: patientData.lastName,
      email: patientData.email,
      phone: patientData.phone
    });

    // Validate required fields
    if (!patientData.firstName || !patientData.lastName || !patientData.email) {
      console.error('Missing required fields:', {
        firstName: patientData.firstName,
        lastName: patientData.lastName,
        email: patientData.email
      });
      return;
    }

    try {
      const result = await patientService.createPatient(patientData);
      
      if (result.success) {
        console.log('✅ Patient registration successful!', result.patient);
        
        // Store patient data in storage
        if (result.patient) {
          console.log('💾 Storing newly registered patient data:', result.patient.id);
          patientStorageService.storePatientData(result.patient as any);
          patientStorageService.storePatientSession(result.patient as any);
        }
        
        completePatientRegistration(result.patient);
        setRegistrationSuccess(true)
        
        // Fetch appointments for the newly registered patient
        if (result.patient?.id && onAppointmentsLoaded) {
          try {
            console.log('📋 Fetching appointments for newly registered patient:', result.patient.id);
            const appointmentsResult = await appointmentService.getPatientAppointments(result.patient.id);
            
            if (appointmentsResult.success && appointmentsResult.appointment) {
              const appointments = Array.isArray(appointmentsResult.appointment) ? appointmentsResult.appointment : [];
              console.log('✅ Appointments loaded successfully:', appointments.length);
              console.log('📅 Appointments data:', appointments);
              onAppointmentsLoaded(appointments);
            } else {
              console.log('ℹ️ No appointments found for new patient or failed to load');
              onAppointmentsLoaded([]);
            }
          } catch (appointmentError) {
            console.error('❌ Error fetching appointments after registration:', appointmentError);
            // Still proceed with registration success, just without appointments
            onAppointmentsLoaded([]);
          }
        } else {
          console.log('ℹ️ Skipping appointment fetch - no patient ID or callback provided');
        }
        
        // Show success message briefly before closing
        setRegistrationSuccess(true);
        setTimeout(() => {
          onClose();
          resetForm();
        }, 1500); // Show success message for 1.5 seconds
      } else {
        console.error('❌ Patient registration failed:', result.error);
        // Error will be shown in the error display
      }
    } catch (err) {
      console.error('❌ Patient registration error:', err);
      // Error will be shown in the error display
    }
  };

  const skipPatientRegistration = () => {
    completePatientRegistration(null);
    onClose();
    resetForm();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            {showPatientRegistration 
              ? 'Complete Your Patient Registration' 
              : (isLogin ? 'Sign In to SXRX' : 'Create SXRX Account')
            }
          </h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!showPatientRegistration ? (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            {!isLogin && (
              <div className="grid grid-cols-2 gap-3">
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                    placeholder="First Name"
                    required={!isLogin}
                  />
                </div>
                
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                    placeholder="Last Name"
                    required={!isLogin}
                  />
                </div>
              </div>
            )}

            <div className="relative">
              <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                placeholder="Email Address"
                required
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                placeholder="Password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {!isLogin && (
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                  placeholder="Phone Number (Optional)"
                />
              </div>
            )}

            {!isLogin && (
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="acceptsMarketing"
                  checked={formData.acceptsMarketing}
                  onChange={(e) => setFormData({ ...formData, acceptsMarketing: e.target.checked })}
                  className="w-4 h-4 text-pink-500 border-gray-300 rounded focus:ring-pink-500"
                />
                <label htmlFor="acceptsMarketing" className="ml-2 text-sm text-gray-600">
                  I'd like to receive health tips and updates via email
                </label>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Please wait...' : (isLogin ? 'Sign In' : 'Create Account')}
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={toggleMode}
                className="text-sm text-pink-500 hover:text-pink-600 transition-colors"
              >
                {isLogin 
                  ? "Don't have an account? Sign up" 
                  : 'Already have an account? Sign in'
                }
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handlePatientRegistration} className="p-6 space-y-6">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            {registrationSuccess && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <Heart className="w-5 h-5 text-green-600" />
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-green-800">
                      Registration Successful!
                    </h3>
                    <p className="text-sm text-green-700 mt-1">
                      Your patient profile has been created successfully. The modal will close shortly.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="text-center mb-6">
              <Heart className="w-12 h-12 text-pink-500 mx-auto mb-2" />
              <h4 className="text-lg font-semibold text-gray-900">Complete Your Patient Profile</h4>
              <p className="text-sm text-gray-600">Help us provide better care with your information</p>
            </div>

            {/* Basic Information */}
            <div className="space-y-4">
              <h5 className="font-medium text-gray-900">Basic Information</h5>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    First Name *
                  </label>
                  <input
                    type="text"
                    value={patientData.firstName}
                    onChange={(e) => handlePatientInputChange('firstName', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    value={patientData.lastName}
                    onChange={(e) => handlePatientInputChange('lastName', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  value={patientData.email}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
                  disabled
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={patientData.phone}
                  onChange={(e) => handlePatientInputChange('phone', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                  required
                />
              </div>
            </div>

            {/* Personal Details */}
            <div className="space-y-4">
              <h5 className="font-medium text-gray-900">Personal Details</h5>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date of Birth *
                </label>
                <input
                  type="date"
                  value={patientData.dateOfBirth}
                  onChange={(e) => handlePatientInputChange('dateOfBirth', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Gender *
                </label>
                <select
                  value={patientData.gender}
                  onChange={(e) => handlePatientInputChange('gender', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                  required
                >
                  <option value="prefer-not-to-say">Prefer not to say</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            {/* Address */}
            <div className="space-y-4">
              <h5 className="font-medium text-gray-900">Address *</h5>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Street Address
                </label>
                <input
                  type="text"
                  value={patientData.address?.street || ''}
                  onChange={(e) => handlePatientInputChange('address.street', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    City
                  </label>
                  <input
                    type="text"
                    value={patientData.address?.city || ''}
                    onChange={(e) => handlePatientInputChange('address.city', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    State
                  </label>
                  <input
                    type="text"
                    value={patientData.address?.state || ''}
                    onChange={(e) => handlePatientInputChange('address.state', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    ZIP Code
                  </label>
                  <input
                    type="text"
                    value={patientData.address?.zipCode || ''}
                    onChange={(e) => handlePatientInputChange('address.zipCode', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Country
                  </label>
                  <select
                    value={patientData.address?.country || 'US'}
                    onChange={(e) => handlePatientInputChange('address.country', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                  >
                    <option value="US">United States</option>
                    <option value="CA">Canada</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Emergency Contact */}
            <div className="space-y-4">
              <h5 className="font-medium text-gray-900">Emergency Contact (Optional)</h5>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name
                </label>
                <input
                  type="text"
                  value={patientData.emergencyContact?.name || ''}
                  onChange={(e) => handlePatientInputChange('emergencyContact.name', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Relationship
                  </label>
                  <select
                    value={patientData.emergencyContact?.relationship || ''}
                    onChange={(e) => handlePatientInputChange('emergencyContact.relationship', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                  >
                    <option value="">Select relationship</option>
                    <option value="spouse">Spouse</option>
                    <option value="parent">Parent</option>
                    <option value="child">Child</option>
                    <option value="sibling">Sibling</option>
                    <option value="friend">Friend</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={patientData.emergencyContact?.phone || ''}
                    onChange={(e) => handlePatientInputChange('emergencyContact.phone', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={patientData.emergencyContact?.email || ''}
                  onChange={(e) => handlePatientInputChange('emergencyContact.email', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start">
                <AlertTriangle className="w-5 h-5 text-blue-600 mt-0.5 mr-2 flex-shrink-0" />
                <div>
                  <h4 className="text-sm font-medium text-blue-800">Privacy Notice</h4>
                  <p className="text-sm text-blue-700 mt-1">
                    Your personal information is protected and will only be used for medical purposes. 
                    We follow HIPAA guidelines to ensure your privacy.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex space-x-4">
              <button
                type="button"
                onClick={skipPatientRegistration}
                disabled={loading || registrationSuccess}
                className="flex-1 px-4 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Skip for Now
              </button>
              <button
                type="submit"
                disabled={loading || registrationSuccess}
                className="flex-1 px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Creating...
                  </>
                ) : registrationSuccess ? (
                  <>
                    <Heart className="w-4 h-4 mr-2" />
                    Success!
                  </>
                ) : (
                  <>
                    <Heart className="w-4 h-4 mr-2" />
                    Complete Registration
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default AuthModal;
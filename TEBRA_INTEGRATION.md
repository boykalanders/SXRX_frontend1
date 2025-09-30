# Tebra Integration Guide

This document explains how to integrate Tebra SOAP API services with the SXRX healthcare platform.

## Overview

The Tebra integration provides seamless connectivity between Shopify e-commerce customers and Tebra healthcare management system. When users sign in through Shopify, the system automatically:

1. **Fetches or creates patient records** in Tebra
2. **Provides appointment booking** with real-time availability
3. **Manages documents** and medical records
4. **Synchronizes data** between platforms

## Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Shopify       │    │   SXRX Frontend  │    │   Tebra SOAP    │
│   Authentication│◄──►│   Services       │◄──►│   API           │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## Services

### 1. Patient Service (`src/services/patientService.ts`)
- **Purpose**: Manages patient records in Tebra
- **Key Methods**:
  - `createPatient()` - Creates new patient records
  - `getPatientByShopifyId()` - Retrieves patient by Shopify customer ID
  - `checkPatientExists()` - Verifies patient existence
  - `createPatientFromShopifyCustomer()` - Maps Shopify data to Tebra format

### 2. Appointment Service (`src/services/appointmentService.ts`)
- **Purpose**: Handles appointment scheduling and management
- **Key Methods**:
  - `getAvailableSlots()` - Fetches available appointment times
  - `createAppointment()` - Books new appointments
  - `getPatientAppointments()` - Retrieves patient's appointments
  - `updateAppointment()` - Modifies existing appointments
  - `cancelAppointment()` - Cancels appointments

### 3. Document Service (`src/services/documentService.ts`)
- **Purpose**: Manages medical documents and files
- **Key Methods**:
  - `createDocument()` - Uploads documents to Tebra
  - `deleteDocument()` - Removes documents
  - `uploadDocument()` - Handles file uploads with validation

### 4. Service Manager (`src/services/tebraServiceManager.ts`)
- **Purpose**: Coordinates all Tebra services
- **Key Methods**:
  - `setTebraService()` - Configures Tebra service instance
  - `testConnection()` - Validates all service connections
  - `healthCheck()` - Monitors service health

## Hooks

### useAppointments (`src/hooks/useAppointments.ts`)
React hook for managing appointment-related state and operations:

```typescript
const {
  appointments,
  availableSlots,
  providers,
  serviceLocations,
  loading,
  error,
  loadAppointments,
  loadAvailableSlots,
  createAppointment,
  updateAppointment,
  cancelAppointment
} = useAppointments();
```

## Authentication Flow

1. **User signs in** via Shopify
2. **System retrieves** Shopify customer data
3. **Patient lookup** in Tebra by Shopify customer ID
4. **If not found**: Creates new patient record in Tebra
5. **If found**: Retrieves existing patient data
6. **Returns** combined Shopify + Tebra patient information

## Appointment Booking Flow

1. **User selects** date and preferences
2. **System fetches** available slots from Tebra
3. **User chooses** preferred time slot
4. **System creates** appointment in Tebra
5. **Confirmation** sent to user

## Environment Variables

```env
# Tebra Configuration
REACT_APP_TEBRA_WSDL_URL=https://webservice.kareo.com/services/soap/2.1/KareoServices.svc?wsdl
REACT_APP_TEBRA_SOAP_ENDPOINT=https://webservice.kareo.com/services/soap/2.1/KareoServices.svc
REACT_APP_TEBRA_CUSTOMER_KEY=your_customer_key
REACT_APP_TEBRA_PASSWORD=your_password
REACT_APP_TEBRA_USER=your_username
REACT_APP_TEBRA_PRACTICE_NAME=SXRX Healthcare
REACT_APP_TEBRA_SOAP_NAMESPACE=http://www.kareo.com/api/schemas/
REACT_APP_TEBRA_USE_RAW_SOAP=true
REACT_APP_TEBRA_PRACTICE_ID=your_practice_id

# API Configuration
REACT_APP_API_URL=http://localhost:3001/api
```

## Usage Examples

### Basic Integration

```typescript
import { tebraServiceManager } from './services/tebraServiceManager';
import { useShopifyAuth } from './hooks/useShopifyAuth';
import { useAppointments } from './hooks/useAppointments';

function App() {
  const { isAuthenticated, patient } = useShopifyAuth();
  const { loadAvailableSlots, createAppointment } = useAppointments();

  useEffect(() => {
    // Initialize Tebra services
    tebraServiceManager.setTebraService(tebraServiceInstance);
  }, []);

  const handleBookAppointment = async (slot) => {
    if (patient?.id) {
      await createAppointment({
        patientId: patient.id,
        startTime: slot.startTime,
        endTime: slot.endTime,
        providerId: slot.providerId
      });
    }
  };

  return (
    // Your component JSX
  );
}
```

### Document Upload

```typescript
import { documentService } from './services/documentService';

const handleFileUpload = async (file: File, patientId: string) => {
  const result = await documentService.uploadDocument(
    patientId,
    file,
    'Medical Records',
    'Uploaded via SXRX platform'
  );

  if (result.success) {
    console.log('Document uploaded successfully');
  }
};
```

## Error Handling

All services include comprehensive error handling:

```typescript
try {
  const result = await appointmentService.createAppointment(data);
  if (result.success) {
    // Handle success
  } else {
    console.error('Appointment creation failed:', result.error);
  }
} catch (error) {
  console.error('Service error:', error);
}
```

## Testing

### Connection Test

```typescript
const testConnection = async () => {
  const result = await tebraServiceManager.testConnection();
  console.log('Connection status:', result.success);
};
```

### Health Check

```typescript
const healthCheck = async () => {
  const health = await tebraServiceManager.healthCheck();
  console.log('Services health:', health);
};
```

## Data Mapping

### Shopify Customer → Tebra Patient

```typescript
{
  shopifyCustomerId: customer.id,
  email: customer.email,
  firstName: customer.firstName,
  lastName: customer.lastName,
  phone: customer.phone,
  address: {
    street: customer.defaultAddress.address1,
    city: customer.defaultAddress.city,
    state: customer.defaultAddress.province,
    zipCode: customer.defaultAddress.zip,
    country: customer.defaultAddress.country
  }
}
```

### Tebra Appointment → SXRX Appointment

```typescript
{
  id: tebraAppointment.id,
  title: tebraAppointment.type,
  startTime: new Date(tebraAppointment.startTime),
  endTime: new Date(tebraAppointment.endTime),
  category: mapAppointmentTypeToCategory(tebraAppointment.type),
  status: mapTebraStatusToAppointmentStatus(tebraAppointment.status)
}
```

## Best Practices

1. **Always check service availability** before making calls
2. **Handle errors gracefully** with user-friendly messages
3. **Cache frequently accessed data** (providers, locations)
4. **Validate file uploads** before sending to Tebra
5. **Log all operations** for debugging and monitoring
6. **Use loading states** to improve user experience

## Troubleshooting

### Common Issues

1. **Connection Failed**
   - Check environment variables
   - Verify Tebra credentials
   - Test network connectivity

2. **Patient Not Found**
   - Verify Shopify customer ID mapping
   - Check Tebra external ID field
   - Ensure patient creation permissions

3. **No Available Slots**
   - Verify date range parameters
   - Check provider availability
   - Confirm service location settings

### Debug Mode

Enable detailed logging by setting:

```typescript
// In your service initialization
console.log('Tebra service config:', tebraServiceManager.getConfig());
console.log('Service status:', tebraServiceManager.getStatus());
```

## Security Considerations

1. **Never expose** Tebra credentials in frontend code
2. **Use environment variables** for all sensitive data
3. **Validate all inputs** before sending to Tebra
4. **Implement rate limiting** for API calls
5. **Log security events** for monitoring

## Performance Optimization

1. **Batch operations** when possible
2. **Cache provider/location data**
3. **Use pagination** for large datasets
4. **Implement retry logic** for failed requests
5. **Monitor API response times**

## Support

For technical support or questions about the Tebra integration:

1. Check the service logs for detailed error messages
2. Verify environment configuration
3. Test individual service connections
4. Review the Tebra SOAP API documentation
5. Contact the development team with specific error details

# Tebra Service Implementation Setup Guide

This guide will help you set up the complete Tebra SOAP API integration in your SXRX project.

## 🚀 Quick Start

### 1. Environment Variables

Create a `.env` file in your project root with the following variables:

```env
# Tebra SOAP Configuration
VITE_TEBRA_WSDL_URL=https://webservice.kareo.com/services/soap/2.1/KareoServices.svc?wsdl
VITE_TEBRA_SOAP_ENDPOINT=https://webservice.kareo.com/services/soap/2.1/KareoServices.svc
VITE_TEBRA_CUSTOMER_KEY=your_customer_key_here
VITE_TEBRA_PASSWORD=your_password_here
VITE_TEBRA_USER=your_username_here
VITE_TEBRA_PRACTICE_NAME=SXRX Healthcare
VITE_TEBRA_SOAP_NAMESPACE=http://www.kareo.com/api/schemas/
VITE_TEBRA_USE_RAW_SOAP=true
VITE_TEBRA_PRACTICE_ID=your_practice_id_here

# API Configuration
VITE_API_URL=http://localhost:3001/api
```

### 2. Backend Proxy Setup

Since browsers cannot directly make SOAP calls, you need a backend proxy. Here's how to set it up:

#### Option A: Use the Provided Backend Proxy

1. **Copy the backend files:**
   ```bash
   cp backend-proxy-example.js backend/server.js
   cp backend-package.json backend/package.json
   ```

2. **Install backend dependencies:**
   ```bash
   cd backend
   npm install
   ```

3. **Set up backend environment variables:**
   Create `backend/.env`:
   ```env
   TEBRA_SOAP_WSDL=https://webservice.kareo.com/services/soap/2.1/KareoServices.svc?wsdl
   TEBRA_SOAP_ENDPOINT=https://webservice.kareo.com/services/soap/2.1/KareoServices.svc
   TEBRA_CUSTOMER_KEY=your_customer_key_here
   TEBRA_PASSWORD=your_password_here
   TEBRA_USER=your_username_here
   TEBRA_PRACTICE_NAME=SXRX Healthcare
   TEBRA_SOAP_NAMESPACE=http://www.kareo.com/api/schemas/
   TEBRA_USE_RAW_SOAP=true
   PORT=3001
   ```

4. **Start the backend server:**
   ```bash
   npm start
   ```

#### Option B: Integrate with Existing Backend

If you already have a backend, integrate the Tebra proxy endpoints into your existing Express.js server.

### 3. Frontend Integration

The Tebra service is already integrated into your React app. Here's what's been added:

#### Services Created:
- `src/services/tebraService.ts` - Main Tebra service implementation
- `src/services/tebraServiceManager.ts` - Service coordination
- `src/services/patientService.ts` - Enhanced with Tebra integration
- `src/services/appointmentService.ts` - Enhanced with Tebra integration
- `src/services/documentService.ts` - Enhanced with Tebra integration

#### Hooks Created:
- `src/hooks/useAppointments.ts` - React hook for appointment management

#### Components Created:
- `src/components/TebraStatus.tsx` - Connection status indicator

#### App Integration:
- `src/App.tsx` - Updated with Tebra initialization

## 🔧 Configuration

### Tebra Credentials

You'll need to obtain the following from Tebra/Kareo:

1. **Customer Key** - Your unique customer identifier
2. **Username** - Your Tebra account username
3. **Password** - Your Tebra account password
4. **Practice ID** - Your practice identifier (optional)

### API Endpoints

The backend proxy provides these endpoints:

- `POST /api/tebra/test-connection` - Test Tebra connection
- `POST /api/tebra/patients` - Create patient
- `POST /api/tebra/patients/search` - Search patients
- `POST /api/tebra/availability` - Get available appointment slots
- `POST /api/tebra/appointments` - Create appointment
- `POST /api/tebra/providers` - Get providers
- `POST /api/tebra/appointment-reasons` - Get appointment reasons
- `POST /api/tebra/documents` - Create document
- `DELETE /api/tebra/documents/:id` - Delete document

## 🧪 Testing the Integration

### 1. Start the Backend Proxy

```bash
cd backend
npm start
```

You should see:
```
🚀 Backend proxy server running on port 3001
📡 Tebra SOAP endpoint: https://webservice.kareo.com/services/soap/2.1/KareoServices.svc
🏥 Practice: SXRX Healthcare
✅ Tebra service ready
```

### 2. Start the Frontend

```bash
npm start
```

### 3. Check the Tebra Status

Look for the Tebra status indicator in the bottom-right corner of your app:
- 🟢 **Green**: Connected to Tebra
- 🟡 **Yellow**: Disconnected (check credentials/network)

### 4. Test Connection

Click the "Test Connection" button in the status indicator to manually test the Tebra connection.

## 📋 Usage Examples

### Patient Management

```typescript
import { patientService } from './services/patientService';

// Create patient from Shopify customer
const result = await patientService.createPatientFromShopifyCustomer(shopifyCustomer);

// Check if patient exists
const exists = await patientService.checkPatientExists(shopifyCustomerId);

// Get patient by Shopify ID
const patient = await patientService.getPatientByShopifyId(shopifyCustomerId);
```

### Appointment Booking

```typescript
import { useAppointments } from './hooks/useAppointments';

const {
  availableSlots,
  createAppointment,
  loadAvailableSlots
} = useAppointments();

// Load available slots
await loadAvailableSlots({
  startDate: '2025-01-15',
  endDate: '2025-01-16',
  providerId: 'provider123'
});

// Book appointment
await createAppointment({
  patientId: 'patient123',
  startTime: '2025-01-15T10:00:00Z',
  endTime: '2025-01-15T11:00:00Z',
  providerId: 'provider123'
});
```

### Document Management

```typescript
import { documentService } from './services/documentService';

// Upload document
const result = await documentService.uploadDocument(
  patientId,
  file,
  'Medical Records',
  'Uploaded via SXRX platform'
);
```

## 🔍 Troubleshooting

### Common Issues

1. **"Tebra service not initialized"**
   - Check that the backend proxy is running
   - Verify environment variables are set correctly
   - Check browser console for connection errors

2. **"Connection test failed"**
   - Verify Tebra credentials are correct
   - Check network connectivity to Tebra endpoints
   - Ensure backend proxy can reach Tebra SOAP service

3. **"Patient not found"**
   - Verify Shopify customer ID mapping
   - Check Tebra external ID field configuration
   - Ensure patient creation permissions

4. **"No available slots"**
   - Verify date range parameters
   - Check provider availability in Tebra
   - Confirm service location settings

### Debug Mode

Enable detailed logging by checking the browser console. All Tebra operations are logged with emojis for easy identification:

- 🚀 Initialization
- 🔍 Searching
- ✅ Success
- ❌ Errors
- 📅 Appointments
- 👤 Patients
- 📄 Documents

### Health Check

Use the service manager to check the health of all services:

```typescript
import { tebraServiceManager } from './services/tebraServiceManager';

const health = await tebraServiceManager.healthCheck();
console.log('Services health:', health);
```

## 🔒 Security Considerations

1. **Never expose Tebra credentials in frontend code**
2. **Use environment variables for all sensitive data**
3. **Implement proper authentication on backend proxy**
4. **Validate all inputs before sending to Tebra**
5. **Use HTTPS in production**

## 📈 Performance Optimization

1. **Cache provider/location data**
2. **Implement request batching**
3. **Use pagination for large datasets**
4. **Monitor API response times**
5. **Implement retry logic for failed requests**

## 🆘 Support

If you encounter issues:

1. Check the browser console for detailed error messages
2. Verify all environment variables are set correctly
3. Test the backend proxy endpoints directly
4. Review the Tebra SOAP API documentation
5. Contact the development team with specific error details

## 📚 Additional Resources

- [Tebra SOAP API Documentation](https://help.tebra.com/)
- [Node.js SOAP Client Documentation](https://github.com/vpulim/node-soap)
- [Express.js Documentation](https://expressjs.com/)
- [React Hooks Documentation](https://reactjs.org/docs/hooks-intro.html)

---

**Note**: This implementation provides a complete integration between Shopify e-commerce and Tebra healthcare management. The system automatically handles patient creation, appointment booking, and document management with comprehensive error handling and fallback mechanisms.

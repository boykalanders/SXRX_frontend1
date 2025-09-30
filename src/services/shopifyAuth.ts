import Cookies from 'js-cookie';
import { patientService } from './patientService';
import type { 
  ShopifyCustomer, 
  ShopifyLoginCredentials, 
  ShopifyRegisterData 
} from '../types/shopify';

class ShopifyAuthService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
  }

  private async makeBackendRequest(endpoint: string, method: 'GET' | 'POST' = 'POST', body?: any, headers?: HeadersInit) {
    try {
      const url = `${this.baseUrl}${endpoint}`;
      
      // Get shopify access token from cookie
      const shopifyAccessToken = Cookies.get('shopify_access_token');
      console.log('🍪 ShopifyAuthService - Retrieved shopify_access_token:', shopifyAccessToken ? 'Present' : 'Not found');
      
      const requestOptions: RequestInit = {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(shopifyAccessToken && { 
            'shopify_access_token': shopifyAccessToken,
            'Authorization': `Bearer ${shopifyAccessToken}`
           }),
          ...headers,
        },
      };

      if (body && method === 'POST') {
        requestOptions.body = JSON.stringify(body);
      }

      const response = await fetch(url, requestOptions);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Request failed');
      }

      return data;
    } catch (error) {
      console.error('Backend API request failed:', error);
      throw error;
    }
  }

  async login(credentials: ShopifyLoginCredentials): Promise<{ accessToken: string; customer: ShopifyCustomer; patient?: any }> {
    const data = await this.makeBackendRequest('/shopify-storefront/login', 'POST', {
      email: credentials.email,
      password: credentials.password,
    });

    console.log('🔑 Login response data:', data);
    const accessToken = data.token;
    const expiresAt = data.expiresAt;
    const customer = data.customer;
    
    console.log('🔑 Extracted accessToken:', accessToken);
    console.log('🔑 Extracted expiresAt:', expiresAt);

    // Store access token in cookies
    const cookieOptions = {
      expires: new Date(expiresAt),
      secure: window.location.protocol === 'https:',
      sameSite: 'strict' as const,
    };
    console.log('🍪 Setting shopify_access_token cookie with options:', cookieOptions);
    Cookies.set('shopify_access_token', accessToken, cookieOptions);
    
    // Verify cookie was set
    const storedToken = Cookies.get('shopify_access_token');
    console.log('🍪 Cookie verification - stored token:', storedToken ? 'Present' : 'Not found');

    // Ensure patient record exists
    const patient = await this.ensurePatientExists(customer);

    return { accessToken, customer, patient };
  }

  async register(userData: ShopifyRegisterData): Promise<ShopifyCustomer> {
    const data = await this.makeBackendRequest('/shopify-storefront/register', 'POST', {
      email: userData.email,
      password: userData.password,
      firstName: userData.firstName,
      lastName: userData.lastName,
      phone: userData.phone,
      acceptsMarketing: userData.acceptsMarketing || false,
    });

    return data.customer;
  }

  async getCustomer(accessToken: string): Promise<ShopifyCustomer> {
    const data = await this.makeBackendRequest('/shopify-storefront/me', 'GET', undefined, {
      'Authorization': `Bearer ${accessToken}`
    });

    return data.customer;
  }

  async logout(accessToken: string): Promise<void> {
    try {
      await this.makeBackendRequest('/shopify-storefront/logout', 'POST', {
        accessToken
      });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Always remove the cookie
      Cookies.remove('shopify_access_token');
    }
  }

  getStoredAccessToken(): string | null {
    return Cookies.get('shopify_access_token') || null;
  }

  isTokenValid(token: string): boolean {
    // In a real implementation, you might want to validate the token
    // by making a request to Shopify or checking its expiration
    return typeof token === 'string' && token.length > 0;
  }

  async ensurePatientExists(customer: ShopifyCustomer): Promise<any> {
    try {
      console.log('🔍 Checking if patient record exists for Shopify customer...');
      console.log('📋 Retrieved Shopify customer:', {
        id: customer.id,
        email: customer.email,
        name: `${customer.firstName} ${customer.lastName}`
      });
      
      // Check if patient already exists and get patient details
      const patientResult = await patientService.getPatientByShopifyEmail(customer.email);
      console.log('🔍 Patient lookup result:', patientResult);
      
      if (patientResult.success && patientResult.patient) {
        console.log('✅ Patient record found:', {
          patientId: patientResult.patient.id,
          customerEmail: customer.email,
          shopifyCustomerId: customer.email
        });
        return patientResult.patient;
      } else {
        console.log('❌ Patient record not found - user needs to complete registration');
        // Return a special indicator that patient registration is needed
        return { needsRegistration: true, customer };
      }
    } catch (error) {
      console.error('❌ Error ensuring patient exists:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      });
      // Don't throw error here to avoid breaking the login flow
      return { needsRegistration: true, customer };
    }
  }
}

export const shopifyAuthService = new ShopifyAuthService();
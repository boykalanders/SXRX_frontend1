export interface ShopifyCustomer {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  acceptsMarketing: boolean;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  addresses: ShopifyAddress[];
}

export interface ShopifyAddress {
  id: string;
  firstName: string;
  lastName: string;
  company?: string;
  address1: string;
  address2?: string;
  city: string;
  province: string;
  country: string;
  zip: string;
  phone?: string;
}

export interface ShopifyAuthState {
  isAuthenticated: boolean;
  customer: ShopifyCustomer | null;
  patient: any | null; // Patient information from Tebra
  accessToken: string | null;
  loading: boolean;
  error: string | null;
  needsPatientRegistration: boolean; // Flag to show patient registration modal
}

export interface ShopifyLoginCredentials {
  email: string;
  password: string;
}

export interface ShopifyRegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  acceptsMarketing?: boolean;
}
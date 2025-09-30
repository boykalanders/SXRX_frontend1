// Patient data storage service for session/localStorage management

import { Patient } from '../types/patient';

export interface StoredPatientData extends Patient {
  lastLoginAt?: string;
}

class PatientStorageService {
  private readonly STORAGE_KEY = 'sxrx_patient_data';
  private readonly SESSION_KEY = 'sxrx_patient_session';

  // Store patient data in localStorage (persistent across browser sessions)
  storePatientData(patient: Patient | StoredPatientData): void {
    try {
      const patientData: StoredPatientData = {
        ...patient,
        lastLoginAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(patientData));
      console.log('💾 Patient data stored in localStorage:', patientData.id);
    } catch (error) {
      console.error('❌ Error storing patient data in localStorage:', error);
    }
  }

  // Store patient data in sessionStorage (temporary, cleared when browser closes)
  storePatientSession(patient: Patient | StoredPatientData): void {
    try {
      const patientData: StoredPatientData = {
        ...patient,
        lastLoginAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      sessionStorage.setItem(this.SESSION_KEY, JSON.stringify(patientData));
      console.log('💾 Patient data stored in sessionStorage:', patientData.id);
    } catch (error) {
      console.error('❌ Error storing patient data in sessionStorage:', error);
    }
  }

  // Retrieve patient data from localStorage
  getStoredPatientData(): StoredPatientData | null {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const patientData = JSON.parse(stored) as StoredPatientData;
        console.log('📖 Patient data retrieved from localStorage:', patientData.id);
        return patientData;
      }
    } catch (error) {
      console.error('❌ Error retrieving patient data from localStorage:', error);
    }
    return null;
  }

  // Retrieve patient data from sessionStorage
  getStoredPatientSession(): StoredPatientData | null {
    try {
      const stored = sessionStorage.getItem(this.SESSION_KEY);
      if (stored) {
        const patientData = JSON.parse(stored) as StoredPatientData;
        console.log('📖 Patient data retrieved from sessionStorage:', patientData.id);
        return patientData;
      }
    } catch (error) {
      console.error('❌ Error retrieving patient data from sessionStorage:', error);
    }
    return null;
  }

  // Get patient data (prefer sessionStorage, fallback to localStorage)
  getPatientData(): StoredPatientData | null {
    // First try sessionStorage (more recent)
    const sessionData = this.getStoredPatientSession();
    if (sessionData) {
      return sessionData;
    }

    // Fallback to localStorage
    return this.getStoredPatientData();
  }

  // Update patient data in both storages
  updatePatientData(updates: Partial<Patient> | Partial<StoredPatientData>): void {
    const existingData = this.getPatientData();
    if (existingData) {
      const updatedData: StoredPatientData = {
        ...existingData,
        ...updates,
        updatedAt: new Date().toISOString()
      };
      
      this.storePatientData(updatedData);
      this.storePatientSession(updatedData);
      console.log('🔄 Patient data updated in storage:', updatedData.id);
    }
  }

  // Clear patient data from both storages
  clearPatientData(): void {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
      sessionStorage.removeItem(this.SESSION_KEY);
      console.log('🗑️ Patient data cleared from storage');
    } catch (error) {
      console.error('❌ Error clearing patient data from storage:', error);
    }
  }

  // Check if patient data exists
  hasPatientData(): boolean {
    return this.getPatientData() !== null;
  }

  // Get patient ID from storage
  getPatientId(): string | null {
    const patientData = this.getPatientData();
    return patientData?.id || null;
  }

  // Check if stored patient data is recent (within last 24 hours)
  isPatientDataRecent(): boolean {
    const patientData = this.getPatientData();
    if (!patientData?.lastLoginAt) {
      return false;
    }

    const lastLogin = new Date(patientData.lastLoginAt);
    const now = new Date();
    const hoursDiff = (now.getTime() - lastLogin.getTime()) / (1000 * 60 * 60);
    
    return hoursDiff < 24; // Consider data recent if within 24 hours
  }

  // Validate stored patient data structure
  isValidPatientData(data: any): data is StoredPatientData {
    return (
      data &&
      typeof data.id === 'string' &&
      typeof data.email === 'string' &&
      typeof data.firstName === 'string' &&
      typeof data.lastName === 'string'
    );
  }
}

export const patientStorageService = new PatientStorageService();

export interface DocumentData {
  patientId: string;
  documentName: string;
  documentType: string;
  fileContent: string; // Base64 encoded
  fileName: string;
  documentDate: string;
  notes?: string;
  practiceId?: string;
}

export interface DocumentServiceResponse {
  success: boolean;
  document?: any;
  error?: string;
}

class DocumentService {
  // private baseUrl: string; // Reserved for future REST API fallback
  private tebraService: any;

  constructor() {
    // this.baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
    this.tebraService = null;
  }

  // Set Tebra service instance
  setTebraService(tebraService: any) {
    this.tebraService = tebraService;
  }

  // Note: makeRequest method kept for future REST API fallback implementation
  // private async makeRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
  //   // Implementation for REST API fallback
  // }

  // Create document using Tebra
  async createDocument(documentData: DocumentData): Promise<DocumentServiceResponse> {
    if (!this.tebraService) {
      return {
        success: false,
        error: 'Tebra service not available'
      };
    }

    try {
      console.log('📄 Creating document in Tebra:', {
        patientId: documentData.patientId,
        documentName: documentData.documentName,
        fileName: documentData.fileName
      });

      const tebraDocumentData = {
        patientId: documentData.patientId,
        documentDate: documentData.documentDate,
        documentNotes: documentData.notes,
        fileContent: documentData.fileContent,
        fileName: documentData.fileName,
        label: documentData.documentType,
        name: documentData.documentName,
        practiceId: documentData.practiceId || import.meta.env.VITE_TEBRA_PRACTICE_ID,
        status: 'Active'
      };

      const result = await this.tebraService.createDocument(tebraDocumentData);

      if (result && result.id) {
        console.log('✅ Document created successfully in Tebra:', result.id);
        
        return {
          success: true,
          document: {
            id: result.id,
            name: result.name,
            fileName: result.fileName,
            documentDate: result.documentDate,
            status: result.status,
            patientId: result.patientId,
            practiceId: result.practiceId,
            createdAt: result.created_at
          }
        };
      } else {
        throw new Error('Failed to create document in Tebra - no ID returned');
      }
    } catch (error) {
      console.error('❌ Error creating document in Tebra:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create document in Tebra'
      };
    }
  }

  // Delete document using Tebra
  async deleteDocument(documentId: string): Promise<DocumentServiceResponse> {
    if (!this.tebraService) {
      return {
        success: false,
        error: 'Tebra service not available'
      };
    }

    try {
      console.log('🗑️ Deleting document in Tebra:', documentId);

      const result = await this.tebraService.deleteDocument(documentId);

      if (result && result.success) {
        console.log('✅ Document deleted successfully in Tebra');
        return {
          success: true,
          document: { id: documentId, status: 'deleted' }
        };
      } else {
        throw new Error('Failed to delete document in Tebra');
      }
    } catch (error) {
      console.error('❌ Error deleting document in Tebra:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete document in Tebra'
      };
    }
  }

  // Upload file and create document
  async uploadDocument(
    patientId: string,
    file: File,
    documentType: string,
    notes?: string
  ): Promise<DocumentServiceResponse> {
    try {
      console.log('📤 Uploading document:', {
        patientId,
        fileName: file.name,
        fileSize: file.size,
        documentType
      });

      // Convert file to base64
      const fileContent = await this.fileToBase64(file);
      
      const documentData: DocumentData = {
        patientId,
        documentName: file.name,
        documentType,
        fileContent,
        fileName: file.name,
        documentDate: new Date().toISOString(),
        notes
      };

      return await this.createDocument(documentData);
    } catch (error) {
      console.error('❌ Error uploading document:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to upload document'
      };
    }
  }

  // Helper method to convert file to base64
  private fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        // Remove the data URL prefix (e.g., "data:image/jpeg;base64,")
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  }

  // Get document types (common medical document types)
  getDocumentTypes(): string[] {
    return [
      'Medical Records',
      'Lab Results',
      'Imaging Reports',
      'Prescription',
      'Insurance Card',
      'ID Document',
      'Consent Form',
      'Referral Letter',
      'Discharge Summary',
      'Progress Notes',
      'Vaccination Record',
      'Other'
    ];
  }

  // Validate file type
  validateFileType(file: File): { valid: boolean; error?: string } {
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ];

    const maxSize = 10 * 1024 * 1024; // 10MB

    if (!allowedTypes.includes(file.type)) {
      return {
        valid: false,
        error: 'File type not supported. Please upload PDF, image, or document files.'
      };
    }

    if (file.size > maxSize) {
      return {
        valid: false,
        error: 'File size too large. Please upload files smaller than 10MB.'
      };
    }

    return { valid: true };
  }

  // Test Tebra connection
  async testTebraConnection(): Promise<{ success: boolean; error?: string }> {
    if (!this.tebraService) {
      return {
        success: false,
        error: 'Tebra service not available'
      };
    }

    try {
      const result = await this.tebraService.testConnection();
      return {
        success: result.success,
        error: result.error
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
}

export const documentService = new DocumentService();

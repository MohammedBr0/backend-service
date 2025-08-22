import axios, { AxiosResponse } from 'axios';
import { AppError } from '../utils/AppError';
import prisma from '../lib/prisma';

interface VerificationSessionData {
  sessionId: string;
  documentType: 'passport' | 'national_id' | 'resident_id' | 'driver_license';
  frontImage: Buffer;
  backImage?: Buffer;
  selfieImage?: Buffer;
  piiData?: {
    firstName?: string;
    lastName?: string;
    dateOfBirth?: string;
    nationality?: string;
  };
}

interface DocumentValidationResult {
  session_id: string;
  result: {
    valid: boolean;
    fields: {
      document_number?: string;
      first_name?: string;
      last_name?: string;
      date_of_birth?: string;
      nationality?: string;
      expiry_date?: string;
      [key: string]: any;
    };
    confidence_score: number;
    document_type: string;
  };
}

interface DocumentProcessResult {
  session_id: string;
  result: {
    extracted_data: {
      document_number?: string;
      first_name?: string;
      last_name?: string;
      date_of_birth?: string;
      nationality?: string;
      expiry_date?: string;
      [key: string]: any;
    };
    confidence_score: number;
    discrepancies: string[];
    validation_status: 'valid' | 'invalid' | 'review';
  };
}

interface FaceVerificationResult {
  session_id: string;
  result: {
    face_match: {
      status: 'matched' | 'not_matched' | 'failed';
      confidence_score: number;
    };
    liveness: {
      status: 'passed' | 'failed' | 'review';
      score: number;
    };
  };
}

interface FraudCheckResult {
  session_id: string;
  result: {
    fraud_detected: boolean;
    risk_score: number;
    fraud_signals: string[];
    recommendation: 'approve' | 'reject' | 'review';
  };
}

class VerificationService {
  private pythonApiBaseUrl: string;

  constructor() {
    this.pythonApiBaseUrl =
      process.env.PYTHON_VERIFICATION_API_URL ||
      'https://addis-verify-service-570647851152.europe-west1.run.app';
  }

  /**
   * Validate document machine readable zone (MRZ)
   */
  async validateDocumentMRZ(sessionId: string, documentType: string, backImage: Buffer): Promise<DocumentValidationResult> {
    try {
      const formData = new FormData();
      formData.append('session_id', sessionId);
      formData.append('document_type', documentType);
      formData.append('back_image', new Blob([backImage]), 'back.jpg');

      const response: AxiosResponse<DocumentValidationResult> = await axios.post(
        `${this.pythonApiBaseUrl}/api/v1/public/id_verification/validate-machine-area`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: 30000, // 30 seconds timeout
        }
      );

      return response.data;
    } catch (error: any) {
      console.error('Document MRZ validation error:', error);
      throw new AppError(
        `Document validation failed: ${error.response?.data?.detail || error.message}`,
        error.response?.status || 500
      );
    }
  }

  /**
   * Process document and extract information
   */
  async processDocument(
    sessionId: string,
    documentType: string,
    frontImage: Buffer,
    backImage?: Buffer
  ): Promise<DocumentProcessResult> {
    try {
      const formData = new FormData();
      formData.append('session_id', sessionId);
      formData.append('document_type', documentType);
      formData.append('front_image', new Blob([frontImage]), 'front.jpg');
      
      if (backImage) {
        formData.append('back_image', new Blob([backImage]), 'back.jpg');
      }

      const response: AxiosResponse<DocumentProcessResult> = await axios.post(
        `${this.pythonApiBaseUrl}/api/v1/public/id_verification/process-document`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: 60000, // 60 seconds timeout for document processing
        }
      );

      return response.data;
    } catch (error: any) {
      console.error('Document processing error:', error);
      throw new AppError(
        `Document processing failed: ${error.response?.data?.detail || error.message}`,
        error.response?.status || 500
      );
    }
  }

  /**
   * Verify face match and liveness
   */
  async verifyFace(
    sessionId: string,
    documentImage: Buffer,
    selfieImage: Buffer
  ): Promise<FaceVerificationResult> {
    try {
      const formData = new FormData();
      formData.append('document_image', new Blob([documentImage]), 'document.jpg');
      formData.append('selfie_image', new Blob([selfieImage]), 'selfie.jpg');

      const response: AxiosResponse<FaceVerificationResult> = await axios.post(
        `${this.pythonApiBaseUrl}/api/v1/public/face/verify-face`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: 45000, // 45 seconds timeout for face verification
        }
      );

      return response.data;
    } catch (error: any) {
      console.error('Face verification error:', error);
      throw new AppError(
        `Face verification failed: ${error.response?.data?.detail || error.message}`,
        error.response?.status || 500
      );
    }
  }

  /**
   * Check for fraud signals
   */
  async checkFraud(frontImage: Buffer, backImage?: Buffer): Promise<FraudCheckResult> {
    try {
      const formData = new FormData();
      formData.append('front_image', new Blob([frontImage]), 'front.jpg');
      
      if (backImage) {
        formData.append('back_image', new Blob([backImage]), 'back.jpg');
      }

      const response: AxiosResponse<FraudCheckResult> = await axios.post(
        `${this.pythonApiBaseUrl}/api/v1/public/id_verification/check-fraud`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: 30000, // 30 seconds timeout
        }
      );

      return response.data;
    } catch (error: any) {
      console.error('Fraud check error:', error);
      throw new AppError(
        `Fraud check failed: ${error.response?.data?.detail || error.message}`,
        error.response?.status || 500
      );
    }
  }

  /**
   * Complete full KYC verification process
   */
  async completeKYCVerification(data: VerificationSessionData): Promise<any> {
    try {
      const results = {
        documentValidation: null as DocumentValidationResult | null,
        documentProcessing: null as DocumentProcessResult | null,
        faceVerification: null as FaceVerificationResult | null,
        fraudCheck: null as FraudCheckResult | null,
      };

      // Step 1: Validate document MRZ if back image is provided
      if (data.backImage) {
        results.documentValidation = await this.validateDocumentMRZ(
          data.sessionId,
          data.documentType,
          data.backImage
        );
      }

      // Step 2: Process document and extract information
      results.documentProcessing = await this.processDocument(
        data.sessionId,
        data.documentType,
        data.frontImage,
        data.backImage
      );

      // Step 3: Face verification if selfie is provided
      if (data.selfieImage) {
        results.faceVerification = await this.verifyFace(
          data.sessionId,
          data.frontImage,
          data.selfieImage
        );
      }

      // Step 4: Fraud check
      results.fraudCheck = await this.checkFraud(data.frontImage, data.backImage);

      // Step 5: Determine overall verification decision
      const decision = this.determineVerificationDecision(results, data.piiData);

      return {
        sessionId: data.sessionId,
        results,
        decision,
        completedAt: new Date().toISOString(),
      };
    } catch (error: any) {
      console.error('KYC verification error:', error);
      throw error;
    }
  }

  /**
   * Determine overall verification decision based on all results
   */
  private determineVerificationDecision(results: any, piiData?: any): string {
    const scores = {
      document: 0,
      face: 0,
      fraud: 0,
      pii: 0,
    };

    // Document processing score
    if (results.documentProcessing?.result?.validation_status === 'valid') {
      scores.document = 100;
    } else if (results.documentProcessing?.result?.validation_status === 'review') {
      scores.document = 50;
    }

    // Face verification score
    if (results.faceVerification) {
      const faceMatch = results.faceVerification.result.face_match;
      const liveness = results.faceVerification.result.liveness;

      if (faceMatch.status === 'matched' && liveness.status === 'passed') {
        scores.face = 100;
      } else if (faceMatch.status === 'matched' || liveness.status === 'passed') {
        scores.face = 50;
      }
    } else {
      scores.face = 100; // No face verification required
    }

    // Fraud check score
    if (results.fraudCheck?.result?.fraud_detected === false) {
      scores.fraud = 100;
    } else if (results.fraudCheck?.result?.recommendation === 'review') {
      scores.fraud = 50;
    }

    // PII validation score (if provided)
    if (piiData && results.documentProcessing?.result?.extracted_data) {
      const extracted = results.documentProcessing.result.extracted_data;
      let piiMatches = 0;
      let totalFields = 0;

      if (piiData.firstName && extracted.first_name) {
        totalFields++;
        if (this.fuzzyMatch(piiData.firstName, extracted.first_name)) piiMatches++;
      }
      if (piiData.lastName && extracted.last_name) {
        totalFields++;
        if (this.fuzzyMatch(piiData.lastName, extracted.last_name)) piiMatches++;
      }
      if (piiData.dateOfBirth && extracted.date_of_birth) {
        totalFields++;
        if (this.fuzzyMatch(piiData.dateOfBirth, extracted.date_of_birth)) piiMatches++;
      }

      scores.pii = totalFields > 0 ? (piiMatches / totalFields) * 100 : 100;
    } else {
      scores.pii = 100; // No PII data to validate
    }

    // Calculate overall score
    const overallScore = (scores.document + scores.face + scores.fraud + scores.pii) / 4;

    // Determine decision
    if (overallScore >= 80) {
      return 'approved';
    } else if (overallScore >= 60) {
      return 'review';
    } else {
      return 'rejected';
    }
  }

  /**
   * Simple fuzzy string matching
   */
  private fuzzyMatch(str1: string, str2: string): boolean {
    const normalize = (str: string) => str.toLowerCase().replace(/[^a-z0-9]/g, '');
    const normalized1 = normalize(str1);
    const normalized2 = normalize(str2);
    
    return normalized1 === normalized2 || 
           normalized1.includes(normalized2) || 
           normalized2.includes(normalized1);
  }

  /**
   * Get all verifications for a tenant
   */
  async getTenantVerifications(tenantId: string, filters: {
    status?: string;
    decision?: string;
    page: number;
    limit: number;
  }) {
    try {
      const { status, decision, page, limit } = filters;
      const offset = (page - 1) * limit;

      const whereClause: any = {
        tenantId: tenantId
      };

      if (status) {
        whereClause.status = status;
      }

      if (decision) {
        whereClause.decision = decision;
      }

      const [verifications, total] = await Promise.all([
        prisma.verificationSession.findMany({
          where: whereClause,
          include: {
            idType: true,
            user: {
              select: {
                id: true,
                firstname: true,
                lastname: true,
                email: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          },
          skip: offset,
          take: limit
        }),
        prisma.verificationSession.count({
          where: whereClause
        })
      ]);

      return {
        verifications: verifications.map(v => ({
          id: v.id,
          sessionId: v.sessionId,
          verificationId: v.id, // Using id as verificationId since there's no separate verificationId field
          status: v.status,
          decision: v.decision,
          idType: v.idType,
          user: v.user ? {
            id: v.user.id,
            name: `${v.user.firstname} ${v.user.lastname}`,
            email: v.user.email
          } : null,
          createdAt: v.createdAt.toISOString(),
          completedAt: v.completedAt?.toISOString() || null,
          updatedAt: v.updatedAt.toISOString(),
          workflowId: v.workflowId,
          tenantId: v.tenantId
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      console.error('Error getting tenant verifications:', error);
      throw new AppError('Failed to retrieve verifications', 500);
    }
  }

  /**
   * Get verification details
   */
  async getVerificationDetails(verificationId: string, tenantId: string) {
    try {
      const verification = await prisma.verificationSession.findFirst({
        where: {
          id: verificationId,
          tenantId: tenantId
        },
        include: {
          idType: true,
          user: {
            select: {
              id: true,
              firstname: true,
              lastname: true,
              email: true
            }
          },
          results: true
        }
      });

      if (!verification) {
        throw new AppError('Verification not found', 404);
      }

      return {
        id: verification.id,
        sessionId: verification.sessionId,
        verificationId: verification.id, // Using id as verificationId since there's no separate verificationId field
        status: verification.status,
        decision: verification.decision,
        idType: verification.idType,
        user: verification.user ? {
          id: verification.user.id,
          name: `${verification.user.firstname} ${verification.user.lastname}`,
          email: verification.user.email
        } : null,
        createdAt: verification.createdAt.toISOString(),
        completedAt: verification.completedAt?.toISOString() || null,
        updatedAt: verification.updatedAt.toISOString(),
        workflowId: verification.workflowId,
        tenantId: verification.tenantId,
        metadata: verification.metadata,
        results: verification.results
      };
    } catch (error) {
      console.error('Error getting verification details:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to retrieve verification details', 500);
    }
  }

  /**
   * Update verification status
   */
  async updateVerificationStatus(verificationId: string, status: string, tenantId?: string) {
    try {
      const whereClause: any = {
        id: verificationId
      };

      if (tenantId) {
        whereClause.tenantId = tenantId;
      }

      const verification = await prisma.verificationSession.findFirst({
        where: whereClause
      });

      if (!verification) {
        throw new AppError('Verification not found', 404);
      }

      await prisma.verificationSession.update({
        where: {
          id: verificationId
        },
        data: {
          status: status as any,
          updatedAt: new Date()
        }
      });

      return { success: true };
    } catch (error) {
      console.error('Error updating verification status:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to update verification status', 500);
    }
  }

  /**
   * Get verification statistics
   */
  async getVerificationStats(tenantId: string) {
    try {
      const [
        total,
        completed,
        inProgress,
        pending,
        approved,
        rejected,
        manualReview
      ] = await Promise.all([
        prisma.verificationSession.count({
          where: { tenantId }
        }),
        prisma.verificationSession.count({
          where: { 
            tenantId,
            status: 'COMPLETED'
          }
        }),
        prisma.verificationSession.count({
          where: { 
            tenantId,
            status: { in: ['IN_PROGRESS', 'STARTED'] }
          }
        }),
        prisma.verificationSession.count({
          where: { 
            tenantId,
            status: 'CREATED'
          }
        }),
        prisma.verificationSession.count({
          where: { 
            tenantId,
            decision: 'APPROVED'
          }
        }),
        prisma.verificationSession.count({
          where: { 
            tenantId,
            decision: 'REJECTED'
          }
        }),
        prisma.verificationSession.count({
          where: { 
            tenantId,
            decision: 'MANUAL_REVIEW'
          }
        })
      ]);

      return {
        total,
        completed,
        inProgress,
        pending,
        approved,
        rejected,
        manualReview
      };
    } catch (error) {
      console.error('Error getting verification stats:', error);
      throw new AppError('Failed to retrieve verification statistics', 500);
    }
  }
}

export default new VerificationService(); 
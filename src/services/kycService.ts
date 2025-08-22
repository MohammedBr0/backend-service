import prisma from '../lib/prisma';
import { AppError } from '../utils/AppError';
import { VerificationStatus } from '@prisma/client';
import crypto from 'crypto';
import webhookEventService from './webhookEventService';
import verificationService from './verificationService';

interface PIIData {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  nationality?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    postalCode?: string;
  };
}

interface KYCSessionData {
  piiData: PIIData;
  vendorData?: string;
  metadata?: Record<string, any>;
  callback?: string;
}

interface KYCSessionResponse {
  sessionId: string;
  verificationId: string;
  sessionToken: string;
  verificationUrl: string;
  status: string;
  piiData: PIIData;
  idType: {
    id: string;
    name: string;
    code: string;
  };
  createdAt: string;
  expiresAt: string;
}

interface KYCVerificationResult {
  sessionId: string;
  verificationId: string;
  status: string;
  decision: string;
  results: {
    idVerification: {
      status: string;
      documentType: string;
      documentNumber?: string;
      expiryDate?: string;
      confidenceScore: number;
    };
    faceMatch: {
      status: string;
      confidenceScore: number;
    };
    liveness: {
      status: string;
      score: number;
    };
    piiValidation: {
      status: string;
      matchedFields: string[];
    };
  };
  completedAt: string;
}

class KYCService {
  private sessionCounter = 1;

  /**
   * Create a new KYC session with PII data using tenant's enabled ID types
   */
  async createKYCSession(tenantId: string, userId: string, data: KYCSessionData): Promise<KYCSessionResponse> {
    try {
      // Get tenant's enabled ID types
      const enabledIdTypes = await prisma.idType.findMany({
        where: {
          tenantId: tenantId,
          isActive: true
        },
        orderBy: {
          name: 'asc'
        }
      });

      if (enabledIdTypes.length === 0) {
        throw new AppError('No enabled ID types found for this tenant', 400);
      }

      // Generate session and verification IDs
      const sessionId = `kyc_session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const verificationId = `verification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const sessionToken = crypto.randomBytes(32).toString('hex');
      
      // Calculate expiration (24 hours from now)
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

      // Get frontend URL from environment
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8000';

      // Create verification session in database without pre-selecting ID type
      const verificationSession = await prisma.verificationSession.create({
        data: {
          sessionId: sessionId,
          sessionNumber: this.sessionCounter++,
          sessionToken: sessionToken,
          workflowId: verificationId,
          status: 'CREATED',
          vendorData: data.vendorData,
          metadata: data.metadata,
          callback: data.callback,
          url: `${frontendUrl}/kyc/verify/${sessionId}?token=${encodeURIComponent(sessionToken)}`,
          tenantId: tenantId,
          idTypeId: null, // No pre-selected ID type
          userId: userId,
          shareToken: crypto.randomBytes(16).toString('hex'),
          shareExpiresAt: expiresAt
        }
      });

      // Trigger webhook event
      webhookEventService.emitCustomEvent('kyc.session.created', {
        session_id: sessionId,
        verification_id: verificationId,
        status: 'created',
        tenant_id: tenantId,
        user_id: userId,
        id_type: null // No pre-selected ID type
      }, tenantId);

      return {
        sessionId: sessionId,
        verificationId: verificationId,
        sessionToken: sessionToken,
        verificationUrl: verificationSession.url ?? `${frontendUrl}/kyc/verify/${sessionId}?token=${sessionToken}`,
        status: 'created',
        piiData: data.piiData,
        idType: {
          id: '',
          name: 'Select ID Type',
          code: 'select'
        },
        createdAt: verificationSession.createdAt.toISOString(),
        expiresAt: expiresAt?.toISOString() || new Date().toISOString()
      };
    } catch (error: any) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to create KYC session', 500);
    }
  }

  /**
   * Update KYC session with selected ID type
   */
  async updateSessionIdType(sessionId: string, sessionToken: string, idTypeId: string): Promise<void> {
    try {
      const session = await prisma.verificationSession.findFirst({
        where: {
          sessionId: sessionId,
          sessionToken: sessionToken
        },
        include: {
          tenant: true
        }
      });

      if (!session) {
        throw new AppError('KYC session not found', 404);
      }

      // Check if session has expired
      if (session.shareExpiresAt && new Date() > session.shareExpiresAt) {
        throw new AppError('KYC session has expired', 410);
      }

      // Verify the ID type belongs to the tenant and is active
      const idType = await prisma.idType.findFirst({
        where: {
          id: idTypeId,
          tenantId: session.tenantId,
          isActive: true
        }
      });

      if (!idType) {
        throw new AppError('Invalid ID type or ID type not found', 400);
      }

      // Update the session with the selected ID type
      await prisma.verificationSession.update({
        where: { id: session.id },
        data: {
          idTypeId: idTypeId
        }
      });

      // Trigger webhook event
      webhookEventService.emitCustomEvent('kyc.session.id_type_selected', {
        session_id: sessionId,
        id_type: idType.code,
        tenant_id: session.tenantId
      }, session.tenantId);
    } catch (error: any) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to update session ID type', 500);
    }
  }

  /**
   * Get KYC session details with tenant information
   */
  async getKYCSessionWithTenant(sessionId: string, sessionToken: string): Promise<any> {
    try {
      const session = await prisma.verificationSession.findFirst({
        where: {
          sessionId: sessionId,
          sessionToken: sessionToken
        },
        include: {
          idType: true,
          tenant: true
        }
      });

      if (!session) {
        throw new AppError('KYC session not found', 404);
      }

      // Check if session has expired
      if (session.shareExpiresAt && new Date() > session.shareExpiresAt) {
        throw new AppError('KYC session has expired', 410);
      }

      return {
        sessionId: session.sessionId,
        tenantId: session.tenantId,
        status: session.status.toLowerCase(),
        piiData: ((session.metadata as any)?.piiData || {}) as any,
        idType: session.idType ? {
          id: session.idType.id,
          name: session.idType.name,
          code: session.idType.code
        } : null,
        createdAt: session.createdAt.toISOString(),
        expiresAt: session.shareExpiresAt?.toISOString() || ''
      };
    } catch (error: any) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to get KYC session', 500);
    }
  }

  /**
   * Get KYC session details
   */
  async getKYCSession(sessionId: string, sessionToken: string): Promise<KYCSessionResponse> {
    try {
      const session = await prisma.verificationSession.findFirst({
        where: {
          sessionId: sessionId,
          sessionToken: sessionToken
        },
        include: {
          idType: true,
          tenant: true
        }
      });

      if (!session) {
        throw new AppError('KYC session not found', 404);
      }

      // Check if session has expired
      if (session.shareExpiresAt && new Date() > session.shareExpiresAt) {
        throw new AppError('KYC session has expired', 410);
      }

      // Get frontend URL from environment
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8000';

      return {
        sessionId: session.sessionId,
        verificationId: session.workflowId,
        sessionToken: session.sessionToken,
        verificationUrl: (session.url ?? `${frontendUrl}/kyc/verify/${session.sessionId}`),
        status: session.status.toLowerCase(),
        piiData: ((session.metadata as any)?.piiData || {}) as any,
        idType: session.idType ? {
          id: session.idType.id,
          name: session.idType.name,
          code: session.idType.code
        } : {
          id: '',
          name: 'Unknown',
          code: 'unknown'
        },
        createdAt: session.createdAt.toISOString(),
        expiresAt: session.shareExpiresAt?.toISOString() || ''
      };
    } catch (error: any) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to get KYC session', 500);
    }
  }

  /**
   * Update KYC session status
   */
  async updateKYCSessionStatus(sessionId: string, status: string, tenantId: string): Promise<void> {
    try {
      const session = await prisma.verificationSession.findFirst({
        where: {
          sessionId: sessionId,
          tenantId: tenantId
        }
      });

      if (!session) {
        throw new AppError('KYC session not found', 404);
      }

      const normalizedStatus = (status || '').toUpperCase() as VerificationStatus;

      await prisma.verificationSession.update({
        where: { id: session.id },
        data: {
          status: normalizedStatus,
          startedAt: normalizedStatus === 'STARTED' ? new Date() : session.startedAt,
          completedAt: normalizedStatus === 'COMPLETED' ? new Date() : session.completedAt
        }
      });

      // Trigger webhook event
      webhookEventService.emitCustomEvent(`kyc.session.${String(normalizedStatus).toLowerCase()}` , {
        session_id: sessionId,
        status: normalizedStatus,
        tenant_id: tenantId
      }, tenantId);
    } catch (error: any) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to update KYC session status', 500);
    }
  }

  /**
   * Complete KYC verification and save results
   */
  async completeKYCVerification(sessionId: string, sessionToken: string, verificationData: any): Promise<KYCVerificationResult> {
    try {
      const session = await prisma.verificationSession.findFirst({
        where: {
          sessionId: sessionId,
          sessionToken: sessionToken
        },
        include: {
          idType: true
        }
      });

      if (!session) {
        throw new AppError('KYC session not found', 404);
      }

      // Check if session has expired
      if (session.shareExpiresAt && new Date() > session.shareExpiresAt) {
        throw new AppError('KYC session has expired', 410);
      }

      // Extract images from verification data
      const frontImage = verificationData.front?.[0]?.buffer;
      const backImage = verificationData.back?.[0]?.buffer;
      const selfieImage = verificationData.selfie?.[0]?.buffer;

      if (!frontImage) {
        throw new AppError('Front image is required', 400);
      }

      // Map ID type to Python API document type
      const documentTypeMap: { [key: string]: string } = {
        'passport': 'passport',
        'national_id': 'national_id',
        'resident_id': 'resident_id',
        'driver_license': 'driver_license'
      };

      const documentType = documentTypeMap[session.idType?.code || 'national_id'] || 'national_id';

      // Use Python verification service
      const verificationResult = await verificationService.completeKYCVerification({
        sessionId: sessionId,
        documentType: documentType as any,
        frontImage: frontImage,
        backImage: backImage,
        selfieImage: selfieImage,
        piiData: ((session.metadata as any)?.piiData || {})
      });

      // Map Python service results to our format
      const verificationResults = {
        idVerification: {
          status: verificationResult.results.documentProcessing?.result?.validation_status === 'valid' ? 'verified' : 'failed',
          documentType: session.idType?.name || 'Unknown',
          documentNumber: verificationResult.results.documentProcessing?.result?.extracted_data?.document_number,
          expiryDate: verificationResult.results.documentProcessing?.result?.extracted_data?.expiry_date,
          confidenceScore: verificationResult.results.documentProcessing?.result?.confidence_score || 0
        },
        faceMatch: {
          status: verificationResult.results.faceVerification?.result?.face_match?.status === 'matched' ? 'matched' : 'not_matched',
          confidenceScore: verificationResult.results.faceVerification?.result?.face_match?.confidence_score || 0
        },
        liveness: {
          status: verificationResult.results.faceVerification?.result?.liveness?.status === 'passed' ? 'passed' : 'failed',
          score: verificationResult.results.faceVerification?.result?.liveness?.score || 0
        },
        piiValidation: {
          status: 'validated',
          matchedFields: verificationResult.results.documentProcessing?.result?.discrepancies || []
        }
      };

      // Determine decision based on results
      const decision = verificationResult.decision;

      // Update session status
      const safeMetadata: Record<string, any> = (session.metadata && typeof session.metadata === 'object')
        ? (session.metadata as Record<string, any>)
        : {};

      await prisma.verificationSession.update({
        where: { id: session.id },
        data: {
          status: 'COMPLETED',
          decision: decision,
          completedAt: new Date(),
          metadata: {
            ...safeMetadata,
            verificationResults: verificationResults,
            verificationData: verificationData
          }
        }
      });

      // Save verification results
      await prisma.verificationResult.createMany({
        data: [
          {
            verificationSessionId: session.id,
            type: 'id_verification',
            status: verificationResults.idVerification.status,
            data: verificationResults.idVerification,
            confidenceScore: verificationResults.idVerification.confidenceScore
          },
          {
            verificationSessionId: session.id,
            type: 'face_match',
            status: verificationResults.faceMatch.status,
            data: verificationResults.faceMatch,
            confidenceScore: verificationResults.faceMatch.confidenceScore
          },
          {
            verificationSessionId: session.id,
            type: 'liveness',
            status: verificationResults.liveness.status,
            data: verificationResults.liveness,
            confidenceScore: verificationResults.liveness.score
          },
          {
            verificationSessionId: session.id,
            type: 'pii_validation',
            status: verificationResults.piiValidation.status,
            data: verificationResults.piiValidation
          }
        ]
      });

      // Trigger webhook event
      webhookEventService.emitCustomEvent('kyc.session.completed', {
        session_id: sessionId,
        decision: decision,
        verification_results: verificationResults,
        tenant_id: session.tenantId
      }, session.tenantId);

      return {
        sessionId: sessionId,
        verificationId: session.workflowId,
        status: 'completed',
        decision: decision,
        results: verificationResults,
        completedAt: new Date().toISOString()
      };
    } catch (error: any) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to complete KYC verification', 500);
    }
  }

  /**
   * Get KYC verification results
   */
  async getKYCVerificationResults(sessionId: string, tenantId: string): Promise<KYCVerificationResult> {
    try {
      const session = await prisma.verificationSession.findFirst({
        where: {
          sessionId: sessionId,
          tenantId: tenantId
        },
        include: {
          results: true,
          idType: true
        }
      });

      if (!session) {
        throw new AppError('KYC session not found', 404);
      }

      // Compile results from database
      const idVerificationRaw: any = session.results.find(r => r.type === 'id_verification')?.data || {};
      const faceMatchRaw: any = session.results.find(r => r.type === 'face_match')?.data || {};
      const livenessRaw: any = session.results.find(r => r.type === 'liveness')?.data || {};
      const piiValidationRaw: any = session.results.find(r => r.type === 'pii_validation')?.data || {};

      const results = {
        idVerification: {
          status: String(idVerificationRaw.status ?? 'unknown'),
          documentType: String(idVerificationRaw.documentType ?? ''),
          documentNumber: idVerificationRaw.documentNumber ?? undefined,
          expiryDate: idVerificationRaw.expiryDate ?? undefined,
          confidenceScore: Number(idVerificationRaw.confidenceScore ?? 0)
        },
        faceMatch: {
          status: String(faceMatchRaw.status ?? 'unknown'),
          confidenceScore: Number(faceMatchRaw.confidenceScore ?? 0)
        },
        liveness: {
          status: String(livenessRaw.status ?? 'unknown'),
          score: Number(livenessRaw.score ?? 0)
        },
        piiValidation: {
          status: String(piiValidationRaw.status ?? 'unknown'),
          matchedFields: Array.isArray(piiValidationRaw.matchedFields) ? piiValidationRaw.matchedFields : []
        }
      };

      return {
        sessionId: session.sessionId,
        verificationId: session.workflowId,
        status: session.status.toLowerCase(),
        decision: session.decision?.toLowerCase() || 'pending',
        results: results,
        completedAt: session.completedAt?.toISOString() || ''
      };
    } catch (error: any) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to get KYC verification results', 500);
    }
  }

  /**
   * Get KYC session details by sessionId and tenantId (for authenticated users)
   */
  async getKYCSessionDetails(sessionId: string, tenantId: string): Promise<any> {
    try {
      const session = await prisma.verificationSession.findFirst({
        where: {
          sessionId: sessionId,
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
          results: {
            orderBy: { createdAt: 'desc' }
          }
        }
      });

      if (!session) {
        throw new AppError('KYC session not found', 404);
      }

      return {
        id: session.id,
        sessionId: session.sessionId,
        verificationId: session.workflowId,
        status: session.status,
        decision: session.decision,
        idType: session.idType ? {
          id: session.idType.id,
          name: session.idType.name,
          code: session.idType.code
        } : null,
        user: session.user ? {
          id: session.user.id,
          name: `${session.user.firstname} ${session.user.lastname}`,
          email: session.user.email
        } : null,
        createdAt: session.createdAt,
        completedAt: session.completedAt,
        piiData: (session.metadata as any)?.piiData || null,
        metadata: session.metadata,
        results: session.results
      };
    } catch (error: any) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to get KYC session details', 500);
    }
  }

  /**
   * Get all KYC sessions for a tenant
   */
  async getTenantKYCSessions(tenantId: string, page: number = 1, limit: number = 10): Promise<any> {
    try {
      const skip = (page - 1) * limit;

      const [sessions, total] = await Promise.all([
        prisma.verificationSession.findMany({
          where: {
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
            results: {
              take: 1,
              orderBy: { createdAt: 'desc' }
            }
          },
          orderBy: { createdAt: 'desc' },
          skip: skip,
          take: limit
        }),
        prisma.verificationSession.count({
          where: {
            tenantId: tenantId
          }
        })
      ]);

      return {
        sessions: sessions.map(session => ({
          id: session.id,
          sessionId: session.sessionId,
          verificationId: session.workflowId,
          status: session.status,
          decision: session.decision,
          idType: session.idType ? {
            id: session.idType.id,
            name: session.idType.name,
            code: session.idType.code
          } : null,
          user: session.user ? {
            id: session.user.id,
            name: `${session.user.firstname} ${session.user.lastname}`,
            email: session.user.email
          } : null,
          createdAt: session.createdAt,
          completedAt: session.completedAt
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error: any) {
      throw new AppError('Failed to get KYC sessions', 500);
    }
  }

  /**
   * Determine verification decision based on results
   */
  private determineVerificationDecision(results: any): string {
    const { idVerification, faceMatch, liveness, piiValidation } = results;

    // Check if all verifications passed
    const allPassed = 
      idVerification.status === 'verified' &&
      faceMatch.status === 'matched' &&
      liveness.status === 'passed' &&
      piiValidation.status === 'validated';

    // Check confidence scores
    const highConfidence = 
      idVerification.confidenceScore >= 0.8 &&
      faceMatch.confidenceScore >= 0.8 &&
      liveness.score >= 0.8;

    if (allPassed && highConfidence) {
      return 'APPROVED';
    } else if (allPassed && !highConfidence) {
      return 'MANUAL_REVIEW';
    } else {
      return 'REJECTED';
    }
  }

  /**
   * Save OCR data to verification session
   */
  async saveOCRData(sessionId: string, ocrData: any): Promise<any> {
    try {
      const session = await prisma.verificationSession.findFirst({
        where: {
          sessionId: sessionId
        }
      });

      if (!session) {
        throw new AppError('KYC session not found', 404);
      }

      // Update session with OCR data
      const updatedSession = await prisma.verificationSession.update({
        where: { id: session.id },
        data: {
          metadata: {
            ...(session.metadata as Record<string, any> || {}),
            ocrData: ocrData,
            lastUpdated: new Date().toISOString()
          }
        }
      });

      return updatedSession;
    } catch (error: any) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to save OCR data', 500);
    }
  }

  /**
   * Save OCR data to verification session with token verification
   */
  async saveOCRDataWithToken(sessionId: string, sessionToken: string, ocrData: any): Promise<any> {
    try {
      // First verify the session token
      const session = await this.getKYCSession(sessionId, sessionToken);

      if (!session) {
        throw new AppError('Invalid session or token', 401);
      }

      // Save OCR data using the existing method
      return await this.saveOCRData(sessionId, ocrData);
    } catch (error: any) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to save OCR data', 500);
    }
  }

  /**
   * Save face verification data to verification session
   */
  async saveFaceVerificationData(sessionId: string, faceVerificationData: any): Promise<any> {
    try {
      const session = await prisma.verificationSession.findFirst({
        where: {
          sessionId: sessionId
        }
      });

      if (!session) {
        throw new AppError('KYC session not found', 404);
      }

      // Update session with face verification data
      const updatedSession = await prisma.verificationSession.update({
        where: { id: session.id },
        data: {
          metadata: {
            ...(session.metadata as Record<string, any> || {}),
            faceVerificationData: faceVerificationData,
            lastUpdated: new Date().toISOString()
          }
        }
      });

      return updatedSession;
    } catch (error: any) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to save face verification data', 500);
    }
  }
}

export default new KYCService(); 
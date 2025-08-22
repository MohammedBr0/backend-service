import { Request, Response } from 'express';
import kycService from '../../../services/kycService';
import { AppError } from '../../../utils/AppError';
import prisma from '../../../lib/prisma';

interface AuthenticatedRequest extends Request {
  currentUser?: any;
  currentUserProfile?: any;
}

export const createKYCSession = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const tenantId = (req as any).currentUser?.tenantId;
    const userId = (req as any).currentUser?.id;
    const { piiData, vendorData, metadata, callback } = req.body;

    if (!tenantId || !userId) {
      throw new AppError('Tenant and user information required', 400);
    }

    const session = await kycService.createKYCSession(tenantId, userId, {
      piiData,
      vendorData,
      metadata,
      callback
    });

    res.status(201).json({
      success: true,
      data: session
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
};

export const createKYCSessionWithApiKey = async (req: Request, res: Response) => {
  try {
    const apiKey = req.headers['x-api-key'] as string;
    if (!apiKey) {
      throw new AppError('API key is required', 401);
    }

    // Find tenant by API key
    const apiKeyRecord = await prisma.apiKey.findFirst({
      where: {
        key: apiKey,
        isActive: true
      },
      include: {
        tenant: true
      }
    });

    if (!apiKeyRecord) {
      throw new AppError('Invalid API key', 401);
    }

    const { piiData, vendorData, metadata, callback } = req.body;

    // Create session using ApiKey.userId (fallback to tenant owner if missing)
    const session = await kycService.createKYCSession(
      apiKeyRecord.tenantId,
      apiKeyRecord.userId || apiKeyRecord.tenant.userprofileId,
      {
        piiData,
        vendorData,
        metadata,
        callback
      }
    );

    res.status(201).json({
      success: true,
      data: {
        sessionId: session.sessionId,
        verificationUrl: session.verificationUrl,
        status: session.status,
        expiresAt: session.expiresAt
      }
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
};

export const getKYCSession = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { sessionToken } = req.query;

    if (!sessionToken) {
      throw new AppError('Session token is required', 400);
    }

    const session = await kycService.getKYCSession(sessionId, sessionToken as string);

    res.json({
      success: true,
      data: session
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
};

export const updateKYCSessionStatus = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { status } = req.body;
    const tenantId = req.currentUser?.tenantId;

    if (!tenantId) {
      throw new AppError('Tenant information required', 400);
    }

    await kycService.updateKYCSessionStatus(sessionId, status, tenantId);

    res.json({
      success: true,
      message: 'Session status updated successfully'
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
};

export const completeKYCVerification = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { sessionToken } = req.query;

    if (!sessionToken) {
      throw new AppError('Session token is required', 400);
    }

    const result = await kycService.completeKYCVerification(
      sessionId,
      sessionToken as string,
      req.files
    );

    res.json({
      success: true,
      data: result
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
};

export const getKYCVerificationResults = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { sessionId } = req.params;
    const tenantId = req.currentUser?.tenantId;

    if (!tenantId) {
      throw new AppError('Tenant information required', 400);
    }

    const results = await kycService.getKYCVerificationResults(sessionId, tenantId);

    res.json({
      success: true,
      data: results
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
};

export const getKYCSessionDetails = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { sessionId } = req.params;
    const tenantId = req.currentUser?.tenantId;

    if (!tenantId) {
      throw new AppError('Tenant information required', 400);
    }

    const session = await kycService.getKYCSessionDetails(sessionId, tenantId);

    res.json({
      success: true,
      data: session
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
};

export const getTenantKYCSessions = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const tenantId = req.currentUser?.tenantId;
    const { page = 1, limit = 10 } = req.query;

    if (!tenantId) {
      throw new AppError('Tenant information required', 400);
    }

    const sessions = await kycService.getTenantKYCSessions(
      tenantId,
      parseInt(page as string),
      parseInt(limit as string)
    );

    res.json({
      success: true,
      data: sessions
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
};

export const getPublicKYCSession = async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { token } = req.query;

    if (!token) {
      throw new AppError('Session token is required', 400);
    }

    const session = await kycService.getKYCSession(sessionId, token as string);

    res.json({
      success: true,
      data: session
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
};

export const getSessionIdTypes = async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { token } = req.query;

    if (!token) {
      throw new AppError('Session token is required', 400);
    }

    // Get session to verify token and get tenant ID
    const session = await kycService.getKYCSessionWithTenant(sessionId, token as string);
    
    // Get available ID types for the tenant
    const idTypes = await prisma.idType.findMany({
      where: {
        tenantId: session.tenantId,
        isActive: true
      },
      select: {
        id: true,
        name: true,
        code: true,
        requiresFront: true,
        requiresBack: true,
        requiresSelfie: true,
        description: true
      },
      orderBy: {
        name: 'asc'
      }
    });

    res.json({
      success: true,
      data: idTypes
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
};

export const updateSessionIdType = async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { token, idTypeId } = req.query;

    if (!token) {
      throw new AppError('Session token is required', 400);
    }

    if (!idTypeId) {
      throw new AppError('ID type ID is required', 400);
    }

    await kycService.updateSessionIdType(sessionId, token as string, idTypeId as string);

    res.json({
      success: true,
      message: 'Session ID type updated successfully'
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
};

export const completePublicKYCVerification = async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { token } = req.query;

    if (!token) {
      throw new AppError('Session token is required', 400);
    }

    const result = await kycService.completeKYCVerification(
      sessionId,
      token as string,
      req.files
    );

    res.json({
      success: true,
      data: result
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
}; 

export const saveOCRData = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { ocrData } = req.body;

    if (!sessionId) {
      throw new AppError('Session ID is required', 400);
    }

    if (!ocrData) {
      throw new AppError('OCR data is required', 400);
    }

    // Save OCR data to the verification session
    const session = await kycService.saveOCRData(sessionId, ocrData);

    res.status(200).json({
      success: true,
      data: session
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
};

export const savePublicOCRData = async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { ocrData, sessionToken } = req.body;

    if (!sessionId) {
      throw new AppError('Session ID is required', 400);
    }

    if (!ocrData) {
      throw new AppError('OCR data is required', 400);
    }

    if (!sessionToken) {
      throw new AppError('Session token is required', 400);
    }

    // Verify session token and save OCR data
    const session = await kycService.saveOCRDataWithToken(sessionId, sessionToken, ocrData);

    res.status(200).json({
      success: true,
      data: session
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
};

export const saveFaceVerificationData = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { faceVerificationData } = req.body;

    if (!sessionId) {
      throw new AppError('Session ID is required', 400);
    }

    if (!faceVerificationData) {
      throw new AppError('Face verification data is required', 400);
    }

    // Save face verification data to the verification session
    const session = await kycService.saveFaceVerificationData(sessionId, faceVerificationData);

    res.status(200).json({
      success: true,
      data: session
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      error: error.message
    });
  }
}; 
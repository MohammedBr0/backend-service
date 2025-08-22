import { Request, Response } from 'express';
import verificationService from '../../../services/verificationService';
import { AppError } from '../../../utils/AppError';

interface VerificationRequest extends Request {
  params: {
    verificationId?: string;
  };
  body: any;
  query: any;
  currentUser: any;
}

interface VerificationResponse extends Response {
  // Add any response-specific properties if needed
}

/**
 * Get all verifications for a tenant
 */
export const getTenantVerifications = async (req: VerificationRequest, res: VerificationResponse): Promise<void> => {
  try {
    const currentUser = req.currentUser;
    const { status, decision, page = '1', limit = '50' } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);

    const verifications = await verificationService.getTenantVerifications(
      currentUser.tenant.id,
      {
        status: status as string,
        decision: decision as string,
        page: pageNum,
        limit: limitNum
      }
    );

    res.status(200).json({
      success: true,
      message: 'Verifications retrieved successfully',
      data: verifications
    });
  } catch (err: any) {
    console.error('Get tenant verifications error:', err);
    
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: err.message,
        code: err.code || 'VERIFICATIONS_RETRIEVAL_FAILED'
      });
    } else {
      res.status(500).json({
        error: 'Failed to retrieve verifications',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
};

/**
 * Get verification details
 */
export const getVerificationDetails = async (req: VerificationRequest, res: VerificationResponse): Promise<void> => {
  try {
    const { verificationId } = req.params;
    const currentUser = req.currentUser;

    if (!verificationId) {
      res.status(400).json({
        error: 'Verification ID is required',
        code: 'MISSING_VERIFICATION_ID'
      });
      return;
    }

    const verification = await verificationService.getVerificationDetails(verificationId, currentUser.tenant.id);

    res.status(200).json({
      success: true,
      message: 'Verification details retrieved successfully',
      data: verification
    });
  } catch (err: any) {
    console.error('Get verification details error:', err);
    
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: err.message,
        code: err.code || 'VERIFICATION_DETAILS_RETRIEVAL_FAILED'
      });
    } else {
      res.status(500).json({
        error: 'Failed to retrieve verification details',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
};

/**
 * Update verification status
 */
export const updateVerificationStatus = async (req: VerificationRequest, res: VerificationResponse): Promise<void> => {
  try {
    const { verificationId } = req.params;
    const { status } = req.body;
    const currentUser = req.currentUser;

    if (!verificationId) {
      res.status(400).json({
        error: 'Verification ID is required',
        code: 'MISSING_VERIFICATION_ID'
      });
      return;
    }

    if (!status) {
      res.status(400).json({
        error: 'Status is required',
        code: 'MISSING_STATUS'
      });
      return;
    }

    await verificationService.updateVerificationStatus(verificationId, status, currentUser.tenant.id);

    res.status(200).json({
      success: true,
      message: 'Verification status updated successfully'
    });
  } catch (err: any) {
    console.error('Update verification status error:', err);
    
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: err.message,
        code: err.code || 'VERIFICATION_STATUS_UPDATE_FAILED'
      });
    } else {
      res.status(500).json({
        error: 'Failed to update verification status',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
};

/**
 * Get verification statistics
 */
export const getVerificationStats = async (req: VerificationRequest, res: VerificationResponse): Promise<void> => {
  try {
    const currentUser = req.currentUser;

    const stats = await verificationService.getVerificationStats(currentUser.tenant.id);

    res.status(200).json({
      success: true,
      message: 'Verification statistics retrieved successfully',
      data: stats
    });
  } catch (err: any) {
    console.error('Get verification stats error:', err);
    
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        error: err.message,
        code: err.code || 'VERIFICATION_STATS_RETRIEVAL_FAILED'
      });
    } else {
      res.status(500).json({
        error: 'Failed to retrieve verification statistics',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
}; 
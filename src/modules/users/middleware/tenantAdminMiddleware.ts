import { Request, Response, NextFunction } from 'express';
import prisma from '../../../lib/prisma';
import { getCurrentUserProfile } from '../../auth/services/stackUserService';

interface AuthenticatedRequest extends Request {
  headers: {
    'x-stack-access-token'?: string;
    'authorization'?: string;
  };
}

/**
 * Middleware to check if the current user has TENANT_ADMIN role
 * Only tenant admins can perform user management operations
 */
export const requireTenantAdmin = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    // Get access token from headers
    let accessToken = req.headers["x-stack-access-token"];
    if (!accessToken && req.headers.authorization) {
      const authHeader = Array.isArray(req.headers.authorization) 
        ? req.headers.authorization[0] 
        : req.headers.authorization;
      if (authHeader?.startsWith('Bearer ')) {
        accessToken = authHeader.substring(7);
      } else {
        accessToken = authHeader;
      }
    }

    if (!accessToken) {
      return res.status(401).json({
        error: "Access token required",
        code: 'MISSING_ACCESS_TOKEN'
      });
    }

    // Get current user profile to verify authentication
    const currentUserProfile = await getCurrentUserProfile(accessToken);
    
    // Get current user from database
    const currentUser = await prisma.user.findUnique({
      where: { userprofileId: currentUserProfile.id },
      include: { tenant: true }
    });

    if (!currentUser) {
      return res.status(404).json({
        error: "Current user not found",
        code: 'USER_NOT_FOUND'
      });
    }

    if (!currentUser.tenant) {
      return res.status(403).json({
        error: "User must belong to a tenant to perform this action",
        code: 'NO_TENANT'
      });
    }

    // Check if user has TENANT_ADMIN role
    if (currentUser.role !== 'TENANT_ADMIN') {
      return res.status(403).json({
        error: "Only tenant administrators can perform user management operations",
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

    // Add user info to request for use in controllers
    (req as any).currentUser = currentUser;
    (req as any).currentUserProfile = currentUserProfile;

    next();
    return;
  } catch (error: any) {
    console.error('Tenant admin middleware error:', error);
    
    if (error.message?.includes('Unauthorized') || error.message?.includes('Invalid token')) {
      return res.status(401).json({
        error: 'Invalid access token',
        code: 'INVALID_ACCESS_TOKEN'
      });
    } else {
      return res.status(500).json({
        error: 'Failed to verify tenant admin permissions',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
      });
    }
  }
}; 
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
 * Middleware to check if the current user belongs to a tenant
 * Allows both TENANT_ADMIN and USER roles to view user lists
 */
export const requireTenantUser = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    console.log('TenantUserMiddleware: Starting authentication check')
    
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

    console.log('TenantUserMiddleware: Access token found:', !!accessToken)

    if (!accessToken) {
      console.log('TenantUserMiddleware: No access token provided')
      return res.status(401).json({
        error: "Access token required",
        code: 'MISSING_ACCESS_TOKEN'
      });
    }

    // Get current user profile to verify authentication
    console.log('TenantUserMiddleware: Getting user profile from Stack Auth')
    const currentUserProfile = await getCurrentUserProfile(accessToken);
    console.log('TenantUserMiddleware: User profile ID:', currentUserProfile.id)
    
    // Get current user from database
    console.log('TenantUserMiddleware: Getting user from database')
    const currentUser = await prisma.user.findUnique({
      where: { userprofileId: currentUserProfile.id },
      include: { tenant: true }
    });

    console.log('TenantUserMiddleware: User found in database:', !!currentUser)
    console.log('TenantUserMiddleware: User has tenant:', !!currentUser?.tenant)

    if (!currentUser) {
      console.log('TenantUserMiddleware: User not found in database')
      return res.status(404).json({
        error: "Current user not found",
        code: 'USER_NOT_FOUND'
      });
    }

    if (!currentUser.tenant) {
      console.log('TenantUserMiddleware: User has no tenant')
      return res.status(403).json({
        error: "User must belong to a tenant to perform this action",
        code: 'NO_TENANT'
      });
    }

    // Check if user has valid role (TENANT_ADMIN or USER)
    console.log('TenantUserMiddleware: User role:', currentUser.role)
    if (currentUser.role !== 'TENANT_ADMIN' && currentUser.role !== 'USER') {
      console.log('TenantUserMiddleware: User has insufficient permissions')
      return res.status(403).json({
        error: "User must have valid role to perform this action",
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

    // Add user info to request for use in controllers
    (req as any).currentUser = currentUser;
    (req as any).currentUserProfile = currentUserProfile;

    console.log('TenantUserMiddleware: Authentication successful')
    next();
    return;
  } catch (error: any) {
    console.error('TenantUserMiddleware: Error:', error);
    
    if (error.message?.includes('Unauthorized') || error.message?.includes('Invalid token')) {
      return res.status(401).json({
        error: 'Invalid access token',
        code: 'INVALID_ACCESS_TOKEN'
      });
    } else {
      return res.status(500).json({
        error: 'Failed to verify tenant user permissions',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
      });
    }
  }
}; 
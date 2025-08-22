import { Request, Response, NextFunction } from 'express';
import { getUserProfile } from '../modules/auth/services/stackPasswordService';
import userService from '../services/userService';
import tenantService from '../services/tenantService';
import { AppError } from '../utils/AppError';
import { ErrorCodes, IUser, ITenant, AuthContext } from '../types';
import prisma from '../lib/prisma';
import axios from 'axios';

export interface AuthenticatedRequest extends Request {
  user: IUser;
  tenant?: ITenant;
  authContext: AuthContext;
}

export const tenantAuthMiddleware = (requireTenant: boolean = true) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const authStartTime = Date.now();
    
    try {
      // Check for token in Authorization header (Bearer token) or x-stack-access-token header
      let token = req.headers.authorization?.startsWith('Bearer ') &&
        req.headers.authorization?.split(' ')[1];
      
      // If no Bearer token, check for x-stack-access-token header
      if (!token) {
        token = req.headers['x-stack-access-token'] as string;
      }
    
      // Validate token
      if (!token) {
        throw new AppError('No token provided. Use Authorization: Bearer <token> or x-stack-access-token header', 401, ErrorCodes.UNAUTHORIZED);
      }

      console.log('Auth middleware - Token received:', token ? `${token.substring(0, 10)}...` : 'MISSING');
      console.log('Auth middleware - Headers:', {
        authorization: req.headers.authorization ? 'PRESENT' : 'MISSING',
        'x-stack-access-token': req.headers['x-stack-access-token'] ? 'PRESENT' : 'MISSING'
      });

      // Verify token with Stack Auth
      const stackAuthStartTime = Date.now();
      const userProfile = await getUserProfile(token);
      const stackAuthTime = Date.now() - stackAuthStartTime;
      
      console.log('Auth middleware - User profile received:', {
        user_id: userProfile.user_id,
        userprofileId: userProfile.userprofileId,
        primary_email: userProfile.primary_email
      });
      
      // Get user with tenant in a single query
      const dbStartTime = Date.now();
      const userWithTenant = await prisma.user.findUnique({
        where: { userprofileId: userProfile.userprofileId },
        include: { tenant: true }
      });
      const dbTime = Date.now() - dbStartTime;

      if (!userWithTenant) {
        throw new AppError('User not found', 401, ErrorCodes.USER_NOT_FOUND);
      }

      console.log('Auth middleware - User found in database:', {
        userId: userWithTenant.id,
        tenantId: userWithTenant.tenantId,
        hasTenant: !!userWithTenant.tenant
      });

      // Convert Prisma user to IUser interface
      const userInterface: IUser = {
        id: userWithTenant.id,
        userprofileId: userWithTenant.userprofileId,
        firstname: userWithTenant.firstname,
        lastname: userWithTenant.lastname,
        username: userWithTenant.username,
        password: userWithTenant.password,
        email: userWithTenant.email,
        role: userWithTenant.role,
        tenantId: userWithTenant.tenantId || undefined,
        isActive: userWithTenant.isActive,
        lastLoginAt: userWithTenant.lastLoginAt || undefined,
        emailVerified: userWithTenant.emailVerified,
        phoneNumber: userWithTenant.phoneNumber || undefined,
        profileImage: userWithTenant.profileImage || undefined,
        preferences: userWithTenant.preferences as any, // Cast JsonValue to any
        createdAt: userWithTenant.createdAt,
        updatedAt: userWithTenant.updatedAt
      };

      // Add user to request
      (req as AuthenticatedRequest).user = userInterface;

      // Add tenant context if available
      if (userWithTenant.tenant) {
        // Convert Prisma tenant to ITenant interface
        const tenantInterface: ITenant = {
          id: userWithTenant.tenant.id,
          legal_name: userWithTenant.tenant.legal_name,
          company_email: userWithTenant.tenant.company_email,
          country_of_registration: userWithTenant.tenant.country_of_registration,
          registration_date: userWithTenant.tenant.registration_date,
          registration_number: userWithTenant.tenant.registration_number,
          phone_number: userWithTenant.tenant.phone_number,
          doing_business_as: userWithTenant.tenant.doing_business_as || undefined,
          status: userWithTenant.tenant.status,
          registered_address: userWithTenant.tenant.registered_address as any,
          onboarding_complete: userWithTenant.tenant.onboarding_complete,
          teamId: userWithTenant.tenant.teamId || undefined,
          userId: userWithTenant.tenant.userprofileId, // Use userprofileId as userId
          userprofileId: userWithTenant.tenant.userprofileId,
          creatorId: userWithTenant.tenant.userprofileId, // Use userprofileId as creatorId
          settings: userWithTenant.tenant.settings as any,
          subscription: userWithTenant.tenant.subscription as any,
          createdAt: userWithTenant.tenant.createdAt,
          updatedAt: userWithTenant.tenant.updatedAt
        };
        
        (req as AuthenticatedRequest).tenant = tenantInterface;
        
        // Create auth context
        const authContext: AuthContext = {
          user: userInterface,
          tenant: tenantInterface,
          permissions: [] // TODO: Implement permissions
        };
        
        (req as AuthenticatedRequest).authContext = authContext;
      } else {
        // No tenant context required for this route
        if (requireTenant) {
          throw new AppError('No tenant context', 403, ErrorCodes.INVALID_TENANT_CONTEXT);
        }
        
        // Create auth context without tenant
        const authContext: AuthContext = {
          user: userInterface,
          permissions: [] // TODO: Implement permissions
        };
        
        (req as AuthenticatedRequest).authContext = authContext;
      }

      const totalAuthTime = Date.now() - authStartTime;
      console.log(`[AUTH] Authentication completed in ${totalAuthTime}ms (StackAuth: ${stackAuthTime}ms, DB: ${dbTime}ms)`);
      
      next();
    } catch (error: any) {
      const totalAuthTime = Date.now() - authStartTime;
      console.error(`[AUTH] Authentication failed after ${totalAuthTime}ms:`, error);
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ 
          error: error.message, 
          code: error.code 
        });
      } else {
        res.status(500).json({ 
          error: 'Authentication failed', 
          details: error instanceof Error ? error.message : 'Unknown error' 
        });
      }
    }
  };
}; 
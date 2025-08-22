import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';
import { getUserProfile } from '../modules/auth/services/stackPasswordService';
import prisma from '../lib/prisma';

interface SuperAdminRequest extends Request {
  user?: any;
}

export const superAdminAuthMiddleware = async (
  req: SuperAdminRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    // Get the authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Access token required', 401);
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token with Stack Auth
    const userProfile = await getUserProfile(token);
    
    if (!userProfile || !userProfile.userprofileId) {
      throw new AppError('Invalid token', 401);
    }

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { userprofileId: userProfile.userprofileId },
      include: {
        tenant: {
          select: {
            id: true,
            legal_name: true,
            status: true
          }
        }
      }
    });

    if (!user) {
      throw new AppError('User not found', 404);
    }

    // Check if user is active
    if (!user.isActive) {
      throw new AppError('User account is inactive', 403);
    }

    // Check if user has SUPER_ADMIN role
    if (user.role !== 'SUPER_ADMIN') {
      throw new AppError('Super admin access required', 403);
    }

    // Attach user to request
    req.user = user;

    next();
  } catch (error) {
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({
        error: error.message,
        code: error.code
      });
    }

    console.error('Super admin auth middleware error:', error);
    return res.status(500).json({
      error: 'Authentication failed',
      message: 'Internal server error'
    });
  }
};

import { Request, Response } from 'express';
import { getCurrentUserProfile, StackUserProfile } from '../services/stackUserService';
import { getUserTeamMembership } from '../services/stackTeamService';
import userService from '../../../services/userService';

interface UserProfileRequest extends Request {
  headers: {
    'x-stack-access-token'?: string;
    'authorization'?: string;
  };
}

/**
 * Get current user profile
 * @param req - Express request object with access token in headers
 * @param res - Express response object
 */
export const getCurrentUser = async (req: UserProfileRequest, res: Response): Promise<void> => {
  try {
    // Try to get access token from different header formats
    let accessToken = req.headers["x-stack-access-token"];
    
    // If not found in x-stack-access-token, try Authorization header
    if (!accessToken && req.headers.authorization) {
      const authHeader = req.headers.authorization;
      if (authHeader.startsWith('Bearer ')) {
        accessToken = authHeader.substring(7); // Remove 'Bearer ' prefix
      } else {
        accessToken = authHeader; // Assume it's just the token
      }
    }

    // Validate access token
    if (!accessToken) {
      res.status(401).json({ 
        error: "Access token required in Authorization header (Bearer token) or X-Stack-Access-Token header",
        code: 'MISSING_ACCESS_TOKEN'
      });
      return;
    }

    // Get user profile from Stack Auth
    const stackUserProfile = await getCurrentUserProfile(accessToken);
    
    // Get user's team membership from Stack Auth
    let teamMembership = null;
    try {
      teamMembership = await getUserTeamMembership(accessToken);
    } catch (err) {
      console.log('User has no team membership or error getting team info');
    }
    
    // Try to get additional user data from our database
    let dbUser = null;
    try {
      dbUser = await userService.getUserByUserprofileId(stackUserProfile.id);
    } catch (err) {
      console.log('User not found in local database');
    }

    // Combine Stack Auth profile with local database data and team info
    const userProfile = {
      ...stackUserProfile,
      team: teamMembership,
      localUser: dbUser ? {
        id: dbUser.id,
        firstname: dbUser.firstname,
        lastname: dbUser.lastname,
        role: dbUser.role,
        tenantId: dbUser.tenantId,
        isActive: dbUser.isActive,
        lastLoginAt: dbUser.lastLoginAt,
        tenant: dbUser.tenant
      } : null
    };

    res.status(200).json({
      success: true,
      message: 'User profile retrieved successfully',
      data: userProfile
    });
  } catch (err: any) {
    console.error('Get current user error:', err);
    
    // Handle specific error types
    if (err.message?.includes('Unauthorized') || err.message?.includes('Invalid token')) {
      res.status(401).json({ 
        error: 'Invalid access token',
        code: 'INVALID_ACCESS_TOKEN'
      });
    } else if (err.message?.includes('rate limit')) {
      res.status(429).json({ 
        error: 'Too many requests. Please try again later.',
        code: 'RATE_LIMIT_EXCEEDED'
      });
    } else {
      res.status(500).json({ 
        error: 'Failed to get user profile',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
};

/**
 * Update current user profile
 * @param req - Express request object with access token in headers
 * @param res - Express response object
 */
export const updateCurrentUser = async (req: UserProfileRequest, res: Response): Promise<void> => {
  try {
    // Try to get access token from different header formats
    let accessToken = req.headers["x-stack-access-token"];
    
    // If not found in x-stack-access-token, try Authorization header
    if (!accessToken && req.headers.authorization) {
      const authHeader = req.headers.authorization;
      if (authHeader.startsWith('Bearer ')) {
        accessToken = authHeader.substring(7); // Remove 'Bearer ' prefix
      } else {
        accessToken = authHeader; // Assume it's just the token
      }
    }

    // Validate access token
    if (!accessToken) {
      res.status(401).json({ 
        error: "Access token required in Authorization header (Bearer token) or X-Stack-Access-Token header",
        code: 'MISSING_ACCESS_TOKEN'
      });
      return;
    }

    // TODO: Implement user profile update logic
    // For now, return a placeholder response
    res.status(200).json({
      success: true,
      message: 'User profile update functionality not yet implemented',
      data: {
        message: 'This endpoint is under development'
      }
    });
  } catch (err: any) {
    console.error('Update current user error:', err);
    res.status(500).json({ 
      error: 'Failed to update user profile',
      code: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
    });
  }
};

/**
 * Delete current user account
 * @param req - Express request object with access token in headers
 * @param res - Express response object
 */
export const deleteCurrentUserAccount = async (req: UserProfileRequest, res: Response): Promise<void> => {
  try {
    // Try to get access token from different header formats
    let accessToken = req.headers["x-stack-access-token"];
    
    // If not found in x-stack-access-token, try Authorization header
    if (!accessToken && req.headers.authorization) {
      const authHeader = req.headers.authorization;
      if (authHeader.startsWith('Bearer ')) {
        accessToken = authHeader.substring(7); // Remove 'Bearer ' prefix
      } else {
        accessToken = authHeader; // Assume it's just the token
      }
    }

    // Validate access token
    if (!accessToken) {
      res.status(401).json({ 
        error: "Access token required in Authorization header (Bearer token) or X-Stack-Access-Token header",
        code: 'MISSING_ACCESS_TOKEN'
      });
      return;
    }

    // TODO: Implement user account deletion logic
    // For now, return a placeholder response
    res.status(200).json({
      success: true,
      message: 'User account deletion functionality not yet implemented',
      data: {
        message: 'This endpoint is under development'
      }
    });
  } catch (err: any) {
    console.error('Delete current user account error:', err);
    res.status(500).json({ 
      error: 'Failed to delete user account',
      code: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
    });
  }
};


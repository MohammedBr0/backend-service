import { Request, Response } from 'express';
import prisma from '../../../lib/prisma';
import { addUserToTeam, removeUserFromTeam as removeUserFromTeamService, getTeamMembers } from '../../auth/services/stackTeamService';
import { testStackAuthConfig } from '../../auth/services/stackApiKeyService';
import { passwordSignUp } from '../../auth/services/stackPasswordService';
import bcrypt from 'bcryptjs';

interface CreateUserRequest extends Request {
  headers: {
    'x-stack-access-token'?: string;
    'authorization'?: string;
  };
  body: {
    firstname: string;
    lastname: string;
    email: string;
  };
  currentUser: any; // Added by middleware
  currentUserProfile: any; // Added by middleware
}

interface TeamMembershipRequest extends Request {
  headers: {
    'x-stack-access-token'?: string;
    'authorization'?: string;
  };
  params: {
    userId: string;
  };
  currentUser: any; // Added by middleware
  currentUserProfile: any; // Added by middleware
}

interface UpdateUserRoleRequest extends Request {
  headers: {
    'x-stack-access-token'?: string;
    'authorization'?: string;
  };
  params: {
    userId: string;
  };
  body: {
    role: string;
  };
  currentUser: any; // Added by middleware
  currentUserProfile: any; // Added by middleware
}

/**
 * Create a new user and add them to the current team
 * @param req - Express request object with user data
 * @param res - Express response object
 */
export const createUser = async (req: CreateUserRequest, res: Response) => {
  try {
    const { firstname, lastname, email } = req.body;
    const currentUser = req.currentUser; // From middleware

    // Validate required fields
    if (!firstname?.trim() || !lastname?.trim() || !email?.trim()) {
      return res.status(400).json({
        error: "First name, last name, and email are required",
        code: 'MISSING_REQUIRED_FIELDS'
      });
    }

    if (!currentUser.tenant.teamId) {
      return res.status(400).json({
        error: "Tenant must have a team ID to create users",
        code: 'NO_TEAM_ID'
      });
    }

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() }
    });

    if (existingUser) {
      return res.status(409).json({
        error: "User with this email already exists",
        code: 'EMAIL_ALREADY_EXISTS'
      });
    }

    // Test Stack Auth configuration
    const configValid = testStackAuthConfig();
    if (!configValid) {
      return res.status(500).json({
        error: 'Stack Auth configuration is invalid',
        code: 'STACK_AUTH_CONFIG_ERROR'
      });
    }

    // Generate a random password
    const generatedPassword = Math.random().toString(36).slice(-8) + Math.random().toString(36).toUpperCase().slice(-4) + '!1';

    // Create user in Stack Auth first
    let stackAuthResult;
    try {
      stackAuthResult = await passwordSignUp({
        email: email.trim().toLowerCase(),
        password: generatedPassword,
        verification_callback_url: process.env.VERIFICATION_CALLBACK_URL,
      });
    } catch (stackError: any) {
      console.error('Failed to create user in Stack Auth:', stackError);
      return res.status(500).json({
        error: 'Failed to create user in authentication service',
        code: 'STACK_AUTH_CREATION_FAILED',
        message: process.env.NODE_ENV === 'development' ? stackError.message : 'Authentication service error'
      });
    }

    // Create user in database using the user_id from Stack Auth
    const newUser = await prisma.user.create({
      data: {
        firstname: firstname.trim(),
        lastname: lastname.trim(),
        email: email.trim().toLowerCase(),
        username: email.trim().toLowerCase(),
        password: await bcrypt.hash(generatedPassword, 10),
        userprofileId: stackAuthResult.user_id, // Use user_id from Stack Auth response
        role: 'USER',
        isActive: true,
        tenantId: currentUser.tenant.id
      }
    });

    // Add user to team in Stack Auth
    try {
      await addUserToTeam(req.currentUserProfile.accessToken, currentUser.tenant.teamId, stackAuthResult.user_id);
    } catch (stackError: any) {
      console.error('Failed to add user to team in Stack Auth:', stackError);
      // Continue with database user creation even if Stack Auth team addition fails
    }

    return res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: {
        id: newUser.id,
        firstname: newUser.firstname,
        lastname: newUser.lastname,
        email: newUser.email,
        role: newUser.role,
        isActive: newUser.isActive,
        tenantId: newUser.tenantId,
        userprofileId: newUser.userprofileId,
        // Include generated password for admin to share with user
        generatedPassword: generatedPassword
      }
    });

  } catch (error: any) {
    console.error('Create user error:', error);
    
    return res.status(500).json({
      error: 'Failed to create user',
      code: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  }
};

/**
 * Remove a user from the current team
 * @param req - Express request object with user ID
 * @param res - Express response object
 */
export const removeUserFromTeam = async (req: TeamMembershipRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const currentUser = req.currentUser; // From middleware

    if (!userId) {
      return res.status(400).json({
        error: "User ID is required",
        code: 'MISSING_USER_ID'
      });
    }

    if (!currentUser.tenant.teamId) {
      return res.status(400).json({
        error: "Tenant must have a team ID to manage users",
        code: 'NO_TEAM_ID'
      });
    }

    // Get user to remove
    const userToRemove = await prisma.user.findUnique({
      where: { id: userId },
      include: { tenant: true }
    });

    if (!userToRemove) {
      return res.status(404).json({
        error: "User not found",
        code: 'USER_NOT_FOUND'
      });
    }

    if (userToRemove.tenantId !== currentUser.tenant.id) {
      return res.status(403).json({
        error: "Cannot remove user from different tenant",
        code: 'UNAUTHORIZED_TENANT'
      });
    }

    // Prevent removing yourself
    if (userToRemove.id === currentUser.id) {
      return res.status(400).json({
        error: "Cannot remove yourself from the team",
        code: 'CANNOT_REMOVE_SELF'
      });
    }

    // Test Stack Auth configuration
    const configValid = testStackAuthConfig();
    if (!configValid) {
      return res.status(500).json({
        error: 'Stack Auth configuration is invalid',
        code: 'STACK_AUTH_CONFIG_ERROR'
      });
    }

    // Remove user from team in Stack Auth
    try {
      await removeUserFromTeamService(req.currentUserProfile.accessToken, currentUser.tenant.teamId, userToRemove.userprofileId);
    } catch (stackError: any) {
      console.error('Failed to remove user from team in Stack Auth:', stackError);
      // Continue with database update even if Stack Auth fails
    }

    // Deactivate user in database
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { 
        isActive: false,
        tenantId: null // Remove from tenant
      }
    });

    return res.status(200).json({
      success: true,
      message: 'User removed from team successfully',
      data: {
        id: updatedUser.id,
        firstname: updatedUser.firstname,
        lastname: updatedUser.lastname,
        email: updatedUser.email,
        isActive: updatedUser.isActive
      }
    });

  } catch (error: any) {
    console.error('Remove user from team error:', error);
    
    return res.status(500).json({
      error: 'Failed to remove user from team',
      code: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  }
};

/**
 * Get all users in the current tenant
 * @param req - Express request object
 * @param res - Express response object
 */
export const getTenantUsers = async (req: Request, res: Response) => {
  try {
    console.log('getTenantUsers: Starting function')
    const currentUser = (req as any).currentUser; // From middleware
    console.log('getTenantUsers: Current user:', currentUser?.id)
    console.log('getTenantUsers: Current user tenant:', currentUser?.tenant?.id)

    // Get all users in the tenant
    const users = await prisma.user.findMany({
      where: { tenantId: currentUser.tenant.id },
      select: {
        id: true,
        firstname: true,
        lastname: true,
        email: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        userprofileId: true
      },
      orderBy: { createdAt: 'desc' }
    });

    console.log('getTenantUsers: Found users:', users.length)

    return res.status(200).json({
      success: true,
      message: 'Users retrieved successfully',
      data: {
        users,
        total: users.length
      }
    });

  } catch (error: any) {
    console.error('getTenantUsers: Error:', error);
    
    return res.status(500).json({
      error: 'Failed to get users',
      code: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  }
};

/**
 * Update user role
 * @param req - Express request object with user ID and new role
 * @param res - Express response object
 */
export const updateUserRole = async (req: UpdateUserRoleRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;
    const currentUser = req.currentUser; // From middleware

    if (!userId) {
      return res.status(400).json({
        error: "User ID is required",
        code: 'MISSING_USER_ID'
      });
    }

    if (!role) {
      return res.status(400).json({
        error: "Role is required",
        code: 'MISSING_ROLE'
      });
    }

    // Validate role
    const validRoles = ['USER', 'TENANT_ADMIN'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        error: "Invalid role. Must be 'USER' or 'TENANT_ADMIN'",
        code: 'INVALID_ROLE'
      });
    }

    // Check if current user is admin
    if (currentUser.role !== 'TENANT_ADMIN' && currentUser.role !== 'SUPER_ADMIN') {
      return res.status(403).json({
        error: "Only tenant admins can update user roles",
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

    // Get user to update
    const userToUpdate = await prisma.user.findUnique({
      where: { id: userId },
      include: { tenant: true }
    });

    if (!userToUpdate) {
      return res.status(404).json({
        error: "User not found",
        code: 'USER_NOT_FOUND'
      });
    }

    if (userToUpdate.tenantId !== currentUser.tenant.id) {
      return res.status(403).json({
        error: "Cannot update user from different tenant",
        code: 'UNAUTHORIZED_TENANT'
      });
    }

    // Prevent updating yourself
    if (userToUpdate.id === currentUser.id) {
      return res.status(400).json({
        error: "Cannot update your own role",
        code: 'CANNOT_UPDATE_SELF'
      });
    }

    // Update user role in database
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { role: role as any },
      select: {
        id: true,
        firstname: true,
        lastname: true,
        email: true,
        role: true,
        isActive: true,
        tenantId: true,
        userprofileId: true
      }
    });

    return res.status(200).json({
      success: true,
      message: `User role updated to ${role} successfully`,
      data: updatedUser
    });

  } catch (error: any) {
    console.error('Update user role error:', error);
    
    return res.status(500).json({
      error: 'Failed to update user role',
      code: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  }
};
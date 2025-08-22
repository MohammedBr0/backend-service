import { Request, Response } from 'express';
import { passwordSignUp, passwordSignIn, getUserProfile } from '../services/stackPasswordService';
import userService from '../../../services/userService';
import { getCurrentUserProfile } from '../services/stackUserService';
import prisma from '../../../lib/prisma';

interface SignupRequest {
  email: string;
  password: string;
  firstname: string;
  lastname: string;
}

interface SigninRequest {
  email: string;
  password: string;
}

export const signup = async (req: Request<{}, {}, SignupRequest>, res: Response) => {
  try {
    const { email, password, firstname, lastname } = req.body;

    // Validate required fields
    if (!email || !email.trim()) {
      return res.status(400).json({ 
        error: "Email is required",
        code: 'MISSING_EMAIL'
      });
    }

    if (!password || !password.trim()) {
      return res.status(400).json({ 
        error: "Password is required",
        code: 'MISSING_PASSWORD'
      });
    }

    if (!firstname || !firstname.trim()) {
      return res.status(400).json({ 
        error: "First name is required",
        code: 'MISSING_FIRSTNAME'
      });
    }

    if (!lastname || !lastname.trim()) {
      return res.status(400).json({ 
        error: "Last name is required",
        code: 'MISSING_LASTNAME'
      });
    }

    // Check if Stack Auth environment variables are configured
    if (!process.env.STACK_PROJECT_ID || !process.env.STACK_SECRET_SERVER_KEY) {
      console.error('Stack Auth environment variables not configured');
      return res.status(500).json({ 
        error: "Authentication service not properly configured",
        code: 'STACK_AUTH_NOT_CONFIGURED'
      });
    }

    // Step 1: Try to create user in Stack Auth, but handle existing user case
    let stackAuthResult;
    try {
      stackAuthResult = await passwordSignUp({
        email: email.trim(),
        password: password.trim(),
        verification_callback_url: process.env.VERIFICATION_CALLBACK_URL,
      });
    } catch (signUpError: any) {
      // If user already exists, try to sign them in instead
      if (signUpError.message.includes('already exists') || signUpError.message.includes('Conflict')) {
        console.log(`[SIGNUP] User ${email.trim()} already exists in Stack Auth, attempting sign-in`);
        try {
          stackAuthResult = await passwordSignIn({
            email: email.trim(),
            password: password.trim(),
          });
        } catch (signInError: any) {
          console.error('Sign-in failed for existing user:', signInError);
          return res.status(401).json({ 
            error: "Invalid credentials for existing user",
            code: 'INVALID_CREDENTIALS'
          });
        }
      } else {
        // Re-throw other errors
        throw signUpError;
      }
    }

          // Step 2: Store user in our database using the user_id from Stack Auth
      try {
        // Debug: Log Stack Auth result
        console.log(`[STACK AUTH DEBUG] Stack Auth result:`, {
          id: stackAuthResult.id,
          user_id: stackAuthResult.user_id,
          access_token: stackAuthResult.access_token ? 'present' : 'missing'
        });
        
        // Check if this is the first user in the system
        const existingUsers = await userService.getUsers('', { page: 1, limit: 1 });
        const isFirstUser = existingUsers.data.length === 0;
        
        // Check if user already exists in our database
        let dbUser = await userService.getUserByEmail(email.trim());
        
        if (!dbUser) {
          // Create new user in database
          const newUserResult = await userService.createUser({
            userprofileId: stackAuthResult.user_id, // Use user_id from sign-up response
            firstname: firstname.trim(),
            lastname: lastname.trim(),
            username: email.trim(), // Using email as username for now
            password: password.trim(), // Will be hashed by userService
            email: email.trim(),
            role: isFirstUser ? 'TENANT_ADMIN' : 'USER', // First user gets TENANT_ADMIN role
          });
          dbUser = newUserResult.user;
          console.log(`[DB] User created in database: ${dbUser.id} (${dbUser.email}) with role: ${dbUser.role}`);
          console.log(`[DB] User userprofileId: ${dbUser.userprofileId}`);
        } else {
        console.log(`[DB] User already exists in database: ${dbUser.id} (${dbUser.email})`);
        // Update userprofileId if it's different
        if (dbUser.userprofileId !== stackAuthResult.user_id) {
          await userService.updateUser(dbUser.id, '', { 
            firstname: dbUser.firstname,
            lastname: dbUser.lastname,
            username: dbUser.username,
            email: dbUser.email,
            role: dbUser.role,
            isActive: dbUser.isActive
          });
          if (stackAuthResult.user_id) {
            dbUser.userprofileId = stackAuthResult.user_id;
          }
        }
      }

      // Return success response with both Stack Auth and database user info
      return res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: {
          user: {
            id: dbUser.id,
            userprofileId: dbUser.userprofileId,
            firstname: dbUser.firstname,
            lastname: dbUser.lastname,
            email: dbUser.email,
            role: dbUser.role,
            isActive: dbUser.isActive,
            emailVerified: dbUser.emailVerified,
            createdAt: dbUser.createdAt,
          },
          stackAuth: {
            user_id: stackAuthResult.user_id,
            access_token: stackAuthResult.access_token,
            expires_in: stackAuthResult.expires_in,
          },
          isFirstUser: isFirstUser
        }
      });
    } catch (dbError: any) {
      console.error('Database user creation error:', dbError);
      
      // If database creation fails, we should ideally clean up the Stack Auth user
      // For now, we'll return an error but the user exists in Stack Auth
      return res.status(500).json({ 
        error: 'User created in Stack Auth but failed to save to database',
        details: dbError.message,
        code: 'DATABASE_USER_CREATION_FAILED',
        stackAuthUser: stackAuthResult.user_id // Provide the Stack Auth user ID for cleanup
      });
    }
  } catch (err) {
    const emailLog = req.body?.email || 'unknown';
    console.error(`[SIGNUP ERROR] ${emailLog}:`, err instanceof Error ? err.message : 'Unknown error', err instanceof Error ? err.stack : '');
    
    // Handle specific error types
    if (err instanceof Error) {
      if (err.message.includes('already exists') || err.message.includes('Conflict')) {
        return res.status(409).json({ 
          error: "User with this email already exists",
          code: 'USER_ALREADY_EXISTS'
        });
      } else if (err.message.includes('Invalid email') || err.message.includes('validation')) {
        return res.status(400).json({ 
          error: "Invalid email format",
          code: 'INVALID_EMAIL_FORMAT'
        });
      } else if (err.message.includes('rate limit')) {
        return res.status(429).json({ 
          error: "Too many requests. Please try again later.",
          code: 'RATE_LIMIT_EXCEEDED'
        });
      } else if (err.message.includes('network') || err.message.includes('timeout')) {
        return res.status(503).json({ 
          error: "Authentication service temporarily unavailable",
          code: 'SERVICE_UNAVAILABLE'
        });
      }
    }
    
    return res.status(500).json({ 
      error: 'Internal server error',
      code: 'INTERNAL_SERVER_ERROR'
    });
  }
};

export const signin = async (req: Request<{}, {}, SigninRequest>, res: Response) => {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (!email || !email.trim()) {
      return res.status(400).json({ 
        error: "Email is required",
        code: 'MISSING_EMAIL'
      });
    }

    if (!password || !password.trim()) {
      return res.status(400).json({ 
        error: "Password is required",
        code: 'MISSING_PASSWORD'
      });
    }

    // Check if Stack Auth environment variables are configured
    if (!process.env.STACK_PROJECT_ID || !process.env.STACK_SECRET_SERVER_KEY) {
      console.error('Stack Auth environment variables not configured');
      return res.status(500).json({ 
        error: "Authentication service not properly configured",
        code: 'STACK_AUTH_NOT_CONFIGURED'
      });
    }

    const result = await passwordSignIn({
      email: email.trim(),
      password: password.trim(),
    });
    
    return res.status(200).json(result);
  } catch (err) {
    const emailLog = req.body?.email || 'unknown';
    console.error(`[SIGNIN ERROR] ${emailLog}:`, err instanceof Error ? err.message : 'Unknown error', err instanceof Error ? err.stack : '');
    
    // Handle specific error types
    if (err instanceof Error) {
      if (err.message.includes('Invalid credentials') || err.message.includes('Unauthorized')) {
        return res.status(401).json({ 
          error: "Invalid email or password",
          code: 'INVALID_CREDENTIALS'
        });
      } else if (err.message.includes('rate limit')) {
        return res.status(429).json({ 
          error: "Too many requests. Please try again later.",
          code: 'RATE_LIMIT_EXCEEDED'
        });
      } else if (err.message.includes('network') || err.message.includes('timeout')) {
        return res.status(503).json({ 
          error: "Authentication service temporarily unavailable",
          code: 'SERVICE_UNAVAILABLE'
        });
      }
    }
    
    return res.status(500).json({ 
      error: "Internal server error",
      code: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'development' ? err instanceof Error ? err.message : 'Unknown error' : 'Something went wrong'
    });
  }
};

interface MeRequest extends Request {
  headers: {
    'x-stack-access-token'?: string;
  };
}

/**
 * Get current user profile
 * @param req - Express request object with access token in header
 * @param res - Express response object
 */
export const getMe = async (req: Request, res: Response) => {
  try {
    const accessToken = req.headers["x-stack-access-token"] as string;

    // Validate access token
    if (!accessToken) {
      return res.status(401).json({ 
        error: "X-Stack-Access-Token header required",
        code: 'MISSING_ACCESS_TOKEN'
      });
    }

    // Step 1: Get user profile from Stack Auth using access token
    let userProfile;
    try {
      userProfile = await getCurrentUserProfile(accessToken);
      console.log(`[STACK AUTH] User profile retrieved: ${userProfile.id}`);
    } catch (err: any) {
      console.error('Failed to get user profile from Stack Auth:', err);
      return res.status(401).json({ 
        error: 'Invalid access token or unable to fetch user profile',
        code: 'INVALID_ACCESS_TOKEN'
      });
    }

    // Step 2: Fetch user by userprofileId from database
    let userFromDb;
    try {
      userFromDb = await userService.getUserByUserprofileId(userProfile.id);
      if (!userFromDb) {
        console.log(`[DB] User not found by userprofileId: ${userProfile.id}`);
        return res.status(404).json({ 
          error: 'User not found in database',
          code: 'USER_NOT_FOUND',
          details: `No user found with userprofileId: ${userProfile.id}`
        });
      }
    } catch (err: any) {
      console.error('Failed to fetch user from database:', err);
      return res.status(500).json({ 
        error: 'Failed to fetch user from database',
        code: 'DATABASE_ERROR'
      });
    }

    // Step 3: Get tenant information if user has a tenant
    let tenantInfo = null;
    if (userFromDb.tenantId) {
      try {
        const tenant = await prisma.tenant.findUnique({
          where: { id: userFromDb.tenantId },
          select: {
            id: true,
            legal_name: true,
            company_email: true,
            status: true,
            teamId: true,
            createdAt: true
          }
        });
        tenantInfo = tenant;
      } catch (err: any) {
        console.error('Failed to fetch tenant information:', err);
        // Don't fail the request, just log the error
      }
    }

    // Step 4: Return user profile with tenant information
    return res.status(200).json({
      success: true,
      message: 'User profile retrieved successfully',
      data: {
        user: {
          id: userFromDb.id,
          userprofileId: userFromDb.userprofileId,
          firstname: userFromDb.firstname,
          lastname: userFromDb.lastname,
          username: userFromDb.username,
          email: userFromDb.email,
          role: userFromDb.role,
          isActive: userFromDb.isActive,
          emailVerified: userFromDb.emailVerified,
          phoneNumber: userFromDb.phoneNumber,
          tenantId: userFromDb.tenantId,
          createdAt: userFromDb.createdAt,
          updatedAt: userFromDb.updatedAt
        },
        tenant: tenantInfo ? {
          id: tenantInfo.id,
          legal_name: tenantInfo.legal_name,
          company_email: tenantInfo.company_email,
          status: tenantInfo.status,
          teamId: tenantInfo.teamId,
          createdAt: tenantInfo.createdAt
        } : null,
        stackAuth: {
          userprofileId: userProfile.id,
          primary_email: userProfile.primary_email,
          display_name: userProfile.display_name,
          primary_email_verified: userProfile.primary_email_verified,
          profile_image_url: userProfile.profile_image_url,
          signed_up_at_millis: userProfile.signed_up_at_millis,
          last_active_at_millis: userProfile.last_active_at_millis
        }
      }
    });
  } catch (err: any) {
    console.error('Get me error:', err);
    
    // Handle specific error types
    if (err.message?.includes('Unauthorized') || err.message?.includes('Invalid token')) {
      return res.status(401).json({ 
        error: 'Invalid access token',
        code: 'INVALID_ACCESS_TOKEN'
      });
    } else if (err.message?.includes('rate limit')) {
      return res.status(429).json({ 
        error: 'Too many requests. Please try again later.',
        code: 'RATE_LIMIT_EXCEEDED'
      });
    } else {
      return res.status(500).json({ 
        error: 'Failed to get user profile',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
}; 
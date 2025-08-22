import { Request, Response } from 'express';
import { passwordSignIn } from '../services/stackPasswordService';

// Define interfaces for better type safety
interface SignInRequest extends Request {
  body: {
    email: string;
    password: string;
  };
}

interface SignInResponse extends Response {
  // Add any response-specific properties if needed
}

interface StackAuthResponse {
  user_id: string;
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

/**
 * Authenticate user with email and password
 * @param req - Express request object with email and password in body
 * @param res - Express response object
 */
export const signin = async (req: SignInRequest, res: SignInResponse): Promise<void> => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !email.trim()) {
      res.status(400).json({ 
        error: 'Email is required',
        code: 'EMAIL_REQUIRED'
      });
      return;
    }

    if (!password || !password.trim()) {
      res.status(400).json({ 
        error: 'Password is required',
        code: 'PASSWORD_REQUIRED'
      });
      return;
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ 
        error: 'Invalid email format',
        code: 'INVALID_EMAIL_FORMAT'
      });
      return;
    }

    // Password strength validation (basic)
    if (password.length < 6) {
      res.status(400).json({ 
        error: 'Password must be at least 6 characters long',
        code: 'WEAK_PASSWORD'
      });
      return;
    }

    const result: StackAuthResponse = await passwordSignIn({ 
      email: email.trim().toLowerCase(), 
      password 
    });

    // Set secure cookie with token if needed
    if (result.access_token) {
      res.cookie('auth_token', result.access_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: result.expires_in * 1000 // Convert seconds to milliseconds
      });
    }

    res.status(200).json({
      success: true,
      message: 'Authentication successful',
      data: {
        user_id: result.user_id,
        token: result.access_token,
        refreshToken: result.refresh_token,
        expiresIn: result.expires_in
      }
    });
  } catch (err: any) {
    console.error('Sign-in error:', err);
    
    // Handle specific error types
    if (err.message?.includes('Invalid credentials') || err.message?.includes('User not found')) {
      res.status(401).json({ 
        error: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS'
      });
    } else if (err.message?.includes('Account not verified')) {
      res.status(403).json({ 
        error: 'Please verify your email address before signing in',
        code: 'ACCOUNT_NOT_VERIFIED'
      });
    } else if (err.message?.includes('Account locked')) {
      res.status(423).json({ 
        error: 'Account is temporarily locked. Please try again later.',
        code: 'ACCOUNT_LOCKED'
      });
    } else if (err.message?.includes('rate limit')) {
      res.status(429).json({ 
        error: 'Too many login attempts. Please try again later.',
        code: 'RATE_LIMIT_EXCEEDED'
      });
    } else {
      res.status(500).json({ 
        error: 'Authentication failed',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
}; 
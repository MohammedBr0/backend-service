import { Request, Response } from 'express';
import { sendPasswordResetCode } from '../services/stackPasswordService';

// Define interfaces for better type safety
interface PasswordResetRequest extends Request {
  body: {
    email: string;
  };
}

interface PasswordResetResponse extends Response {
  // Add any response-specific properties if needed
}

interface PasswordResetResult {
  success: boolean;
  message: string;
  data?: any;
}

/**
 * Send password reset code to user's email
 * @param req - Express request object with email in body
 * @param res - Express response object
 */
export const sendResetCode = async (req: PasswordResetRequest, res: PasswordResetResponse): Promise<void> => {
  try {
    const { email } = req.body;

    // Validate email
    if (!email || !email.trim()) {
      res.status(400).json({ 
        error: 'Email is required',
        code: 'EMAIL_REQUIRED'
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

    const result: PasswordResetResult = await sendPasswordResetCode({
      email: email.trim().toLowerCase(),
      callback_url: process.env.VERIFICATION_CALLBACK_URL || '',
    });

    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Password reset code sent successfully',
        data: result.data
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.message,
        code: 'PASSWORD_RESET_FAILED'
      });
    }
  } catch (err: any) {
    console.error('Password reset error:', err);
    
    // Handle specific error types
    if (err.message?.includes('User not found')) {
      res.status(404).json({ 
        error: 'User not found with this email',
        code: 'USER_NOT_FOUND'
      });
    } else if (err.message?.includes('rate limit')) {
      res.status(429).json({ 
        error: 'Too many requests. Please try again later.',
        code: 'RATE_LIMIT_EXCEEDED'
      });
    } else {
      res.status(500).json({ 
        error: 'Failed to send password reset code',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
}; 
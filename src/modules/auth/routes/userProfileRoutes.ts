import { Router, Request, Response } from 'express';
import { getCurrentUser, updateCurrentUser, deleteCurrentUserAccount } from '../controllers/userProfileController';

const router = Router();

/**
 * @route GET /api/auth/user/me
 * @desc Get current user profile from Stack Auth
 * @access Private (requires X-Stack-Access-Token header)
 */
router.get('/me', (req: Request, res: Response) => getCurrentUser(req as any, res as any));

/**
 * @route PATCH /api/auth/user/me
 * @desc Update current user profile in Stack Auth
 * @access Private (requires X-Stack-Access-Token header)
 */
router.patch('/me', (req: Request, res: Response) => updateCurrentUser(req as any, res as any));

/**
 * @route DELETE /api/auth/user/me
 * @desc Delete current user account from Stack Auth
 * @access Private (requires X-Stack-Access-Token header)
 */
router.delete('/me', (req: Request, res: Response) => deleteCurrentUserAccount(req as any, res as any));

export default router; 
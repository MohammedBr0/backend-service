import express from 'express';
import { signup, signin, getMe } from '../modules/auth/controllers/authController';
import { getCurrentUser } from '../modules/auth/controllers/userProfileController';

const router = express.Router();

/**
 * @swagger
 * /auth/sign-up:
 *   post:
 *     summary: Register a new user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - firstname
 *               - lastname
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User's email address
 *               password:
 *                 type: string
 *                 minLength: 6
 *                 description: User's password
 *               firstname:
 *                 type: string
 *                 description: User's first name
 *               lastname:
 *                 type: string
 *                 description: User's last name
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user_id:
 *                   type: string
 *                   description: User ID from Stack Auth
 *                 access_token:
 *                   type: string
 *                   description: Access token for authentication
 *                 expires_in:
 *                   type: number
 *                   description: Token expiration time in seconds
 *       400:
 *         description: Bad request - validation error
 *       409:
 *         description: Conflict - user already exists
 */
router.post("/sign-up", signup);

/**
 * @swagger
 * /auth/sign-in:
 *   post:
 *     summary: Sign in existing user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User's email address
 *               password:
 *                 type: string
 *                 description: User's password
 *     responses:
 *       200:
 *         description: User signed in successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user_id:
 *                   type: string
 *                   description: User ID from Stack Auth
 *                 access_token:
 *                   type: string
 *                   description: Access token for authentication
 *                 refresh_token:
 *                   type: string
 *                   description: Refresh token for getting new access tokens
 *                 expires_in:
 *                   type: number
 *                   description: Token expiration time in seconds
 *       401:
 *         description: Unauthorized - invalid credentials
 *       400:
 *         description: Bad request - validation error
 */
router.post("/sign-in", signin);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get current user profile
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     user:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           description: User ID from database
 *                         userprofileId:
 *                           type: string
 *                           description: User profile ID from Stack Auth
 *                         firstname:
 *                           type: string
 *                           description: User's first name
 *                         lastname:
 *                           type: string
 *                           description: User's last name
 *                         username:
 *                           type: string
 *                           description: User's username
 *                         email:
 *                           type: string
 *                           description: User's email
 *                         role:
 *                           type: string
 *                           description: User's role
 *                         isActive:
 *                           type: boolean
 *                           description: Whether user is active
 *                         emailVerified:
 *                           type: boolean
 *                           description: Whether email is verified
 *                         phoneNumber:
 *                           type: string
 *                           description: User's phone number
 *                         tenantId:
 *                           type: string
 *                           description: User's tenant ID
 *                         createdAt:
 *                           type: string
 *                           description: User creation timestamp
 *                         updatedAt:
 *                           type: string
 *                           description: User last update timestamp
 *                     tenant:
 *                       type: object
 *                       description: Tenant information if user belongs to a tenant
 *                     stackAuth:
 *                       type: object
 *                       description: Stack Auth user profile information
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       500:
 *         description: Internal server error
 */
router.get("/me", (req: express.Request, res: express.Response) => getMe(req as any, res));

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Logout user
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User logged out successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       401:
 *         description: Unauthorized - missing or invalid access token
 */
router.post("/logout", (req: express.Request, res: express.Response) => {
  // For Stack Auth, logout is primarily handled on the frontend by clearing tokens
  // This endpoint just confirms the logout request was received
  res.status(200).json({
    success: true,
    message: "Logged out successfully"
  });
});

// TODO: Add reset password routes when controllers are converted
// router.post("/reset-password", sendResetCode);

export default router; 
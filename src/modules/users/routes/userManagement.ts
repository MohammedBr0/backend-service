import { Router, Request, Response } from 'express';
import { createUser, removeUserFromTeam, getTenantUsers, updateUserRole } from '../controllers/userManagementController';

const router = Router();

/**
 * @swagger
 * /users:
 *   post:
 *     summary: Create a new user and add them to the current team
 *     tags: [User Management]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - firstname
 *               - lastname
 *               - email
 *             properties:
 *               firstname:
 *                 type: string
 *                 description: User's first name
 *               lastname:
 *                 type: string
 *                 description: User's last name
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User's email address
 *     responses:
 *       201:
 *         description: User created successfully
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
 *                     id:
 *                       type: string
 *                       description: User ID
 *                     firstname:
 *                       type: string
 *                       description: User's first name
 *                     lastname:
 *                       type: string
 *                       description: User's last name
 *                     email:
 *                       type: string
 *                       description: User's email
 *                     role:
 *                       type: string
 *                       description: User's role
 *                     isActive:
 *                       type: boolean
 *                       description: Whether the user is active
 *                     tenantId:
 *                       type: string
 *                       description: Tenant ID
 *                     userprofileId:
 *                       type: string
 *                       description: Stack Auth user profile ID
 *                     generatedPassword:
 *                       type: string
 *                       description: Generated password for the user
 *       400:
 *         description: Bad request - validation error
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - user must belong to a tenant
 *       409:
 *         description: Conflict - email already exists
 *       500:
 *         description: Internal server error
 */
router.post('/', (req: Request, res: Response) => createUser(req as any, res));

/**
 * @swagger
 * /users:
 *   get:
 *     summary: Get all users in the current tenant
 *     tags: [User Management]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Users retrieved successfully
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
 *                     users:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                             description: User ID
 *                           firstname:
 *                             type: string
 *                             description: User's first name
 *                           lastname:
 *                             type: string
 *                             description: User's last name
 *                           email:
 *                             type: string
 *                             description: User's email
 *                           role:
 *                             type: string
 *                             description: User's role
 *                           isActive:
 *                             type: boolean
 *                             description: Whether the user is active
 *                           lastLoginAt:
 *                             type: string
 *                             description: Last login date
 *                           createdAt:
 *                             type: string
 *                             description: Creation date
 *                           userprofileId:
 *                             type: string
 *                             description: Stack Auth user profile ID
 *                     total:
 *                       type: number
 *                       description: Total number of users
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - user must belong to a tenant
 *       500:
 *         description: Internal server error
 */
router.get('/', (req: Request, res: Response) => getTenantUsers(req, res));

/**
 * @swagger
 * /users/{userId}/remove:
 *   delete:
 *     summary: Remove a user from the current team
 *     tags: [User Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID to remove from team
 *     responses:
 *       200:
 *         description: User removed from team successfully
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
 *                     id:
 *                       type: string
 *                       description: User ID
 *                     firstname:
 *                       type: string
 *                       description: User's first name
 *                     lastname:
 *                       type: string
 *                       description: User's last name
 *                     email:
 *                       type: string
 *                       description: User's email
 *                     isActive:
 *                       type: boolean
 *                       description: Whether the user is active
 *       400:
 *         description: Bad request - missing user ID or cannot remove self
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - user must belong to a tenant or unauthorized tenant
 *       404:
 *         description: Not found - user not found
 *       500:
 *         description: Internal server error
 */
router.delete('/:userId/remove', (req: Request, res: Response) => removeUserFromTeam(req as any, res));

/**
 * @swagger
 * /users/{userId}/role:
 *   patch:
 *     summary: Update user role
 *     tags: [User Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID to update role
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - role
 *             properties:
 *               role:
 *                 type: string
 *                 enum: [USER, TENANT_ADMIN]
 *                 description: New role for the user
 *     responses:
 *       200:
 *         description: User role updated successfully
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
 *                     id:
 *                       type: string
 *                       description: User ID
 *                     firstname:
 *                       type: string
 *                       description: User's first name
 *                     lastname:
 *                       type: string
 *                       description: User's last name
 *                     email:
 *                       type: string
 *                       description: User's email
 *                     role:
 *                       type: string
 *                       description: Updated role
 *                     isActive:
 *                       type: boolean
 *                       description: Whether the user is active
 *                     tenantId:
 *                       type: string
 *                       description: Tenant ID
 *                     userprofileId:
 *                       type: string
 *                       description: Stack Auth user profile ID
 *       400:
 *         description: Bad request - missing user ID, role, or cannot update self
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - insufficient permissions or unauthorized tenant
 *       404:
 *         description: Not found - user not found
 *       500:
 *         description: Internal server error
 */
router.patch('/:userId/role', (req: Request, res: Response) => updateUserRole(req as any, res));

export default router; 
import { Router, Request, Response, NextFunction } from 'express';
import {
  createUser as createTeamUser,
  removeUserFromTeam,
  getTenantUsers,
  updateUserRole,
} from '../modules/users/controllers/userManagementController';
import { requireTenantAdmin } from '../modules/users/middleware/tenantAdminMiddleware';
import { requireTenantUser } from '../modules/users/middleware/tenantUserMiddleware';


const router = Router();

// TODO: Re-enable tenant authentication middleware when properly configured
// router.use(tenantAuthMiddleware);

/**
 * @swagger
 * /users/team:
 *   post:
 *     summary: Create a new user and add them to the current team (Tenant Admin Only)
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
 *       400:
 *         description: Bad request - validation error
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - user must be tenant admin
 *       409:
 *         description: Conflict - email already exists
 *       500:
 *         description: Internal server error
 */
router.post('/team', requireTenantAdmin, (req: Request, res: Response, next: NextFunction) => {
  createTeamUser(req as any, res as any);
});

/**
 * @swagger
 * /users/team:
 *   get:
 *     summary: Get all users in the current tenant (Tenant Users and Admins)
 *     tags: [User Management]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Users retrieved successfully
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - user must be tenant user or admin
 *       500:
 *         description: Internal server error
 */
router.get('/team', requireTenantUser, (req: Request, res: Response, next: NextFunction) => {
  getTenantUsers(req as any, res as any);
});

/**
 * @swagger
 * /users/team/{userId}/remove:
 *   delete:
 *     summary: Remove a user from the current team (Tenant Admin Only)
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
 *       400:
 *         description: Bad request - missing user ID or cannot remove self
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - user must be tenant admin
 *       404:
 *         description: Not found - user not found
 *       500:
 *         description: Internal server error
 */
router.delete('/team/:userId/remove', requireTenantAdmin, (req: Request, res: Response, next: NextFunction) => {
  removeUserFromTeam(req as any, res as any);
});

/**
 * @swagger
 * /users/team/{userId}/role:
 *   patch:
 *     summary: Update user role (Tenant Admin Only)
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
router.patch('/team/:userId/role', requireTenantAdmin, (req: Request, res: Response, next: NextFunction) => {
  updateUserRole(req as any, res as any);
});

export default router; 
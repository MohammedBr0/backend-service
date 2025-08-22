import { Router } from 'express';
import {
  getTenantVerifications,
  getVerificationDetails,
  updateVerificationStatus,
  getVerificationStats
} from '../controllers/verificationController';
import { requireTenantUser } from '../../users/middleware/tenantUserMiddleware';
import { requireTenantAdmin } from '../../users/middleware/tenantAdminMiddleware';
import type { RequestHandler } from 'express';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Verifications
 *   description: Verification management
 */

/**
 * @swagger
 * /tenants/verifications:
 *   get:
 *     summary: Get all verifications for the tenant
 *     tags: [Verifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [CREATED, STARTED, IN_PROGRESS, COMPLETED, FAILED, CANCELLED]
 *         description: Filter by verification status
 *       - in: query
 *         name: decision
 *         schema:
 *           type: string
 *           enum: [APPROVED, REJECTED, MANUAL_REVIEW, PENDING]
 *         description: Filter by verification decision
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: List of verifications
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     verifications:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           sessionId:
 *                             type: string
 *                           verificationId:
 *                             type: string
 *                           status:
 *                             type: string
 *                           decision:
 *                             type: string
 *                           idType:
 *                             type: object
 *                           user:
 *                             type: object
 *                           createdAt:
 *                             type: string
 *                           completedAt:
 *                             type: string
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         page:
 *                           type: integer
 *                         limit:
 *                           type: integer
 *                         total:
 *                           type: integer
 *                         totalPages:
 *                           type: integer
 */
router.get('/', requireTenantUser as unknown as RequestHandler, getTenantVerifications as unknown as RequestHandler);

/**
 * @swagger
 * /tenants/verifications/stats:
 *   get:
 *     summary: Get verification statistics for the tenant
 *     tags: [Verifications]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Verification statistics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                     completed:
 *                       type: integer
 *                     inProgress:
 *                       type: integer
 *                     pending:
 *                       type: integer
 *                     approved:
 *                       type: integer
 *                     rejected:
 *                       type: integer
 *                     manualReview:
 *                       type: integer
 */
router.get('/stats', requireTenantUser as unknown as RequestHandler, getVerificationStats as unknown as RequestHandler);

/**
 * @swagger
 * /tenants/verifications/{verificationId}:
 *   get:
 *     summary: Get verification details
 *     tags: [Verifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: verificationId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Verification details
 */
router.get('/:verificationId', requireTenantUser as unknown as RequestHandler, getVerificationDetails as unknown as RequestHandler);

/**
 * @swagger
 * /tenants/verifications/{verificationId}/status:
 *   put:
 *     summary: Update verification status (admin only)
 *     tags: [Verifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: verificationId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [CREATED, STARTED, IN_PROGRESS, COMPLETED, FAILED, CANCELLED]
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Status updated successfully
 */
router.put('/:verificationId/status', requireTenantAdmin as unknown as RequestHandler, updateVerificationStatus as unknown as RequestHandler);

export default router;

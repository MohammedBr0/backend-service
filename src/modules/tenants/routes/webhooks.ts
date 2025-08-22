import { Router, Request, Response, NextFunction } from 'express';
import {
  createWebhook,
  getWebhooks,
  getWebhookById,
  updateWebhook,
  deleteWebhook,
  getWebhookDeliveries,
  retryWebhookDelivery,
  testWebhook,
} from '../controllers/webhookController';
import { requireTenantAdmin } from '../../users/middleware/tenantAdminMiddleware';

const router = Router();

/**
 * @swagger
 * /tenants/webhooks:
 *   post:
 *     summary: Create a new webhook (Tenant Admin Only)
 *     tags: [Webhooks]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - url
 *               - events
 *             properties:
 *               name:
 *                 type: string
 *                 description: Webhook name
 *               url:
 *                 type: string
 *                 format: uri
 *                 description: Webhook endpoint URL
 *               events:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Array of event types to listen to
 *               secret:
 *                 type: string
 *                 description: Optional secret for signature verification
 *               headers:
 *                 type: object
 *                 description: Custom headers to include in webhook requests
 *               retryCount:
 *                 type: integer
 *                 default: 3
 *                 description: Number of retry attempts for failed deliveries
 *               timeout:
 *                 type: integer
 *                 default: 30000
 *                 description: Request timeout in milliseconds
 *     responses:
 *       201:
 *         description: Webhook created successfully
 *       400:
 *         description: Bad request - validation error
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - user must be tenant admin
 *       500:
 *         description: Internal server error
 */
router.post('/', requireTenantAdmin, (req: Request, res: Response, next: NextFunction) => {
  createWebhook(req as any, res as any);
});

/**
 * @swagger
 * /tenants/webhooks:
 *   get:
 *     summary: Get all webhooks for the current tenant (Tenant Admin Only)
 *     tags: [Webhooks]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Webhooks retrieved successfully
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - user must be tenant admin
 *       500:
 *         description: Internal server error
 */
router.get('/', requireTenantAdmin, (req: Request, res: Response, next: NextFunction) => {
  getWebhooks(req as any, res as any);
});

/**
 * @swagger
 * /tenants/webhooks/{id}:
 *   get:
 *     summary: Get a specific webhook by ID (Tenant Admin Only)
 *     tags: [Webhooks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Webhook ID
 *     responses:
 *       200:
 *         description: Webhook retrieved successfully
 *       400:
 *         description: Bad request - missing webhook ID
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - user must be tenant admin
 *       404:
 *         description: Not found - webhook not found
 *       500:
 *         description: Internal server error
 */
router.get('/:id', requireTenantAdmin, (req: Request, res: Response, next: NextFunction) => {
  getWebhookById(req as any, res as any);
});

/**
 * @swagger
 * /tenants/webhooks/{id}:
 *   put:
 *     summary: Update a webhook (Tenant Admin Only)
 *     tags: [Webhooks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Webhook ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: Webhook name
 *               url:
 *                 type: string
 *                 format: uri
 *                 description: Webhook endpoint URL
 *               events:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Array of event types to listen to
 *               secret:
 *                 type: string
 *                 description: Optional secret for signature verification
 *               headers:
 *                 type: object
 *                 description: Custom headers to include in webhook requests
 *               isActive:
 *                 type: boolean
 *                 description: Whether the webhook is active
 *               retryCount:
 *                 type: integer
 *                 description: Number of retry attempts for failed deliveries
 *               timeout:
 *                 type: integer
 *                 description: Request timeout in milliseconds
 *     responses:
 *       200:
 *         description: Webhook updated successfully
 *       400:
 *         description: Bad request - validation error
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - user must be tenant admin
 *       404:
 *         description: Not found - webhook not found
 *       500:
 *         description: Internal server error
 */
router.put('/:id', requireTenantAdmin, (req: Request, res: Response, next: NextFunction) => {
  updateWebhook(req as any, res as any);
});

/**
 * @swagger
 * /tenants/webhooks/{id}:
 *   delete:
 *     summary: Delete a webhook (Tenant Admin Only)
 *     tags: [Webhooks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Webhook ID
 *     responses:
 *       200:
 *         description: Webhook deleted successfully
 *       400:
 *         description: Bad request - missing webhook ID
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - user must be tenant admin
 *       404:
 *         description: Not found - webhook not found
 *       500:
 *         description: Internal server error
 */
router.delete('/:id', requireTenantAdmin, (req: Request, res: Response, next: NextFunction) => {
  deleteWebhook(req as any, res as any);
});

/**
 * @swagger
 * /tenants/webhooks/{id}/test:
 *   post:
 *     summary: Test a webhook by sending a test payload (Tenant Admin Only)
 *     tags: [Webhooks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Webhook ID to test
 *     responses:
 *       200:
 *         description: Test webhook sent successfully
 *       400:
 *         description: Bad request - missing webhook ID
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - user must be tenant admin
 *       404:
 *         description: Not found - webhook not found
 *       500:
 *         description: Internal server error
 */
router.post('/:id/test', requireTenantAdmin, (req: Request, res: Response, next: NextFunction) => {
  testWebhook(req as any, res as any);
});

/**
 * @swagger
 * /tenants/webhooks/{id}/deliveries:
 *   get:
 *     summary: Get webhook deliveries (Tenant Admin Only)
 *     tags: [Webhooks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Webhook ID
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
 *           default: 10
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: Webhook deliveries retrieved successfully
 *       400:
 *         description: Bad request - missing webhook ID
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - user must be tenant admin
 *       404:
 *         description: Not found - webhook not found
 *       500:
 *         description: Internal server error
 */
router.get('/:id/deliveries', requireTenantAdmin, (req: Request, res: Response, next: NextFunction) => {
  getWebhookDeliveries(req as any, res as any);
});

/**
 * @swagger
 * /tenants/webhooks/deliveries/{deliveryId}/retry:
 *   post:
 *     summary: Retry a failed webhook delivery (Tenant Admin Only)
 *     tags: [Webhooks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: deliveryId
 *         required: true
 *         schema:
 *           type: string
 *         description: Delivery ID to retry
 *     responses:
 *       200:
 *         description: Webhook delivery retry initiated successfully
 *       400:
 *         description: Bad request - missing delivery ID or cannot retry successful delivery
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - user must be tenant admin
 *       404:
 *         description: Not found - delivery not found
 *       500:
 *         description: Internal server error
 */
router.post('/deliveries/:deliveryId/retry', requireTenantAdmin, (req: Request, res: Response, next: NextFunction) => {
  retryWebhookDelivery(req as any, res as any);
});

export default router; 
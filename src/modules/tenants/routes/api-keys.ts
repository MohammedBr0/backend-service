import { Router, Request, Response } from 'express';
import { createApiKey, getApiKeys, deleteApiKey, updateApiKey, validateApiKey } from '../controllers/apiKeyController';
import { requireTenantAdmin } from '../../users/middleware/tenantAdminMiddleware';

const router = Router();

/**
 * @swagger
 * /api-keys:
 *   post:
 *     summary: Create a new API key for the tenant's team
 *     tags: [API Keys]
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
 *             properties:
 *               name:
 *                 type: string
 *                 description: Name for the API key
 *               description:
 *                 type: string
 *                 description: Optional description for the API key
 *               expires_at_millis:
 *                 type: number
 *                 description: Expiration timestamp in milliseconds
 *               is_public:
 *                 type: boolean
 *                 description: Whether the API key is public
 *     responses:
 *       201:
 *         description: API key created successfully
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
 *                       description: API key ID
 *                     name:
 *                       type: string
 *                       description: API key name
 *                     key:
 *                       type: string
 *                       description: The actual API key
 *                     team_id:
 *                       type: string
 *                       description: Team ID
 *                     isActive:
 *                       type: boolean
 *                       description: Whether the key is active
 *                     expiresAt:
 *                       type: string
 *                       description: Expiration date
 *                     createdAt:
 *                       type: string
 *                       description: Creation date
 *                     tenantId:
 *                       type: string
 *                       description: Tenant ID
 *                     userId:
 *                       type: string
 *                       description: User ID who created the key
 *       400:
 *         description: Bad request - validation error
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - user must belong to a tenant
 *       404:
 *         description: Not found - team not found
 *       500:
 *         description: Internal server error
 */
router.post('/', requireTenantAdmin, (req: Request, res: Response) => createApiKey(req as any, res));

/**
 * @swagger
 * /api-keys:
 *   get:
 *     summary: Get all API keys for the tenant's team
 *     tags: [API Keys]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: API keys retrieved successfully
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
 *                     apiKeys:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                             description: API key ID
 *                           name:
 *                             type: string
 *                             description: API key name
 *                           key:
 *                             type: string
 *                             description: The actual API key
 *                           team_id:
 *                             type: string
 *                             description: Team ID
 *                           isActive:
 *                             type: boolean
 *                             description: Whether the key is active
 *                           lastUsedAt:
 *                             type: string
 *                             description: Last usage date
 *                           expiresAt:
 *                             type: string
 *                             description: Expiration date
 *                           createdAt:
 *                             type: string
 *                             description: Creation date
 *                           updatedAt:
 *                             type: string
 *                             description: Last update date
 *                           tenantId:
 *                             type: string
 *                             description: Tenant ID
 *                           userId:
 *                             type: string
 *                             description: User ID who created the key
 *                           description:
 *                             type: string
 *                             description: API key description
 *                           is_public:
 *                             type: boolean
 *                             description: Whether the key is public
 *                           created_at_millis:
 *                             type: number
 *                             description: Creation timestamp from Stack Auth
 *                     total:
 *                       type: number
 *                       description: Total number of API keys
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - user must belong to a tenant
 *       404:
 *         description: Not found - team not found
 *       500:
 *         description: Internal server error
 */
router.get('/', requireTenantAdmin, (req: Request, res: Response) => getApiKeys(req as any, res));

/**
 * @swagger
 * /api-keys/{id}:
 *   patch:
 *     summary: Update an API key
 *     tags: [API Keys]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: API key ID to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               description:
 *                 type: string
 *                 description: New description for the API key
 *               revoked:
 *                 type: boolean
 *                 description: Whether to revoke the API key
 *     responses:
 *       200:
 *         description: API key updated successfully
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
 *                       description: API key ID
 *                     name:
 *                       type: string
 *                       description: API key name
 *                     team_id:
 *                       type: string
 *                       description: Team ID
 *                     isActive:
 *                       type: boolean
 *                       description: Whether the key is active
 *                     expiresAt:
 *                       type: string
 *                       description: Expiration date
 *                     updatedAt:
 *                       type: string
 *                       description: Last update date
 *                     tenantId:
 *                       type: string
 *                       description: Tenant ID
 *                     userId:
 *                       type: string
 *                       description: User ID who created the key
 *                     description:
 *                       type: string
 *                       description: API key description from Stack Auth
 *                     is_public:
 *                       type: boolean
 *                       description: Whether the key is public
 *                     created_at_millis:
 *                       type: number
 *                       description: Creation timestamp from Stack Auth
 *       400:
 *         description: Bad request - missing API key ID
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - user must belong to a tenant
 *       404:
 *         description: Not found - API key not found
 *       500:
 *         description: Internal server error
 */
router.patch('/:id', requireTenantAdmin, (req: Request, res: Response) => updateApiKey(req as any, res));

/**
 * @swagger
 * /api-keys/{id}:
 *   delete:
 *     summary: Delete an API key
 *     tags: [API Keys]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: API key ID to delete
 *     responses:
 *       200:
 *         description: API key deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       400:
 *         description: Bad request - missing API key ID
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       403:
 *         description: Forbidden - user must belong to a tenant
 *       404:
 *         description: Not found - API key not found
 *       500:
 *         description: Internal server error
 */
router.delete('/:id', requireTenantAdmin, (req: Request, res: Response) => deleteApiKey(req as any, res));

/**
 * @swagger
 * /api-keys/validate:
 *   post:
 *     summary: Validate an API key
 *     tags: [API Keys]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - api_key
 *             properties:
 *               api_key:
 *                 type: string
 *                 description: The API key to validate
 *     responses:
 *       200:
 *         description: API key is valid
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
 *                     valid:
 *                       type: boolean
 *                       description: Whether the API key is valid
 *                     team_id:
 *                       type: string
 *                       description: Team ID associated with the API key
 *                     description:
 *                       type: string
 *                       description: API key description
 *                     is_public:
 *                       type: boolean
 *                       description: Whether the API key is public
 *                     created_at_millis:
 *                       type: number
 *                       description: Creation timestamp
 *                     expires_at_millis:
 *                       type: number
 *                       description: Expiration timestamp
 *       400:
 *         description: Bad request - invalid API key or missing API key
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
 *                     valid:
 *                       type: boolean
 *                       description: Whether the API key is valid
 *                     error:
 *                       type: string
 *                       description: Error message
 *       500:
 *         description: Internal server error
 */
router.post('/validate', requireTenantAdmin, (req: Request, res: Response) => validateApiKey(req as any, res));

export default router; 
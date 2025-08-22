import { Router } from 'express';
import { requireTenantAdmin } from '../../users/middleware/tenantAdminMiddleware';
import { requireTenantUser } from '../../users/middleware/tenantUserMiddleware';
import {
  createIdType,
  getIdTypes,
  getIdTypeById,
  updateIdType,
  deleteIdType,
  toggleIdTypeStatus
} from '../controllers/idTypeController';

const router = Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     IdType:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           description: Unique identifier for the ID type
 *         name:
 *           type: string
 *           description: Display name of the ID type
 *         code:
 *           type: string
 *           description: Unique code for the ID type
 *         country:
 *           type: string
 *           description: Country this ID type belongs to
 *         requiresFront:
 *           type: boolean
 *           description: Whether front side of document is required
 *         requiresBack:
 *           type: boolean
 *           description: Whether back side of document is required
 *         requiresSelfie:
 *           type: boolean
 *           description: Whether selfie is required
 *         isActive:
 *           type: boolean
 *           description: Whether this ID type is active
 *         description:
 *           type: string
 *           description: Description of the ID type
 *         validationRules:
 *           type: object
 *           description: Validation rules for this ID type
 *         tenantId:
 *           type: string
 *           description: ID of the tenant this ID type belongs to
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 *     CreateIdTypeRequest:
 *       type: object
 *       required:
 *         - name
 *         - code
 *         - country
 *         - requiresFront
 *         - requiresBack
 *         - requiresSelfie
 *       properties:
 *         name:
 *           type: string
 *           description: Display name of the ID type
 *         code:
 *           type: string
 *           description: Unique code for the ID type
 *         country:
 *           type: string
 *           description: Country this ID type belongs to
 *         requiresFront:
 *           type: boolean
 *           description: Whether front side of document is required
 *         requiresBack:
 *           type: boolean
 *           description: Whether back side of document is required
 *         requiresSelfie:
 *           type: boolean
 *           description: Whether selfie is required
 *         description:
 *           type: string
 *           description: Description of the ID type
 *         validationRules:
 *           type: object
 *           description: Validation rules for this ID type
 *     UpdateIdTypeRequest:
 *       type: object
 *       properties:
 *         name:
 *           type: string
 *           description: Display name of the ID type
 *         code:
 *           type: string
 *           description: Unique code for the ID type
 *         country:
 *           type: string
 *           description: Country this ID type belongs to
 *         requiresFront:
 *           type: boolean
 *           description: Whether front side of document is required
 *         requiresBack:
 *           type: boolean
 *           description: Whether back side of document is required
 *         requiresSelfie:
 *           type: boolean
 *           description: Whether selfie is required
 *         isActive:
 *           type: boolean
 *           description: Whether this ID type is active
 *         description:
 *           type: string
 *           description: Description of the ID type
 *         validationRules:
 *           type: object
 *           description: Validation rules for this ID type
 *     IdTypeResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         data:
 *           $ref: '#/components/schemas/IdType'
 *         message:
 *           type: string
 *     IdTypeListResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *         data:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/IdType'
 *         pagination:
 *           type: object
 *           properties:
 *             page:
 *               type: integer
 *             limit:
 *               type: integer
 *             total:
 *               type: integer
 *             totalPages:
 *               type: integer
 *         message:
 *           type: string
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         error:
 *           type: string
 *         code:
 *           type: string
 */

/**
 * @swagger
 * /api/id-types:
 *   post:
 *     summary: Create a new ID type
 *     description: Create a new ID type for the authenticated user's tenant (Tenant Admin Only)
 *     tags: [ID Types]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateIdTypeRequest'
 *     responses:
 *       201:
 *         description: ID type created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/IdTypeResponse'
 *       400:
 *         description: Bad request - validation error or duplicate code
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden - only tenant admins can create ID types
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/', requireTenantAdmin, createIdType);

/**
 * @swagger
 * /api/id-types:
 *   get:
 *     summary: Get all ID types for tenant
 *     description: Retrieve all ID types for the authenticated user's tenant with pagination and filtering
 *     tags: [ID Types]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Number of items per page
 *       - in: query
 *         name: country
 *         schema:
 *           type: string
 *         description: Filter by country
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: boolean
 *         description: Filter by active status
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search in name, code, and description
 *     responses:
 *       200:
 *         description: ID types retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/IdTypeListResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/', requireTenantUser, getIdTypes);

/**
 * @swagger
 * /api/id-types/{idTypeId}:
 *   get:
 *     summary: Get ID type by ID
 *     description: Retrieve a specific ID type by its ID for the authenticated user's tenant
 *     tags: [ID Types]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: idTypeId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the ID type to retrieve
 *     responses:
 *       200:
 *         description: ID type retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/IdTypeResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: ID type not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/:idTypeId', requireTenantUser, getIdTypeById);

/**
 * @swagger
 * /api/id-types/{idTypeId}:
 *   put:
 *     summary: Update ID type
 *     description: Update an existing ID type for the authenticated user's tenant (Tenant Admin Only)
 *     tags: [ID Types]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: idTypeId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the ID type to update
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateIdTypeRequest'
 *     responses:
 *       200:
 *         description: ID type updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/IdTypeResponse'
 *       400:
 *         description: Bad request - validation error or duplicate code
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden - only tenant admins can update ID types
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: ID type not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.put('/:idTypeId', requireTenantAdmin, updateIdType);

/**
 * @swagger
 * /api/id-types/{idTypeId}:
 *   delete:
 *     summary: Delete ID type
 *     description: Delete an existing ID type for the authenticated user's tenant (Tenant Admin Only)
 *     tags: [ID Types]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: idTypeId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the ID type to delete
 *     responses:
 *       200:
 *         description: ID type deleted successfully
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
 *         description: Bad request - ID type is being used in verification sessions
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden - only tenant admins can delete ID types
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: ID type not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.delete('/:idTypeId', requireTenantAdmin, deleteIdType);

/**
 * @swagger
 * /api/id-types/{idTypeId}/toggle:
 *   patch:
 *     summary: Toggle ID type status
 *     description: Toggle the active status of an ID type (Tenant Admin Only)
 *     tags: [ID Types]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: idTypeId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the ID type to toggle
 *     responses:
 *       200:
 *         description: ID type status toggled successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/IdTypeResponse'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden - only tenant admins can toggle ID type status
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: ID type not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.patch('/:idTypeId/toggle', requireTenantAdmin, toggleIdTypeStatus);

export default router; 
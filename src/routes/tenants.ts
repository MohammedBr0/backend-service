import { Router, Request, Response, NextFunction } from 'express';
import apiKeyRoutes from '../modules/tenants/routes/api-keys';
import kycRoutes from '../modules/tenants/routes/kyc';
import verificationRoutes from '../modules/tenants/routes/verifications';
import {
  createTenant,
  getTenant,
  updateTenant,
  deleteTenant,
  listTenants
} from '../modules/tenants/controllers/tenantController';

const router = Router();

// API Keys routes
router.use('/api-keys', apiKeyRoutes);

// KYC routes
router.use('/kyc', kycRoutes);

// Verification routes
router.use('/verifications', verificationRoutes);

/**
 * @swagger
 * /client/tenant:
 *   post:
 *     summary: Create a new tenant
 *     description: |
 *       Creates a new tenant for the authenticated user.
 *       **Business Rule**: Each user can only create one tenant.
 *       If a user already owns a tenant, this request will fail.
 *     tags: [Tenants]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - legal_name
 *               - company_email
 *               - country_of_registration
 *               - registration_date
 *               - registration_number
 *               - phone_number
 *               - registered_address
 *             properties:
 *               legal_name:
 *                 type: string
 *                 description: Legal company name
 *               company_email:
 *                 type: string
 *                 format: email
 *                 description: Company email address (must match authenticated user's email)
 *               country_of_registration:
 *                 type: string
 *                 description: Country where company is registered
 *               registration_date:
 *                 type: string
 *                 format: date
 *                 description: Company registration date (YYYY-MM-DD format)
 *               registration_number:
 *                 type: string
 *                 description: Company registration number
 *               phone_number:
 *                 type: string
 *                 description: Company phone number
 *               doing_business_as:
 *                 type: string
 *                 description: DBA name (optional)
 *               registered_address:
 *                 type: object
 *                 required:
 *                   - street
 *                   - city
 *                   - state
 *                   - country
 *                   - postal_code
 *                 properties:
 *                   street:
 *                     type: string
 *                     description: Street address
 *                   city:
 *                     type: string
 *                     description: City
 *                   state:
 *                     type: string
 *                     description: State/Province
 *                   country:
 *                     type: string
 *                     description: Country
 *                   postal_code:
 *                     type: string
 *                     description: Postal/ZIP code
 *     responses:
 *       201:
 *         description: Tenant created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Tenant created successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     legal_name:
 *                       type: string
 *                     company_email:
 *                       type: string
 *                     status:
 *                       type: string
 *                       example: "PENDING"
 *                     onboarding_complete:
 *                       type: boolean
 *                       example: false
 *       400:
 *         description: Bad request - validation error or user already has a tenant
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "User can only create one tenant"
 *                 code:
 *                   type: string
 *                   example: "USER_ALREADY_HAS_TENANT"
 *                 details:
 *                   type: string
 *                   example: "User john@example.com already owns tenant: Acme Corp"
 *       401:
 *         description: Unauthorized - missing or invalid access token
 *       409:
 *         description: Conflict - tenant already exists
 */
router.post('/', (req: Request, res: Response, next: NextFunction) => {
  createTenant(req as any, res as any);
});

/**
 * @swagger
 * /client/tenant:
 *   get:
 *     summary: Get all tenants
 *     tags: [Tenants]
 *     responses:
 *       200:
 *         description: List of tenants retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 tenants:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       legal_name:
 *                         type: string
 *                       company_email:
 *                         type: string
 *                       status:
 *                         type: string
 *                       onboarding_complete:
 *                         type: boolean
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.get('/', (req: Request, res: Response, next: NextFunction) => {
  listTenants(req as any, res as any);
});

/**
 * @swagger
 * /client/tenant/{id}:
 *   get:
 *     summary: Get tenant by ID
 *     tags: [Tenants]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Tenant ID
 *     responses:
 *       200:
 *         description: Tenant retrieved successfully
 *       404:
 *         description: Tenant not found
 */
router.get('/:id', (req: Request, res: Response, next: NextFunction) => {
  getTenant(req as any, res as any);
});

/**
 * @swagger
 * /client/tenant/{id}:
 *   put:
 *     summary: Update tenant by ID
 *     tags: [Tenants]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Tenant ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               legal_name:
 *                 type: string
 *                 description: Legal company name
 *               company_email:
 *                 type: string
 *                 format: email
 *                 description: Company email address
 *               country_of_registration:
 *                 type: string
 *                 description: Country where company is registered
 *               registration_date:
 *                 type: string
 *                 format: date
 *                 description: Company registration date (YYYY-MM-DD format)
 *               registration_number:
 *                 type: string
 *                 description: Company registration number
 *               phone_number:
 *                 type: string
 *                 description: Company phone number
 *               doing_business_as:
 *                 type: string
 *                 description: DBA name
 *               status:
 *                 type: string
 *                 enum: [pending, active, suspended, rejected]
 *                 description: Tenant status
 *               registered_address:
 *                 type: object
 *                 properties:
 *                   street:
 *                     type: string
 *                     description: Street address
 *                   city:
 *                     type: string
 *                     description: City
 *                   state:
 *                     type: string
 *                     description: State/Province
 *                   country:
 *                     type: string
 *                     description: Country
 *                   postal_code:
 *                     type: string
 *                     description: Postal/ZIP code
 *     responses:
 *       200:
 *         description: Tenant updated successfully
 *       400:
 *         description: Bad request - validation error
 *       404:
 *         description: Tenant not found
 */
router.put('/:id', (req: Request, res: Response, next: NextFunction) => {
  updateTenant(req as any, res as any);
});

/**
 * @swagger
 * /client/tenant/{id}:
 *   delete:
 *     summary: Delete tenant by ID
 *     tags: [Tenants]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Tenant ID
 *     responses:
 *       200:
 *         description: Tenant deleted successfully
 *       404:
 *         description: Tenant not found
 */
router.delete('/:id', (req: Request, res: Response, next: NextFunction) => {
  deleteTenant(req as any, res as any);
});

export default router; 
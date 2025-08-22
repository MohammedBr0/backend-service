import { Request, Response } from 'express';
import { AdminService } from '../../../services/adminService';
import { AppError } from '../../../utils/AppError';

interface AdminRequest extends Request {
  user?: any;
}

/**
 * @swagger
 * /admin/dashboard:
 *   get:
 *     summary: Get admin dashboard statistics
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 statistics:
 *                   type: object
 *                   properties:
 *                     totalTenants:
 *                       type: number
 *                     activeTenants:
 *                       type: number
 *                     pendingTenants:
 *                       type: number
 *                     suspendedTenants:
 *                       type: number
 *                     totalUsers:
 *                       type: number
 *                     totalVerificationSessions:
 *                       type: number
 *                 recentTenants:
 *                   type: array
 *                   items:
 *                     type: object
 *                 recentVerifications:
 *                   type: array
 *                   items:
 *                     type: object
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Super admin access required
 *       500:
 *         description: Internal server error
 */
export const getAdminDashboard = async (req: AdminRequest, res: Response) => {
  try {
    const stats = await AdminService.getDashboardStats();
    
    res.json({
      statistics: {
        totalTenants: stats.totalTenants,
        activeTenants: stats.activeTenants,
        pendingTenants: stats.pendingTenants,
        suspendedTenants: stats.suspendedTenants,
        totalUsers: stats.totalUsers,
        totalVerificationSessions: stats.totalVerificationSessions
      },
      recentTenants: stats.recentTenants,
      recentVerifications: stats.recentVerifications
    });
  } catch (error) {
    console.error('Error in getAdminDashboard:', error);
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({
        error: error.message,
        code: error.code
      });
    }
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch dashboard data'
    });
  }
};

/**
 * @swagger
 * /admin/tenants:
 *   get:
 *     summary: Get all tenants with pagination and filtering
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items per page
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, ACTIVE, SUSPENDED, INACTIVE]
 *         description: Filter by tenant status
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search in tenant name, email, or registration number
 *     responses:
 *       200:
 *         description: Tenants retrieved successfully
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
 *                       owner:
 *                         type: object
 *                       _count:
 *                         type: object
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: number
 *                     limit:
 *                       type: number
 *                     total:
 *                       type: number
 *                     pages:
 *                       type: number
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Super admin access required
 *       500:
 *         description: Internal server error
 */
export const getAllTenants = async (req: AdminRequest, res: Response) => {
  try {
    const { page, limit, status, search } = req.query;
    
    const result = await AdminService.getTenants({
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      status: status as string,
      search: search as string
    });

    res.json(result);
  } catch (error) {
    console.error('Error in getAllTenants:', error);
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({
        error: error.message,
        code: error.code
      });
    }
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch tenants'
    });
  }
};

/**
 * @swagger
 * /admin/tenants/{id}:
 *   get:
 *     summary: Get tenant details by ID
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Tenant ID
 *     responses:
 *       200:
 *         description: Tenant details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 legal_name:
 *                   type: string
 *                 company_email:
 *                   type: string
 *                 status:
 *                   type: string
 *                 owner:
 *                   type: object
 *                 users:
 *                   type: array
 *                   items:
 *                     type: object
 *                 apiKeys:
 *                   type: array
 *                   items:
 *                     type: object
 *                 verificationSessions:
 *                   type: array
 *                   items:
 *                     type: object
 *       404:
 *         description: Tenant not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Super admin access required
 *       500:
 *         description: Internal server error
 */
export const getTenantById = async (req: AdminRequest, res: Response) => {
  try {
    const { id } = req.params;
    const tenant = await AdminService.getTenantById(id);
    res.json(tenant);
  } catch (error) {
    console.error('Error in getTenantById:', error);
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({
        error: error.message,
        code: error.code
      });
    }
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch tenant details'
    });
  }
};

/**
 * @swagger
 * /admin/tenants/{id}/status:
 *   patch:
 *     summary: Update tenant status
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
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
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [PENDING, ACTIVE, SUSPENDED, INACTIVE]
 *                 description: New tenant status
 *     responses:
 *       200:
 *         description: Tenant status updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *       400:
 *         description: Invalid status
 *       404:
 *         description: Tenant not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Super admin access required
 *       500:
 *         description: Internal server error
 */
export const updateTenantStatus = async (req: AdminRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({
        error: 'Status is required'
      });
    }

    const tenant = await AdminService.updateTenantStatus(id, status);
    res.json(tenant);
  } catch (error) {
    console.error('Error in updateTenantStatus:', error);
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({
        error: error.message,
        code: error.code
      });
    }
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to update tenant status'
    });
  }
};

/**
 * @swagger
 * /admin/tenants/{id}:
 *   patch:
 *     summary: Update tenant details
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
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
 *               phone_number:
 *                 type: string
 *                 description: Company phone number
 *               status:
 *                 type: string
 *                 enum: [PENDING, ACTIVE, SUSPENDED, INACTIVE]
 *                 description: Tenant status
 *               country_of_registration:
 *                 type: string
 *                 description: Country where company is registered
 *               registration_number:
 *                 type: string
 *                 description: Company registration number
 *     responses:
 *       200:
 *         description: Tenant updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *       400:
 *         description: Invalid data
 *       404:
 *         description: Tenant not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Super admin access required
 *       500:
 *         description: Internal server error
 */
export const updateTenant = async (req: AdminRequest, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const tenant = await AdminService.updateTenant(id, updates);
    res.json(tenant);
  } catch (error) {
    console.error('Error in updateTenant:', error);
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({
        error: error.message,
        code: error.code
      });
    }
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to update tenant'
    });
  }
};

/**
 * @swagger
 * /admin/users:
 *   get:
 *     summary: Get all users with pagination and filtering
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items per page
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [SUPER_ADMIN, TENANT_ADMIN, USER, API_KEY]
 *         description: Filter by user role
 *       - in: query
 *         name: tenantId
 *         schema:
 *           type: string
 *         description: Filter by tenant ID
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search in user name or email
 *     responses:
 *       200:
 *         description: Users retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 users:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       firstname:
 *                         type: string
 *                       lastname:
 *                         type: string
 *                       email:
 *                         type: string
 *                       role:
 *                         type: string
 *                       isActive:
 *                         type: boolean
 *                       tenant:
 *                         type: object
 *                 pagination:
 *                   type: object
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Super admin access required
 *       500:
 *         description: Internal server error
 */
export const getAllUsers = async (req: AdminRequest, res: Response) => {
  try {
    const { page, limit, role, tenantId, search } = req.query;
    
    const result = await AdminService.getUsers({
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      role: role as string,
      tenantId: tenantId as string,
      search: search as string
    });

    res.json(result);
  } catch (error) {
    console.error('Error in getAllUsers:', error);
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({
        error: error.message,
        code: error.code
      });
    }
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch users'
    });
  }
};

/**
 * @swagger
 * /admin/users/{id}/status:
 *   patch:
 *     summary: Update user status
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - isActive
 *             properties:
 *               isActive:
 *                 type: boolean
 *                 description: User active status
 *     responses:
 *       200:
 *         description: User status updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *       404:
 *         description: User not found
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Super admin access required
 *       500:
 *         description: Internal server error
 */
export const updateUserStatus = async (req: AdminRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        error: 'isActive must be a boolean'
      });
    }

    const user = await AdminService.updateUserStatus(id, isActive);
    res.json(user);
  } catch (error) {
    console.error('Error in updateUserStatus:', error);
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({
        error: error.message,
        code: error.code
      });
    }
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to update user status'
    });
  }
};

/**
 * @swagger
 * /admin/analytics:
 *   get:
 *     summary: Get system analytics
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: System analytics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 totalVerifications:
 *                   type: number
 *                 successfulVerifications:
 *                   type: number
 *                 failedVerifications:
 *                   type: number
 *                 pendingVerifications:
 *                   type: number
 *                 totalApiKeys:
 *                   type: number
 *                 activeApiKeys:
 *                   type: number
 *                 monthlyStats:
 *                   type: array
 *                   items:
 *                     type: object
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Super admin access required
 *       500:
 *         description: Internal server error
 */
export const getSystemAnalytics = async (req: AdminRequest, res: Response) => {
  try {
    const analytics = await AdminService.getSystemAnalytics();
    res.json(analytics);
  } catch (error) {
    console.error('Error in getSystemAnalytics:', error);
    if (error instanceof AppError) {
      return res.status(error.statusCode).json({
        error: error.message,
        code: error.code
      });
    }
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch system analytics'
    });
  }
};

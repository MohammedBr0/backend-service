import { Router } from 'express';
import {
  getAdminDashboard,
  getAllTenants,
  getTenantById,
  updateTenantStatus,
  updateTenant,
  getAllUsers,
  updateUserStatus,
  getSystemAnalytics
} from './controllers/adminController';
import { superAdminAuthMiddleware } from '../../middleware/superAdminAuthMiddleware';
import { validateUpdateTenant } from './validators';

const router = Router();

// Apply super admin middleware to all admin routes
router.use(superAdminAuthMiddleware);

// Dashboard
router.get('/dashboard', getAdminDashboard);

// Analytics
router.get('/analytics', getSystemAnalytics);

// Tenants
router.get('/tenants', getAllTenants);
router.get('/tenants/:id', getTenantById);
router.patch('/tenants/:id', validateUpdateTenant, updateTenant);
router.patch('/tenants/:id/status', validateUpdateTenant, updateTenantStatus);

// Users
router.get('/users', getAllUsers);
router.patch('/users/:id/status', updateUserStatus);

export default router; 
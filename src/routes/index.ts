import { Router } from 'express';
import authRoutes from './auth';
import userRoutes from './users';
import tenantRoutes from './tenants';
import adminRoutes from '../modules/admin/routes';
import apiKeyRoutes from '../modules/tenants/routes/api-keys';
import webhookRoutes from '../modules/tenants/routes/webhooks';
import idTypeRoutes from '../modules/tenants/routes/idTypes';
import kycRoutes from '../modules/tenants/routes/kyc';

const router = Router();

// Health check route
router.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// API routes
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/client/tenant', tenantRoutes);
router.use('/tenant/api-keys', apiKeyRoutes);
router.use('/tenant/webhooks', webhookRoutes);
// Deprecated Didit verification routes removed; use /tenants/kyc routes
router.use('/api/id-types', idTypeRoutes);
// Direct mount for KYC to match documented paths
router.use('/tenants/kyc', kycRoutes);

// Admin routes for super admin functionality
router.use('/admin', adminRoutes);

export default router; 
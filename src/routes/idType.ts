import { Router } from 'express';
import idTypeRoutes from '../modules/tenants/routes/idTypes';

const router = Router();

// Redirect to the new controller-based ID type routes
router.use('/', idTypeRoutes);

export default router;
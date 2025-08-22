import { Router } from 'express';
import {
  createKYCSession,
  createKYCSessionWithApiKey,
  getKYCSession,
  getKYCSessionDetails,
  updateKYCSessionStatus,
  completeKYCVerification,
  getKYCVerificationResults,
  getTenantKYCSessions,
  getPublicKYCSession,
  completePublicKYCVerification,
  getSessionIdTypes,
  updateSessionIdType,
  saveOCRData,
  savePublicOCRData,
  saveFaceVerificationData
} from '../controllers/kycController';
import { requireTenantAdmin } from '../../users/middleware/tenantAdminMiddleware';
import { requireTenantUser } from '../../users/middleware/tenantUserMiddleware';
import type { RequestHandler } from 'express';
import multer from 'multer';

const router = Router();
const upload = multer();

/**
 * @swagger
 * tags:
 *   name: KYC
 *   description: KYC session management
 */

// Public routes (no authentication required for verification flow)
/**
 * @swagger
 * /tenants/kyc/public/session/{sessionId}/id-types:
 *   get:
 *     summary: Get available ID types for a KYC session
 *     tags: [KYC]
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Available ID types for the session
 */
router.get('/public/session/:sessionId/id-types', getSessionIdTypes as unknown as RequestHandler);

/**
 * @swagger
 * /tenants/kyc/public/session/{sessionId}/id-type:
 *   put:
 *     summary: Update session ID type
 *     tags: [KYC]
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: idTypeId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Session ID type updated successfully
 */
router.put('/public/session/:sessionId/id-type', updateSessionIdType as unknown as RequestHandler);

/**
 * @swagger
 * /tenants/kyc/public/session/{sessionId}:
 *   get:
 *     summary: Get public KYC session
 *     tags: [KYC]
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Session details
 */
router.get('/public/session/:sessionId', getPublicKYCSession as unknown as RequestHandler);
// Types of handlers are relaxed via casting to RequestHandler due to controller custom req typing
/**
 * @swagger
 * /tenants/kyc/public/complete/{sessionId}:
 *   post:
 *     summary: Complete KYC verification (end-user)
 *     tags: [KYC]
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               front:
 *                 type: string
 *                 format: binary
 *               back:
 *                 type: string
 *                 format: binary
 *               selfie:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Verification completed
 */
router.post('/public/complete/:sessionId', (upload.fields([
  { name: 'front', maxCount: 1 },
  { name: 'back', maxCount: 1 },
  { name: 'selfie', maxCount: 1 },
]) as unknown) as RequestHandler, completePublicKYCVerification as unknown as RequestHandler);

/**
 * @swagger
 * /tenants/kyc/public/save-ocr/{sessionId}:
 *   post:
 *     summary: Save OCR data to verification session
 *     tags: [KYC]
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: token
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
 *               - ocrData
 *             properties:
 *               ocrData:
 *                 type: object
 *     responses:
 *       200:
 *         description: OCR data saved successfully
 */
router.post('/public/save-ocr/:sessionId', savePublicOCRData as unknown as RequestHandler);

/**
 * @swagger
 * /tenants/kyc/public/save-face-verification/{sessionId}:
 *   post:
 *     summary: Save face verification data to verification session
 *     tags: [KYC]
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: token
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
 *               - faceVerificationData
 *             properties:
 *               faceVerificationData:
 *                 type: object
 *     responses:
 *       200:
 *         description: Face verification data saved successfully
 */
router.post('/public/save-face-verification/:sessionId', saveFaceVerificationData as unknown as RequestHandler);

// API key routes (for tenant admins)
/**
 * @swagger
 * /tenants/kyc/sessions/api-key:
 *   post:
 *     summary: Create KYC session using tenant API key
 *     tags: [KYC]
 *     security:
 *       - tenantApiKey: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - piiData
 *             properties:
 *               piiData:
 *                 type: object
 *               metadata:
 *                 type: object
 *               callback:
 *                 type: string
 *     responses:
 *       201:
 *         description: KYC session created
 *       401:
 *         description: Invalid API key
 */
router.post('/sessions/api-key', createKYCSessionWithApiKey as unknown as RequestHandler);

// Authenticated routes (require tenant user/admin)
/**
 * @swagger
 * /tenants/kyc/sessions:
 *   post:
 *     summary: Create KYC session (authenticated tenant user)
 *     tags: [KYC]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - piiData
 *             properties:
 *               piiData:
 *                 type: object
 *     responses:
 *       201:
 *         description: KYC session created
 */
router.post('/sessions', requireTenantAdmin as unknown as RequestHandler, createKYCSession as unknown as RequestHandler);
router.get('/sessions', requireTenantUser as unknown as RequestHandler, getTenantKYCSessions as unknown as RequestHandler);
/**
 * @swagger
 * /tenants/kyc/sessions/{sessionId}/details:
 *   get:
 *     summary: Get KYC session details (authenticated tenant user)
 *     tags: [KYC]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Session details
 */
router.get('/sessions/:sessionId/details', requireTenantUser as unknown as RequestHandler, getKYCSessionDetails as unknown as RequestHandler);
/**
 * @swagger
 * /tenants/kyc/sessions/{sessionId}:
 *   get:
 *     summary: Get KYC session (authenticated tenant user)
 *     tags: [KYC]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: sessionToken
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Session details
 */
router.get('/sessions/:sessionId', requireTenantUser as unknown as RequestHandler, getKYCSession as unknown as RequestHandler);
/**
 * @swagger
 * /tenants/kyc/sessions/{sessionId}/status:
 *   put:
 *     summary: Update KYC session status (authenticated tenant user)
 *     tags: [KYC]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *     responses:
 *       200:
 *         description: Status updated
 */
router.put('/sessions/:sessionId/status', requireTenantAdmin as unknown as RequestHandler, updateKYCSessionStatus as unknown as RequestHandler);
/**
 * @swagger
 * /tenants/kyc/sessions/{sessionId}/complete:
 *   post:
 *     summary: Complete KYC verification (authenticated tenant user)
 *     tags: [KYC]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: sessionToken
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               front:
 *                 type: string
 *                 format: binary
 *               back:
 *                 type: string
 *                 format: binary
 *               selfie:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Verification completed
 */
router.post('/sessions/:sessionId/complete', requireTenantUser as unknown as RequestHandler, completeKYCVerification as unknown as RequestHandler);
/**
 * @swagger
 * /tenants/kyc/sessions/{sessionId}/results:
 *   get:
 *     summary: Get KYC verification results (authenticated tenant user)
 *     tags: [KYC]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Results retrieved
 */
router.get('/sessions/:sessionId/results', requireTenantUser as unknown as RequestHandler, getKYCVerificationResults as unknown as RequestHandler);

export default router; 
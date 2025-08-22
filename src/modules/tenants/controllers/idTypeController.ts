import { Request, Response } from 'express';
import { IdTypeService } from '../../../services/idTypeService';
import { AuthenticatedRequest, ErrorCodes, CreateIdTypeRequest, UpdateIdTypeRequest, IdTypeFilters, PaginationParams } from '../../../types';
import { AppError } from '../../../utils/AppError';
import logger from '../../../utils/logger';

// Define interfaces for better type safety
interface IdTypeRequest extends Request {
  headers: {
    'x-stack-access-token'?: string;
    'authorization'?: string;
  };
  body: CreateIdTypeRequest | UpdateIdTypeRequest;
  params: {
    idTypeId?: string;
  };
  query: {
    page?: string;
    limit?: string;
    country?: string;
    isActive?: string;
    search?: string;
    sortBy?: string;
    sortOrder?: string;
  };
}

interface IdTypeResponse extends Response {
  // Add any response-specific properties if needed
}

// Validation functions
const validateUUID = (id: string): boolean => {
  // CUID format validation (used by Prisma)
  const cuidRegex = /^c[a-z0-9]{24}$/i;
  return cuidRegex.test(id);
};

const validateIdTypeCode = (code: string): boolean => {
  // ID type code should be alphanumeric with underscores, 3-50 characters
  const codeRegex = /^[A-Z0-9_]{3,50}$/;
  return codeRegex.test(code);
};

const validateIdTypeName = (name: string): boolean => {
  // Name should be 2-100 characters, alphanumeric with spaces, apostrophes, and common punctuation
  const nameRegex = /^[a-zA-Z0-9\s\-_.,()']{2,100}$/;
  return nameRegex.test(name);
};

const idTypeService = new IdTypeService();

/**
 * Create a new ID type
 * @param req - Express request object with ID type data in body
 * @param res - Express response object
 */
export const createIdType = async (req: IdTypeRequest, res: IdTypeResponse): Promise<void> => {
  const startTime = Date.now();
  try {
    const authenticatedReq = req as any;
    const userId = authenticatedReq.currentUser?.id;
    const userRole = authenticatedReq.currentUser?.role;
    const tenantId = authenticatedReq.currentUser?.tenantId;
    
    logger.info(`[ID-TYPES] POST request started - user: ${userId}, role: ${userRole}, tenant: ${tenantId}`);
    
    // Verify user is tenant admin
    if (userRole !== 'TENANT_ADMIN' && userRole !== 'SUPER_ADMIN') {
      throw new AppError('Only tenant admins can create ID types', 403, ErrorCodes.FORBIDDEN);
    }

    if (!tenantId) {
      throw new AppError('No tenant associated with user', 403, ErrorCodes.INVALID_TENANT_CONTEXT);
    }

    const idTypeData: CreateIdTypeRequest = req.body as CreateIdTypeRequest;
    
    logger.info(`[ID-TYPES] Creating ID type - tenant: ${tenantId}, name: ${idTypeData.name}, code: ${idTypeData.code}`);
    
    // Validate required fields
    if (!idTypeData.name || !idTypeData.name.trim()) {
      throw new AppError('Name is required', 400, ErrorCodes.VALIDATION_ERROR);
    }

    if (!idTypeData.code || !idTypeData.code.trim()) {
      throw new AppError('Code is required', 400, ErrorCodes.VALIDATION_ERROR);
    }

    if (!idTypeData.country || !idTypeData.country.trim()) {
      throw new AppError('Country is required', 400, ErrorCodes.VALIDATION_ERROR);
    }

    // Validate field formats
    if (!validateIdTypeName(idTypeData.name)) {
      throw new AppError('Invalid name format. Name should be 2-100 characters with alphanumeric characters, spaces, and common punctuation', 400, ErrorCodes.VALIDATION_ERROR);
    }

    if (!validateIdTypeCode(idTypeData.code)) {
      throw new AppError('Invalid code format. Code should be 3-50 characters with uppercase letters, numbers, and underscores only', 400, ErrorCodes.VALIDATION_ERROR);
    }

    const idType = await idTypeService.createIdType(tenantId, idTypeData);
    
    res.status(201).json({
      success: true,
      data: idType,
      message: 'ID type created successfully'
    });
    const totalTime = Date.now() - startTime;
    logger.info(`[ID-TYPES] POST request completed in ${totalTime}ms - created ID type: ${idType.id}`);
  } catch (error) {
    const totalTime = Date.now() - startTime;
    logger.error(`[ID-TYPES] POST request failed after ${totalTime}ms:`, error);
    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message,
        code: error.code
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }
};

/**
 * Get all ID types for tenant
 * @param req - Express request object with pagination and filter parameters
 * @param res - Express response object
 */
export const getIdTypes = async (req: IdTypeRequest, res: IdTypeResponse): Promise<void> => {
  const startTime = Date.now();
  
  try {
    const authenticatedReq = req as any;
    const userId = authenticatedReq.currentUser?.id;
    const userRole = authenticatedReq.currentUser?.role;
    const tenantId = authenticatedReq.currentUser?.tenantId;
    
    logger.info(`[ID-TYPES] GET request started - user: ${userId}, role: ${userRole}, tenant: ${tenantId}`);
    
    if (!tenantId) {
      throw new AppError('No tenant associated with user', 403, ErrorCodes.INVALID_TENANT_CONTEXT);
    }

    const pagination: PaginationParams = {
      page: parseInt(req.query.page as string) || 1,
      limit: parseInt(req.query.limit as string) || 10,
      sortBy: req.query.sortBy as string || 'createdAt',
      sortOrder: (req.query.sortOrder as 'asc' | 'desc') || 'desc'
    };

    const filters: IdTypeFilters = {
      country: req.query.country as string,
      isActive: req.query.isActive ? req.query.isActive === 'true' : undefined,
      search: req.query.search as string
    };

    logger.info(`[ID-TYPES] GET request - tenant: ${tenantId}, page: ${pagination.page}, limit: ${pagination.limit}, filters:`, filters);
    
    const dbStartTime = Date.now();
    const result = await idTypeService.getIdTypes(tenantId, pagination, filters);
    const dbTime = Date.now() - dbStartTime;
    
    logger.info(`[ID-TYPES] DB query completed in ${dbTime}ms, returned ${result.data.length} items`);
    
    res.json({
      success: true,
      data: result.data,
      pagination: result.pagination,
      message: 'ID types retrieved successfully'
    });
    
    const totalTime = Date.now() - startTime;
    logger.info(`[ID-TYPES] Request completed in ${totalTime}ms`);
  } catch (error) {
    const totalTime = Date.now() - startTime;
    logger.error(`[ID-TYPES] Request failed after ${totalTime}ms:`, error);
    
    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message,
        code: error.code
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }
};

/**
 * Get ID type by ID
 * @param req - Express request object with ID type ID in params
 * @param res - Express response object
 */
export const getIdTypeById = async (req: IdTypeRequest, res: IdTypeResponse): Promise<void> => {
  const startTime = Date.now();
  try {
    const { idTypeId } = req.params;
    const authenticatedReq = req as any;
    const userId = authenticatedReq.currentUser?.id;
    const userRole = authenticatedReq.currentUser?.role;
    const tenantId = authenticatedReq.currentUser?.tenantId;
    
    logger.info(`[ID-TYPES] GET by ID request started - user: ${userId}, role: ${userRole}, tenant: ${tenantId}, idTypeId: ${idTypeId}`);
    
    if (!idTypeId) {
      throw new AppError('ID type ID is required', 400, ErrorCodes.VALIDATION_ERROR);
    }

    if (!validateUUID(idTypeId)) {
      throw new AppError('Invalid ID type ID format', 400, ErrorCodes.VALIDATION_ERROR);
    }

    if (!tenantId) {
      throw new AppError('No tenant associated with user', 403, ErrorCodes.INVALID_TENANT_CONTEXT);
    }

    const idType = await idTypeService.getIdTypeById(idTypeId, tenantId);
    
    res.json({
      success: true,
      data: idType,
      message: 'ID type retrieved successfully'
    });
    const totalTime = Date.now() - startTime;
    logger.info(`[ID-TYPES] GET by ID request completed in ${totalTime}ms - idTypeId: ${idTypeId}`);
  } catch (error) {
    const totalTime = Date.now() - startTime;
    logger.error(`[ID-TYPES] GET by ID request failed after ${totalTime}ms:`, error);
    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message,
        code: error.code
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }
};

/**
 * Update ID type
 * @param req - Express request object with ID type ID in params and update data in body
 * @param res - Express response object
 */
export const updateIdType = async (req: IdTypeRequest, res: IdTypeResponse): Promise<void> => {
  const startTime = Date.now();
  try {
    const { idTypeId } = req.params;
    const authenticatedReq = req as any;
    const userId = authenticatedReq.currentUser?.id;
    const userRole = authenticatedReq.currentUser?.role;
    const tenantId = authenticatedReq.currentUser?.tenantId;
    
    logger.info(`[ID-TYPES] PUT request started - user: ${userId}, role: ${userRole}, tenant: ${tenantId}, idTypeId: ${idTypeId}`);
    
    // Verify user is tenant admin
    if (userRole !== 'TENANT_ADMIN' && userRole !== 'SUPER_ADMIN') {
      throw new AppError('Only tenant admins can update ID types', 403, ErrorCodes.FORBIDDEN);
    }

    if (!idTypeId) {
      throw new AppError('ID type ID is required', 400, ErrorCodes.VALIDATION_ERROR);
    }

    if (!validateUUID(idTypeId)) {
      throw new AppError('Invalid ID type ID format', 400, ErrorCodes.VALIDATION_ERROR);
    }

    if (!tenantId) {
      throw new AppError('No tenant associated with user', 403, ErrorCodes.INVALID_TENANT_CONTEXT);
    }

    const updateData: UpdateIdTypeRequest = req.body as UpdateIdTypeRequest;
    
    // Validate field formats if provided
    if (updateData.name && !validateIdTypeName(updateData.name)) {
      throw new AppError('Invalid name format. Name should be 2-100 characters with alphanumeric characters, spaces, and common punctuation', 400, ErrorCodes.VALIDATION_ERROR);
    }

    if (updateData.code && !validateIdTypeCode(updateData.code)) {
      throw new AppError('Invalid code format. Code should be 3-50 characters with uppercase letters, numbers, and underscores only', 400, ErrorCodes.VALIDATION_ERROR);
    }
    
    logger.info(`[ID-TYPES] Updating ID type - idTypeId: ${idTypeId}, updateData:`, updateData);
    
    const idType = await idTypeService.updateIdType(idTypeId, tenantId, updateData);
    
    res.json({
      success: true,
      data: idType,
      message: 'ID type updated successfully'
    });
    const totalTime = Date.now() - startTime;
    logger.info(`[ID-TYPES] PUT request completed in ${totalTime}ms - updated ID type: ${idTypeId}`);
  } catch (error) {
    const totalTime = Date.now() - startTime;
    logger.error(`[ID-TYPES] PUT request failed after ${totalTime}ms:`, error);
    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message,
        code: error.code
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }
};

/**
 * Delete ID type
 * @param req - Express request object with ID type ID in params
 * @param res - Express response object
 */
export const deleteIdType = async (req: IdTypeRequest, res: IdTypeResponse): Promise<void> => {
  const startTime = Date.now();
  try {
    const { idTypeId } = req.params;
    const authenticatedReq = req as any;
    const userId = authenticatedReq.currentUser?.id;
    const userRole = authenticatedReq.currentUser?.role;
    const tenantId = authenticatedReq.currentUser?.tenantId;
    
    logger.info(`[ID-TYPES] DELETE request started - user: ${userId}, role: ${userRole}, tenant: ${tenantId}, idTypeId: ${idTypeId}`);
    
    // Verify user is tenant admin
    if (userRole !== 'TENANT_ADMIN' && userRole !== 'SUPER_ADMIN') {
      throw new AppError('Only tenant admins can delete ID types', 403, ErrorCodes.FORBIDDEN);
    }

    if (!idTypeId) {
      throw new AppError('ID type ID is required', 400, ErrorCodes.VALIDATION_ERROR);
    }

    if (!validateUUID(idTypeId)) {
      throw new AppError('Invalid ID type ID format', 400, ErrorCodes.VALIDATION_ERROR);
    }

    if (!tenantId) {
      throw new AppError('No tenant associated with user', 403, ErrorCodes.INVALID_TENANT_CONTEXT);
    }

    logger.info(`[ID-TYPES] Deleting ID type - idTypeId: ${idTypeId}, tenant: ${tenantId}`);

    await idTypeService.deleteIdType(idTypeId, tenantId);
    
    res.json({
      success: true,
      message: 'ID type deleted successfully'
    });
    const totalTime = Date.now() - startTime;
    logger.info(`[ID-TYPES] DELETE request completed in ${totalTime}ms - deleted ID type: ${idTypeId}`);
  } catch (error) {
    const totalTime = Date.now() - startTime;
    logger.error(`[ID-TYPES] DELETE request failed after ${totalTime}ms:`, error);
    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message,
        code: error.code
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }
};

/**
 * Toggle ID type status
 * @param req - Express request object with ID type ID in params
 * @param res - Express response object
 */
export const toggleIdTypeStatus = async (req: IdTypeRequest, res: IdTypeResponse): Promise<void> => {
  const startTime = Date.now();
  try {
    const { idTypeId } = req.params;
    const authenticatedReq = req as any;
    const userId = authenticatedReq.currentUser?.id;
    const userRole = authenticatedReq.currentUser?.role;
    const tenantId = authenticatedReq.currentUser?.tenantId;
    
    logger.info(`[ID-TYPES] PATCH toggle request started - user: ${userId}, role: ${userRole}, tenant: ${tenantId}, idTypeId: ${idTypeId}`);
    
    // Verify user is tenant admin
    if (userRole !== 'TENANT_ADMIN' && userRole !== 'SUPER_ADMIN') {
      throw new AppError('Only tenant admins can toggle ID type status', 403, ErrorCodes.FORBIDDEN);
    }

    if (!idTypeId) {
      throw new AppError('ID type ID is required', 400, ErrorCodes.VALIDATION_ERROR);
    }

    if (!validateUUID(idTypeId)) {
      throw new AppError('Invalid ID type ID format', 400, ErrorCodes.VALIDATION_ERROR);
    }

    if (!tenantId) {
      throw new AppError('No tenant associated with user', 403, ErrorCodes.INVALID_TENANT_CONTEXT);
    }

    logger.info(`[ID-TYPES] Toggling ID type status - idTypeId: ${idTypeId}, tenant: ${tenantId}`);

    const idType = await idTypeService.toggleIdTypeStatus(idTypeId, tenantId);
    
    res.json({
      success: true,
      data: idType,
      message: `ID type ${idType.isActive ? 'activated' : 'deactivated'} successfully`
    });
    const totalTime = Date.now() - startTime;
    logger.info(`[ID-TYPES] PATCH toggle request completed in ${totalTime}ms - toggled ID type: ${idTypeId}, new status: ${idType.isActive ? 'active' : 'inactive'}`);
  } catch (error) {
    const totalTime = Date.now() - startTime;
    logger.error(`[ID-TYPES] PATCH toggle request failed after ${totalTime}ms:`, error);
    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        error: error.message,
        code: error.code
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }
}; 
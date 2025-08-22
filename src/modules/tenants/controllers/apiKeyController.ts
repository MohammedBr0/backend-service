import { Request, Response } from 'express';
import prisma from '../../../lib/prisma';
import { getCurrentUserProfile } from '../../auth/services/stackUserService';
import { createTeamApiKey, getTeamApiKeys, deleteTeamApiKey, updateTeamApiKey, testStackAuthConfig, checkApiKey } from '../../auth/services/stackApiKeyService';

interface ApiKeyRequest extends Request {
  headers: {
    'x-stack-access-token'?: string;
    'authorization'?: string;
  };
  body: {
    name: string;
    description?: string;
    expires_at_millis?: number;
    is_public?: boolean;
  };
}

interface UpdateApiKeyRequest extends Request {
  headers: {
    'x-stack-access-token'?: string;
    'authorization'?: string;
  };
  body: {
    description?: string;
    revoked?: boolean;
  };
  params: {
    id: string;
  };
}

interface ValidateApiKeyRequest extends Request {
  body: {
    api_key: string;
  };
}

/**
 * Create API key for tenant's team
 * @param req - Express request object with access token and API key data
 * @param res - Express response object
 */
export const createApiKey = async (req: ApiKeyRequest, res: Response) => {
  try {
    // Test Stack Auth configuration first
    console.log('Testing Stack Auth configuration...');
    const configValid = testStackAuthConfig();
    
    // Get user from middleware (requireTenantAdmin already validated the user)
    const user = (req as any).currentUser;
    const userProfile = (req as any).currentUserProfile;

    if (!user || !user.tenant) {
      return res.status(403).json({
        error: "User must belong to a tenant to create API keys",
        code: 'NO_TENANT'
      });
    }

    if (!user.tenant.teamId) {
      return res.status(400).json({
        error: "Tenant must have a team ID to create API keys",
        code: 'NO_TEAM_ID'
      });
    }

    // Validate request body
    const { name, description, expires_at_millis, is_public = false } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        error: "API key name is required",
        code: 'MISSING_NAME'
      });
    }

    let stackApiKey = null;
    let stackAuthId = null;

    // Try to create API key in Stack Auth if configuration is valid
    if (configValid) {
      try {
        // Get access token from headers for Stack Auth API call
        let accessToken = req.headers["x-stack-access-token"];
        if (!accessToken && req.headers.authorization) {
          const authHeader = req.headers.authorization;
          if (authHeader.startsWith('Bearer ')) {
            accessToken = authHeader.substring(7);
          } else {
            accessToken = authHeader;
          }
        }

        if (accessToken) {
          // Set default expiration to 1 year from now if not provided
          const defaultExpiration = expires_at_millis || (Date.now() + 365 * 24 * 60 * 60 * 1000);
          
          stackApiKey = await createTeamApiKey(accessToken, {
            description: description || name,
            team_id: user.tenant.teamId,
            expires_at_millis: defaultExpiration,
            is_public
          });

          console.log('Stack Auth API Key Response:', JSON.stringify(stackApiKey, null, 2));

          if (stackApiKey && stackApiKey.value) {
            stackAuthId = stackApiKey.id;
          }
        }
      } catch (stackError: any) {
        console.error('Stack Auth API key creation failed:', stackError);
        // Continue with local API key creation
      }
    }

    // Generate a local API key if Stack Auth is not available or failed
    const apiKeyValue = stackApiKey?.value || generateLocalApiKey();
    stackAuthId = stackAuthId || null;

    // Store API key in database
    const dbApiKey = await prisma.apiKey.create({
      data: {
        team_id: user.tenant.teamId,
        name: name.trim(),
        key: apiKeyValue,
        stackAuthId: stackAuthId,
        permissions: [], // You can extend this to include specific permissions
        isActive: true,
        expiresAt: expires_at_millis ? new Date(expires_at_millis) : null,
        tenantId: user.tenant.id,
        userId: user.id
      }
    });

    return res.status(201).json({
      success: true,
      message: 'API key created successfully',
      data: {
        id: dbApiKey.id,
        name: dbApiKey.name,
        key: dbApiKey.key,
        team_id: dbApiKey.team_id,
        isActive: dbApiKey.isActive,
        expiresAt: dbApiKey.expiresAt,
        createdAt: dbApiKey.createdAt,
        tenantId: dbApiKey.tenantId,
        userId: dbApiKey.userId
      }
    });

  } catch (error: any) {
    console.error('Create API key error:', error);
    
    if (error.message?.includes('Unauthorized') || error.message?.includes('Invalid token')) {
      return res.status(401).json({
        error: 'Invalid access token',
        code: 'INVALID_ACCESS_TOKEN'
      });
    } else if (error.message?.includes('Team not found')) {
      return res.status(404).json({
        error: 'Team not found',
        code: 'TEAM_NOT_FOUND'
      });
    } else {
      return res.status(500).json({
        error: 'Failed to create API key',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
      });
    }
  }
};

// Helper function to generate local API keys
function generateLocalApiKey(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = 'addis_';
  for (let i = 0; i < 32; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Get API keys for tenant's team
 * @param req - Express request object with access token
 * @param res - Express response object
 */
export const getApiKeys = async (req: ApiKeyRequest, res: Response) => {
  try {
    // Get user from middleware (requireTenantAdmin already validated the user)
    const user = (req as any).currentUser;
    const userProfile = (req as any).currentUserProfile;

    if (!user || !user.tenant) {
      return res.status(403).json({
        error: "User must belong to a tenant to access API keys",
        code: 'NO_TENANT'
      });
    }

    if (!user.tenant.teamId) {
      return res.status(400).json({
        error: "Tenant must have a team ID to access API keys",
        code: 'NO_TEAM_ID'
      });
    }

    // Get access token from headers for Stack Auth API call
    let accessToken = req.headers["x-stack-access-token"];
    if (!accessToken && req.headers.authorization) {
      const authHeader = req.headers.authorization;
      if (authHeader.startsWith('Bearer ')) {
        accessToken = authHeader.substring(7);
      } else {
        accessToken = authHeader;
      }
    }

    // Get API keys from Stack Auth
    let stackApiKeys: any[] = [];
    if (accessToken) {
      try {
        stackApiKeys = await getTeamApiKeys(accessToken, user.tenant.teamId);
      } catch (stackError: any) {
        console.error('Stack Auth getTeamApiKeys error:', stackError);
        // Continue with empty array if Stack Auth fails
        stackApiKeys = [];
      }
    }

    // Get API keys from database
    const dbApiKeys = await prisma.apiKey.findMany({
      where: {
        tenantId: user.tenant.id
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Combine Stack Auth and database data
    // Note: Stack Auth only returns last_four characters for security, so we can't match by full key
    const combinedApiKeys = dbApiKeys.map((dbKey: any) => {
      // Try to find matching Stack Auth key by stackAuthId if available, otherwise use database data
      const stackKey = stackApiKeys.find((sk: any) => sk.id === dbKey.stackAuthId);
      
      return {
        id: dbKey.id,
        name: dbKey.name,
        key: dbKey.key,
        team_id: dbKey.team_id,
        isActive: dbKey.isActive,
        lastUsedAt: dbKey.lastUsedAt,
        expiresAt: dbKey.expiresAt,
        createdAt: dbKey.createdAt,
        updatedAt: dbKey.updatedAt,
        tenantId: dbKey.tenantId,
        userId: dbKey.userId,
        // Stack Auth data (if available)
        description: stackKey?.description || dbKey.name,
        is_public: stackKey?.is_public || false,
        created_at_millis: stackKey?.created_at_millis,
        // Add last_four from Stack Auth for display
        last_four: stackKey?.value || null
      };
    });

    return res.status(200).json({
      success: true,
      message: 'API keys retrieved successfully',
      data: {
        apiKeys: combinedApiKeys,
        total: combinedApiKeys.length
      }
    });

  } catch (error: any) {
    console.error('Get API keys error:', error);
    
    if (error.message?.includes('Unauthorized') || error.message?.includes('Invalid token')) {
      return res.status(401).json({
        error: 'Invalid access token',
        code: 'INVALID_ACCESS_TOKEN'
      });
    } else if (error.message?.includes('Team not found')) {
      return res.status(404).json({
        error: 'Team not found',
        code: 'TEAM_NOT_FOUND'
      });
    } else {
      return res.status(500).json({
        error: 'Failed to get API keys',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
      });
    }
  }
};

/**
 * Delete API key
 * @param req - Express request object with access token and API key ID
 * @param res - Express response object
 */
export const deleteApiKey = async (req: ApiKeyRequest, res: Response) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        error: "API key ID is required",
        code: 'MISSING_API_KEY_ID'
      });
    }

    // Get user from middleware (requireTenantAdmin already validated the user)
    const user = (req as any).currentUser;
    const userProfile = (req as any).currentUserProfile;

    if (!user || !user.tenant) {
      return res.status(403).json({
        error: "User must belong to a tenant to delete API keys",
        code: 'NO_TENANT'
      });
    }

    // Get API key from database
    const apiKey = await prisma.apiKey.findFirst({
      where: {
        id: id,
        tenantId: user.tenant.id
      }
    });

    if (!apiKey) {
      return res.status(404).json({
        error: "API key not found",
        code: 'API_KEY_NOT_FOUND'
      });
    }

    // Get access token from headers for Stack Auth API call
    let accessToken = req.headers["x-stack-access-token"];
    if (!accessToken && req.headers.authorization) {
      const authHeader = req.headers.authorization;
      if (authHeader.startsWith('Bearer ')) {
        accessToken = authHeader.substring(7);
      } else {
        accessToken = authHeader;
      }
    }

    // Delete from Stack Auth (if it exists there)
    try {
      if (apiKey.stackAuthId && accessToken) {
        await deleteTeamApiKey(accessToken, apiKey.stackAuthId);
      }
    } catch (stackError) {
      console.log('API key not found in Stack Auth, continuing with database deletion');
    }

    // Delete from database
    await prisma.apiKey.delete({
      where: { id: id }
    });

    return res.status(200).json({
      success: true,
      message: 'API key deleted successfully'
    });

  } catch (error: any) {
    console.error('Delete API key error:', error);
    
    if (error.message?.includes('Unauthorized') || error.message?.includes('Invalid token')) {
      return res.status(401).json({
        error: 'Invalid access token',
        code: 'INVALID_ACCESS_TOKEN'
      });
    } else {
      return res.status(500).json({
        error: 'Failed to delete API key',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
      });
    }
  }
}; 

/**
 * Validate API key
 * @param req - Express request object with API key to validate
 * @param res - Express response object
 */
export const validateApiKey = async (req: ValidateApiKeyRequest, res: Response) => {
  try {
    const { api_key } = req.body;

    if (!api_key || !api_key.trim()) {
      return res.status(400).json({
        error: "API key is required",
        code: 'MISSING_API_KEY'
      });
    }

    // Test Stack Auth configuration first
    console.log('Testing Stack Auth configuration...');
    const configValid = testStackAuthConfig();
    if (!configValid) {
      return res.status(500).json({
        error: 'Stack Auth configuration is invalid',
        code: 'STACK_AUTH_CONFIG_ERROR'
      });
    }

    // Check API key validity using Stack Auth
    const validationResult = await checkApiKey(api_key.trim());

    if (validationResult.valid) {
      return res.status(200).json({
        success: true,
        message: 'API key is valid',
        data: {
          valid: true,
          team_id: validationResult.team_id,
          description: validationResult.description,
          is_public: validationResult.is_public,
          created_at_millis: validationResult.created_at_millis,
          expires_at_millis: validationResult.expires_at_millis
        }
      });
    } else {
      return res.status(400).json({
        success: false,
        message: 'API key is invalid',
        data: {
          valid: false,
          error: validationResult.error
        }
      });
    }

  } catch (error: any) {
    console.error('Validate API key error:', error);
    
    return res.status(500).json({
      error: 'Failed to validate API key',
      code: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
  }
}; 

/**
 * Update API key
 * @param req - Express request object with access token and API key update data
 * @param res - Express response object
 */
export const updateApiKey = async (req: UpdateApiKeyRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { description, revoked } = req.body;

    if (!id) {
      return res.status(400).json({
        error: "API key ID is required",
        code: 'MISSING_API_KEY_ID'
      });
    }

    // Get user from middleware (requireTenantAdmin already validated the user)
    const user = (req as any).currentUser;
    const userProfile = (req as any).currentUserProfile;

    if (!user || !user.tenant) {
      return res.status(403).json({
        error: "User must belong to a tenant to update API keys",
        code: 'NO_TENANT'
      });
    }

    // Get API key from database to verify ownership
    const apiKey = await prisma.apiKey.findFirst({
      where: {
        id: id,
        tenantId: user.tenant.id
      }
    });

    if (!apiKey) {
      return res.status(404).json({
        error: "API key not found",
        code: 'API_KEY_NOT_FOUND'
      });
    }

    // Debug: Log API key details
    console.log('API Key found:', {
      id: apiKey.id,
      name: apiKey.name,
      team_id: apiKey.team_id,
      stackAuthId: apiKey.stackAuthId,
      isActive: apiKey.isActive
    });

    // Test Stack Auth configuration first
    console.log('Testing Stack Auth configuration...');
    const configValid = testStackAuthConfig();
    if (!configValid) {
      return res.status(500).json({
        error: 'Stack Auth configuration is invalid',
        code: 'STACK_AUTH_CONFIG_ERROR'
      });
    }

    // Prepare update data
    const updateData: { description?: string; revoked?: boolean } = {};
    if (description !== undefined) {
      updateData.description = description;
    }
    // Only send revoked: true to Stack Auth (they don't support un-revoking)
    if (revoked === true) {
      updateData.revoked = true;
    }

    console.log('Update data prepared:', updateData);

    // Get access token from headers for Stack Auth API call
    let accessToken = req.headers["x-stack-access-token"];
    if (!accessToken && req.headers.authorization) {
      const authHeader = req.headers.authorization;
      if (authHeader.startsWith('Bearer ')) {
        accessToken = authHeader.substring(7);
      } else {
        accessToken = authHeader;
      }
    }

    // Update in Stack Auth (if it exists there)
    let stackApiKey = null;
    try {
      if (apiKey.stackAuthId && accessToken) {
        console.log('Updating in Stack Auth with:', {
          stackAuthId: apiKey.stackAuthId,
          team_id: apiKey.team_id,
          updateData
        });
        stackApiKey = await updateTeamApiKey(accessToken, apiKey.stackAuthId, apiKey.team_id, updateData);
      } else {
        console.log('No stackAuthId found, skipping Stack Auth update');
      }
    } catch (stackError: any) {
      console.error('Stack Auth update error:', stackError);
      console.log('API key not found in Stack Auth, continuing with database update only');
    }

    // Update in database
    const updatedApiKey = await prisma.apiKey.update({
      where: { id: id },
      data: {
        ...(description !== undefined && { name: description }), // Update name if description is provided
        ...(revoked !== undefined && { isActive: !revoked }), // Update active status based on revoked
        updatedAt: new Date()
      }
    });

    return res.status(200).json({
      success: true,
      message: 'API key updated successfully',
      data: {
        id: updatedApiKey.id,
        name: updatedApiKey.name,
        team_id: updatedApiKey.team_id,
        isActive: updatedApiKey.isActive,
        expiresAt: updatedApiKey.expiresAt,
        updatedAt: updatedApiKey.updatedAt,
        tenantId: updatedApiKey.tenantId,
        userId: updatedApiKey.userId,
        // Include Stack Auth data if available
        ...(stackApiKey && {
          description: stackApiKey.description,
          is_public: stackApiKey.is_public,
          created_at_millis: stackApiKey.created_at_millis
        })
      }
    });

  } catch (error: any) {
    console.error('Update API key error:', error);
    
    if (error.message?.includes('Unauthorized') || error.message?.includes('Invalid token')) {
      return res.status(401).json({
        error: 'Invalid access token',
        code: 'INVALID_ACCESS_TOKEN'
      });
    } else if (error.message?.includes('API key not found')) {
      return res.status(404).json({
        error: 'API key not found',
        code: 'API_KEY_NOT_FOUND'
      });
    } else {
      return res.status(500).json({
        error: 'Failed to update API key',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
      });
    }
  }
}; 
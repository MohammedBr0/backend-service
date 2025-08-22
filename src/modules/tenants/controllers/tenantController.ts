import { Request, Response } from 'express';
import axios from 'axios';
import { createStackTeam } from '../../auth/services/stackTeamService';
import { getCurrentUserProfile } from '../../auth/services/stackUserService';
import tenantService from '../../../services/tenantService';
import userService from '../../../services/userService';

// Define interfaces for better type safety
interface TenantRequest extends Request {
  headers: {
    'x-stack-access-token'?: string;
  };
  body: {
    legal_name?: string;
    company_email?: string;
    country_of_registration?: string;
    registration_date?: string;
    registration_number?: string;
    phone_number?: string;
    doing_business_as?: string;
    registered_address?: {
      street: string;
      city: string;
      state: string;
      country: string;
      postal_code: string;
    };
  };
  params: {
    id?: string;
  };
  query: {
    userprofileId: any;
    userId?: string;
  };
}

interface TenantResponse extends Response {
  // Add any response-specific properties if needed
}

interface CreateTenantData {
  legal_name: string;
  company_email: string;
  country_of_registration: string;
  registration_date: string;
  registration_number: string;
  phone_number: string;
  doing_business_as?: string;
  registered_address: {
    street: string;
    city: string;
    state: string;
    country: string;
    postal_code: string;
  };
  userprofileId: string;
  teamId: string;
}

interface UpdateTenantData {
  legal_name?: string;
  company_email?: string;
  country_of_registration?: string;
  registration_date?: string;
  registration_number?: string;
  phone_number?: string;
  doing_business_as?: string;
  status?: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';
  registered_address?: {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    postal_code?: string;
  };
}

interface UserProfile {
  user_id: string;
  userprofileId: string;
  primary_email: string;
  first_name?: string;
  last_name?: string;
}

interface TeamResponse {
  id: string;
  name: string;
  description: string;
}

// Validation functions
const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const validateUUID = (id: string): boolean => {
  // CUID format validation (used by Prisma)
  const cuidRegex = /^c[a-z0-9]{24}$/i;
  return cuidRegex.test(id);
};

const validatePhoneNumber = (phone: string): boolean => {
  const phoneRegex = /^\+?[\d\s\-\(\)]+$/;
  return phoneRegex.test(phone);
};

/**
 * Create a new tenant
 * @param req - Express request object with tenant data in body
 * @param res - Express response object
 */
export const createTenant = async (req: TenantRequest, res: TenantResponse): Promise<void> => {
  try {
    const data = req.body;
    const accessToken = req.headers["x-stack-access-token"];

    // Validate access token
    if (!accessToken) {
      res.status(401).json({ 
        error: "X-Stack-Access-Token header required",
        code: 'MISSING_ACCESS_TOKEN'
      });
      return;
    }

    // Validate required fields
    if (!data.legal_name || !data.legal_name.trim()) {
      res.status(400).json({ 
        error: "Legal name is required",
        code: 'MISSING_LEGAL_NAME'
      });
      return;
    }

    if (!data.company_email || !validateEmail(data.company_email)) {
      res.status(400).json({ 
        error: "Valid company email is required",
        code: 'INVALID_COMPANY_EMAIL'
      });
      return;
    }

    if (!data.country_of_registration || !data.country_of_registration.trim()) {
      res.status(400).json({ 
        error: "Country of registration is required",
        code: 'MISSING_COUNTRY'
      });
      return;
    }

    if (!data.registration_date) {
      res.status(400).json({ 
        error: "Registration date is required",
        code: 'MISSING_REGISTRATION_DATE'
      });
      return;
    }

    if (!data.registration_number || !data.registration_number.trim()) {
      res.status(400).json({ 
        error: "Registration number is required",
        code: 'MISSING_REGISTRATION_NUMBER'
      });
      return;
    }

    if (!data.phone_number || !validatePhoneNumber(data.phone_number)) {
      res.status(400).json({ 
        error: "Valid phone number is required",
        code: 'INVALID_PHONE_NUMBER'
      });
      return;
    }

    if (!data.registered_address) {
      res.status(400).json({ 
        error: "Registered address is required",
        code: 'MISSING_REGISTERED_ADDRESS'
      });
      return;
    }

    // Validate address fields
    const addr = data.registered_address;
    if (!addr.street || !addr.city || !addr.state || !addr.country || !addr.postal_code) {
      res.status(400).json({ 
        error: "All address fields are required",
        code: 'INCOMPLETE_ADDRESS'
      });
      return;
    }

    // Step 1: Get user profile from Stack Auth using access token
    let userProfile = null;
    try {
      userProfile = await getCurrentUserProfile(accessToken);
      console.log(`[STACK AUTH] User profile retrieved: ${userProfile.id}`);
      console.log(`[STACK AUTH DEBUG] Full user profile:`, JSON.stringify(userProfile, null, 2));
      
      // Validate that we have a userprofileId
      if (!userProfile.id) {
        console.error('[STACK AUTH ERROR] userprofileId is undefined in response');
        res.status(500).json({ 
          error: 'Invalid user profile response from Stack Auth - missing userprofileId',
          code: 'INVALID_USER_PROFILE'
        });
        return;
      }
    } catch (err: any) {
      console.error('Failed to get user profile from Stack Auth:', err);
      res.status(401).json({ 
        error: 'Invalid access token or unable to fetch user profile',
        code: 'INVALID_ACCESS_TOKEN'
      });
      return;
    }

    // Step 2: Fetch user by userprofileId from database
    let userFromDb = null;
    try {
      userFromDb = await userService.getUserByUserprofileId(userProfile.id);
      if (userFromDb) {
        console.log(`[DB] Found user by userprofileId: ${userFromDb.id} (${userFromDb.email})`);
      } else {
        console.log(`[DB] User not found by userprofileId: ${userProfile.id}`);
        res.status(404).json({ 
          error: 'User not found in database. Please register first.',
          code: 'USER_NOT_FOUND',
          details: `No user found with userprofileId: ${userProfile.id}`
        });
        return;
      }
    } catch (err: any) {
      console.error('Failed to fetch user from database:', err);
      res.status(500).json({ 
        error: 'Failed to fetch user from database',
        code: 'DATABASE_ERROR'
      });
      return;
    }

    // Step 3: Check if user already has a tenant (one user = one tenant rule)
    const existingTenants = await tenantService.listTenants({ userprofileId: userFromDb.id });
    if (existingTenants.length > 0) {
      res.status(400).json({ 
        error: "User can only create one tenant",
        code: 'USER_ALREADY_HAS_TENANT',
        details: `User ${userFromDb.email} already owns tenant: ${existingTenants[0].legal_name}`
      });
      return;
    }
    
    // Step 4: Create team in Stack Auth first
    let teamId: string;
    try {
      const teamResponse = await createStackTeam({
        display_name: data.legal_name.trim(),
        accessToken: accessToken
      });
      teamId = teamResponse.id;
      console.log(`[STACK AUTH] Team created: ${teamId}`);
    } catch (err: any) {
      console.error('Team creation error:', err);
      res.status(400).json({ 
        error: "Failed to create team in Stack Auth",
        details: err.message,
        code: 'TEAM_CREATION_FAILED'
      });
      return;
    }

    // Step 5: Create tenant in database linked with user
    const tenantData = {
      legal_name: data.legal_name!,
      company_email: data.company_email!,
      country_of_registration: data.country_of_registration!,
      registration_date: new Date(data.registration_date!),
      registration_number: data.registration_number!,
      phone_number: data.phone_number!,
      doing_business_as: data.doing_business_as,
      registered_address: data.registered_address!,
      userprofileId: userFromDb.userprofileId, // Store Stack Auth userprofileId
      userId: userFromDb.id, // Store user ID
      teamId: teamId // Store Stack Auth team ID
    };

    console.log(`[TENANT CREATION] Creating tenant for user: ${userFromDb.id} (${userFromDb.email})`);
    console.log(`[TENANT CREATION] User profile ID: ${userProfile.id}`);
    console.log(`[TENANT CREATION] User userprofileId: ${userFromDb.userprofileId}`);
    console.log(`[TENANT CREATION] Team ID: ${teamId}`);

    try {
      const tenant = await tenantService.createTenant(tenantData);
      console.log(`[DB] Tenant created successfully: ${tenant.id} (${tenant.legal_name})`);

      // Step 6: Update user's tenantId to link them to the newly created tenant
      try {
        await userService.updateUserTenantId(userFromDb.userprofileId, tenant.id);
        console.log(`[DB] User ${userFromDb.id} updated with tenantId: ${tenant.id}`);
      } catch (updateErr: any) {
        console.error('Failed to update user tenantId:', updateErr);
        // Don't fail the entire request, but log the error
        // The tenant was created successfully, user just won't be linked
      }

      res.status(201).json({
        success: true,
        message: 'Tenant created successfully',
        data: {
          tenant: {
            ...tenant,
            teamId: teamId
          },
          user: {
            id: userFromDb.id,
            email: userFromDb.email,
            firstname: userFromDb.firstname,
            lastname: userFromDb.lastname,
            role: userFromDb.role,
            tenantId: tenant.id // Include the updated tenantId in response
          },
          stackAuth: {
            userprofileId: userProfile.id,
            teamId: teamId
          }
        }
      });
    } catch (err: any) {
      console.error('Database tenant creation error:', err);
      res.status(500).json({ 
        error: 'Failed to create tenant in database',
        details: err.message,
        code: 'DATABASE_ERROR'
      });
    }
  } catch (err: any) {
    console.error('Create tenant error:', err);
    
    // Handle specific error types
    if (err.message?.includes('Unauthorized') || err.message?.includes('Invalid token')) {
      res.status(401).json({ 
        error: 'Invalid access token',
        code: 'INVALID_ACCESS_TOKEN'
      });
    } else if (err.message?.includes('rate limit')) {
      res.status(429).json({ 
        error: 'Too many requests. Please try again later.',
        code: 'RATE_LIMIT_EXCEEDED'
      });
    } else {
      res.status(500).json({ 
        error: 'Failed to create tenant',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
};

/**
 * Get tenant by ID
 * @param req - Express request object with tenant ID in params
 * @param res - Express response object
 */
export const getTenant = async (req: TenantRequest, res: TenantResponse): Promise<void> => {
  try {
    const { id } = req.params;

    if (!id || !validateUUID(id)) {
      res.status(400).json({ 
        error: 'Valid tenant ID is required',
        code: 'INVALID_TENANT_ID'
      });
      return;
    }

    const tenant = await tenantService.getTenantById(id);

    res.status(200).json({
      success: true,
      message: 'Tenant retrieved successfully',
      data: tenant
    });
  } catch (err: any) {
    console.error('Get tenant error:', err);
    
    if (err.message === 'Tenant not found') {
      res.status(404).json({ 
        error: 'Tenant not found',
        code: 'TENANT_NOT_FOUND'
      });
    } else {
      res.status(500).json({ 
        error: 'Failed to retrieve tenant',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
};

/**
 * Update tenant by ID
 * @param req - Express request object with tenant ID in params and updates in body
 * @param res - Express response object
 */
export const updateTenant = async (req: TenantRequest, res: TenantResponse): Promise<void> => {
  try {
    const { id } = req.params;
    const updates: UpdateTenantData = req.body;

    if (!id || !validateUUID(id)) {
      res.status(400).json({ 
        error: 'Valid tenant ID is required',
        code: 'INVALID_TENANT_ID'
      });
      return;
    }

    // Validate email if provided
    if (updates.company_email && !validateEmail(updates.company_email)) {
      res.status(400).json({ 
        error: 'Invalid email format',
        code: 'INVALID_EMAIL_FORMAT'
      });
      return;
    }

    // Validate phone number if provided
    if (updates.phone_number && !validatePhoneNumber(updates.phone_number)) {
      res.status(400).json({ 
        error: 'Invalid phone number format',
        code: 'INVALID_PHONE_FORMAT'
      });
      return;
    }

    const tenant = await tenantService.updateTenant(id, updates);

    res.status(200).json({
      success: true,
      message: 'Tenant updated successfully',
      data: tenant
    });
  } catch (err: any) {
    console.error('Update tenant error:', err);
    
    if (err.message === 'Tenant not found') {
      res.status(404).json({ 
        error: 'Tenant not found',
        code: 'TENANT_NOT_FOUND'
      });
    } else {
      res.status(500).json({ 
        error: 'Failed to update tenant',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
};

/**
 * Delete tenant by ID
 * @param req - Express request object with tenant ID in params
 * @param res - Express response object
 */
export const deleteTenant = async (req: TenantRequest, res: TenantResponse): Promise<void> => {
  try {
    const { id } = req.params;

    if (!id || !validateUUID(id)) {
      res.status(400).json({ 
        error: 'Valid tenant ID is required',
        code: 'INVALID_TENANT_ID'
      });
      return;
    }

    await tenantService.deleteTenant(id);
    
    res.status(204).send();
  } catch (err: any) {
    console.error('Delete tenant error:', err);
    
    if (err.message === 'Tenant not found') {
      res.status(404).json({ 
        error: 'Tenant not found',
        code: 'TENANT_NOT_FOUND'
      });
    } else {
      res.status(500).json({ 
        error: 'Failed to delete tenant',
        code: 'INTERNAL_SERVER_ERROR',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
      });
    }
  }
};

/**
 * List tenants with optional filtering
 * @param req - Express request object with optional userId in query
 * @param res - Express response object
 */
export const listTenants = async (req: TenantRequest, res: TenantResponse): Promise<void> => {
  try {
    const filter = req.query.userprofileId ? { userprofileId: req.query.userprofileId } : {};

    // Validate userId if provided
    if (req.query.userprofileId && !validateUUID(req.query.userprofileId)) {
      res.status(400).json({ 
        error: 'Invalid user ID format',
        code: 'INVALID_USER_ID_FORMAT'
      });
      return;
    }

    const tenants = await tenantService.listTenants(filter);

    res.status(200).json({
      success: true,
      message: 'Tenants retrieved successfully',
      data: tenants,
      count: tenants.length
    });
  } catch (err: any) {
    console.error('List tenants error:', err);
    res.status(500).json({ 
      error: 'Failed to retrieve tenants',
      code: 'INTERNAL_SERVER_ERROR',
      message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
    });
  }
}; 
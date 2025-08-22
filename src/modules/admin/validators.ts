import { Request, Response, NextFunction } from 'express';

// Define interfaces for admin validation
interface AdminValidationRequest extends Request {
  body: any;
  params: any;
  query: any;
}

// Validation interfaces
interface CreateUserData {
  email: string;
  firstName: string;
  lastName: string;
  role?: 'USER' | 'ADMIN' | 'SUPER_ADMIN';
  tenantId?: string;
  phoneNumber?: string;
  isActive?: boolean;
}

interface UpdateUserData {
  firstName?: string;
  lastName?: string;
  role?: 'USER' | 'ADMIN' | 'SUPER_ADMIN';
  isActive?: boolean;
  phoneNumber?: string;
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
}

interface UpdateTenantData {
  legal_name?: string;
  company_email?: string;
  country_of_registration?: string;
  registration_date?: string;
  registration_number?: string;
  phone_number?: string;
  doing_business_as?: string;
  status?: 'pending' | 'active' | 'suspended' | 'rejected';
  registered_address?: {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    postal_code?: string;
  };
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

// Validation middleware factory
const validateCreateUser = (req: AdminValidationRequest, res: Response, next: NextFunction) => {
  const data: CreateUserData = req.body;
  const errors: string[] = [];

  if (!data.email || !validateEmail(data.email)) {
    errors.push('Valid email is required');
  }
  if (!data.firstName || data.firstName.length < 1 || data.firstName.length > 50) {
    errors.push('First name is required and must be between 1-50 characters');
  }
  if (!data.lastName || data.lastName.length < 1 || data.lastName.length > 50) {
    errors.push('Last name is required and must be between 1-50 characters');
  }
  if (data.role && !['USER', 'ADMIN', 'SUPER_ADMIN'].includes(data.role)) {
    errors.push('Invalid role specified');
  }
  if (data.tenantId && !validateUUID(data.tenantId)) {
    errors.push('Invalid tenant ID format');
  }
  if (data.phoneNumber && !validatePhoneNumber(data.phoneNumber)) {
    errors.push('Invalid phone number format');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation error',
      details: errors.map(error => ({ message: error }))
    });
  }

  return next();
};

const validateUpdateUser = (req: AdminValidationRequest, res: Response, next: NextFunction) => {
  const data: UpdateUserData = req.body;
  const errors: string[] = [];

  if (data.firstName && (data.firstName.length < 1 || data.firstName.length > 50)) {
    errors.push('First name must be between 1-50 characters');
  }
  if (data.lastName && (data.lastName.length < 1 || data.lastName.length > 50)) {
    errors.push('Last name must be between 1-50 characters');
  }
  if (data.role && !['USER', 'ADMIN', 'SUPER_ADMIN'].includes(data.role)) {
    errors.push('Invalid role specified');
  }
  if (data.phoneNumber && !validatePhoneNumber(data.phoneNumber)) {
    errors.push('Invalid phone number format');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation error',
      details: errors.map(error => ({ message: error }))
    });
  }

  return next();
};

const validateCreateTenant = (req: AdminValidationRequest, res: Response, next: NextFunction) => {
  const data: CreateTenantData = req.body;
  const errors: string[] = [];

  if (!data.legal_name || data.legal_name.length < 1 || data.legal_name.length > 100) {
    errors.push('Legal name is required and must be between 1-100 characters');
  }
  if (!data.company_email || !validateEmail(data.company_email)) {
    errors.push('Valid company email is required');
  }
  if (!data.country_of_registration || data.country_of_registration.length < 1 || data.country_of_registration.length > 100) {
    errors.push('Country of registration is required and must be between 1-100 characters');
  }
  if (!data.registration_date) {
    errors.push('Registration date is required');
  }
  if (!data.registration_number || data.registration_number.length < 1 || data.registration_number.length > 50) {
    errors.push('Registration number is required and must be between 1-50 characters');
  }
  if (!data.phone_number || data.phone_number.length < 1 || data.phone_number.length > 20) {
    errors.push('Phone number is required and must be between 1-20 characters');
  }
  if (data.doing_business_as && data.doing_business_as.length > 100) {
    errors.push('Doing business as must be 100 characters or less');
  }
  if (!data.registered_address) {
    errors.push('Registered address is required');
  } else {
    const addr = data.registered_address;
    if (!addr.street || !addr.city || !addr.state || !addr.country || !addr.postal_code) {
      errors.push('All address fields are required');
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation error',
      details: errors.map(error => ({ message: error }))
    });
  }

  return next();
};

const validateUpdateTenant = (req: AdminValidationRequest, res: Response, next: NextFunction) => {
  const data: UpdateTenantData = req.body;
  const errors: string[] = [];

  if (data.legal_name && (data.legal_name.length < 1 || data.legal_name.length > 100)) {
    errors.push('Legal name must be between 1-100 characters');
  }
  if (data.company_email && !validateEmail(data.company_email)) {
    errors.push('Invalid company email format');
  }
  if (data.country_of_registration && (data.country_of_registration.length < 1 || data.country_of_registration.length > 100)) {
    errors.push('Country of registration must be between 1-100 characters');
  }
  if (data.registration_number && (data.registration_number.length < 1 || data.registration_number.length > 50)) {
    errors.push('Registration number must be between 1-50 characters');
  }
  if (data.phone_number && (data.phone_number.length < 1 || data.phone_number.length > 20)) {
    errors.push('Phone number must be between 1-20 characters');
  }
  if (data.doing_business_as && data.doing_business_as.length > 100) {
    errors.push('Doing business as must be 100 characters or less');
  }
  if (data.status && !['pending', 'active', 'suspended', 'rejected'].includes(data.status)) {
    errors.push('Invalid status specified');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      error: 'Validation error',
      details: errors.map(error => ({ message: error }))
    });
  }

  return next();
};

export {
  validateCreateUser,
  validateUpdateUser,
  validateCreateTenant,
  validateUpdateTenant
}; 
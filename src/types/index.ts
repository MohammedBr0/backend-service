// @ts-ignore
import { UserRole, TenantStatus } from '@prisma/client';

// Base types
export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

// ID Type Management Types
export interface IIdType extends BaseEntity {
  name: string;
  code: string;
  country: string;
  requiresFront: boolean;
  requiresBack: boolean;
  requiresSelfie: boolean;
  isActive: boolean;
  description?: string;
  validationRules?: any;
  tenantId: string;
  tenant?: ITenant;
  verificationSessions?: IVerificationSession[];
}

export interface CreateIdTypeRequest {
  name: string;
  code: string;
  country: string;
  requiresFront: boolean;
  requiresBack: boolean;
  requiresSelfie: boolean;
  description?: string;
  validationRules?: any;
}

export interface UpdateIdTypeRequest {
  name?: string;
  code?: string;
  country?: string;
  requiresFront?: boolean;
  requiresBack?: boolean;
  requiresSelfie?: boolean;
  isActive?: boolean;
  description?: string;
  validationRules?: any;
}

export interface IdTypeFilters {
  country?: string;
  isActive?: boolean;
  search?: string;
}

// Ethiopia-specific ID types
export const ETHIOPIA_ID_TYPES = {
  PASSPORT: {
    name: 'Ethiopian Passport',
    code: 'ETH_PASSPORT',
    country: 'Ethiopia',
    requiresFront: true,
    requiresBack: false,
    requiresSelfie: true,
    description: 'Official Ethiopian passport for international travel'
  },
  NATIONAL_ID: {
    name: 'Ethiopian National ID',
    code: 'ETH_NATIONAL_ID',
    country: 'Ethiopia',
    requiresFront: true,
    requiresBack: true,
    requiresSelfie: true,
    description: 'National identification card for Ethiopian citizens'
  },
  DRIVERS_LICENSE: {
    name: 'Ethiopian Driver\'s License',
    code: 'ETH_DRIVERS_LICENSE',
    country: 'Ethiopia',
    requiresFront: true,
    requiresBack: true,
    requiresSelfie: true,
    description: 'Official driver\'s license issued by Ethiopian authorities'
  },
  RESIDENCE_PERMIT: {
    name: 'Ethiopian Residence Permit',
    code: 'ETH_RESIDENCE_PERMIT',
    country: 'Ethiopia',
    requiresFront: true,
    requiresBack: true,
    requiresSelfie: true,
    description: 'Residence permit for foreign nationals living in Ethiopia'
  },
  STUDENT_ID: {
    name: 'Ethiopian Student ID',
    code: 'ETH_STUDENT_ID',
    country: 'Ethiopia',
    requiresFront: true,
    requiresBack: false,
    requiresSelfie: true,
    description: 'Student identification card from Ethiopian educational institutions'
  }
} as const;

// User types
export interface IUser extends BaseEntity {
  userprofileId: string;
  firstname: string;
  lastname: string;
  username: string;
  password: string;
  email: string;
  role: UserRole;
  tenantId?: string;
  isActive: boolean;
  lastLoginAt?: Date;
  emailVerified: boolean;
  phoneNumber?: string;
  profileImage?: string;
  preferences?: UserPreferences;
  tenant?: ITenant;
  apiKeys?: IApiKey[];
}

export interface UserPreferences {
  language: string;
  timezone: string;
  notifications: NotificationSettings;
}

export interface NotificationSettings {
  email: boolean;
  push: boolean;
  sms: boolean;
}

// Tenant types
export interface ITenant extends BaseEntity {
  legal_name: string;
  company_email: string;
  country_of_registration: string;
  registration_date: Date;
  registration_number: string;
  phone_number: string;
  doing_business_as?: string;
  status: TenantStatus;
  registered_address: Address;
  onboarding_complete: boolean;
  teamId?: string;
  userId: string;
  userprofileId: string;
  creatorId: string;
  settings?: TenantSettings;
  subscription?: SubscriptionInfo;
  user?: IUser;
  users?: IUser[];
  apiKeys?: IApiKey[];
  idTypes?: IIdType[];
}

export interface Address {
  street: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
}

export interface TenantSettings {
  maxUsers: number;
  allowedFeatures: string[];
  customBranding?: BrandingSettings;
}

export interface BrandingSettings {
  logo?: string;
  primaryColor?: string;
  companyName?: string;
}

export interface SubscriptionInfo {
  plan: string;
  startDate: Date;
  endDate?: Date;
  status: 'active' | 'expired' | 'cancelled';
}

// API Key types
export interface IApiKey extends BaseEntity {
  team_id: string;
  name: string;
  key: string;
  tenantId: string;
  permissions: string[];
  isActive: boolean;
  lastUsedAt?: Date;
  expiresAt?: Date;
  userId?: string;
  tenant?: ITenant;
  user?: IUser;
}

// Stack Auth types
export interface StackAuthUser {
  id: string;
  primary_email: string;
  userprofileId: string;
  first_name?: string;
  last_name?: string;
  created_at: string;
  updated_at: string;
}

export interface StackAuthResponse {
  user_id: string;
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

// Request/Response types
export interface CreateUserRequest {
  firstname: string;
  lastname: string;
  username: string;
  password: string;
  email: string;
  role?: UserRole;
  tenantId?: string;
  phoneNumber?: string;
  userprofileId?: string;
  verification_callback_url?: string;
}

export interface CreateTenantRequest {
  legal_name: string;
  company_email: string;
  country_of_registration: string;
  registration_date: string;
  registration_number: string;
  phone_number: string;
  doing_business_as?: string;
  registered_address: Address;
}

export interface UpdateUserRequest {
  firstname?: string;
  lastname?: string;
  username?: string;
  email?: string;
  role?: UserRole;
  isActive?: boolean;
  phoneNumber?: string;
  tenantId?: string;
  preferences?: any; // Changed to any to match Prisma's JsonValue
}

export interface UpdateTenantRequest {
  legal_name?: string;
  company_email?: string;
  country_of_registration?: string;
  registration_date?: string;
  registration_number?: string;
  phone_number?: string;
  doing_business_as?: string;
  status?: TenantStatus;
  registered_address?: Address;
  onboarding_complete?: boolean;
  settings?: any; // Changed to any to match Prisma's JsonValue
  subscription?: any; // Changed to any to match Prisma's JsonValue
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Authentication types
export interface AuthContext {
  user: IUser;
  tenant?: ITenant;
  permissions: string[];
}

export interface JwtPayload {
  userId: string;
  tenantId?: string;
  role: UserRole;
  permissions: string[];
  iat: number;
  exp: number;
}

// Error types
export interface AppError extends Error {
  statusCode: number;
  isOperational: boolean;
  code?: string;
}

export enum ErrorCodes {
  USER_NOT_FOUND = 'USER_NOT_FOUND',
  TENANT_NOT_FOUND = 'TENANT_NOT_FOUND',
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  DUPLICATE_ENTRY = 'DUPLICATE_ENTRY',
  STACK_AUTH_ERROR = 'STACK_AUTH_ERROR',
  INVALID_TENANT_CONTEXT = 'INVALID_TENANT_CONTEXT'
}

// Validation schemas
export interface ValidationResult<T> {
  success: boolean;
  data?: T;
  errors?: string[];
}

// Service interfaces
export interface IUserService {
  createUser(userData: CreateUserRequest, tenantId?: string): Promise<{ user: IUser; stackToken: string }>;
  getUsers(tenantId: string, pagination?: PaginationParams, filters?: UserFilters): Promise<PaginatedResponse<IUser>>;
  getUserById(userId: string, tenantId: string): Promise<IUser>;
  getUserByIdWithoutTenant(userId: string): Promise<IUser>;
  updateUser(userId: string, tenantId: string, updateData: UpdateUserRequest): Promise<IUser>;
  updateUserTenantId(userprofileId: string, tenantId: string): Promise<IUser>;
  deleteUser(userId: string, tenantId: string): Promise<void>;
  deactivateUser(userId: string, tenantId: string): Promise<IUser>;
  getUserByEmail(email: string): Promise<IUser | null>;
  getUserByUserprofileId(userprofileId: string): Promise<IUser | null>;
  updateLastLogin(userId: string): Promise<void>;
}

export interface ITenantService {
  createTenant(tenantData: CreateTenantRequest, userId: string): Promise<ITenant>;
  getTenants(pagination?: PaginationParams, filters?: TenantFilters): Promise<PaginatedResponse<ITenant>>;
  getTenantById(tenantId: string): Promise<ITenant>;
  updateTenant(tenantId: string, updateData: UpdateTenantRequest): Promise<ITenant>;
  deleteTenant(tenantId: string): Promise<void>;
  getTenantUsers(tenantId: string, pagination?: PaginationParams): Promise<PaginatedResponse<IUser>>;
  addUserToTenant(userId: string, tenantId: string): Promise<IUser>;
  removeUserFromTenant(userId: string, tenantId: string): Promise<void>;
}

export interface IIdTypeService {
  createIdType(tenantId: string, data: CreateIdTypeRequest): Promise<IIdType>;
  getIdTypes(tenantId: string, pagination?: PaginationParams, filters?: IdTypeFilters): Promise<PaginatedResponse<IIdType>>;
  getIdTypeById(idTypeId: string, tenantId: string): Promise<IIdType>;
  updateIdType(idTypeId: string, tenantId: string, data: UpdateIdTypeRequest): Promise<IIdType>;
  deleteIdType(idTypeId: string, tenantId: string): Promise<void>;
  toggleIdTypeStatus(idTypeId: string, tenantId: string): Promise<IIdType>;
  getActiveIdTypes(tenantId: string): Promise<IIdType[]>;
  createDefaultEthiopiaIdTypes(tenantId: string): Promise<IIdType[]>;
}

export interface IApiKeyService {
  createApiKey(tenantId: string, name: string, permissions: string[], userId?: string): Promise<IApiKey>;
  getApiKeys(tenantId: string): Promise<IApiKey[]>;
  getApiKeyById(keyId: string, tenantId: string): Promise<IApiKey>;
  updateApiKey(keyId: string, tenantId: string, updateData: Partial<IApiKey>): Promise<IApiKey>;
  deleteApiKey(keyId: string, tenantId: string): Promise<void>;
  validateApiKey(key: string): Promise<IApiKey>;
}

// Filter interfaces
export interface UserFilters {
  role?: UserRole;
  isActive?: boolean;
  search?: string;
  emailVerified?: boolean;
}

export interface TenantFilters {
  status?: TenantStatus;
  search?: string;
  country?: string;
}

// Middleware types
export interface AuthenticatedRequest extends Request {
  user: IUser;
  tenant?: ITenant;
  authContext: AuthContext;
}

export interface TenantContextRequest extends AuthenticatedRequest {
  tenant: ITenant;
}

// Webhook Types
export interface CreateWebhookRequest {
  name: string;
  url: string;
  events: string[];
  secret?: string;
  headers?: Record<string, string>;
  retryCount?: number;
  timeout?: number;
}

export interface UpdateWebhookRequest {
  name?: string;
  url?: string;
  events?: string[];
  secret?: string;
  headers?: Record<string, string>;
  isActive?: boolean;
  retryCount?: number;
  timeout?: number;
}

export interface WebhookResponse {
  id: string;
  name: string;
  url: string;
  events: string[];
  secret?: string;
  isActive: boolean;
  retryCount: number;
  timeout: number;
  headers?: Record<string, string>;
  tenantId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface WebhookDeliveryResponse {
  id: string;
  webhookId: string;
  event: string;
  payload: any;
  response?: any;
  status: 'PENDING' | 'DELIVERED' | 'FAILED' | 'RETRYING';
  statusCode?: number;
  retryCount: number;
  error?: string;
  scheduledAt: Date;
  deliveredAt?: Date;
  nextRetryAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface WebhookEvent {
  type: string;
  data: any;
  timestamp: Date;
  tenantId: string;
}

// Webhook Service Interface
export interface IWebhookService {
  createWebhook(tenantId: string, data: CreateWebhookRequest): Promise<WebhookResponse>;
  getWebhooks(tenantId: string): Promise<WebhookResponse[]>;
  getWebhookById(webhookId: string, tenantId: string): Promise<WebhookResponse>;
  updateWebhook(webhookId: string, tenantId: string, data: UpdateWebhookRequest): Promise<WebhookResponse>;
  deleteWebhook(webhookId: string, tenantId: string): Promise<void>;
  testWebhook(webhookId: string, tenantId: string): Promise<void>;
  getWebhookDeliveries(webhookId: string, tenantId: string, page?: number, limit?: number): Promise<{ deliveries: WebhookDeliveryResponse[]; pagination: any }>;
  retryDelivery(deliveryId: string, tenantId: string): Promise<void>;
  sendWebhook(webhookId: string, event: WebhookEvent): Promise<void>;
} 

// Verification Session types
export interface IVerificationSession extends BaseEntity {
  sessionId: string;
  sessionNumber: number;
  sessionToken: string;
  workflowId: string;
  status: 'CREATED' | 'STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  decision?: 'APPROVED' | 'REJECTED' | 'MANUAL_REVIEW' | 'PENDING';
  vendorData?: string;
  metadata?: any;
  callback?: string;
  url?: string;
  tenantId: string;
  idTypeId?: string;
  userId?: string;
  tenant?: ITenant;
  idType?: IIdType;
  user?: IUser;
  results?: IVerificationResult[];
  shareToken?: string;
  shareExpiresAt?: Date;
  startedAt?: Date;
  completedAt?: Date;
}

export interface IVerificationResult extends BaseEntity {
  verificationSessionId: string;
  type: string;
  status: string;
  data: any;
  confidenceScore?: number;
  verificationSession?: IVerificationSession;
} 
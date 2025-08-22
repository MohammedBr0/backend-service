import prisma from '../lib/prisma';
import { AppError } from '../utils/AppError';

export interface AdminDashboardStats {
  totalTenants: number;
  activeTenants: number;
  pendingTenants: number;
  suspendedTenants: number;
  totalUsers: number;
  totalVerificationSessions: number;
  recentTenants: any[];
  recentVerifications: any[];
}

export interface TenantFilters {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}

export interface UserFilters {
  page?: number;
  limit?: number;
  role?: string;
  tenantId?: string;
  search?: string;
}

export class AdminService {
  /**
   * Get admin dashboard statistics
   */
  static async getDashboardStats(): Promise<AdminDashboardStats> {
    try {
      const [
        totalTenants,
        activeTenants,
        pendingTenants,
        suspendedTenants,
        totalUsers,
        totalVerificationSessions,
        recentTenants,
        recentVerifications
      ] = await Promise.all([
        prisma.tenant.count(),
        prisma.tenant.count({ where: { status: 'ACTIVE' } }),
        prisma.tenant.count({ where: { status: 'PENDING' } }),
        prisma.tenant.count({ where: { status: 'SUSPENDED' } }),
        prisma.user.count(),
        prisma.verificationSession.count(),
        prisma.tenant.findMany({
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: {
            owner: {
              select: {
                firstname: true,
                lastname: true,
                email: true
              }
            },
            _count: {
              select: {
                users: true,
                apiKeys: true,
                verificationSessions: true
              }
            }
          }
        }),
        prisma.verificationSession.findMany({
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            tenant: {
              select: {
                legal_name: true
              }
            }
          }
        })
      ]);

      return {
        totalTenants,
        activeTenants,
        pendingTenants,
        suspendedTenants,
        totalUsers,
        totalVerificationSessions,
        recentTenants,
        recentVerifications
      };
    } catch (error) {
      console.error('Error fetching admin dashboard stats:', error);
      throw new AppError('Failed to fetch dashboard statistics', 500);
    }
  }

  /**
   * Get all tenants with pagination and filtering
   */
  static async getTenants(filters: TenantFilters) {
    try {
      const { page = 1, limit = 10, status, search } = filters;
      const skip = (Number(page) - 1) * Number(limit);

      // Build where clause
      const where: any = {};
      if (status) {
        where.status = status;
      }
      if (search) {
        where.OR = [
          { legal_name: { contains: search, mode: 'insensitive' } },
          { company_email: { contains: search, mode: 'insensitive' } },
          { registration_number: { contains: search, mode: 'insensitive' } }
        ];
      }

      const [tenants, total] = await Promise.all([
        prisma.tenant.findMany({
          where,
          include: {
            owner: {
              select: {
                id: true,
                firstname: true,
                lastname: true,
                email: true
              }
            },
            _count: {
              select: {
                users: true,
                apiKeys: true,
                verificationSessions: true
              }
            }
          },
          skip,
          take: Number(limit),
          orderBy: { createdAt: 'desc' }
        }),
        prisma.tenant.count({ where })
      ]);

      return {
        tenants,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      };
    } catch (error) {
      console.error('Error fetching tenants:', error);
      throw new AppError('Failed to fetch tenants', 500);
    }
  }

  /**
   * Get single tenant by ID with detailed information
   */
  static async getTenantById(id: string) {
    try {
      const tenant = await prisma.tenant.findUnique({
        where: { id },
        include: {
          owner: {
            select: {
              id: true,
              firstname: true,
              lastname: true,
              email: true,
              phoneNumber: true
            }
          },
          users: {
            select: {
              id: true,
              firstname: true,
              lastname: true,
              email: true,
              role: true,
              isActive: true,
              lastLoginAt: true
            }
          },
          apiKeys: {
            select: {
              id: true,
              name: true,
              isActive: true,
              lastUsedAt: true,
              createdAt: true
            }
          },
          verificationSessions: {
            select: {
              id: true,
              sessionId: true,
              status: true,
              decision: true,
              createdAt: true
            },
            take: 10,
            orderBy: { createdAt: 'desc' }
          }
        }
      });

      if (!tenant) {
        throw new AppError('Tenant not found', 404);
      }

      return tenant;
    } catch (error) {
      console.error('Error fetching tenant:', error);
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch tenant', 500);
    }
  }

  /**
   * Update tenant status
   */
  static async updateTenantStatus(id: string, status: string) {
    try {
      if (!['PENDING', 'ACTIVE', 'SUSPENDED', 'INACTIVE'].includes(status)) {
        throw new AppError('Invalid status', 400);
      }

      const tenant = await prisma.tenant.update({
        where: { id },
        data: { status: status as any },
        include: {
          owner: {
            select: {
              id: true,
              firstname: true,
              lastname: true,
              email: true
            }
          }
        }
      });

      return tenant;
    } catch (error) {
      console.error('Error updating tenant status:', error);
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to update tenant status', 500);
    }
  }

  /**
   * Update tenant details
   */
  static async updateTenant(id: string, updates: any) {
    try {
      // Handle status type conversion
      const dataToUpdate: any = { ...updates };
      if (dataToUpdate.status) {
        dataToUpdate.status = dataToUpdate.status as any;
      }

      const tenant = await prisma.tenant.update({
        where: { id },
        data: dataToUpdate,
        include: {
          owner: {
            select: {
              id: true,
              firstname: true,
              lastname: true,
              email: true
            }
          },
          users: {
            select: {
              id: true,
              firstname: true,
              lastname: true,
              email: true,
              role: true,
              isActive: true,
              lastLoginAt: true
            }
          },
          apiKeys: {
            select: {
              id: true,
              name: true,
              isActive: true,
              lastUsedAt: true,
              createdAt: true
            }
          },
          verificationSessions: {
            select: {
              id: true,
              sessionId: true,
              status: true,
              decision: true,
              createdAt: true
            }
          }
        }
      });

      return tenant;
    } catch (error) {
      console.error('Error updating tenant:', error);
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to update tenant', 500);
    }
  }

  /**
   * Get all users with pagination and filtering
   */
  static async getUsers(filters: UserFilters) {
    try {
      const { page = 1, limit = 10, role, tenantId, search } = filters;
      const skip = (Number(page) - 1) * Number(limit);

      // Build where clause
      const where: any = {};
      if (role) {
        where.role = role;
      }
      if (tenantId) {
        where.tenantId = tenantId;
      }
      if (search) {
        where.OR = [
          { firstname: { contains: search, mode: 'insensitive' } },
          { lastname: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } }
        ];
      }

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          include: {
            tenant: {
              select: {
                id: true,
                legal_name: true,
                company_email: true
              }
            }
          },
          skip,
          take: Number(limit),
          orderBy: { createdAt: 'desc' }
        }),
        prisma.user.count({ where })
      ]);

      return {
        users,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      };
    } catch (error) {
      console.error('Error fetching users:', error);
      throw new AppError('Failed to fetch users', 500);
    }
  }

  /**
   * Update user status
   */
  static async updateUserStatus(id: string, isActive: boolean) {
    try {
      const user = await prisma.user.update({
        where: { id },
        data: { isActive },
        include: {
          tenant: {
            select: {
              id: true,
              legal_name: true,
              company_email: true
            }
          }
        }
      });

      return user;
    } catch (error) {
      console.error('Error updating user status:', error);
      throw new AppError('Failed to update user status', 500);
    }
  }

  /**
   * Get system analytics
   */
  static async getSystemAnalytics() {
    try {
      const [
        totalVerifications,
        successfulVerifications,
        failedVerifications,
        pendingVerifications,
        totalApiKeys,
        activeApiKeys,
        monthlyStats
      ] = await Promise.all([
        prisma.verificationSession.count(),
        prisma.verificationSession.count({ where: { decision: 'APPROVED' } }),
        prisma.verificationSession.count({ where: { decision: 'REJECTED' } }),
        prisma.verificationSession.count({ where: { decision: 'PENDING' } }),
        prisma.apiKey.count(),
        prisma.apiKey.count({ where: { isActive: true } }),
        // Get monthly statistics for the last 6 months
        prisma.$queryRaw`
          SELECT 
            DATE_TRUNC('month', "createdAt") as month,
            COUNT(*) as total_verifications,
            COUNT(CASE WHEN decision = 'APPROVED' THEN 1 END) as successful,
            COUNT(CASE WHEN decision = 'REJECTED' THEN 1 END) as failed
          FROM "VerificationSession"
          WHERE "createdAt" >= NOW() - INTERVAL '6 months'
          GROUP BY DATE_TRUNC('month', "createdAt")
          ORDER BY month DESC
        `
      ]);

      return {
        totalVerifications,
        successfulVerifications,
        failedVerifications,
        pendingVerifications,
        totalApiKeys,
        activeApiKeys,
        monthlyStats
      };
    } catch (error) {
      console.error('Error fetching system analytics:', error);
      throw new AppError('Failed to fetch system analytics', 500);
    }
  }
}

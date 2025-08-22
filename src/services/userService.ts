import bcrypt from 'bcryptjs';
import { 
  IUser, 
  CreateUserRequest, 
  UpdateUserRequest, 
  PaginationParams, 
  PaginatedResponse,
  UserFilters,
  IUserService,
  ErrorCodes
} from '../types';
import { AppError } from '../utils/AppError';
import prisma from '../lib/prisma';

export class UserService implements IUserService {
  /**
   * Create a new user with tenant context
   */
  async createUser(userData: CreateUserRequest, tenantId?: string): Promise<{ user: IUser; stackToken: string }> {
    try {
      // Hash password for local storage
      const hashedPassword = await bcrypt.hash(userData.password, 12);

      // Validate userprofileId
      if (!userData.userprofileId) {
        console.warn('[USER SERVICE] userprofileId is empty, this might cause issues with Stack Auth integration');
      }

      // Create user in local database
      const dbUser = await prisma.user.create({
        data: {
          firstname: userData.firstname,
          lastname: userData.lastname,
          username: userData.username,
          password: hashedPassword,
          email: userData.email,
          phoneNumber: userData.phoneNumber || null,
          userprofileId: userData.userprofileId || '',
          role: userData.role || 'USER',
          isActive: true,
          emailVerified: false,
        },
        include: {
          tenant: true,
        },
      });

      console.log(`[DB] User created: ${dbUser.id} (${dbUser.email})`);
      return { user: dbUser as unknown as IUser, stackToken: 'mock-token' };
    } catch (error) {
      if (error instanceof Error) {
        throw new AppError(`Failed to create user: ${error.message}`, 400, ErrorCodes.VALIDATION_ERROR);
      }
      throw error;
    }
  }

  /**
   * Get users with tenant filtering and pagination
   */
  async getUsers(
    tenantId: string,
    pagination: PaginationParams = {},
    filters: UserFilters = {}
  ): Promise<PaginatedResponse<IUser>> {
    const { page = 1, limit = 10, sortBy = 'createdAt', sortOrder = 'desc' } = pagination;
    const skip = (page - 1) * limit;

    const whereClause: any = {
      tenantId,
      ...(filters.role && { role: filters.role }),
      ...(filters.isActive !== undefined && { isActive: filters.isActive }),
      ...(filters.emailVerified !== undefined && { emailVerified: filters.emailVerified }),
      ...(filters.search && {
        OR: [
          { firstname: { contains: filters.search, mode: 'insensitive' } },
          { lastname: { contains: filters.search, mode: 'insensitive' } },
          { email: { contains: filters.search, mode: 'insensitive' } },
          { username: { contains: filters.search, mode: 'insensitive' } },
        ],
      }),
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where: whereClause,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        select: {
          id: true,
          userprofileId: true,
          firstname: true,
          lastname: true,
          username: true,
          email: true,
          role: true,
          tenantId: true,
          isActive: true,
          lastLoginAt: true,
          emailVerified: true,
          phoneNumber: true,
          profileImage: true,
          preferences: true,
          createdAt: true,
          updatedAt: true,
          tenant: {
            select: {
              id: true,
              legal_name: true,
              company_email: true,
              status: true,
            },
          },
        },
      }),
      prisma.user.count({ where: whereClause }),
    ]);

    return {
      data: users as unknown as IUser[],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get user by ID with tenant context
   */
  async getUserById(userId: string, tenantId: string): Promise<IUser> {
    const user = await prisma.user.findFirst({
      where: { 
        userprofileId: userId, 
        tenantId 
      },
      include: {
        tenant: true,
        apiKeys: true,
      },
    });

    if (!user) {
      throw new AppError('User not found', 404, ErrorCodes.USER_NOT_FOUND);
    }

    return user as unknown as IUser;
  }

  /**
   * Get user by ID without tenant context (for admin operations)
   */
  async getUserByIdWithoutTenant(userId: string): Promise<IUser> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        tenant: true,
        apiKeys: true,
      },
    });

    if (!user) {
      throw new AppError('User not found', 404, ErrorCodes.USER_NOT_FOUND);
    }

    return user as unknown as IUser;
  }

  /**
   * Update user with tenant context
   */
  async updateUser(
    userprofileId: string,
    tenantId: string,
    updateData: UpdateUserRequest
  ): Promise<IUser> {
    // If we're updating tenantId, we need to find the user by userprofileId only
    const whereClause = updateData.tenantId 
      ? { userprofileId: userprofileId }
      : { userprofileId: userprofileId, tenantId };

    const user = await prisma.user.findFirst({
      where: whereClause,
    });

    if (!user) {
      throw new AppError('User not found', 404, ErrorCodes.USER_NOT_FOUND);
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id }, // Use user.id for the update
      data: updateData,
      include: {
        tenant: true,
      },
    });

    return updatedUser as unknown as IUser;
  }

  /**
   * Delete user (soft delete by deactivating)
   */
  async deleteUser(userId: string, tenantId: string): Promise<void> {
    const user = await prisma.user.findFirst({
      where: { id: userId, tenantId },
    });

    if (!user) {
      throw new AppError('User not found', 404, ErrorCodes.USER_NOT_FOUND);
    }

    await prisma.user.update({
      where: { id: userId },
      data: { isActive: false },
    });
  }

  /**
   * Deactivate user
   */
  async deactivateUser(userId: string, tenantId: string): Promise<IUser> {
    const user = await prisma.user.findFirst({
      where: { id: userId, tenantId },
    });

    if (!user) {
      throw new AppError('User not found', 404, ErrorCodes.USER_NOT_FOUND);
    }

    const deactivatedUser = await prisma.user.update({
      where: { id: userId },
      data: { isActive: false },
      include: {
        tenant: true,
      },
    });

    return deactivatedUser as unknown as IUser;
  }

  /**
   * Get user by email
   */
  async getUserByEmail(email: string): Promise<IUser | null> {
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        tenant: true,
      },
    });

    return user as IUser | null;
  }

  /**
   * Get user by userprofileId
   */
  async getUserByUserprofileId(userprofileId: string): Promise<IUser | null> {
    console.log(`[USER SERVICE DEBUG] Looking for user with userprofileId: "${userprofileId}"`);
    
    if (!userprofileId || userprofileId === 'undefined') {
      console.error('[USER SERVICE ERROR] userprofileId is undefined or invalid');
      return null;
    }
    
    const user = await prisma.user.findUnique({
      where: { userprofileId },
      include: {
        tenant: true,
      },
    });

    console.log(`[USER SERVICE DEBUG] Found user:`, user ? `ID: ${user.id}, Email: ${user.email}` : 'null');
    return user as IUser | null;
  }

  /**
   * Update user's last login time
   */
  async updateLastLogin(userId: string): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: { lastLoginAt: new Date() },
    });
  }

  /**
   * Update user's tenantId
   */
  async updateUserTenantId(userprofileId: string, tenantId: string): Promise<IUser> {
    const user = await prisma.user.findUnique({
      where: { userprofileId },
    });

    if (!user) {
      throw new AppError('User not found', 404, ErrorCodes.USER_NOT_FOUND);
    }

    const updatedUser = await prisma.user.update({
      where: { userprofileId: user.userprofileId },
      data: { tenantId },
      include: {
        tenant: true,
      },
    });

    return updatedUser as unknown as IUser;
  }

  /**
   * Get user statistics for a tenant
   */
  async getTenantUserStats(tenantId: string) {
    const [
      totalUsers,
      activeUsers,
      verifiedUsers,
      usersByRole,
    ] = await Promise.all([
      prisma.user.count({ where: { tenantId } }),
      prisma.user.count({ where: { tenantId, isActive: true } }),
      prisma.user.count({ where: { tenantId, emailVerified: true } }),
      prisma.user.groupBy({
        by: ['role'],
        where: { tenantId },
        _count: { role: true },
      }),
    ]);

    return {
      totalUsers,
      activeUsers,
      verifiedUsers,
      usersByRole: usersByRole.reduce((acc: Record<string, number>, item: any) => {
        acc[item.role] = item._count.role;
        return acc;
      }, {}),
    };
  }
}

export default new UserService(); 
import prisma from '../lib/prisma';

interface CreateTenantData {
  legal_name: string;
  company_email: string;
  country_of_registration: string;
  registration_date: Date;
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
  userId: string; // User ID for the owner relationship
  userprofileId: string; // Foreign key to User.userprofileId
  teamId: string; // Stack Auth team ID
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

export class TenantService {
  /**
   * Create a new tenant
   */
  async createTenant(tenantData: CreateTenantData) {
    try {
      const tenant = await prisma.tenant.create({
        data: {
          legal_name: tenantData.legal_name,
          company_email: tenantData.company_email,
          country_of_registration: tenantData.country_of_registration,
          registration_date: tenantData.registration_date,
          registration_number: tenantData.registration_number,
          phone_number: tenantData.phone_number,
          doing_business_as: tenantData.doing_business_as,
          registered_address: tenantData.registered_address,
          status: 'PENDING',
          onboarding_complete: false,
          userprofileId: tenantData.userprofileId,
          teamId: tenantData.teamId,
        },
        include: {
          owner: true,
          users: true,
        },
      });

      console.log(`[DB] Tenant created: ${tenant.id} (${tenant.legal_name})`);
      return tenant;
    } catch (error) {
      console.error('Create tenant error:', error);
      throw new Error(`Failed to create tenant: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get tenant by ID
   */
  async getTenantById(tenantId: string) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        owner: true,
        users: true,
        apiKeys: true,
      },
    });

    if (!tenant) {
      throw new Error('Tenant not found');
    }

    return tenant;
  }

  /**
   * Update tenant
   */
  async updateTenant(tenantId: string, updateData: UpdateTenantData) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant) {
      throw new Error('Tenant not found');
    }

    // Convert registration_date from string to Date if provided
    const dataToUpdate: any = { ...updateData };
    if (dataToUpdate.registration_date) {
      dataToUpdate.registration_date = new Date(dataToUpdate.registration_date);
    }

    const updatedTenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: dataToUpdate,
      include: {
        owner: true,
        users: true,
      },
    });

    return updatedTenant;
  }

  /**
   * Delete tenant
   */
  async deleteTenant(tenantId: string) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    });

    if (!tenant) {
      throw new Error('Tenant not found');
    }

    await prisma.tenant.delete({
      where: { id: tenantId },
    });
  }

  /**
   * List tenants with optional filtering
   */
  async listTenants(filters: { userprofileId?: string } = {}) {
    const whereClause: any = {};
    
    if (filters.userprofileId) {
      whereClause.OR = [
        { userprofileId: filters.userprofileId },
        { users: { some: { userprofileId: filters.userprofileId } } },
      ];
    }

    const tenants = await prisma.tenant.findMany({
      where: whereClause,
      include: {
        owner: {
          select: {
            id: true,
            firstname: true,
            lastname: true,
            email: true,
          },
        },
        users: {
          select: {
            id: true,
            firstname: true,
            lastname: true,
            email: true,
            role: true,
            userprofileId: true,
          },
        },
        _count: {
          select: {
            users: true,
            apiKeys: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return tenants;
  }

  /**
   * Get tenant statistics
   */
  async getTenantStats() {
    const [totalTenants, activeTenants, pendingTenants, suspendedTenants] = await Promise.all([
      prisma.tenant.count(),
      prisma.tenant.count({ where: { status: 'ACTIVE' } }),
      prisma.tenant.count({ where: { status: 'PENDING' } }),
      prisma.tenant.count({ where: { status: 'SUSPENDED' } }),
    ]);

    return {
      totalTenants,
      activeTenants,
      pendingTenants,
      suspendedTenants,
    };
  }
}

export default new TenantService(); 
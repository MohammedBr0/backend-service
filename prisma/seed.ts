// @ts-ignore
import { PrismaClient, UserRole, TenantStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding...');

  // Create super admin user
  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      userprofileId: 'super-admin-001',
      firstname: 'Super',
      lastname: 'Admin',
      username: 'superadmin',
      password: await bcrypt.hash('admin123', 10),
      email: 'admin@example.com',
      role: UserRole.SUPER_ADMIN,
      isActive: true,
      emailVerified: true,
    },
  });

  console.log('Created super admin:', superAdmin);

  // Create a sample tenant
  const tenant = await prisma.tenant.upsert({
    where: { company_email: 'company@example.com' },
    update: {},
    create: {
      legal_name: 'Example Company Ltd',
      company_email: 'company@example.com',
      country_of_registration: 'United States',
      registration_date: new Date('2023-01-01'),
      registration_number: 'REG123456',
      phone_number: '+1234567890',
      doing_business_as: 'Example Co',
      status: TenantStatus.ACTIVE,
      registered_address: {
        street: '123 Main St',
        city: 'New York',
        state: 'NY',
        country: 'United States',
        postal_code: '10001'
      },
      onboarding_complete: true,
      userprofileId: superAdmin.userprofileId, // Use userprofileId instead of userId
    },
  });

  console.log('Created tenant:', tenant);

  // Create tenant admin user
  const tenantAdmin = await prisma.user.upsert({
    where: { email: 'tenantadmin@example.com' },
    update: {},
    create: {
      userprofileId: 'tenant-admin-001',
      firstname: 'Tenant',
      lastname: 'Admin',
      username: 'tenantadmin',
      password: await bcrypt.hash('admin123', 10),
      email: 'tenantadmin@example.com',
      role: UserRole.TENANT_ADMIN,
      isActive: true,
      emailVerified: true,
      tenantId: tenant.id,
    },
  });

  console.log('Created tenant admin:', tenantAdmin);

  // Create regular user
  const regularUser = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      userprofileId: 'user-001',
      firstname: 'Regular',
      lastname: 'User',
      username: 'regularuser',
      password: await bcrypt.hash('user123', 10),
      email: 'user@example.com',
      role: UserRole.USER,
      isActive: true,
      emailVerified: true,
      tenantId: tenant.id,
    },
  });

  console.log('Created regular user:', regularUser);

  // Create API key
  const apiKey = await prisma.apiKey.upsert({
    where: { key: 'test-api-key-123' },
    update: {},
    create: {
      team_id: 'team-001',
      name: 'Test API Key',
      key: 'test-api-key-123',
      permissions: ['read', 'write'],
      isActive: true,
      tenantId: tenant.id,
      userId: tenantAdmin.id,
    },
  });

  console.log('Created API key:', apiKey);

  console.log('Seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  }); 
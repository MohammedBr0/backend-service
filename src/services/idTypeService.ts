import { 
  IIdType, 
  CreateIdTypeRequest, 
  UpdateIdTypeRequest, 
  IdTypeFilters, 
  PaginationParams, 
  PaginatedResponse,
  ETHIOPIA_ID_TYPES,
  ErrorCodes
} from '../types';
import { AppError } from '../utils/AppError';
import prisma from '../lib/prisma';

export class IdTypeService {
  async createIdType(tenantId: string, data: CreateIdTypeRequest): Promise<IIdType> {
    try {
      // Check if ID type code already exists for this tenant
      const existingIdType = await prisma.idType.findFirst({
        where: {
          code: data.code,
          tenantId: tenantId
        },
        select: { id: true }
      });

      if (existingIdType) {
        throw new AppError('ID type with this code already exists', 400, ErrorCodes.DUPLICATE_ENTRY);
      }

      const idType = await prisma.idType.create({
        data: {
          name: data.name,
          code: data.code,
          country: data.country,
          requiresFront: data.requiresFront,
          requiresBack: data.requiresBack,
          requiresSelfie: data.requiresSelfie,
          description: data.description,
          validationRules: data.validationRules,
          tenantId: tenantId
        },
        select: {
          id: true,
          name: true,
          code: true,
          country: true,
          requiresFront: true,
          requiresBack: true,
          requiresSelfie: true,
          isActive: true,
          description: true,
          validationRules: true,
          tenantId: true,
          createdAt: true,
          updatedAt: true
        }
      });

      return this.mapToInterface(idType);
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to create ID type', 500, ErrorCodes.VALIDATION_ERROR);
    }
  }

  async getIdTypes(
    tenantId: string, 
    pagination?: PaginationParams, 
    filters?: IdTypeFilters
  ): Promise<PaginatedResponse<IIdType>> {
    try {
      const page = pagination?.page || 1;
      const limit = pagination?.limit || 10;
      const skip = (page - 1) * limit;

      const where: any = {
        tenantId: tenantId
      };

      if (filters?.country) {
        where.country = filters.country;
      }

      if (filters?.isActive !== undefined) {
        where.isActive = filters.isActive;
      }

      if (filters?.search) {
        where.OR = [
          { name: { contains: filters.search, mode: 'insensitive' } },
          { code: { contains: filters.search, mode: 'insensitive' } },
          { description: { contains: filters.search, mode: 'insensitive' } }
        ];
      }

      const [idTypes, total] = await Promise.all([
        prisma.idType.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            name: true,
            code: true,
            country: true,
            requiresFront: true,
            requiresBack: true,
            requiresSelfie: true,
            isActive: true,
            description: true,
            validationRules: true,
            tenantId: true,
            createdAt: true,
            updatedAt: true
          }
        }),
        prisma.idType.count({ where })
      ]);

      return {
        data: idTypes.map(this.mapToInterface),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      throw new AppError('Failed to fetch ID types', 500, ErrorCodes.VALIDATION_ERROR);
    }
  }

  async getIdTypeById(idTypeId: string, tenantId: string): Promise<IIdType> {
    try {
      const idType = await prisma.idType.findFirst({
        where: {
          id: idTypeId,
          tenantId: tenantId
        },
        include: {
          tenant: true
        }
      });

      if (!idType) {
        throw new AppError('ID type not found', 404, ErrorCodes.VALIDATION_ERROR);
      }

      return this.mapToInterface(idType);
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to fetch ID type', 500, ErrorCodes.VALIDATION_ERROR);
    }
  }

  async updateIdType(idTypeId: string, tenantId: string, data: UpdateIdTypeRequest): Promise<IIdType> {
    try {
      // Check if ID type exists and belongs to tenant
      const existingIdType = await prisma.idType.findFirst({
        where: {
          id: idTypeId,
          tenantId: tenantId
        }
      });

      if (!existingIdType) {
        throw new AppError('ID type not found', 404, ErrorCodes.VALIDATION_ERROR);
      }

      // If code is being updated, check for duplicates
      if (data.code && data.code !== existingIdType.code) {
        const duplicateIdType = await prisma.idType.findFirst({
          where: {
            code: data.code,
            tenantId: tenantId,
            id: { not: idTypeId }
          }
        });

        if (duplicateIdType) {
          throw new AppError('ID type with this code already exists', 400, ErrorCodes.DUPLICATE_ENTRY);
        }
      }

      const updatedIdType = await prisma.idType.update({
        where: { id: idTypeId },
        data: {
          name: data.name,
          code: data.code,
          country: data.country,
          requiresFront: data.requiresFront,
          requiresBack: data.requiresBack,
          requiresSelfie: data.requiresSelfie,
          isActive: data.isActive,
          description: data.description,
          validationRules: data.validationRules
        },
        include: {
          tenant: true
        }
      });

      return this.mapToInterface(updatedIdType);
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to update ID type', 500, ErrorCodes.VALIDATION_ERROR);
    }
  }

  async deleteIdType(idTypeId: string, tenantId: string): Promise<void> {
    try {
      // Check if ID type exists and belongs to tenant
      const existingIdType = await prisma.idType.findFirst({
        where: {
          id: idTypeId,
          tenantId: tenantId
        }
      });

      if (!existingIdType) {
        throw new AppError('ID type not found', 404, ErrorCodes.VALIDATION_ERROR);
      }

      // Check if ID type is being used in verification sessions
      const verificationSessions = await prisma.verificationSession.count({
        where: {
          idTypeId: idTypeId
        }
      });

      if (verificationSessions > 0) {
        throw new AppError('Cannot delete ID type that is being used in verification sessions', 400, ErrorCodes.VALIDATION_ERROR);
      }

      await prisma.idType.delete({
        where: { id: idTypeId }
      });
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to delete ID type', 500, ErrorCodes.VALIDATION_ERROR);
    }
  }

  async toggleIdTypeStatus(idTypeId: string, tenantId: string): Promise<IIdType> {
    try {
      const existingIdType = await prisma.idType.findFirst({
        where: {
          id: idTypeId,
          tenantId: tenantId
        }
      });

      if (!existingIdType) {
        throw new AppError('ID type not found', 404, ErrorCodes.VALIDATION_ERROR);
      }

      const updatedIdType = await prisma.idType.update({
        where: { id: idTypeId },
        data: {
          isActive: !existingIdType.isActive
        },
        include: {
          tenant: true
        }
      });

      return this.mapToInterface(updatedIdType);
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to toggle ID type status', 500, ErrorCodes.VALIDATION_ERROR);
    }
  }

  async getActiveIdTypes(tenantId: string): Promise<IIdType[]> {
    try {
      const idTypes = await prisma.idType.findMany({
        where: {
          tenantId: tenantId,
          isActive: true
        },
        orderBy: { name: 'asc' },
        include: {
          tenant: true
        }
      });

      return idTypes.map(this.mapToInterface);
    } catch (error) {
      throw new AppError('Failed to fetch active ID types', 500, ErrorCodes.VALIDATION_ERROR);
    }
  }

  async createDefaultEthiopiaIdTypes(tenantId: string): Promise<IIdType[]> {
    try {
      // Check if tenant exists
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId }
      });

      if (!tenant) {
        throw new AppError('Tenant not found', 404, ErrorCodes.TENANT_NOT_FOUND);
      }

      // Check if default ID types already exist
      const existingIdTypes = await prisma.idType.findMany({
        where: {
          tenantId: tenantId,
          code: {
            in: Object.values(ETHIOPIA_ID_TYPES).map(type => type.code)
          }
        }
      });

      if (existingIdTypes.length > 0) {
        throw new AppError('Default Ethiopia ID types already exist for this tenant', 400, ErrorCodes.DUPLICATE_ENTRY);
      }

      // Create default Ethiopia ID types
      const idTypeData = Object.values(ETHIOPIA_ID_TYPES).map(type => ({
        name: type.name,
        code: type.code,
        country: type.country,
        requiresFront: type.requiresFront,
        requiresBack: type.requiresBack,
        requiresSelfie: type.requiresSelfie,
        description: type.description,
        tenantId: tenantId
      }));

      const createdIdTypes = await prisma.idType.createMany({
        data: idTypeData
      });

      // Fetch the created ID types
      const idTypes = await prisma.idType.findMany({
        where: {
          tenantId: tenantId,
          code: {
            in: Object.values(ETHIOPIA_ID_TYPES).map(type => type.code)
          }
        },
        include: {
          tenant: true
        }
      });

      return idTypes.map(this.mapToInterface);
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to create default Ethiopia ID types', 500, ErrorCodes.VALIDATION_ERROR);
    }
  }

  private mapToInterface(idType: any): IIdType {
    return {
      id: idType.id,
      name: idType.name,
      code: idType.code,
      country: idType.country,
      requiresFront: idType.requiresFront,
      requiresBack: idType.requiresBack,
      requiresSelfie: idType.requiresSelfie,
      isActive: idType.isActive,
      description: idType.description,
      validationRules: idType.validationRules,
      tenantId: idType.tenantId,
      tenant: idType.tenant,
      verificationSessions: idType.verificationSessions,
      createdAt: idType.createdAt,
      updatedAt: idType.updatedAt
    };
  }
} 
import prisma from '../lib/prisma';
import { IIdType, CreateIdTypeRequest } from '../types';
import logger from '../utils/logger';

// Import the mapping constants (you'll need to copy the mapping to this service)
const ID_TYPE_MAPPING: Record<string, any> = {
  'ETH_PASSPORT': {
    nodejsCode: 'ETH_PASSPORT',
    pythonCode: 'passport',
    name: 'Ethiopian Passport',
    description: 'Official Ethiopian passport for international travel',
    requiresFront: true,
    requiresBack: false,
    requiresSelfie: true,
    category: 'Official Document'
  },
  'ETH_NATIONAL_ID': {
    nodejsCode: 'ETH_NATIONAL_ID',
    pythonCode: 'national_id',
    name: 'Ethiopian National ID',
    description: 'National identification card for Ethiopian citizens',
    requiresFront: true,
    requiresBack: true,
    requiresSelfie: true,
    category: 'Government ID'
  },
  'ETH_DRIVERS_LICENSE': {
    nodejsCode: 'ETH_DRIVERS_LICENSE',
    pythonCode: 'driver_license',
    name: 'Ethiopian Driver\'s License',
    description: 'Official driver\'s license issued by Ethiopian authorities',
    requiresFront: true,
    requiresBack: true,
    requiresSelfie: true,
    category: 'License'
  },
  'ETH_RESIDENCE_PERMIT': {
    nodejsCode: 'ETH_RESIDENCE_PERMIT',
    pythonCode: 'resident_id',
    name: 'Ethiopian Residence Permit',
    description: 'Residence permit for foreign nationals living in Ethiopia',
    requiresFront: true,
    requiresBack: true,
    requiresSelfie: true,
    category: 'Permit'
  },
  'ETH_STUDENT_ID': {
    nodejsCode: 'ETH_STUDENT_ID',
    pythonCode: 'national_id',
    name: 'Ethiopian Student ID',
    description: 'Student identification card from Ethiopian educational institutions',
    requiresFront: true,
    requiresBack: false,
    requiresSelfie: true,
    category: 'Educational'
  },
  'ETH_WORK_PERMIT': {
    nodejsCode: 'ETH_WORK_PERMIT',
    pythonCode: 'resident_id',
    name: 'Ethiopian Work Permit',
    description: 'Work permit for foreign nationals employed in Ethiopia',
    requiresFront: true,
    requiresBack: true,
    requiresSelfie: true,
    category: 'Permit'
  },
  'ETH_BIRTH_CERTIFICATE': {
    nodejsCode: 'ETH_BIRTH_CERTIFICATE',
    pythonCode: 'national_id',
    name: 'Ethiopian Birth Certificate',
    description: 'Official birth certificate issued by Ethiopian authorities',
    requiresFront: true,
    requiresBack: false,
    requiresSelfie: false,
    category: 'Civil Document'
  },
  'ETH_MARRIAGE_CERTIFICATE': {
    nodejsCode: 'ETH_MARRIAGE_CERTIFICATE',
    pythonCode: 'national_id',
    name: 'Ethiopian Marriage Certificate',
    description: 'Official marriage certificate issued by Ethiopian authorities',
    requiresFront: true,
    requiresBack: false,
    requiresSelfie: false,
    category: 'Civil Document'
  }
};

const PYTHON_TO_NODEJS_MAPPING: Record<string, string[]> = {
  'passport': ['ETH_PASSPORT'],
  'national_id': ['ETH_NATIONAL_ID', 'ETH_STUDENT_ID', 'ETH_BIRTH_CERTIFICATE', 'ETH_MARRIAGE_CERTIFICATE'],
  'driver_license': ['ETH_DRIVERS_LICENSE'],
  'resident_id': ['ETH_RESIDENCE_PERMIT', 'ETH_WORK_PERMIT']
};

export class IdTypeMappingService {
  /**
   * Convert Node.js service ID type code to Python service code
   */
  static nodejsToPythonCode(nodejsCode: string): string | null {
    const mapping = ID_TYPE_MAPPING[nodejsCode];
    return mapping ? mapping.pythonCode : null;
  }

  /**
   * Convert Python service ID type code to Node.js service codes
   */
  static pythonToNodejsCodes(pythonCode: string): string[] {
    return PYTHON_TO_NODEJS_MAPPING[pythonCode] || [];
  }

  /**
   * Get the best matching Node.js code for a Python code
   */
  static getBestNodejsCodeForPythonCode(pythonCode: string, preferredNodejsCode?: string): string | null {
    const nodejsCodes = this.pythonToNodejsCodes(pythonCode);
    
    if (nodejsCodes.length === 0) {
      return null;
    }
    
    if (nodejsCodes.length === 1) {
      return nodejsCodes[0];
    }
    
    if (preferredNodejsCode && nodejsCodes.includes(preferredNodejsCode)) {
      return preferredNodejsCode;
    }
    
    return nodejsCodes[0];
  }

  /**
   * Create default Ethiopian ID types for a tenant
   */
  static async createDefaultEthiopiaIdTypes(tenantId: string): Promise<IIdType[]> {
    const createdIdTypes: IIdType[] = [];
    
    try {
      for (const [code, mapping] of Object.entries(ID_TYPE_MAPPING)) {
        const idTypeData: CreateIdTypeRequest = {
          name: mapping.name,
          code: mapping.nodejsCode,
          country: 'Ethiopia',
          requiresFront: mapping.requiresFront,
          requiresBack: mapping.requiresBack,
          requiresSelfie: mapping.requiresSelfie,
          description: mapping.description
        };

        const createdIdType = await prisma.idType.create({
          data: {
            ...idTypeData,
            tenantId,
            isActive: true
          }
        });

        createdIdTypes.push(createdIdType as IIdType);
        logger.info(`Created default ID type: ${mapping.name} for tenant: ${tenantId}`);
      }

      logger.info(`Successfully created ${createdIdTypes.length} default Ethiopian ID types for tenant: ${tenantId}`);
      return createdIdTypes;
    } catch (error) {
      logger.error(`Error creating default Ethiopian ID types for tenant ${tenantId}:`, error);
      throw error;
    }
  }

  /**
   * Get ID type mapping information for a specific ID type
   */
  static getMappingInfo(nodejsCode: string) {
    return ID_TYPE_MAPPING[nodejsCode] || null;
  }

  /**
   * Get all available ID type mappings
   */
  static getAllMappings() {
    return Object.values(ID_TYPE_MAPPING);
  }

  /**
   * Validate if a Node.js code exists in the mapping
   */
  static isValidNodejsCode(nodejsCode: string): boolean {
    return nodejsCode in ID_TYPE_MAPPING;
  }

  /**
   * Validate if a Python code exists in the mapping
   */
  static isValidPythonCode(pythonCode: string): boolean {
    return pythonCode in PYTHON_TO_NODEJS_MAPPING;
  }

  /**
   * Get ID types by category
   */
  static getMappingsByCategory(category: string) {
    return Object.values(ID_TYPE_MAPPING).filter(mapping => mapping.category === category);
  }

  /**
   * Get all available categories
   */
  static getAllCategories(): string[] {
    const categories = new Set(Object.values(ID_TYPE_MAPPING).map(mapping => mapping.category));
    return Array.from(categories);
  }

  /**
   * Convert a Node.js ID type to Python service format
   */
  static convertToPythonFormat(nodejsIdType: IIdType) {
    const mapping = this.nodejsToPythonCode(nodejsIdType.code);
    if (!mapping) {
      return null;
    }

    return {
      document_type: mapping,
      requires_front: nodejsIdType.requiresFront,
      requires_back: nodejsIdType.requiresBack,
      requires_selfie: nodejsIdType.requiresSelfie,
      name: nodejsIdType.name,
      description: nodejsIdType.description
    };
  }

  /**
   * Convert Python service response to Node.js format
   */
  static convertFromPythonFormat(pythonCode: string, nodejsIdType: IIdType) {
    return {
      id: nodejsIdType.id,
      name: nodejsIdType.name,
      code: nodejsIdType.code,
      pythonCode: pythonCode,
      requiresFront: nodejsIdType.requiresFront,
      requiresBack: nodejsIdType.requiresBack,
      requiresSelfie: nodejsIdType.requiresSelfie,
      description: nodejsIdType.description
    };
  }
}

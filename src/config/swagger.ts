import swaggerJsdoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'AddisVerify API',
      version: '1.0.0',
      description: 'Unified API documentation for AddisVerify (Admin and Tenant endpoints)',
      contact: {
        name: 'AddisVerify Support',
        email: 'support@addisverify.com'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server'
      },
      {
        url: 'https://api.addisverify.com',
        description: 'Production server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token for authentication'
        }
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'string',
              description: 'Error message'
            },
            code: {
              type: 'string',
              description: 'Error code'
            },
            message: {
              type: 'string',
              description: 'Additional error details'
            }
          }
        },
        Pagination: {
          type: 'object',
          properties: {
            page: {
              type: 'number',
              description: 'Current page number'
            },
            limit: {
              type: 'number',
              description: 'Number of items per page'
            },
            total: {
              type: 'number',
              description: 'Total number of items'
            },
            pages: {
              type: 'number',
              description: 'Total number of pages'
            }
          }
        },
        Tenant: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid'
            },
            legal_name: {
              type: 'string'
            },
            company_email: {
              type: 'string',
              format: 'email'
            },
            status: {
              type: 'string',
              enum: ['PENDING', 'ACTIVE', 'SUSPENDED', 'INACTIVE']
            },
            country_of_registration: {
              type: 'string'
            },
            registration_number: {
              type: 'string'
            },
            phone_number: {
              type: 'string'
            },
            createdAt: {
              type: 'string',
              format: 'date-time'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time'
            },
            owner: {
              $ref: '#/components/schemas/User'
            },
            _count: {
              type: 'object',
              properties: {
                users: {
                  type: 'number'
                },
                apiKeys: {
                  type: 'number'
                },
                verificationSessions: {
                  type: 'number'
                }
              }
            }
          }
        },
        User: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid'
            },
            firstname: {
              type: 'string'
            },
            lastname: {
              type: 'string'
            },
            email: {
              type: 'string',
              format: 'email'
            },
            role: {
              type: 'string',
              enum: ['SUPER_ADMIN', 'TENANT_ADMIN', 'USER', 'API_KEY']
            },
            isActive: {
              type: 'boolean'
            },
            lastLoginAt: {
              type: 'string',
              format: 'date-time'
            },
            createdAt: {
              type: 'string',
              format: 'date-time'
            },
            updatedAt: {
              type: 'string',
              format: 'date-time'
            },
            tenant: {
              $ref: '#/components/schemas/Tenant'
            }
          }
        },
        ApiKey: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid'
            },
            name: {
              type: 'string'
            },
            isActive: {
              type: 'boolean'
            },
            lastUsedAt: {
              type: 'string',
              format: 'date-time'
            },
            createdAt: {
              type: 'string',
              format: 'date-time'
            }
          }
        },
        VerificationSession: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid'
            },
            sessionId: {
              type: 'string'
            },
            status: {
              type: 'string',
              enum: ['PENDING', 'COMPLETED', 'FAILED']
            },
            decision: {
              type: 'string',
              enum: ['APPROVED', 'REJECTED', 'PENDING']
            },
            createdAt: {
              type: 'string',
              format: 'date-time'
            },
            tenant: {
              $ref: '#/components/schemas/Tenant'
            }
          }
        },
        DashboardStats: {
          type: 'object',
          properties: {
            totalTenants: {
              type: 'number'
            },
            activeTenants: {
              type: 'number'
            },
            pendingTenants: {
              type: 'number'
            },
            suspendedTenants: {
              type: 'number'
            },
            totalUsers: {
              type: 'number'
            },
            totalVerificationSessions: {
              type: 'number'
            }
          }
        },
        SystemAnalytics: {
          type: 'object',
          properties: {
            totalVerifications: {
              type: 'number'
            },
            successfulVerifications: {
              type: 'number'
            },
            failedVerifications: {
              type: 'number'
            },
            pendingVerifications: {
              type: 'number'
            },
            totalApiKeys: {
              type: 'number'
            },
            activeApiKeys: {
              type: 'number'
            },
            monthlyStats: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  month: {
                    type: 'string',
                    format: 'date'
                  },
                  total_verifications: {
                    type: 'number'
                  },
                  successful: {
                    type: 'number'
                  },
                  failed: {
                    type: 'number'
                  }
                }
              }
            }
          }
        },
        TenantStatusUpdate: {
          type: 'object',
          required: ['status'],
          properties: {
            status: {
              type: 'string',
              enum: ['PENDING', 'ACTIVE', 'SUSPENDED', 'INACTIVE'],
              description: 'New tenant status'
            }
          }
        },
        UserStatusUpdate: {
          type: 'object',
          required: ['isActive'],
          properties: {
            isActive: {
              type: 'boolean',
              description: 'User active status'
            }
          }
        }
      }
    },
    tags: [
      { name: 'Authentication', description: 'Auth endpoints' },
      { name: 'Tenants', description: 'Tenant management operations' },
      { name: 'Users', description: 'User management operations' },
      { name: 'KYC', description: 'KYC verification operations' },
      { name: 'Verifications', description: 'Verification endpoints' },
      { name: 'API Keys', description: 'API key management' },
      { name: 'Webhooks', description: 'Webhook management' },
      { name: 'Admin', description: 'Admin management endpoints' },
      { name: 'Analytics', description: 'System analytics and reporting' }
    ]
  },
  apis: [
    './src/modules/admin/controllers/*.ts',
    './src/modules/auth/controllers/*.ts',
    './src/modules/tenants/controllers/*.ts',
    './src/modules/users/controllers/*.ts',
    // Include route files to capture JSDoc on routes as well
    './src/routes/*.ts',
    './src/modules/**/routes/*.ts'
  ]
};

export const specs = swaggerJsdoc(options); 
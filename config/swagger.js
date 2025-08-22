const swaggerJsdoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "ad-dis-kyc Auth API",
      version: "1.0.0",
      description:
        "Authentication endpoints for sign-up, sign-in, and password reset",
    },
    paths: {
      "/tenant/api-keys": {
        post: {
          summary: "Create API key for a tenant",
          tags: ["Tenant"],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/TenantApiKeyInput" }
              }
            }
          },
          parameters: [
            {
              name: "X-Stack-Access-Token",
              in: "header",
              required: true,
              schema: { type: "string", default: "<accessToken>" },
              description: "Stack Auth access token for user context"
            }
          ],
          responses: {
            201: {
              description: "API key created",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/TenantApiKey" }
                }
              }
            },
            400: { description: "Error" }
          }
        }
      },
      "/client/tenant": {
        post: {
          summary: "Create a new tenant",
          tags: ["Client"],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/TenantInput" }
              }
            }
          },
          parameters: [
            {
              name: "X-Stack-Access-Token",
              in: "header",
              required: true,
              schema: { type: "string", default: "<accessToken>" },
              description: "Stack Auth access token for user context"
            }
          ],
          responses: {
            201: { description: "Tenant created" },
            400: { description: "Error" }
          }
        },
        get: {
          summary: "List tenants",
          tags: ["Client"],
          parameters: [
            {
              name: "X-Stack-Access-Token",
              in: "header",
              required: true,
              schema: { type: "string", default: "<accessToken>" },
              description: "Stack Auth access token for user context"
            }
          ],
          responses: {
            200: {
              description: "List of tenants",
              content: {
                "application/json": {
                  schema: {
                    type: "array",
                    items: { $ref: "#/components/schemas/Tenant" }
                  }
                }
              }
            }
          }
        }
      },
      "/client/tenant/{id}": {
        get: {
          summary: "Get tenant by ID",
          tags: ["Client"],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string" }
            },
            {
              name: "X-Stack-Access-Token",
              in: "header",
              required: true,
              schema: { type: "string", default: "<accessToken>" },
              description: "Stack Auth access token for user context"
            }
          ],
          responses: {
            200: { description: "Tenant details" },
            404: { description: "Tenant not found" }
          }
        },
        put: {
          summary: "Update tenant",
          tags: ["Client"],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string" }
            },
            {
              name: "X-Stack-Access-Token",
              in: "header",
              required: true,
              schema: { type: "string", default: "<accessToken>" },
              description: "Stack Auth access token for user context"
            }
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/TenantInput" }
              }
            }
          },
          responses: {
            200: { description: "Tenant updated" },
            400: { description: "Error" }
          }
        },
        delete: {
          summary: "Delete tenant",
          tags: ["Client"],
          parameters: [
            {
              name: "id",
              in: "path",
              required: true,
              schema: { type: "string" }
            },
            {
              name: "X-Stack-Access-Token",
              in: "header",
              required: true,
              schema: { type: "string", default: "<accessToken>" },
              description: "Stack Auth access token for user context"
            }
          ],
          responses: {
            204: { description: "Tenant deleted" },
            400: { description: "Error" }
          }
        }
      },
      "/auth/sign-up": {
        post: {
          summary: "Sign up with email and password",
          tags: ["Auth"],
          parameters: [
            {
              name: "Authorization",
              in: "header",
              required: true,
              schema: { type: "string", default: "Bearer <token>" },
              description: "JWT or Stack Auth token"
            }
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    email: { type: "string" },
                    password: { type: "string" },
                  },
                  required: ["email", "password"],
                },
              },
            },
          },
          responses: {
            201: { description: "User signed up" },
            400: { description: "Error" },
          },
          description: "The verification_callback_url is set automatically from the environment variable VERIFICATION_CALLBACK_URL and should not be included in the request body.",
        },
      },
      "/auth/sign-in": {
        post: {
          summary: "Sign in with email and password",
          tags: ["Auth"],
          parameters: [
            {
              name: "Authorization",
              in: "header",
              required: true,
              schema: { type: "string", default: "Bearer <token>" },
              description: "JWT or Stack Auth token"
            }
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    email: { type: "string" },
                    password: { type: "string" },
                  },
                  required: ["email", "password"],
                },
              },
            },
          },
          responses: {
            200: { description: "User signed in" },
            401: { description: "Invalid credentials" },
          },
        },
      },
      "/auth/reset-password": {
        post: {
          summary: "Send password reset code",
          tags: ["Auth"],
          parameters: [
            {
              name: "Authorization",
              in: "header",
              required: true,
              schema: { type: "string", default: "Bearer <token>" },
              description: "JWT or Stack Auth token"
            }
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    email: { type: "string" },
                  },
                  required: ["email"],
                },
              },
            },
          },
          responses: {
            200: { description: "Reset code sent" },
            400: { description: "Error" },
          },
          description: "The callback_url is set automatically from the environment variable VERIFICATION_CALLBACK_URL and should not be included in the request body.",
        },
      },
      "/auth/user": {
        get: {
          summary: "Get all users",
          tags: ["Auth"],
          parameters: [
            {
              name: "Authorization",
              in: "header",
              required: true,
              schema: { type: "string", default: "Bearer <token>" },
              description: "JWT or Stack Auth token"
            }
          ],
          responses: {
            200: {
              description: "List of users",
              content: {
                "application/json": {
                  schema: {
                    type: "array",
                    items: { $ref: "#/components/schemas/User" },
                  },
                },
              },
            },
          },
        },
        post: {
          summary: "Create a new user (Stack Auth sign-up and DB save)",
          tags: ["Auth"],
          parameters: [
            {
              name: "Authorization",
              in: "header",
              required: true,
              schema: { type: "string", default: "Bearer <token>" },
              description: "JWT or Stack Auth token"
            }
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  $ref: "#/components/schemas/UserInput",
                },
              },
            },
          },
          responses: {
            201: {
              description: "User created",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      dbUser: { $ref: "#/components/schemas/User" },
                      stackToken: { type: "string" },
                    },
                  },
                },
              },
            },
            400: { description: "Error" },
          },
        },
      },
    },
    components: {
      schemas: {
        TenantApiKeyInput: {
          type: "object",
          properties: {
            tenantId: { type: "string" },
            name: { type: "string" }
          },
          required: ["tenantId", "name"]
        },
        TenantApiKey: {
          type: "object",
          properties: {
            id: { type: "string" },
            team_id: { type: "string" },
            name: { type: "string" },
            key: { type: "string" },
            created_at: { type: "string", format: "date-time" }
          }
        },
        Tenant: {
          type: "object",
          properties: {
            id: { type: "string" },
            legal_name: { type: "string" },
            company_email: { type: "string" },
            country_of_registration: { type: "string" },
            registration_date: { type: "string", format: "date" },
            registration_number: { type: "string" },
            phone_number: { type: "string" },
            doing_business_as: { type: "string" },
            status: { type: "string" },
            registered_address: { type: "object" },
            onboarding_complete: { type: "boolean" },
            created_at: { type: "string", format: "date-time" },
            userId: { type: "string" },
            userprofileId: { type: "string" }
          }
        },
        TenantInput: {
          type: "object",
          properties: {
            legal_name: { type: "string" },
            company_email: { type: "string" },
            country_of_registration: { type: "string" },
            registration_date: { type: "string", format: "date" },
            registration_number: { type: "string" },
            phone_number: { type: "string" },
            doing_business_as: { type: "string" },
            status: { type: "string" },
            registered_address: { type: "object" },
            onboarding_complete: { type: "boolean" }
          },
          required: [
            "legal_name",
            "company_email",
            "country_of_registration",
            "registration_date",
            "registration_number",
            "phone_number",
            "registered_address"
          ]
        },
        User: {
          type: "object",
          properties: {
            id: { type: "string" },
            userprofileId: { type: "string" },
            firstname: { type: "string" },
            lastname: { type: "string" },
            username: { type: "string" },
            email: { type: "string" },
            role: { type: "string" },
          },
        },
        UserInput: {
          type: "object",
          properties: {
            email: { type: "string" },
            password: { type: "string" },
            username: { type: "string" },
            firstname: { type: "string" },
            lastname: { type: "string" },
          },
          required: [
            "email",
            "password",
            "username",
            "firstname",
            "lastname"
          ],
        },
      },
    },
  },
  apis: [],
};

const specs = swaggerJsdoc(options);

module.exports = { swaggerUi, specs };

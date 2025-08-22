# AD-DIS-KYC - Authentication and KYC Service

A modern, TypeScript-based authentication and KYC (Know Your Customer) service with tenant-based user management, built with Express.js, Prisma ORM, and Stack Auth integration.

## 🚀 Features

- **Multi-tenant Architecture**: Complete tenant isolation and management
- **TypeScript**: Full type safety and better developer experience
- **Prisma ORM**: Type-safe database operations with PostgreSQL
- **Stack Auth Integration**: Seamless authentication with Stack Auth
- **User Management**: Comprehensive user CRUD operations with tenant context
- **API Key Management**: Secure API key generation and management
- **Role-based Access Control**: Fine-grained permissions system
- **Swagger Documentation**: Auto-generated API documentation
- **Docker Support**: Containerized deployment ready

## 🛠 Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: Stack Auth + JWT
- **Documentation**: Swagger/OpenAPI
- **Validation**: Zod
- **Testing**: Jest (planned)

## 📋 Prerequisites

- Node.js 18+ 
- PostgreSQL 12+
- npm or yarn

## 🚀 Quick Start

### 1. Clone and Install Dependencies

```bash
git clone <repository-url>
cd ad-dis-kyc
npm install
```

### 2. Environment Setup

Create a `.env` file in the root directory:

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/ad_dis_kyc"

# Stack Auth Configuration
STACK_PROJECT_ID="your-stack-project-id"
STACK_SECRET_SERVER_KEY="your-stack-secret-key"
STACK_PUBLISHABLE_CLIENT_KEY="your-stack-publishable-key"

# Application
PORT=3000
NODE_ENV=development
VERIFICATION_CALLBACK_URL="https://your-domain.com/verify"

# JWT
JWT_SECRET="your-jwt-secret-key"
```

### 3. Database Setup

```bash
# Generate Prisma client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate

# Seed the database with sample data
npm run prisma:seed
```

### 4. Start Development Server

```bash
npm run dev
```

The server will start on `http://localhost:3000`

## 📚 API Documentation

Once the server is running, you can access the Swagger documentation at:
- **API Docs**: `http://localhost:3000/api-docs`
- **Health Check**: `http://localhost:3000/health`

## 🏗 Project Structure

```
ad-dis-kyc/
├── prisma/                 # Database schema and migrations
│   ├── schema.prisma      # Prisma schema
│   └── seed.ts           # Database seeding
├── src/
│   ├── config/           # Configuration files
│   │   └── swagger.ts    # Swagger configuration
│   ├── lib/              # Shared libraries
│   │   └── prisma.ts     # Prisma client
│   ├── middleware/       # Express middleware
│   │   └── tenantAuthMiddleware.ts
│   ├── modules/          # Feature modules
│   │   ├── users/        # User management
│   │   │   └── controllers/
│   │   ├── tenants/      # Tenant management
│   │   └── auth/         # Authentication
│   ├── routes/           # Route definitions
│   │   ├── index.ts      # Main routes
│   │   ├── users.ts      # User routes
│   │   ├── tenants.ts    # Tenant routes
│   │   └── auth.ts       # Auth routes
│   ├── services/         # Business logic services
│   │   ├── index.ts      # Service exports
│   │   ├── userService.ts
│   │   ├── tenantService.ts
│   │   └── apiKeyService.ts
│   ├── types/            # TypeScript type definitions
│   │   └── index.ts
│   ├── utils/            # Utility functions
│   │   └── AppError.ts
│   └── index.ts          # Application entry point
├── dist/                 # Compiled TypeScript output
├── package.json          # Dependencies and scripts
├── tsconfig.json         # TypeScript configuration
├── .eslintrc.js          # ESLint configuration
├── .gitignore           # Git ignore rules
├── docker-compose.yml    # Development environment
├── Dockerfile           # Production build
├── setup.sh             # Automated setup script
└── README.md            # Project documentation
```

## 🔐 Authentication Flow

1. **User Registration**: Users sign up through Stack Auth
2. **Tenant Creation**: Tenants are created with associated users
3. **User Management**: Users are managed within tenant context
4. **API Access**: Secure API access with tenant-scoped keys

## 👥 User Roles

- **SUPER_ADMIN**: Full system access
- **TENANT_ADMIN**: Tenant-specific administration
- **USER**: Regular tenant user
- **API_KEY**: API-only access

## 🏢 Tenant Management

### Creating a Tenant

```typescript
POST /client/tenant
{
  "legal_name": "Acme Corp",
  "company_email": "info@acme.com",
  "country_of_registration": "United States",
  "registration_date": "2023-01-01",
  "registration_number": "REG123456",
  "phone_number": "+1-555-0123",
  "registered_address": {
    "street": "123 Business St",
    "city": "New York",
    "state": "NY",
    "country": "United States",
    "postal_code": "10001"
  }
}
```

### Managing Users

```typescript
// Get all users for a tenant
GET /auth/user?tenantId=tenant-id

// Create a new user
POST /auth/user
{
  "firstname": "John",
  "lastname": "Doe",
  "username": "johndoe",
  "password": "securepassword",
  "email": "john@acme.com",
  "role": "USER"
}
```

## 🔑 API Key Management

```typescript
// Create API key for tenant
POST /tenant/api-keys
{
  "name": "Production API Key",
  "permissions": ["read:users", "write:users"]
}
```

## 🧪 Development

### Available Scripts

```bash
# Development
npm run dev              # Start development server
npm run build            # Build for production
npm run start            # Start production server

# Database
npm run prisma:generate  # Generate Prisma client
npm run prisma:migrate   # Run migrations
npm run prisma:studio    # Open Prisma Studio
npm run prisma:seed      # Seed database

# Type checking
npm run type-check       # TypeScript type checking
npm run lint             # ESLint checking
npm run lint:fix         # Fix ESLint issues
```

### Database Operations

```bash
# Create a new migration
npx prisma migrate dev --name add_new_feature

# Reset database
npx prisma migrate reset

# View database in Prisma Studio
npx prisma studio
```

## 🐳 Docker Deployment

```bash
# Build Docker image
docker build -t ad-dis-kyc .

# Run with Docker Compose
docker-compose up -d
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `STACK_PROJECT_ID` | Stack Auth project ID | Yes |
| `STACK_SECRET_SERVER_KEY` | Stack Auth secret key | Yes |
| `STACK_PUBLISHABLE_CLIENT_KEY` | Stack Auth publishable key | Yes |
| `PORT` | Server port | No (default: 3000) |
| `NODE_ENV` | Environment mode | No (default: development) |
| `JWT_SECRET` | JWT signing secret | Yes |

## 📊 Database Schema

### Users Table
- `id`: Unique identifier
- `userprofileId`: Stack Auth user ID
- `firstname`, `lastname`: User names
- `username`, `email`: Unique credentials
- `role`: User role (enum)
- `tenantId`: Associated tenant
- `isActive`: Account status
- `emailVerified`: Email verification status

### Tenants Table
- `id`: Unique identifier
- `legal_name`: Company legal name
- `company_email`: Business email
- `registration_date`: Company registration date
- `status`: Tenant status (enum)
- `onboarding_complete`: Onboarding status
- `settings`: Tenant-specific settings (JSON)
- `subscription`: Subscription information (JSON)

### API Keys Table
- `id`: Unique identifier
- `team_id`: Associated team ID
- `name`: API key name
- `key`: Unique API key
- `permissions`: Array of permissions
- `tenantId`: Associated tenant
- `isActive`: Key status

## 🔒 Security Features

- **Tenant Isolation**: Complete data separation between tenants
- **Role-based Access**: Fine-grained permission system
- **API Key Security**: Secure key generation and validation
- **Stack Auth Integration**: Industry-standard authentication
- **Input Validation**: Comprehensive request validation
- **Error Handling**: Secure error responses

## 🚀 Production Deployment

1. **Environment Setup**: Configure production environment variables
2. **Database Migration**: Run migrations on production database
3. **Build Application**: `npm run build`
4. **Start Server**: `npm start`
5. **Health Monitoring**: Monitor `/health` endpoint

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests (if applicable)
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Support

For support and questions:
- Check the API documentation at `/api-docs`
- Review the health endpoint at `/health`
- Contact the development team

---

**Built with ❤️ using TypeScript, Prisma, and Stack Auth**

## Complete Tenant Creation Payload

**Endpoint:** `POST /client/tenant`

**Required Fields:**
```json
{
  "legal_name": "Acme Corporation",
  "company_email": "contact@acmecorp.com",
  "country_of_registration": "United States",
  "registration_date": "2023-01-15",
  "registration_number": "123456789",
  "phone_number": "+1-555-123-4567",
  "registered_address": {
    "street": "123 Business Street",
    "city": "New York",
    "state": "NY",
    "country": "United States",
    "postal_code": "10001"
  }
}
```

**With Optional Fields:**
```json
<code_block_to_apply_changes_from>
```

## Example cURL Command

```bash
curl -X POST http://localhost:3000/client/tenant \
  -H "Content-Type: application/json" \
  -H "X-Stack-Access-Token: your-access-token-here" \
  -d '{
    "legal_name": "Acme Corporation",
    "company_email": "contact@acmecorp.com",
    "country_of_registration": "United States",
    "registration_date": "2023-01-15",
    "registration_number": "123456789",
    "phone_number": "+1-555-123-4567",
    "doing_business_as": "Acme Corp",
    "registered_address": {
      "street": "123 Business Street",
      "city": "New York",
      "state": "NY",
      "country": "United States",
      "postal_code": "10001"
    }
  }'
```

## Important Notes:

1. **`registration_date`** - Must be in `YYYY-MM-DD` format
2. **`X-Stack-Access-Token`** - Required header for authentication
3. **`registered_address`** - All address fields are required
4. **Phone number** - Should be in international format
5. **Email** - Must be a valid email format

The error you encountered was because `registration_date` was missing from your payload. Make sure to include all the required fields listed above.

## ✅ Updated Sign-Up Role Assignment

### **Role Assignment Logic:**

1. **First User** → `TENANT_ADMIN` role
2. **Subsequent Users** → `USER` role

### **How It Works:**

```typescript
// Check if this is the first user in the system
const existingUsers = await userService.getUsers('', { page: 1, limit: 1 });
const isFirstUser = existingUsers.data.length === 0;

// Assign role based on whether it's the first user
role: isFirstUser ? 'TENANT_ADMIN' : 'USER'
```

### **Enhanced Response:**

```json
<code_block_to_apply_changes_from>
```

### **Benefits:**

1. **✅ Automatic Role Assignment**: No manual intervention needed
2. **✅ First User Privileges**: First user gets admin capabilities
3. **✅ Clear Indication**: Response shows if this was the first user
4. **✅ Scalable**: Works for any number of subsequent users

### **User Roles Hierarchy:**

- **`TENANT_ADMIN`**: Can manage tenants, users, and system settings
- **`USER`**: Regular user with basic permissions
- **`SUPER_ADMIN`**: System-wide admin (can be assigned manually)
- **`API_KEY`**: API-only access

Now the first user who signs up will automatically become a tenant admin and can manage the system! 🎉

# ID Type Management API

This document describes the CRUD operations available for ID Type management, scoped by tenant.

## Base URL
All endpoints are prefixed with `/api/id-types`

## Authentication
All endpoints require authentication with a valid access token in the `X-Stack-Access-Token` header.

## Authorization
- **Tenant Admin** or **Super Admin** roles are required for Create, Update, Delete, and Activation/Deactivation operations
- **All authenticated users** can view ID types within their tenant

## Endpoints

### 1. Create ID Type
**POST** `/api/id-types`

Creates a new ID type for the authenticated user's tenant.

**Request Body:**
```json
{
  "name": "Ethiopian National ID",
  "code": "ETH_NATIONAL_ID",
  "country": "Ethiopia",
  "requiresFront": true,
  "requiresBack": true,
  "requiresSelfie": true,
  "description": "Ethiopian national identification card",
  "validationRules": {
    "format": "numeric",
    "length": 10
  }
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "cm4abcd123",
    "name": "Ethiopian National ID",
    "code": "ETH_NATIONAL_ID",
    "country": "Ethiopia",
    "requiresFront": true,
    "requiresBack": true,
    "requiresSelfie": true,
    "isActive": true,
    "description": "Ethiopian national identification card",
    "validationRules": {
      "format": "numeric",
      "length": 10
    },
    "tenantId": "cm4xyz789",
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  },
  "message": "ID type created successfully"
}
```

### 2. Get All ID Types
**GET** `/api/id-types`

Retrieves all ID types for the authenticated user's tenant with pagination and filtering.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10, max: 100)
- `country` (optional): Filter by country
- `isActive` (optional): Filter by active status (true/false)
- `search` (optional): Search in name, code, and description
- `sortBy` (optional): Sort field (default: createdAt)
- `sortOrder` (optional): Sort order - asc/desc (default: desc)

**Example:** `/api/id-types?page=1&limit=20&country=Ethiopia&isActive=true&search=passport`

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "cm4abcd123",
      "name": "Ethiopian National ID",
      "code": "ETH_NATIONAL_ID",
      "country": "Ethiopia",
      "requiresFront": true,
      "requiresBack": true,
      "requiresSelfie": true,
      "isActive": true,
      "description": "Ethiopian national identification card",
      "validationRules": {
        "format": "numeric",
        "length": 10
      },
      "tenantId": "cm4xyz789",
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 5,
    "totalPages": 1
  },
  "message": "ID types retrieved successfully"
}
```

### 3. Get ID Type by ID
**GET** `/api/id-types/{idTypeId}`

Retrieves a specific ID type by its ID.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "cm4abcd123",
    "name": "Ethiopian National ID",
    "code": "ETH_NATIONAL_ID",
    "country": "Ethiopia",
    "requiresFront": true,
    "requiresBack": true,
    "requiresSelfie": true,
    "isActive": true,
    "description": "Ethiopian national identification card",
    "validationRules": {
      "format": "numeric",
      "length": 10
    },
    "tenantId": "cm4xyz789",
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  },
  "message": "ID type retrieved successfully"
}
```

### 4. Update ID Type
**PUT** `/api/id-types/{idTypeId}`

Updates an existing ID type. Only provided fields will be updated.

**Request Body:**
```json
{
  "name": "Updated Ethiopian National ID",
  "description": "Updated description",
  "isActive": true,
  "validationRules": {
    "format": "alphanumeric",
    "length": 12
  }
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "cm4abcd123",
    "name": "Updated Ethiopian National ID",
    "code": "ETH_NATIONAL_ID",
    "country": "Ethiopia",
    "requiresFront": true,
    "requiresBack": true,
    "requiresSelfie": true,
    "isActive": true,
    "description": "Updated description",
    "validationRules": {
      "format": "alphanumeric",
      "length": 12
    },
    "tenantId": "cm4xyz789",
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T11:45:00Z"
  },
  "message": "ID type updated successfully"
}
```

### 5. Delete ID Type
**DELETE** `/api/id-types/{idTypeId}`

Deletes an ID type. Cannot delete if the ID type is being used in verification sessions.

**Response (200):**
```json
{
  "success": true,
  "message": "ID type deleted successfully"
}
```

**Error Response (400) - In Use:**
```json
{
  "success": false,
  "error": "Cannot delete ID type that is being used in verification sessions",
  "code": "VALIDATION_ERROR"
}
```

## Activation/Deactivation Endpoints

### 6. Toggle ID Type Status
**PATCH** `/api/id-types/{idTypeId}/toggle`

Toggles the active status of an ID type (active ↔ inactive).

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "cm4abcd123",
    "name": "Ethiopian National ID",
    "code": "ETH_NATIONAL_ID",
    "country": "Ethiopia",
    "requiresFront": true,
    "requiresBack": true,
    "requiresSelfie": true,
    "isActive": false,
    "description": "Ethiopian national identification card",
    "validationRules": {
      "format": "numeric",
      "length": 10
    },
    "tenantId": "cm4xyz789",
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T12:00:00Z"
  },
  "message": "ID type deactivated successfully"
}
```

### 7. Activate ID Type
**PATCH** `/api/id-types/{idTypeId}/activate`

Explicitly activates an ID type.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "cm4abcd123",
    "isActive": true,
    // ... other fields
  },
  "message": "ID type activated successfully"
}
```

### 8. Deactivate ID Type
**PATCH** `/api/id-types/{idTypeId}/deactivate`

Explicitly deactivates an ID type.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "cm4abcd123",
    "isActive": false,
    // ... other fields
  },
  "message": "ID type deactivated successfully"
}
```

## Error Responses

### Common Error Codes:
- `MISSING_ACCESS_TOKEN` (401): No access token provided
- `INVALID_ACCESS_TOKEN` (401): Invalid or expired access token
- `FORBIDDEN` (403): Insufficient permissions (not tenant admin)
- `INVALID_TENANT_CONTEXT` (403): No tenant associated with user
- `VALIDATION_ERROR` (400): Request validation failed
- `DUPLICATE_ENTRY` (400): ID type code already exists
- `TENANT_NOT_FOUND` (404): Tenant not found
- `VALIDATION_ERROR` (404): ID type not found

### Error Response Format:
```json
{
  "success": false,
  "error": "Error message description",
  "code": "ERROR_CODE"
}
```

## Notes

1. **Tenant Isolation**: All operations are automatically scoped to the authenticated user's tenant. Users cannot access or modify ID types from other tenants.

2. **Code Uniqueness**: ID type codes must be unique within a tenant but can be duplicated across different tenants.

3. **Soft Dependencies**: The system checks for dependencies before allowing deletion. ID types that are referenced in verification sessions cannot be deleted.

4. **Audit Trail**: All create, update, and delete operations are logged with timestamps for audit purposes.

5. **Validation Rules**: The `validationRules` field accepts flexible JSON objects to define custom validation logic for different ID types.

6. **Pagination**: Use the pagination parameters to efficiently handle large datasets. The maximum limit is 100 items per page.

7. **Search**: The search functionality performs case-insensitive partial matching across name, code, and description fields.
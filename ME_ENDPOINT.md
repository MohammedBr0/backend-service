# /me Endpoint Documentation

## Overview
The `/me` endpoint allows authenticated users to retrieve their profile information including team membership details.

## Available Endpoints

### 1. GET /auth/me
Get current user profile with team information.

### 2. GET /auth/user/me
Alternative endpoint for getting current user profile (same functionality).

## Authentication
Both endpoints require authentication using one of the following methods:

1. **Authorization Header (Recommended)**
   ```
   Authorization: Bearer <your-access-token>
   ```

2. **X-Stack-Access-Token Header**
   ```
   X-Stack-Access-Token: <your-access-token>
   ```

## Request Example
```bash
curl -X GET http://localhost:3000/auth/me \
  -H "Authorization: Bearer your-access-token-here"
```

## Response Format

### Success Response (200)
```json
{
  "success": true,
  "message": "User profile retrieved successfully",
  "data": {
    "id": "user-profile-id",
    "display_name": "John Doe",
    "primary_email": "john@example.com",
    "primary_email_verified": true,
    "profile_image_url": "https://example.com/avatar.jpg",
    "signed_up_at_millis": 1640995200000,
    "last_active_at_millis": 1640995200000,
    "has_password": true,
    "auth_with_email": true,
    "team": {
      "id": "team-id",
      "display_name": "Team Name",
      "created_at": "2024-01-01T00:00:00Z",
      "updated_at": "2024-01-01T00:00:00Z"
    },
    "localUser": {
      "id": "local-user-id",
      "role": "USER",
      "tenantId": "tenant-id",
      "isActive": true,
      "lastLoginAt": "2024-01-01T00:00:00Z",
      "tenant": {
        "id": "tenant-id",
        "legal_name": "Company Name",
        "company_email": "company@example.com",
        "status": "ACTIVE"
      }
    }
  }
}
```

### Error Responses

#### Missing Access Token (401)
```json
{
  "error": "Access token required in Authorization header (Bearer token) or X-Stack-Access-Token header",
  "code": "MISSING_ACCESS_TOKEN"
}
```

#### Invalid Access Token (401)
```json
{
  "error": "Invalid access token",
  "code": "INVALID_ACCESS_TOKEN"
}
```

#### Rate Limit Exceeded (429)
```json
{
  "error": "Too many requests. Please try again later.",
  "code": "RATE_LIMIT_EXCEEDED"
}
```

#### Internal Server Error (500)
```json
{
  "error": "Failed to get user profile",
  "code": "INTERNAL_SERVER_ERROR",
  "message": "Something went wrong"
}
```

## Features

### Team Information
The endpoint includes team membership information from Stack Auth:
- Team ID
- Team display name
- Team creation and update timestamps

### Local User Data
The response also includes local database user information:
- User role
- Tenant association
- Account status
- Last login time
- Tenant details

### Error Handling
- Graceful handling of missing team membership
- Comprehensive error messages
- Proper HTTP status codes

## Implementation Details

### Stack Auth Integration
- Fetches user profile from Stack Auth `/users/me` endpoint
- Retrieves team membership from Stack Auth `/users/me/teams` endpoint
- Handles authentication using Stack Auth headers

### Local Database Integration
- Looks up user in local database using `userprofileId`
- Includes tenant information if available
- Gracefully handles users not found in local database

### Security
- Validates access tokens
- Supports multiple authentication header formats
- Proper error handling for unauthorized requests

## Usage Examples

### JavaScript/Node.js
```javascript
const response = await fetch('http://localhost:3000/auth/me', {
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${accessToken}`
  }
});

const userProfile = await response.json();
console.log('User team ID:', userProfile.data.team?.id);
```

### Python
```python
import requests

response = requests.get(
    'http://localhost:3000/auth/me',
    headers={'Authorization': f'Bearer {access_token}'}
)

user_profile = response.json()
print(f"User team ID: {user_profile['data']['team']['id']}")
```

### cURL
```bash
# Using Authorization header
curl -X GET http://localhost:3000/auth/me \
  -H "Authorization: Bearer your-token-here"

# Using X-Stack-Access-Token header
curl -X GET http://localhost:3000/auth/me \
  -H "X-Stack-Access-Token: your-token-here"
``` 
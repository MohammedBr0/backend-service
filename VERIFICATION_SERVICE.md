# Verification Service

This document describes the verification service that mimics the behavior of identity verification platforms like Didit, providing a comprehensive verification system with session management and webhook events.

## Overview

The verification service provides a complete identity verification system that simulates the behavior of external verification platforms. It offers:

- **Session Management**: Complete verification session lifecycle tracking
- **Mock Verification**: Simulates various verification types and results
- **Real-time Webhooks**: Comprehensive webhook events for every verification step
- **PDF Reports**: Automatic PDF report generation
- **Session Sharing**: Share verification sessions with external parties

## Architecture

### Service Components

1. **VerificationService**: Core service handling verification session management
2. **WebhookEventService**: Event-driven system for triggering webhooks
3. **VerificationController**: API endpoints for verification operations
4. **Database Integration**: Session tracking and result storage

### Integration Flow

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Your App      │    │  Verification   │    │   Mock          │
│                 │    │    Service      │    │  Verification   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         │ 1. Create Session     │                       │
         │──────────────────────▶│                       │
         │                       │ 2. Generate Mock      │
         │                       │    Session Data       │
         │                       │──────────────────────▶│
         │                       │                       │
         │                       │ 3. Session URL        │
         │                       │◀──────────────────────│
         │ 4. Session Data       │                       │
         │◀──────────────────────│                       │
         │                       │                       │
         │ 5. Redirect User      │                       │
         │──────────────────────▶│                       │
         │                       │                       │
         │                       │ 6. Webhook Events     │
         │                       │◀──────────────────────│
         │ 7. Process Results    │                       │
         │◀──────────────────────│                       │
```

## API Endpoints

### Verification Sessions

#### Create Verification Session
```http
POST /tenants/verification/sessions
Authorization: Bearer <token>
Content-Type: application/json

{
  "workflow_id": "11111111-2222-3333-4444-555555555555",
  "callback": "https://example.com/verification/callback",
  "vendor_data": "user-123",
  "metadata": {
    "user_type": "premium",
    "account_id": "ABC123"
  },
  "contact_details": {
    "email": "user@example.com",
    "email_lang": "en",
    "phone": "+14155552671"
  }
}
```

**Response:**
```json
{
  "session_id": "session_1703123456789_abc123def",
  "session_number": 1,
  "session_token": "abcdef1234567890abcdef1234567890",
  "vendor_data": "user-123",
  "metadata": {
    "user_type": "premium",
    "account_id": "ABC123"
  },
  "status": "created",
  "workflow_id": "11111111-2222-3333-4444-555555555555",
  "callback": "https://example.com/verification/callback",
  "url": "https://verification.example.com/session/session_1703123456789_abc123def?token=abcdef1234567890abcdef1234567890"
}
```

#### Get Verification Session
```http
GET /tenants/verification/sessions/{sessionId}
Authorization: Bearer <token>
```

#### Get Verification Decision
```http
GET /tenants/verification/sessions/{sessionId}/decision
Authorization: Bearer <token>
```

**Response:**
```json
{
  "session_id": "session_1703123456789_abc123def",
  "session_number": 1,
  "status": "completed",
  "decision": "approved",
  "verification_results": {
    "id_verification": {
      "status": "verified",
      "document_type": "passport",
      "document_number": "ABC123456",
      "expiry_date": "2030-12-31"
    },
    "face_match": {
      "status": "matched",
      "confidence_score": 0.95
    },
    "liveness": {
      "status": "passed",
      "score": 0.98
    }
  },
  "workflow_id": "mock-workflow-id"
}
```

#### Update Session Status
```http
PATCH /tenants/verification/sessions/{sessionId}/status
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "started"
}
```

#### Generate PDF Report
```http
GET /tenants/verification/sessions/{sessionId}/pdf
Authorization: Bearer <token>
```

#### Share Verification Session
```http
POST /tenants/verification/sessions/{sessionId}/share
Authorization: Bearer <token>
Content-Type: application/json

{
  "expires_in": 86400
}
```

#### Import Shared Session
```http
POST /tenants/verification/sessions/import
Authorization: Bearer <token>
Content-Type: application/json

{
  "session_id": "shared_session_id",
  "token": "share_token"
}
```

#### Handle Verification Webhook
```http
POST /tenants/verification/webhook
Content-Type: application/json

{
  "session_id": "session_1703123456789_abc123def",
  "status": "completed",
  "decision": "approved",
  "verification_results": {
    "id_verification": {
      "status": "verified",
      "document_type": "passport"
    }
  },
  "tenant_id": "tenant_123"
}
```

## Verification Types

The service simulates various verification types:

### 1. ID Verification
- **Document Types**: Passport, National ID, Driver's License, etc.
- **Features**: Document validation, data extraction, geolocation verification
- **Events**: `verification.session.completed`

### 2. Face Matching
- **Features**: Biometric face comparison, confidence scoring
- **Events**: `verification.session.completed`

### 3. Liveness Detection
- **Features**: Passive liveness detection, spoof detection
- **Events**: `verification.session.completed`

### 4. Additional Verifications
- **AML Screening**: Anti-money laundering checks
- **Age Estimation**: Facial age analysis
- **Address Verification**: Proof of address validation
- **Phone Verification**: Phone number validation
- **NFC Verification**: NFC chip reading

## Webhook Events

### Session Events
- `verification.session.created` - Session created
- `verification.session.started` - Session started
- `verification.session.completed` - Session completed successfully
- `verification.session.failed` - Session failed
- `verification.session.expired` - Session expired

### Verification Events
- `verification.completed` - Verification process completed

## Usage Examples

### Creating a Verification Session

```javascript
const sessionData = {
  workflow_id: "11111111-2222-3333-4444-555555555555",
  callback: "https://api.example.com/verification/callback",
  vendor_data: "user-123",
  metadata: {
    user_type: "premium",
    account_id: "ABC123"
  },
  contact_details: {
    email: "user@example.com",
    email_lang: "en",
    phone: "+14155552671"
  }
};

const response = await fetch('/tenants/verification/sessions', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer your-token'
  },
  body: JSON.stringify(sessionData)
});

const session = await response.json();
console.log('Verification URL:', session.data.url);
```

### Handling Webhooks

```javascript
// Webhook endpoint
app.post('/verification/webhook', (req, res) => {
  const { session_id, status, decision, verification_results } = req.body;
  
  if (status === 'completed') {
    if (decision === 'approved') {
      // Handle approved verification
      console.log('Verification approved:', session_id);
    } else {
      // Handle rejected verification
      console.log('Verification rejected:', session_id);
    }
  }
  
  res.status(200).json({ received: true });
});
```

### Getting Verification Results

```javascript
const response = await fetch(`/tenants/verification/sessions/${sessionId}/decision`, {
  headers: {
    'Authorization': 'Bearer your-token'
  }
});

const decision = await response.json();
console.log('Verification decision:', decision.decision);
```

## Security Features

### Webhook Signature Verification
All webhooks include HMAC-SHA256 signature verification:

```javascript
const crypto = require('crypto');

function verifyWebhookSignature(payload, signature, secret) {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(JSON.stringify(payload))
    .digest('hex');
  
  return crypto.timingSafeEqual(
    Buffer.from(signature, 'hex'),
    Buffer.from(expectedSignature, 'hex')
  );
}
```

### Session Token Security
- Session tokens are cryptographically secure
- Tokens expire after session completion
- Tokens are single-use for security

## Error Handling

### Common Error Responses

```json
{
  "error": "Invalid session ID",
  "status": 400
}
```

```json
{
  "error": "Session not found",
  "status": 404
}
```

```json
{
  "error": "Invalid webhook signature",
  "status": 401
}
```

### Error Codes
- `400` - Bad Request (invalid parameters)
- `401` - Unauthorized (invalid signature)
- `404` - Not Found (session not found)
- `500` - Internal Server Error

## Best Practices

### Session Management
1. **Store Session IDs**: Keep track of created session IDs
2. **Monitor Status**: Regularly check session status
3. **Handle Timeouts**: Implement timeout handling for long-running verifications
4. **Error Recovery**: Implement retry logic for failed operations

### Webhook Handling
1. **Verify Signatures**: Always verify webhook signatures
2. **Idempotent Processing**: Handle duplicate webhook deliveries
3. **Quick Response**: Respond to webhooks within 5 seconds
4. **Error Logging**: Log webhook processing errors

### Security
1. **Use HTTPS**: Always use HTTPS for webhook endpoints
2. **Validate Inputs**: Validate all webhook payloads
3. **Rate Limiting**: Implement rate limiting on webhook endpoints
4. **Token Management**: Securely manage session tokens

## Troubleshooting

### Common Issues

1. **Session Creation Fails**
   - Check workflow_id format
   - Verify callback URL is accessible
   - Ensure all required fields are provided

2. **Webhook Not Receiving Events**
   - Verify webhook URL is correct
   - Check webhook signature verification
   - Ensure webhook endpoint returns 200 OK

3. **PDF Generation Fails**
   - Check session exists and is completed
   - Verify session has verification results
   - Ensure proper authorization

4. **Session Sharing Issues**
   - Verify session is completed
   - Check share token validity
   - Ensure proper permissions

### Debug Steps

1. **Check Logs**: Review application logs for errors
2. **Verify Webhooks**: Test webhook endpoint manually
3. **Session Status**: Check session status via API
4. **Network Issues**: Verify network connectivity

## Configuration

### Environment Variables
```bash
# Optional: Custom verification base URL
VERIFICATION_BASE_URL=https://verification.example.com

# Optional: Webhook secret for signature verification
WEBHOOK_SECRET=your-webhook-secret
```

### Database Schema
The verification service uses the existing webhook and tenant tables. No additional database setup is required.

## Integration Examples

### React Frontend Integration

```javascript
import React, { useState } from 'react';

function VerificationComponent() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);

  const createSession = async () => {
    setLoading(true);
    try {
      const response = await fetch('/tenants/verification/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          workflow_id: 'your-workflow-id',
          callback: 'https://your-app.com/callback'
        })
      });
      
      const sessionData = await response.json();
      setSession(sessionData);
      
      // Redirect user to verification URL
      window.location.href = sessionData.url;
    } catch (error) {
      console.error('Failed to create session:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button onClick={createSession} disabled={loading}>
        {loading ? 'Creating Session...' : 'Start Verification'}
      </button>
    </div>
  );
}
```

### Node.js Backend Integration

```javascript
const express = require('express');
const app = express();

// Webhook endpoint
app.post('/verification/webhook', (req, res) => {
  const { session_id, status, decision, verification_results } = req.body;
  
  // Process verification results
  if (status === 'completed') {
    console.log(`Session ${session_id} completed with decision: ${decision}`);
    
    // Update user status in your database
    updateUserVerificationStatus(session_id, decision);
    
    // Send notification to user
    sendVerificationNotification(session_id, decision);
  }
  
  res.status(200).json({ received: true });
});

// Get verification results
app.get('/verification/results/:sessionId', async (req, res) => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/tenants/verification/sessions/${req.params.sessionId}/decision`,
      {
        headers: {
          'Authorization': `Bearer ${API_TOKEN}`
        }
      }
    );
    
    const decision = await response.json();
    res.json(decision);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get verification results' });
  }
});
```

## References

- [Webhook Management Documentation](./WEBHOOK_MANAGEMENT.md)
- [API Documentation](./API_DOCUMENTATION.md)
- [Security Guidelines](./SECURITY.md) 
# Webhook Management System

This document describes the webhook management system for tenants to receive real-time notifications about various events in the platform.

## Overview

The webhook system allows tenants to configure endpoints that will receive HTTP POST requests when specific events occur. This enables real-time integration with external systems and automated workflows.

## Features

- **Event-Driven**: Receive notifications for user, tenant, API key, and verification events
- **Retry Logic**: Automatic retry with exponential backoff for failed deliveries
- **Signature Verification**: HMAC-SHA256 signature verification for security
- **Delivery Tracking**: Monitor webhook delivery status and history
- **Custom Headers**: Configure custom headers for webhook requests
- **Rate Limiting**: Built-in rate limiting to prevent abuse

## Webhook Events

### User Events
- `user.created` - When a new user is created
- `user.updated` - When a user is updated
- `user.deleted` - When a user is deleted
- `user.deactivated` - When a user is deactivated

### Tenant Events
- `tenant.created` - When a new tenant is created
- `tenant.updated` - When a tenant is updated
- `tenant.deleted` - When a tenant is deleted
- `tenant.status.changed` - When a tenant's status changes

### API Key Events
- `apikey.created` - When an API key is created
- `apikey.updated` - When an API key is updated
- `apikey.deleted` - When an API key is deleted
- `apikey.used` - When an API key is used

### Verification Events
- `verification.session.created` - When a verification session is created
- `verification.session.started` - When a verification session starts
- `verification.session.completed` - When a verification session is completed successfully
- `verification.session.failed` - When a verification session fails
- `verification.session.expired` - When a verification session expires
- `verification.completed` - When verification process is completed

### Webhook Events
- `webhook.created` - When a webhook is created
- `webhook.updated` - When a webhook is updated
- `webhook.deleted` - When a webhook is deleted
- `webhook.delivery.failed` - When a webhook delivery fails
- `webhook.delivery.succeeded` - When a webhook delivery succeeds

## API Endpoints

### Create Webhook
```http
POST /tenants/webhooks
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "My Webhook",
  "url": "https://example.com/webhook",
  "events": ["user.created", "verification.session.completed"],
  "secret": "your-webhook-secret",
  "headers": {
    "X-Custom-Header": "value"
  },
  "retryCount": 3,
  "timeout": 30000
}
```

### Get Webhooks
```http
GET /tenants/webhooks
Authorization: Bearer <token>
```

### Update Webhook
```http
PUT /tenants/webhooks/{id}
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Updated Webhook",
  "events": ["user.created", "user.updated"],
  "isActive": true
}
```

### Delete Webhook
```http
DELETE /tenants/webhooks/{id}
Authorization: Bearer <token>
```

### Get Webhook Deliveries
```http
GET /tenants/webhooks/{id}/deliveries?page=1&limit=10
Authorization: Bearer <token>
```

### Retry Failed Delivery
```http
POST /tenants/webhooks/deliveries/{deliveryId}/retry
Authorization: Bearer <token>
```

## Webhook Payload Format

All webhook payloads follow this structure:

```json
{
  "event": "user.created",
  "timestamp": "2024-01-15T10:30:00Z",
  "data": {
    "user_id": "user_123",
    "email": "user@example.com",
    "firstname": "John",
    "lastname": "Doe",
    "role": "USER",
    "tenant_id": "tenant_456",
    "created_at": "2024-01-15T10:30:00Z"
  }
}
```

## Security

### Signature Verification

Webhooks include an HMAC-SHA256 signature in the `X-Webhook-Signature` header:

```http
X-Webhook-Signature: sha256=abc123...
```

To verify the signature:

```javascript
const crypto = require('crypto');
const body = JSON.stringify(payload);
const expectedSignature = crypto
  .createHmac('sha256', secret)
  .update(body)
  .digest('hex');

const isValid = signature === expectedSignature;
```

## Delivery Status

- `PENDING` - Webhook is queued for delivery
- `DELIVERED` - Webhook was successfully delivered
- `FAILED` - Webhook delivery failed
- `RETRYING` - Webhook is being retried

## Retry Logic

Failed webhooks are automatically retried with exponential backoff:
- 1st retry: 1 minute
- 2nd retry: 2 minutes
- 3rd retry: 4 minutes
- Maximum 3 retries by default

## Best Practices

1. **Always verify webhook signatures** to ensure authenticity
2. **Return 200 OK** quickly to acknowledge receipt
3. **Handle duplicate events** (webhooks may be sent multiple times)
4. **Use idempotent operations** when processing webhooks
5. **Monitor delivery status** to ensure reliable delivery
6. **Set appropriate timeouts** for webhook processing

## Error Handling

Common webhook delivery errors:
- `400 Bad Request` - Invalid payload format
- `401 Unauthorized` - Invalid signature
- `403 Forbidden` - Webhook endpoint rejected the request
- `404 Not Found` - Webhook endpoint not found
- `500 Internal Server Error` - Server error at webhook endpoint
- `Timeout` - Webhook endpoint didn't respond within timeout

## Rate Limiting

Webhook delivery is rate-limited to prevent abuse:
- Maximum 100 webhooks per minute per tenant
- Maximum 10 concurrent deliveries per webhook
- Automatic backoff for failed deliveries

## Monitoring

Monitor webhook health through:
- Delivery success rate
- Average response time
- Failed delivery patterns
- Retry frequency

## Troubleshooting

### Webhook Not Receiving Events
1. Check webhook URL is accessible
2. Verify webhook is active
3. Confirm events are subscribed to
4. Check webhook endpoint returns 200 OK

### Signature Verification Failing
1. Verify secret is correct
2. Check signature calculation method
3. Ensure payload format matches expected

### High Failure Rate
1. Check webhook endpoint availability
2. Verify response time is within timeout
3. Review webhook endpoint error handling
4. Consider increasing timeout or retry count 
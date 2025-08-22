# API Key Update Endpoint Fix

## Issue
The Stack Auth API requires a `team_id` query parameter for the PATCH endpoint to update API keys.

## Error
```
Failed to update team API key: {
  code: 'SCHEMA_ERROR',
  details: {
    message: 'Request validation failed on PATCH /api/v1/team-api-keys/{api_key_id}:\n' +
      '  - query.team_id must be defined'
  }
}
```

## Solution
Updated the `updateTeamApiKey` function in `stackApiKeyService.ts` to include the `team_id` as a query parameter:

### Before:
```javascript
const response = await axios.patch(
  `https://api.stack-auth.com/api/v1/team-api-keys/${apiKeyId}`,
  data,
  { headers: { ... } }
);
```

### After:
```javascript
const response = await axios.patch(
  `https://api.stack-auth.com/api/v1/team-api-keys/${apiKeyId}?team_id=${teamId}`,
  data,
  { headers: { ... } }
);
```

## Changes Made

1. **Service Layer** (`stackApiKeyService.ts`):
   - Added `teamId` parameter to `updateTeamApiKey` function
   - Updated URL to include `?team_id=${teamId}` query parameter

2. **Controller** (`apiKeyController.ts`):
   - Updated call to `updateTeamApiKey` to pass `apiKey.team_id`

3. **Test Script** (`test-update-api-key.js`):
   - Added `TEAM_ID` environment variable for testing

## Usage
The endpoint now works correctly with the Stack Auth API requirements:

```bash
curl -X PATCH "https://api.stack-auth.com/api/v1/team-api-keys/{api_key_id}?team_id={team_id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {token}" \
  -d '{
    "description": "Updated description",
    "revoked": false
  }'
```

## Testing
To test the fix, run:
```bash
TEAM_ID=your-team-id API_KEY_ID=your-api-key-id ACCESS_TOKEN=your-token node test-update-api-key.js
``` 
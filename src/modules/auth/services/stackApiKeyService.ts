import axios from 'axios';

interface CreateApiKeyRequest {
  description: string;
  expires_at_millis?: number;
  is_public?: boolean;
  team_id: string;
}

interface ApiKeyResponse {
  id: string;
  description: string;
  value: string; // Changed from 'key' to 'value' to match Stack Auth API response
  team_id: string;
  is_public: boolean;
  expires_at_millis?: number;
  created_at_millis: number;
  type?: string;
}

interface ListApiKeysResponse {
  api_keys: ApiKeyResponse[];
}

interface StackAuthHeaders {
  "X-Stack-Access-Type": string;
  "X-Stack-Project-Id": string;
  "X-Stack-Publishable-Client-Key": string;
  "X-Stack-Secret-Server-Key": string;
  "X-Stack-Access-Token"?: string;
}

function getStackAuthHeaders(accessType: string = "server", accessToken: string = ""): StackAuthHeaders {
  const headers: StackAuthHeaders = {
    "X-Stack-Access-Type": accessType,
    "X-Stack-Project-Id":
      process.env.STACK_PROJECT_ID || process.env["STACK_PROJECT_ID"] || "",
    "X-Stack-Publishable-Client-Key":
      process.env.STACK_PUBLISHABLE_CLIENT_KEY ||
      process.env["STACK_PUBLISHABLE_CLIENT_KEY"] || "",
    "X-Stack-Secret-Server-Key":
      process.env.STACK_SECRET_SERVER_KEY ||
      process.env["STACK_SECRET_SERVER_KEY"] || "",
  };
  if (accessToken) {
    headers["X-Stack-Access-Token"] = accessToken;
  }

  // Debug: Log the headers being used
  console.log('Stack Auth Headers:', {
    "X-Stack-Access-Type": headers["X-Stack-Access-Type"],
    "X-Stack-Project-Id": headers["X-Stack-Project-Id"] ? "SET" : "MISSING",
    "X-Stack-Publishable-Client-Key": headers["X-Stack-Publishable-Client-Key"] ? "SET" : "MISSING",
    "X-Stack-Secret-Server-Key": headers["X-Stack-Secret-Server-Key"] ? "SET" : "MISSING",
    "X-Stack-Access-Token": headers["X-Stack-Access-Token"] ? "SET" : "MISSING",
  });

  return headers;
}

/**
 * Test function to verify Stack Auth configuration
 */
export const testStackAuthConfig = () => {
  const headers = getStackAuthHeaders("server", "");
  console.log('Stack Auth Configuration Test:');
  console.log('- X-Stack-Access-Type:', headers["X-Stack-Access-Type"]);
  console.log('- X-Stack-Project-Id:', headers["X-Stack-Project-Id"] ? "SET" : "MISSING");
  console.log('- X-Stack-Publishable-Client-Key:', headers["X-Stack-Publishable-Client-Key"] ? "SET" : "MISSING");
  console.log('- X-Stack-Secret-Server-Key:', headers["X-Stack-Secret-Server-Key"] ? "SET" : "MISSING");
  
  const missingHeaders = [];
  if (!headers["X-Stack-Project-Id"]) missingHeaders.push("X-Stack-Project-Id");
  if (!headers["X-Stack-Publishable-Client-Key"]) missingHeaders.push("X-Stack-Publishable-Client-Key");
  if (!headers["X-Stack-Secret-Server-Key"]) missingHeaders.push("X-Stack-Secret-Server-Key");
  
  if (missingHeaders.length > 0) {
    console.error('Missing Stack Auth environment variables:', missingHeaders);
    return false;
  }
  
  console.log('Stack Auth configuration looks good!');
  return true;
};

/**
 * Create API key for a team in Stack Auth
 * @param accessToken - Stack Auth access token
 * @param data - API key creation data
 * @returns Created API key information
 */
export const createTeamApiKey = async (
  accessToken: string,
  data: CreateApiKeyRequest
): Promise<ApiKeyResponse> => {
  try {
    console.log('Creating team API key with data:', JSON.stringify(data, null, 2));
    console.log('Using headers:', JSON.stringify(getStackAuthHeaders("server", accessToken), null, 2));

    const response = await axios.post(
      'https://api.stack-auth.com/api/v1/team-api-keys',
      data,
      {
        headers: {
          'Content-Type': 'application/json',
          ...getStackAuthHeaders("server", accessToken),
        },
      }
    );

    console.log('Stack Auth API response status:', response.status);
    console.log('Stack Auth API response headers:', response.headers);
    console.log('Stack Auth API response data:', JSON.stringify(response.data, null, 2));

    // Check if the response has the expected structure
    if (!response.data) {
      throw new Error('No response data from Stack Auth API');
    }

    // Check if the response has a value field (the API key)
    if (!response.data.value) {
      console.error('Stack Auth response missing value field. Full response:', response.data);
      throw new Error('Stack Auth API response missing value field');
    }

    return response.data;
  } catch (error: any) {
    console.error('Failed to create team API key:', error.response?.data || error.message);
    console.error('Error response status:', error.response?.status);
    console.error('Error response headers:', error.response?.headers);
    throw new Error(error.response?.data?.message || 'Failed to create API key');
  }
};

/**
 * Get API keys for a team from Stack Auth
 * @param accessToken - Stack Auth access token
 * @param teamId - Team ID
 * @returns List of API keys
 */
export const getTeamApiKeys = async (
  accessToken: string,
  teamId: string
): Promise<ApiKeyResponse[]> => {
  try {
    const response = await axios.get(
      `https://api.stack-auth.com/api/v1/team-api-keys?team_id=${teamId}`,
      {
        headers: {
          'Content-Type': 'application/json',
          ...getStackAuthHeaders("server", accessToken),
        },
      }
    );

    console.log('Stack Auth get API keys response:', JSON.stringify(response.data, null, 2));

    // Stack Auth returns the API keys in an items array
    const items = response.data?.items || [];
    
    // Transform the response to match our expected structure
    return items.map((item: any) => ({
      id: item.id,
      description: item.description,
      value: item.value?.last_four || '', // Stack Auth only returns last_four for security
      team_id: item.team_id,
      is_public: item.is_public,
      expires_at_millis: item.expires_at_millis,
      created_at_millis: item.created_at_millis,
      type: item.type
    }));
  } catch (error: any) {
    console.error('Failed to get team API keys:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to get API keys');
  }
};

interface CheckApiKeyRequest {
  api_key: string;
}

interface CheckApiKeyResponse {
  valid: boolean;
  team_id?: string;
  description?: string;
  is_public?: boolean;
  created_at_millis?: number;
  expires_at_millis?: number;
  error?: string;
}

/**
 * Check if an API key is valid using Stack Auth API
 * @param apiKey - The API key to validate
 * @returns Promise with validation result
 */
export const checkApiKey = async (apiKey: string): Promise<CheckApiKeyResponse> => {
  try {
    console.log('Checking API key validity...');

    const response = await axios.post(
      'https://api.stack-auth.com/api/v1/team-api-keys/check',
      {
        api_key: apiKey
      },
      {
        headers: {
          'Content-Type': 'application/json',
          ...getStackAuthHeaders("server", ""), // No access token needed for this endpoint
        },
      }
    );

    console.log('Stack Auth API key check response:', JSON.stringify(response.data, null, 2));

    return {
      valid: true,
      ...response.data
    };
  } catch (error: any) {
    console.error('Failed to check API key:', error.response?.data || error.message);
    
    // If the API key is invalid, Stack Auth will return an error
    if (error.response?.status === 400 || error.response?.status === 401) {
      return {
        valid: false,
        error: error.response?.data?.error || 'Invalid API key'
      };
    }
    
    throw new Error(error.response?.data?.message || 'Failed to check API key');
  }
};

interface UpdateApiKeyRequest {
  description?: string;
  revoked?: boolean;
}

/**
 * Update API key in Stack Auth
 * @param accessToken - Stack Auth access token
 * @param apiKeyId - API key ID to update
 * @param teamId - Team ID (required by Stack Auth API)
 * @param data - Update data (description and/or revoked status)
 * @returns Updated API key information
 */
export const updateTeamApiKey = async (
  accessToken: string,
  apiKeyId: string,
  teamId: string,
  data: UpdateApiKeyRequest
): Promise<ApiKeyResponse> => {
  try {
    console.log('Updating team API key with data:', JSON.stringify(data, null, 2));
    console.log('API Key ID:', apiKeyId);
    console.log('Team ID:', teamId);

    const response = await axios.patch(
      `https://api.stack-auth.com/api/v1/team-api-keys/${apiKeyId}?team_id=${teamId}`,
      data,
      {
        headers: {
          'Content-Type': 'application/json',
          ...getStackAuthHeaders("server", accessToken),
        },
      }
    );

    console.log('Stack Auth API update response status:', response.status);
    console.log('Stack Auth API update response data:', JSON.stringify(response.data, null, 2));

    // Check if the response has the expected structure
    if (!response.data) {
      throw new Error('No response data from Stack Auth API');
    }

    return response.data;
  } catch (error: any) {
    console.error('Failed to update team API key:', error.response?.data || error.message);
    console.error('Error response status:', error.response?.status);
    console.error('Error response headers:', error.response?.headers);
    throw new Error(error.response?.data?.message || 'Failed to update API key');
  }
};

/**
 * Delete API key from Stack Auth
 * @param accessToken - Stack Auth access token
 * @param apiKeyId - API key ID to delete
 * @returns Success status
 */
export const deleteTeamApiKey = async (
  accessToken: string,
  apiKeyId: string
): Promise<boolean> => {
  try {
    await axios.delete(
      `https://api.stack-auth.com/api/v1/team-api-keys/${apiKeyId}`,
      {
        headers: {
          ...getStackAuthHeaders("server", accessToken),
        },
      }
    );

    return true;
  } catch (error: any) {
    console.error('Failed to delete team API key:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to delete API key');
  }
}; 
import dotenv from 'dotenv';
import axios, { AxiosResponse } from 'axios';

dotenv.config();

const STACK_BASE_URL =
  (process.env.STACK_BASE_URL || "https://api.stack-auth.com/api") + "/v1";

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
  return headers;
}

export interface StackUserProfile {
  id: string; // This is the userprofileId
  display_name?: string;
  primary_email: string;
  primary_email_verified: boolean;
  profile_image_url?: string;
  signed_up_at_millis: number;
  last_active_at_millis: number;
  oauth_providers?: any[];
  has_password: boolean;
  auth_with_email: boolean;
  // Legacy fields for backward compatibility
}

/**
 * Get current user profile from Stack Auth
 * @param accessToken - The access token from Stack Auth
 * @returns Promise<StackUserProfile>
 */
export async function getCurrentUserProfile(accessToken: string): Promise<StackUserProfile> {
  try {
    const response: AxiosResponse<any> = await axios.get(
      `${STACK_BASE_URL}/users/me`,
      {
        headers: {
          ...getStackAuthHeaders("server", accessToken),
          "Content-Type": "application/json"
        }
      }
    );
    
    // Debug: Log the actual response structure
    console.log('[STACK AUTH DEBUG] Full response:', JSON.stringify(response.data, null, 2));
    
    // Map the response to our interface structure
    const userProfile: StackUserProfile = {
      id: response.data.id, // This is the userprofileId
      display_name: response.data.display_name,
      primary_email: response.data.primary_email,
      primary_email_verified: response.data.primary_email_verified,
      profile_image_url: response.data.profile_image_url,
      signed_up_at_millis: response.data.signed_up_at_millis,
      last_active_at_millis: response.data.last_active_at_millis,
      oauth_providers: response.data.oauth_providers,
      has_password: response.data.has_password,
      auth_with_email: response.data.auth_with_email,
      // Set userprofileId to id for compatibility
    };
    
    
    return userProfile;
  } catch (err: any) {
    console.error('Failed to get current user profile:', err.response?.data || err.message);
    throw new Error(
      `Failed to get current user profile: ${err.response?.data?.error || err.message}`
    );
  }
}
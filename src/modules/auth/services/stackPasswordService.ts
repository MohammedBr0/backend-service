import dotenv from 'dotenv';
import axios, { AxiosResponse } from 'axios';

dotenv.config();

console.log("STACK_PROJECT_ID:", process.env.STACK_PROJECT_ID);
console.log(
  "STACK_PUBLISHABLE_CLIENT_KEY:",
  process.env.STACK_PUBLISHABLE_CLIENT_KEY
);
console.log("STACK_SECRET_SERVER_KEY:", process.env.STACK_SECRET_SERVER_KEY);
console.log("STACK_BASE_URL:", process.env.STACK_BASE_URL);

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

interface PasswordSignUpParams {
  email: string;
  password: string;
  verification_callback_url?: string;
  accessToken?: string;
}

interface PasswordSignInParams {
  email: string;
  password: string;
  accessToken?: string;
}

interface SendPasswordResetCodeParams {
  email: string;
  callback_url?: string;
  accessToken?: string;
}

interface StackAuthResponse {
  id: string | undefined;
  user_id: string;
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

interface UserProfileResponse {
  id: string; // This is the userprofileId
  primary_email: string;
  display_name?: string;
  primary_email_verified: boolean;
  profile_image_url?: string;
  signed_up_at_millis: number;
  last_active_at_millis: number;
  oauth_providers?: any[];
  has_password: boolean;
  auth_with_email: boolean;
  // Legacy fields for backward compatibility
  userprofileId?: string;
  first_name?: string;
  last_name?: string;
  created_at?: string;
  updated_at?: string;
}

export async function passwordSignUp({
  email,
  password,
  verification_callback_url,
  accessToken = "",
}: PasswordSignUpParams): Promise<StackAuthResponse> {
  const headers = {
    ...getStackAuthHeaders("server", accessToken),
    "Content-Type": "application/json",
  };
  try {
    const response: AxiosResponse<StackAuthResponse> = await axios.post(
      `${STACK_BASE_URL}/auth/password/sign-up`,
      { email, password, verification_callback_url },
      { headers }
    );
    return response.data;
  } catch (err: any) {
    throw new Error(
      `Sign-up failed: ${err.response?.data?.error || err.message}`
    );
  }
}

export async function passwordSignIn({ 
  email, 
  password, 
  accessToken = "" 
}: PasswordSignInParams): Promise<StackAuthResponse> {
  const headers = {
    ...getStackAuthHeaders("server", accessToken),
    "Content-Type": "application/json",
  };
  try {
    const response: AxiosResponse<StackAuthResponse> = await axios.post(
      `${STACK_BASE_URL}/auth/password/sign-in`,
      { email, password },
      { headers }
    );
    return response.data;
  } catch (err: any) {
    throw new Error(
      `Sign-in failed: ${err.response?.data?.error || err.message}`
    );
  }
}

export async function sendPasswordResetCode({
  email,
  callback_url,
  accessToken = "",
}: SendPasswordResetCodeParams): Promise<any> {
  const headers = {
    ...getStackAuthHeaders("server", accessToken),
    "Content-Type": "application/json",
  };
  try {
    const response = await axios.post(
      `${STACK_BASE_URL}/auth/password/send-reset-code`,
      { email, callback_url },
      { headers }
    );
    return response.data;
  } catch (err: any) {
    throw new Error(
      `Password reset failed: ${err.response?.data?.error || err.message}`
    );
  }
}

export async function getUserProfile(accessToken: string): Promise<UserProfileResponse> {
  try {
    console.log('Getting user profile with token:', accessToken ? 'PRESENT' : 'MISSING');
    console.log('Stack Auth headers:', {
      "X-Stack-Access-Type": "server",
      "X-Stack-Project-Id": process.env.STACK_PROJECT_ID ? "SET" : "MISSING",
      "X-Stack-Publishable-Client-Key": process.env.STACK_PUBLISHABLE_CLIENT_KEY ? "SET" : "MISSING",
      "X-Stack-Secret-Server-Key": process.env.STACK_SECRET_SERVER_KEY ? "SET" : "MISSING",
      "X-Stack-Access-Token": accessToken ? "SET" : "MISSING"
    });

    const headers = {
      ...getStackAuthHeaders("server", accessToken),
      "Content-Type": "application/json"
    };

    console.log('Making request to:', `${STACK_BASE_URL}/users/me`);
    
    const response: AxiosResponse<UserProfileResponse> = await axios.get(
      `${STACK_BASE_URL}/users/me`,
      { headers }
    );

    console.log('Stack Auth response status:', response.status);
    console.log('Stack Auth response data:', response.data);

    // Map the response to ensure backward compatibility
    const userProfile: UserProfileResponse = {
      ...response.data,
      // Ensure userprofileId is set for backward compatibility
      userprofileId: response.data.id || response.data.userprofileId
    };

    return userProfile;
  } catch (err: any) {
    console.error('Stack Auth getUserProfile error:', {
      message: err.message,
      status: err.response?.status,
      statusText: err.response?.statusText,
      data: err.response?.data,
      headers: err.response?.headers
    });
    
    if (err.response?.status === 401) {
      throw new Error("Invalid Stack Access Token - authentication failed");
    } else if (err.response?.status === 404) {
      throw new Error("Stack Auth user profile endpoint not found");
    } else if (err.code === 'ENOTFOUND' || err.code === 'ECONNREFUSED') {
      throw new Error("Unable to connect to Stack Auth service");
    } else {
      throw new Error(`Stack Auth error: ${err.response?.data?.error || err.message}`);
    }
  }
} 
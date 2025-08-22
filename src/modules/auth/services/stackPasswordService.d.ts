export interface PasswordSignUpParams {
  email: string;
  password: string;
  verification_callback_url?: string;
  accessToken?: string;
}

export interface PasswordSignInParams {
  email: string;
  password: string;
  accessToken?: string;
}

export interface SendPasswordResetCodeParams {
  email: string;
  callback_url?: string;
  accessToken?: string;
}

export interface StackAuthResponse {
  user_id: string;
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

export interface UserProfileResponse {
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

export function passwordSignUp(params: PasswordSignUpParams): Promise<StackAuthResponse>;
export function passwordSignIn(params: PasswordSignInParams): Promise<StackAuthResponse>;
export function sendPasswordResetCode(params: SendPasswordResetCodeParams): Promise<any>;
export function getUserProfile(accessToken: string): Promise<UserProfileResponse>; 
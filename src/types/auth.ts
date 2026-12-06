export type UserRole = 'USER' | 'ADMIN';

export type AuthStatus = 'bootstrapping' | 'authenticated' | 'anonymous';

export interface UserProfile {
  id: string;
  email: string;
  username: string;
  displayName: string;
  role: UserRole;
  preferredCompetitionCode: string | null;
  bio: string | null;
  totpEnabled: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AuthTokenResponse {
  accessToken?: string;
  user?: UserProfile;
  requiresTwoFactor?: boolean;
  challengeToken?: string;
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  username: string;
  displayName: string;
  password: string;
}

export interface TwoFactorVerifyPayload {
  challengeToken: string;
  code: string;
}

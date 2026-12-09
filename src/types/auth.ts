export type UserRole = 'USER' | 'ADMIN';

export type AuthStatus = 'bootstrapping' | 'authenticated' | 'anonymous';

export type TimeFormat = '24h' | '12h';
export type ThemePreference = 'dark' | 'light';

export interface UserProfile {
  id: string;
  email: string;
  username: string;
  displayName: string;
  role: UserRole;
  preferredCompetitionCode: string | null;
  bio: string | null;
  timeFormat?: TimeFormat;
  preferredTheme?: ThemePreference | null;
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

export interface SessionInfo {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  expiresAt: string;
  current: boolean;
}

export interface UpdateProfilePayload {
  displayName: string;
  bio: string | null;
  preferredCompetitionCode: string | null;
  timeFormat?: TimeFormat;
  preferredTheme?: ThemePreference | null;
}

export interface UpdatePreferencesPayload {
  timeFormat?: TimeFormat;
  preferredTheme?: ThemePreference;
  preferredCompetitionCode?: string | null;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface AdminUserRow {
  id: string;
  email: string;
  username: string;
  displayName: string;
  role: UserRole;
  enabled: boolean;
  totpEnabled: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

export interface TwoFactorStatus {
  totpEnabled: boolean;
  remainingRecoveryCodes: number;
}

export interface TwoFactorSetupResponse {
  secret: string;
  otpauthUri: string;
  issuer: string;
  accountName: string;
}

export interface TwoFactorEnableResponse {
  totpEnabled: boolean;
  recoveryCodes: string[];
}

export interface RecoveryCodesResponse {
  recoveryCodes: string[];
}

export interface TwoFactorActionPayload {
  currentPassword: string;
  code: string;
}

export interface AuthHealthStatus {
  status: string;
  service: string;
  version: string;
  keyId: string;
  algorithm: string;
  timestamp: string;
}

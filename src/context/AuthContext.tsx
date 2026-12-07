import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  authApi,
  clearAccessToken,
  isAuthServiceConfigured,
  setAccessToken,
} from '../services/authApi';
import type {
  AuthStatus,
  AuthTokenResponse,
  LoginPayload,
  RegisterPayload,
  TwoFactorVerifyPayload,
  UserProfile,
} from '../types/auth';

export interface AuthInitialState {
  status: AuthStatus;
  user: UserProfile | null;
  accessToken?: string | null;
}

export interface AuthContextValue {
  status: AuthStatus;
  isBootstrapping: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  authConfigured: boolean;
  user: UserProfile | null;
  login: (payload: LoginPayload) => Promise<AuthTokenResponse>;
  verifyTwoFactor: (payload: TwoFactorVerifyPayload) => Promise<AuthTokenResponse>;
  register: (payload: RegisterPayload) => Promise<AuthTokenResponse>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  refreshSession: () => Promise<AuthTokenResponse | null>;
  updateUserProfile: (updated: UserProfile) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
  initialState?: AuthInitialState;
}

export function AuthProvider({ children, initialState }: AuthProviderProps) {
  const authConfigured = isAuthServiceConfigured();

  const [status, setStatus] = useState<AuthStatus>(() => {
    if (initialState) return initialState.status;
    return authConfigured ? 'bootstrapping' : 'anonymous';
  });
  const [user, setUser] = useState<UserProfile | null>(() => initialState?.user ?? null);

  useEffect(() => {
    if (initialState) {
      if (initialState.accessToken !== undefined) {
        setAccessToken(initialState.accessToken);
      }
      return;
    }

    if (!authConfigured) {
      clearAccessToken();
      setStatus('anonymous');
      setUser(null);
      return;
    }

    let cancelled = false;
    setStatus('bootstrapping');

    void authApi
      .refresh()
      .then((res) => {
        if (cancelled) return;
        if (res?.accessToken && res.user) {
          setUser(res.user);
          setStatus('authenticated');
        } else {
          clearAccessToken();
          setUser(null);
          setStatus('anonymous');
        }
      })
      .catch(() => {
        if (cancelled) return;
        clearAccessToken();
        setUser(null);
        setStatus('anonymous');
      });

    return () => {
      cancelled = true;
    };
  }, [authConfigured, initialState]);

  const applyAuthenticatedResponse = useCallback((res: AuthTokenResponse) => {
    if (res.accessToken && res.user) {
      setAccessToken(res.accessToken);
      setUser(res.user);
      setStatus('authenticated');
    }
    return res;
  }, []);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const res = await authApi.login(payload);
      return applyAuthenticatedResponse(res);
    },
    [applyAuthenticatedResponse]
  );

  const verifyTwoFactor = useCallback(
    async (payload: TwoFactorVerifyPayload) => {
      const res = await authApi.verifyTwoFactor(payload);
      return applyAuthenticatedResponse(res);
    },
    [applyAuthenticatedResponse]
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const res = await authApi.register(payload);
      return applyAuthenticatedResponse(res);
    },
    [applyAuthenticatedResponse]
  );

  const logout = useCallback(async () => {
    await authApi.logout();
    clearAccessToken();
    setUser(null);
    setStatus('anonymous');
  }, []);

  const logoutAll = useCallback(async () => {
    await authApi.logoutAll();
    clearAccessToken();
    setUser(null);
    setStatus('anonymous');
  }, []);

  const updateUserProfile = useCallback((updated: UserProfile) => {
    setUser(updated);
  }, []);

  const refreshSession = useCallback(async () => {
    const res = await authApi.refresh();
    if (res?.accessToken && res.user) {
      setUser(res.user);
      setStatus('authenticated');
      return res;
    }
    clearAccessToken();
    setUser(null);
    setStatus('anonymous');
    return null;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      isBootstrapping: status === 'bootstrapping',
      isAuthenticated: status === 'authenticated' && user != null,
      isAdmin: status === 'authenticated' && user?.role === 'ADMIN',
      authConfigured,
      user,
      login,
      verifyTwoFactor,
      register,
      logout,
      logoutAll,
      refreshSession,
      updateUserProfile,
    }),
    [
      status,
      authConfigured,
      user,
      login,
      verifyTwoFactor,
      register,
      logout,
      logoutAll,
      refreshSession,
      updateUserProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de <AuthProvider>.');
  }
  return ctx;
}

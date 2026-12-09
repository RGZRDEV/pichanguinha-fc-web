import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { footballApi } from '../services/api';
import {
  authApi,
  clearAccessToken,
  getAccessToken,
  isAuthServiceConfigured,
  setAccessToken,
} from '../services/authApi';
import { ROUTES } from '../routes/paths';
import { clearSessionHint, hasSessionHint, markSessionHint } from './sessionHint';
import { useToast } from './ToastContext';
import type {
  AuthStatus,
  AuthTokenResponse,
  LoginPayload,
  RegisterPayload,
  TwoFactorVerifyPayload,
  UserProfile,
} from '../types/auth';
import type { Team } from '../types/football';

export interface AuthInitialState {
  status: AuthStatus;
  user: UserProfile | null;
  accessToken?: string | null;
  favoriteTeams?: Team[];
}

export interface AuthContextValue {
  status: AuthStatus;
  isBootstrapping: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  authConfigured: boolean;
  user: UserProfile | null;
  favoriteTeams: Team[];
  favoriteTeamIds: Set<number>;
  favoritesLoading: boolean;
  login: (payload: LoginPayload) => Promise<AuthTokenResponse>;
  verifyTwoFactor: (payload: TwoFactorVerifyPayload) => Promise<AuthTokenResponse>;
  register: (payload: RegisterPayload) => Promise<AuthTokenResponse>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  refreshSession: () => Promise<AuthTokenResponse | null>;
  updateUserProfile: (updated: UserProfile) => void;
  refreshFavorites: () => Promise<void>;
  toggleFavoriteTeam: (team: Team) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
  initialState?: AuthInitialState;
}

export function AuthProvider({ children, initialState }: AuthProviderProps) {
  const authConfigured = isAuthServiceConfigured();
  const { pushToast } = useToast();

  const [status, setStatus] = useState<AuthStatus>(() => {
    if (initialState) return initialState.status;
    return authConfigured && hasSessionHint() ? 'bootstrapping' : 'anonymous';
  });
  const [user, setUser] = useState<UserProfile | null>(() => initialState?.user ?? null);
  const [favoriteTeams, setFavoriteTeams] = useState<Team[]>(
    () => initialState?.favoriteTeams ?? []
  );
  const [favoritesLoading, setFavoritesLoading] = useState(false);

  const favoriteTeamsRef = useRef<Team[]>(favoriteTeams);
  favoriteTeamsRef.current = favoriteTeams;

  useEffect(() => {
    if (initialState) {
      if (initialState.accessToken !== undefined) {
        setAccessToken(initialState.accessToken);
      }
      return;
    }

    if (!authConfigured || !hasSessionHint()) {
      clearAccessToken();
      setStatus('anonymous');
      setUser(null);
      setFavoriteTeams([]);
      return;
    }

    let cancelled = false;
    setStatus('bootstrapping');

    void authApi
      .refresh()
      .then((res) => {
        if (cancelled) return;
        if (res?.accessToken && res.user) {
          markSessionHint();
          setUser(res.user);
          setStatus('authenticated');
        } else {
          clearSessionHint();
          clearAccessToken();
          setUser(null);
          setFavoriteTeams([]);
          setStatus('anonymous');
        }
      })
      .catch(() => {
        if (cancelled) return;
        clearSessionHint();
        clearAccessToken();
        setUser(null);
        setFavoriteTeams([]);
        setStatus('anonymous');
      });

    return () => {
      cancelled = true;
    };
  }, [authConfigured, initialState]);

  const refreshFavorites = useCallback(async () => {
    if (status !== 'authenticated' || user == null || !getAccessToken()) {
      setFavoriteTeams([]);
      return;
    }
    setFavoritesLoading(true);
    try {
      const teams = await footballApi.getFavoriteTeams();
      setFavoriteTeams(teams);
    } catch {
      // Mantiene el estado previo si el núcleo aún no está disponible
    } finally {
      setFavoritesLoading(false);
    }
  }, [status, user]);

  useEffect(() => {
    if (status !== 'authenticated' || user == null) {
      setFavoriteTeams([]);
      return;
    }
    if (!getAccessToken() || initialState?.favoriteTeams !== undefined) {
      return;
    }

    let cancelled = false;
    setFavoritesLoading(true);

    void footballApi
      .getFavoriteTeams()
      .then((teams) => {
        if (!cancelled) {
          setFavoriteTeams(teams);
        }
      })
      .catch(() => {
        // Evita romper la sesión si el backend core aún no responde
      })
      .finally(() => {
        if (!cancelled) {
          setFavoritesLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [initialState?.favoriteTeams, status, user]);

  const toggleFavoriteTeam = useCallback(
    async (team: Team) => {
      if (status !== 'authenticated' || user == null) {
        return;
      }
      const previous = favoriteTeamsRef.current;
      const alreadyFavorite = previous.some((item) => item.id === team.id);
      const optimistic = alreadyFavorite
        ? previous.filter((item) => item.id !== team.id)
        : [team, ...previous];

      setFavoriteTeams(optimistic);
      const label = team.shortName || team.name;
      try {
        if (alreadyFavorite) {
          await footballApi.removeFavoriteTeam(team.id);
          pushToast({
            variant: 'info',
            title: `${label} quitado de favoritos`,
            crestUrl: team.crestUrl,
          });
        } else {
          const saved = await footballApi.addFavoriteTeam(team.id);
          setFavoriteTeams((curr) =>
            curr.some((item) => item.id === saved.id)
              ? curr.map((item) => (item.id === saved.id ? saved : item))
              : [saved, ...curr]
          );
          pushToast({
            variant: 'info',
            title: `${label} agregado a tus favoritos`,
            crestUrl: saved.crestUrl ?? team.crestUrl,
            actionLabel: 'Ver en Favoritos →',
            actionTo: ROUTES.FAVORITES,
          });
        }
      } catch (err) {
        setFavoriteTeams(previous);
        pushToast({
          variant: 'error',
          title: `No se pudo actualizar ${label}`,
          subtitle: err instanceof Error ? err.message : 'Intenta nuevamente.',
        });
        throw err;
      }
    },
    [pushToast, status, user]
  );

  const applyAuthenticatedResponse = useCallback((res: AuthTokenResponse) => {
    if (res.accessToken && res.user) {
      markSessionHint();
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
    clearSessionHint();
    clearAccessToken();
    setUser(null);
    setFavoriteTeams([]);
    setStatus('anonymous');
  }, []);

  const logoutAll = useCallback(async () => {
    await authApi.logoutAll();
    clearSessionHint();
    clearAccessToken();
    setUser(null);
    setFavoriteTeams([]);
    setStatus('anonymous');
  }, []);

  const updateUserProfile = useCallback((updated: UserProfile) => {
    setUser(updated);
  }, []);

  const refreshSession = useCallback(async () => {
    const res = await authApi.refresh();
    if (res?.accessToken && res.user) {
      markSessionHint();
      setUser(res.user);
      setStatus('authenticated');
      return res;
    }
    clearSessionHint();
    clearAccessToken();
    setUser(null);
    setFavoriteTeams([]);
    setStatus('anonymous');
    return null;
  }, []);

  const favoriteTeamIds = useMemo(
    () => new Set(favoriteTeams.map((team) => team.id)),
    [favoriteTeams]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      isBootstrapping: status === 'bootstrapping',
      isAuthenticated: status === 'authenticated' && user != null,
      isAdmin: status === 'authenticated' && user?.role === 'ADMIN',
      authConfigured,
      user,
      favoriteTeams,
      favoriteTeamIds,
      favoritesLoading,
      login,
      verifyTwoFactor,
      register,
      logout,
      logoutAll,
      refreshSession,
      updateUserProfile,
      refreshFavorites,
      toggleFavoriteTeam,
    }),
    [
      status,
      authConfigured,
      user,
      favoriteTeams,
      favoriteTeamIds,
      favoritesLoading,
      login,
      verifyTwoFactor,
      register,
      logout,
      logoutAll,
      refreshSession,
      updateUserProfile,
      refreshFavorites,
      toggleFavoriteTeam,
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

// eslint-disable-next-line react-refresh/only-export-components
export function useOptionalAuth(): AuthContextValue | null {
  return useContext(AuthContext);
}

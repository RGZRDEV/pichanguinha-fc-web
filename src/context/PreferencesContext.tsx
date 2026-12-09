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
import { authApi } from '../services/authApi';
import type { ThemePreference, TimeFormat } from '../types/auth';
import { useOptionalAuth } from './AuthContext';
import { useTheme } from './ThemeContext';

export const TIME_FORMAT_STORAGE_KEY = 'pichanguinha.timeFormat';

export interface PreferencesContextValue {
  timeFormat: TimeFormat;
  setTimeFormat: (next: TimeFormat) => void;
  setPreferredTheme: (next: ThemePreference) => void;
  syncingPreferences: boolean;
}

const DEFAULT_PREFERENCES_VALUE: PreferencesContextValue = {
  timeFormat: '24h',
  setTimeFormat: () => {},
  setPreferredTheme: () => {},
  syncingPreferences: false,
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export function getInitialTimeFormat(): TimeFormat {
  if (typeof window === 'undefined') return '24h';
  try {
    const saved = window.localStorage.getItem(TIME_FORMAT_STORAGE_KEY);
    if (saved === '12h' || saved === '24h') {
      return saved;
    }
  } catch {
    // localStorage puede estar deshabilitado en navegación privada estricta
  }
  return '24h';
}

interface PreferencesProviderProps {
  children: ReactNode;
  initialTimeFormat?: TimeFormat;
}

export function PreferencesProvider({ children, initialTimeFormat }: PreferencesProviderProps) {
  const auth = useOptionalAuth();
  const { setTheme } = useTheme();

  const [timeFormat, setTimeFormatState] = useState<TimeFormat>(
    () => initialTimeFormat ?? getInitialTimeFormat()
  );
  const [syncingPreferences, setSyncingPreferences] = useState(false);

  const lastHydratedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(TIME_FORMAT_STORAGE_KEY, timeFormat);
    } catch {
      // Ignora restricciones de almacenamiento
    }
  }, [timeFormat]);

  // Hidrata preferencias guardadas en PostgreSQL al autenticar o cambiar de usuario
  useEffect(() => {
    if (!auth?.isAuthenticated || !auth.user) {
      lastHydratedKeyRef.current = null;
      return;
    }
    const hydrationKey = `${auth.user.id}:${auth.user.timeFormat ?? ''}:${auth.user.preferredTheme ?? ''}`;
    if (lastHydratedKeyRef.current === hydrationKey) {
      return;
    }
    lastHydratedKeyRef.current = hydrationKey;

    if (auth.user.timeFormat === '12h' || auth.user.timeFormat === '24h') {
      setTimeFormatState(auth.user.timeFormat);
    }
    if (auth.user.preferredTheme === 'dark' || auth.user.preferredTheme === 'light') {
      setTheme(auth.user.preferredTheme);
    }
  }, [auth?.isAuthenticated, auth?.user, setTheme]);

  const persistRemote = useCallback(
    async (payload: { timeFormat?: TimeFormat; preferredTheme?: ThemePreference }) => {
      if (!auth?.isAuthenticated || !auth.authConfigured) return;
      setSyncingPreferences(true);
      try {
        const updated = await authApi.updatePreferences(payload);
        auth.updateUserProfile(updated);
      } catch {
        // Mantiene actualización optimista local incluso ante falla momentánea de red
      } finally {
        setSyncingPreferences(false);
      }
    },
    [auth]
  );

  const setTimeFormat = useCallback(
    (next: TimeFormat) => {
      setTimeFormatState(next);
      void persistRemote({ timeFormat: next });
    },
    [persistRemote]
  );

  const setPreferredTheme = useCallback(
    (next: ThemePreference) => {
      setTheme(next);
      void persistRemote({ preferredTheme: next });
    },
    [persistRemote, setTheme]
  );

  const value = useMemo<PreferencesContextValue>(
    () => ({
      timeFormat,
      setTimeFormat,
      setPreferredTheme,
      syncingPreferences,
    }),
    [setPreferredTheme, setTimeFormat, syncingPreferences, timeFormat]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePreferences(): PreferencesContextValue {
  return useContext(PreferencesContext) ?? DEFAULT_PREFERENCES_VALUE;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useOptionalPreferences(): PreferencesContextValue | null {
  return useContext(PreferencesContext);
}

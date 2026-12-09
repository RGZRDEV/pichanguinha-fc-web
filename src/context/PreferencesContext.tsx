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
import { useToast } from './ToastContext';
import { getInitialTimeFormat, TIME_FORMAT_STORAGE_KEY } from './preferencesStorage';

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

interface PreferencesProviderProps {
  children: ReactNode;
  initialTimeFormat?: TimeFormat;
}

export function PreferencesProvider({ children, initialTimeFormat }: PreferencesProviderProps) {
  const auth = useOptionalAuth();
  const { setTheme } = useTheme();
  const { pushToast } = useToast();

  const [timeFormat, setTimeFormatState] = useState<TimeFormat>(
    () => initialTimeFormat ?? getInitialTimeFormat()
  );
  const [syncingPreferences, setSyncingPreferences] = useState(false);

  const hydratedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(TIME_FORMAT_STORAGE_KEY, timeFormat);
    } catch {
      // Ignora restricciones de almacenamiento
    }
  }, [timeFormat]);

  // Hidrata preferencias desde PostgreSQL una sola vez por sesión/usuario autenticado
  useEffect(() => {
    if (!auth?.isAuthenticated || !auth.user) {
      hydratedUserIdRef.current = null;
      return;
    }
    if (hydratedUserIdRef.current === auth.user.id) {
      return;
    }
    hydratedUserIdRef.current = auth.user.id;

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
      pushToast({
        variant: 'info',
        title: `Formato horario: ${next === '12h' ? '12 horas (a. m. / p. m.)' : '24 horas'}`,
      });
      void persistRemote({ timeFormat: next });
    },
    [persistRemote, pushToast]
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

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

export type ToastVariant = 'goal' | 'info' | 'success' | 'error';

export interface ToastInput {
  variant: ToastVariant;
  badge?: string;
  title: string;
  subtitle?: string;
  crestUrl?: string | null;
  actionLabel?: string;
  actionTo?: string;
  durationMs?: number;
}

export interface ToastItem extends ToastInput {
  id: string;
  durationMs: number;
}

export interface ToastContextValue {
  toasts: ToastItem[];
  pushToast: (input: ToastInput) => string;
  dismissToast: (id: string) => void;
}

const DEFAULT_TOAST_VALUE: ToastContextValue = {
  toasts: [],
  pushToast: () => '',
  dismissToast: () => {},
};

const ToastContext = createContext<ToastContextValue>(DEFAULT_TOAST_VALUE);

let toastSeq = 0;

interface ToastProviderProps {
  children: ReactNode;
  initialToasts?: ToastItem[];
}

export function ToastProvider({ children, initialToasts }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastItem[]>(() => initialToasts ?? []);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer != null) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (input: ToastInput): string => {
      toastSeq += 1;
      const id = `toast-${Date.now()}-${toastSeq}`;
      const durationMs = input.durationMs ?? (input.variant === 'goal' ? 7000 : 5000);
      const item: ToastItem = {
        ...input,
        id,
        durationMs,
      };

      setToasts((prev) => {
        const next = [...prev, item];
        if (next.length <= 3) return next;
        const removed = next.slice(0, next.length - 3);
        for (const r of removed) {
          const timer = timersRef.current.get(r.id);
          if (timer != null) {
            window.clearTimeout(timer);
            timersRef.current.delete(r.id);
          }
        }
        return next.slice(-3);
      });

      if (typeof window !== 'undefined' && durationMs > 0) {
        const timer = window.setTimeout(() => {
          timersRef.current.delete(id);
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, durationMs);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    []
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      toasts,
      pushToast,
      dismissToast,
    }),
    [toasts, pushToast, dismissToast]
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}

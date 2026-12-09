import type { TimeFormat } from '../types/auth';

export const TIME_FORMAT_STORAGE_KEY = 'pichanguinha.timeFormat';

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

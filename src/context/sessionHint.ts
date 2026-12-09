export const SESSION_HINT_KEY = 'pichanguinha.hasSessionHint';

export function hasSessionHint(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

export function markSessionHint(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SESSION_HINT_KEY, '1');
  } catch {
    // Ignorar en modos privados restrictivos
  }
}

export function clearSessionHint(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SESSION_HINT_KEY);
  } catch {
    // Ignorar en modos privados restrictivos
  }
}

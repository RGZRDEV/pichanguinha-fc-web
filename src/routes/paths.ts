export const ROUTES = {
  HOME: '/',
  LIVE: '/en-vivo',
  LEAGUE_PATTERN: '/liga/:code',
  league: (code: string) => `/liga/${encodeURIComponent(code.toUpperCase())}`,
  MATCH_PATTERN: '/partido/:id',
  MATCH_SLUG_PATTERN: '/partido/:id/:slug',
  match: (id: number | string, slug?: string) =>
    slug ? `/partido/${id}/${encodeURIComponent(slug)}` : `/partido/${id}`,
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  FAVORITES: '/favoritos',
  PROFILE: '/perfil',
  ADMIN_USERS: '/admin/usuarios',
  CHANGELOG: '/novedades',
} as const;

export function resolveReturnPath(state: unknown): string {
  if (!state || typeof state !== 'object' || !('from' in state)) {
    return ROUTES.HOME;
  }
  const from = (state as { from?: unknown }).from;
  if (typeof from === 'string') {
    return from.startsWith('/') && !from.startsWith('//') ? from : ROUTES.HOME;
  }
  if (from && typeof from === 'object' && 'pathname' in from) {
    const loc = from as { pathname?: unknown; search?: unknown; hash?: unknown };
    const pathname = typeof loc.pathname === 'string' ? loc.pathname : '';
    const search = typeof loc.search === 'string' ? loc.search : '';
    const hash = typeof loc.hash === 'string' ? loc.hash : '';
    const candidate = `${pathname}${search}${hash}`;
    return candidate.startsWith('/') && !candidate.startsWith('//') ? candidate : ROUTES.HOME;
  }
  return ROUTES.HOME;
}

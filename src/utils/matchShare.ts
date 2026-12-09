import type { Match } from '../types/football';

export type MatchCenterTab = 'stats' | 'timeline' | 'lineups' | 'preview' | 'highlights';

const VALID_TABS = new Set<MatchCenterTab>([
  'stats',
  'timeline',
  'lineups',
  'preview',
  'highlights',
]);

export function parseMatchTabParam(raw: string | null | undefined): MatchCenterTab | undefined {
  if (!raw) return undefined;
  const normalized = raw.trim().toLowerCase() as MatchCenterTab;
  return VALID_TABS.has(normalized) ? normalized : undefined;
}

export function slugifySegment(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildMatchSlug(homeTeamName: string, awayTeamName: string): string {
  const home = slugifySegment(homeTeamName) || 'local';
  const away = slugifySegment(awayTeamName) || 'visitante';
  return `${home}-vs-${away}`;
}

export function buildMatchPath(
  match: Pick<Match, 'id' | 'homeTeam' | 'awayTeam'>,
  tab?: MatchCenterTab
): string {
  const slug = buildMatchSlug(
    match.homeTeam.shortName || match.homeTeam.name,
    match.awayTeam.shortName || match.awayTeam.name
  );
  const basePath = `/partido/${match.id}/${slug}`;
  return tab ? `${basePath}?tab=${encodeURIComponent(tab)}` : basePath;
}

export function buildMatchAbsoluteUrl(
  match: Pick<Match, 'id' | 'homeTeam' | 'awayTeam'>,
  tab?: MatchCenterTab
): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://pichanguinha.dev';
  return `${origin}${buildMatchPath(match, tab)}`;
}

export function formatMatchShareTitle(match: Match): string {
  const home = match.homeTeam.shortName || match.homeTeam.name;
  const away = match.awayTeam.shortName || match.awayTeam.name;
  const hasScore = match.homeScore != null && match.awayScore != null;
  const scorePart = hasScore ? `${match.homeScore} - ${match.awayScore}` : 'vs';
  return `${home} ${scorePart} ${away} · ${match.competitionName}`;
}

async function copyTextFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Continua con respaldo DOM si clipboard.writeText fue bloqueado
    }
  }

  if (typeof document === 'undefined') {
    return false;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  let copied = false;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return copied;
}

export async function shareMatch(
  match: Match,
  tab?: MatchCenterTab
): Promise<'shared' | 'copied' | 'cancelled'> {
  const url = buildMatchAbsoluteUrl(match, tab);
  const title = formatMatchShareTitle(match);

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title,
        text: `Sigue ${title} en Pichanguinha FC`,
        url,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Otros errores en navigator.share caen limpiamente a copia al portapapeles
    }
  }

  const copied = await copyTextFallback(url);
  if (!copied) {
    throw new Error('No se pudo copiar el enlace del partido.');
  }
  return 'copied';
}

import type { TimeFormat } from '../types/auth';
import type { Match } from '../types/football';

export type MatchBadgeTone = 'live' | 'imminent' | 'today' | 'disrupted' | 'finished' | 'scheduled';

export interface MatchStatusBadge {
  label: string;
  tone: MatchBadgeTone;
  showPulseDot: boolean;
  tooltip?: string;
}

const MINUTE_MS = 60_000;
const IMMINENT_BEFORE_MS = 5 * MINUTE_MS;
const IMMINENT_GRACE_AFTER_MS = 15 * MINUTE_MS;
const COUNTDOWN_WINDOW_MS = 60 * MINUTE_MS;

function isSameLocalDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isNextLocalDay(target: Date, now: Date): boolean {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return isSameLocalDay(target, tomorrow);
}

export function formatTimeOnly(date: Date, timeFormat: TimeFormat = '24h'): string {
  return new Intl.DateTimeFormat('es-CL', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: timeFormat === '12h',
  }).format(date);
}

export function formatFullDateTime(date: Date, timeFormat: TimeFormat = '24h'): string {
  return new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: timeFormat === '12h',
  }).format(date);
}

function resolveDayTooltip(kickoff: Date, now: Date, timeStr: string, fullStr: string): string {
  if (isSameLocalDay(kickoff, now)) {
    return `Hoy · ${timeStr}`;
  }
  if (isNextLocalDay(kickoff, now)) {
    return `Mañana · ${timeStr}`;
  }
  return fullStr;
}

export function formatUpcomingKickoffBadge(
  iso: string,
  nowMs: number = Date.now(),
  timeFormat: TimeFormat = '24h'
): MatchStatusBadge {
  const kickoff = new Date(iso);
  if (Number.isNaN(kickoff.getTime())) {
    return { label: iso, tone: 'scheduled', showPulseDot: false };
  }

  const now = new Date(nowMs);
  const diffMs = kickoff.getTime() - nowMs;
  const timeStr = formatTimeOnly(kickoff, timeFormat);
  const fullStr = formatFullDateTime(kickoff, timeFormat);

  // Ventana inminente: desde 5 min antes hasta 15 min después mientras el proveedor cambia a IN_PLAY
  if (diffMs <= IMMINENT_BEFORE_MS && diffMs >= -IMMINENT_GRACE_AFTER_MS) {
    return {
      label: 'Próximo a iniciar',
      tone: 'imminent',
      showPulseDot: true,
      tooltip: resolveDayTooltip(kickoff, now, timeStr, fullStr),
    };
  }

  // Cuenta regresiva corta (6 a 60 min antes)
  if (diffMs > IMMINENT_BEFORE_MS && diffMs <= COUNTDOWN_WINDOW_MS) {
    const minutesLeft = Math.ceil(diffMs / MINUTE_MS);
    return {
      label: `En ${minutesLeft} min`,
      tone: 'today',
      showPulseDot: false,
      tooltip: resolveDayTooltip(kickoff, now, timeStr, fullStr),
    };
  }

  if (isSameLocalDay(kickoff, now)) {
    return {
      label: `Hoy · ${timeStr}`,
      tone: 'today',
      showPulseDot: false,
      tooltip: fullStr,
    };
  }

  if (isNextLocalDay(kickoff, now)) {
    return {
      label: `Mañana · ${timeStr}`,
      tone: 'scheduled',
      showPulseDot: false,
      tooltip: fullStr,
    };
  }

  return {
    label: fullStr,
    tone: 'scheduled',
    showPulseDot: false,
  };
}

export function getMatchStatusBadge(
  match: Match,
  nowMs: number = Date.now(),
  timeFormat: TimeFormat = '24h'
): MatchStatusBadge {
  switch (match.status) {
    case 'IN_PLAY':
      return {
        label: match.minute != null ? `${match.minute}'` : 'EN VIVO',
        tone: 'live',
        showPulseDot: true,
      };
    case 'PAUSED':
      return {
        label: 'DESCANSO',
        tone: 'live',
        showPulseDot: true,
      };
    case 'FINISHED':
      return {
        label: 'FINAL',
        tone: 'finished',
        showPulseDot: false,
      };
    case 'POSTPONED':
      return {
        label: 'POSPUESTO',
        tone: 'disrupted',
        showPulseDot: false,
      };
    case 'SUSPENDED':
      return {
        label: 'SUSPENDIDO',
        tone: 'disrupted',
        showPulseDot: false,
      };
    case 'CANCELLED':
      return {
        label: 'CANCELADO',
        tone: 'disrupted',
        showPulseDot: false,
      };
    default:
      return formatUpcomingKickoffBadge(match.utcDate, nowMs, timeFormat);
  }
}

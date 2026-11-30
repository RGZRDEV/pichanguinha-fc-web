import { useCallback, useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from '../services/api';
import type { LiveEventPayload, Match, Standing } from '../types/football';

export type StreamState = 'connecting' | 'connected' | 'reconnecting' | 'fallback';

interface UseLiveStreamOptions {
  onMatchUpdate: (match: Match) => void;
  onStandingsUpdate: (competitionCode: string, standings: Standing[]) => void;
  onReconnect?: () => void;
  onFallbackPoll?: () => void;
}

const INITIAL_BACKOFF_MS = 2_000;
const MAX_BACKOFF_MS = 30_000;
const FALLBACK_POLL_INTERVAL_MS = 20_000;
const RECONNECT_GRACE_MS = 10_000;

export function useLiveStream({
  onMatchUpdate,
  onStandingsUpdate,
  onReconnect,
  onFallbackPoll,
}: UseLiveStreamOptions) {
  const [streamState, setStreamState] = useState<StreamState>('connecting');
  const [lastEventAt, setLastEventAt] = useState<string | null>(null);

  const callbacksRef = useRef({
    onMatchUpdate,
    onStandingsUpdate,
    onReconnect,
    onFallbackPoll,
  });

  const reconnectTriggerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    callbacksRef.current = {
      onMatchUpdate,
      onStandingsUpdate,
      onReconnect,
      onFallbackPoll,
    };
  }, [onMatchUpdate, onStandingsUpdate, onReconnect, onFallbackPoll]);

  const reconnectNow = useCallback(() => {
    reconnectTriggerRef.current?.();
  }, []);

  useEffect(() => {
    let disposed = false;
    let source: EventSource | null = null;
    let reconnectTimerId: number | null = null;
    let fallbackPollTimerId: number | null = null;
    let graceTimerId: number | null = null;
    let attempt = 0;
    let hasConnectedOnce = false;
    let wasDisconnected = false;

    const clearReconnectTimer = () => {
      if (reconnectTimerId != null) {
        window.clearTimeout(reconnectTimerId);
        reconnectTimerId = null;
      }
    };

    const clearGraceTimer = () => {
      if (graceTimerId != null) {
        window.clearTimeout(graceTimerId);
        graceTimerId = null;
      }
    };

    const stopFallbackPolling = () => {
      if (fallbackPollTimerId != null) {
        window.clearInterval(fallbackPollTimerId);
        fallbackPollTimerId = null;
      }
    };

    const closeSource = () => {
      if (source) {
        source.onopen = null;
        source.onerror = null;
        source.close();
        source = null;
      }
    };

    const startFallbackPolling = () => {
      if (disposed || fallbackPollTimerId != null) return;
      setStreamState('fallback');
      fallbackPollTimerId = window.setInterval(() => {
        if (!disposed && document.visibilityState !== 'hidden') {
          callbacksRef.current.onFallbackPoll?.();
        }
      }, FALLBACK_POLL_INTERVAL_MS);
    };

    const markConnected = () => {
      if (disposed) return;
      const shouldResync = hasConnectedOnce && wasDisconnected;
      hasConnectedOnce = true;
      wasDisconnected = false;
      attempt = 0;
      clearReconnectTimer();
      clearGraceTimer();
      stopFallbackPolling();
      setStreamState('connected');
      if (shouldResync) {
        callbacksRef.current.onReconnect?.();
      }
    };

    const scheduleReconnect = () => {
      if (disposed) return;
      clearReconnectTimer();
      clearGraceTimer();
      closeSource();

      const baseDelay = Math.min(INITIAL_BACKOFF_MS * 2 ** attempt, MAX_BACKOFF_MS);
      const jitter = baseDelay * 0.2 * (Math.random() * 2 - 1);
      const delay = Math.max(1_000, Math.round(baseDelay + jitter));
      attempt += 1;

      startFallbackPolling();

      reconnectTimerId = window.setTimeout(() => {
        reconnectTimerId = null;
        if (!disposed) {
          connect();
        }
      }, delay);
    };

    const connect = () => {
      if (disposed) return;
      clearReconnectTimer();
      clearGraceTimer();
      closeSource();

      if (fallbackPollTimerId == null) {
        setStreamState(hasConnectedOnce ? 'reconnecting' : 'connecting');
      }

      let nextSource: EventSource;
      try {
        nextSource = new EventSource(`${API_BASE_URL}/stream/matches`);
      } catch {
        wasDisconnected = true;
        scheduleReconnect();
        return;
      }

      source = nextSource;

      nextSource.addEventListener('connected', () => {
        if (disposed || source !== nextSource) return;
        markConnected();
      });

      nextSource.addEventListener('match-update', (evt) => {
        if (disposed || source !== nextSource) return;
        try {
          const payload = JSON.parse((evt as MessageEvent).data) as LiveEventPayload;
          if (payload.match) {
            setLastEventAt(payload.timestamp);
            callbacksRef.current.onMatchUpdate(payload.match);
          }
        } catch {
          // Ignore malformed payloads
        }
      });

      nextSource.addEventListener('standings-update', (evt) => {
        if (disposed || source !== nextSource) return;
        try {
          const payload = JSON.parse((evt as MessageEvent).data) as LiveEventPayload;
          if (payload.competitionCode && payload.standings) {
            setLastEventAt(payload.timestamp);
            callbacksRef.current.onStandingsUpdate(payload.competitionCode, payload.standings);
          }
        } catch {
          // Ignore malformed payloads
        }
      });

      nextSource.onopen = () => {
        if (disposed || source !== nextSource) return;
        markConnected();
      };

      nextSource.onerror = () => {
        if (disposed || source !== nextSource) return;
        wasDisconnected = true;

        if (nextSource.readyState === EventSource.CLOSED) {
          // Browser stopped retrying (e.g. 429, 400, CORS, non-SSE response)
          scheduleReconnect();
          return;
        }

        if (fallbackPollTimerId == null) {
          setStreamState('reconnecting');
          if (graceTimerId == null) {
            graceTimerId = window.setTimeout(() => {
              graceTimerId = null;
              if (!disposed && source?.readyState !== EventSource.OPEN) {
                startFallbackPolling();
              }
            }, RECONNECT_GRACE_MS);
          }
        }
      };
    };

    const handleOnline = () => {
      if (disposed) return;
      if (!source || source.readyState === EventSource.CLOSED) {
        attempt = 0;
        connect();
      }
    };

    const handleVisibilityChange = () => {
      if (disposed) return;
      if (document.visibilityState === 'visible' && fallbackPollTimerId != null) {
        callbacksRef.current.onFallbackPoll?.();
      }
    };

    reconnectTriggerRef.current = () => {
      if (disposed) return;
      if (!source || source.readyState !== EventSource.OPEN) {
        attempt = 0;
        connect();
      }
    };

    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    connect();

    return () => {
      disposed = true;
      reconnectTriggerRef.current = null;
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearReconnectTimer();
      clearGraceTimer();
      stopFallbackPolling();
      closeSource();
    };
  }, []);

  return { streamState, lastEventAt, reconnectNow };
}

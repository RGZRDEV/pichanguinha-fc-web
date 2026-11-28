import { useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from '../services/api';
import type { LiveEventPayload, Match, Standing } from '../types/football';

export type StreamState = 'connecting' | 'connected' | 'reconnecting';

interface UseLiveStreamOptions {
  onMatchUpdate: (match: Match) => void;
  onStandingsUpdate: (competitionCode: string, standings: Standing[]) => void;
}

export function useLiveStream({ onMatchUpdate, onStandingsUpdate }: UseLiveStreamOptions) {
  const [streamState, setStreamState] = useState<StreamState>('connecting');
  const [lastEventAt, setLastEventAt] = useState<string | null>(null);

  const matchCbRef = useRef(onMatchUpdate);
  const standingsCbRef = useRef(onStandingsUpdate);
  matchCbRef.current = onMatchUpdate;
  standingsCbRef.current = onStandingsUpdate;

  useEffect(() => {
    const source = new EventSource(`${API_BASE_URL}/stream/matches`);

    source.addEventListener('connected', () => {
      setStreamState('connected');
    });

    source.addEventListener('match-update', (evt) => {
      try {
        const payload = JSON.parse((evt as MessageEvent).data) as LiveEventPayload;
        if (payload.match) {
          setLastEventAt(payload.timestamp);
          matchCbRef.current(payload.match);
        }
      } catch {
        // Ignore malformed payloads
      }
    });

    source.addEventListener('standings-update', (evt) => {
      try {
        const payload = JSON.parse((evt as MessageEvent).data) as LiveEventPayload;
        if (payload.competitionCode && payload.standings) {
          setLastEventAt(payload.timestamp);
          standingsCbRef.current(payload.competitionCode, payload.standings);
        }
      } catch {
        // Ignore malformed payloads
      }
    });

    source.onopen = () => {
      setStreamState('connected');
    };

    source.onerror = () => {
      setStreamState('reconnecting');
    };

    return () => {
      source.close();
    };
  }, []);

  return { streamState, lastEventAt };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Match, Standing } from '../types/football';
import { shareMatch, type MatchCenterTab } from '../utils/matchShare';
import { MatchCenterView } from './MatchCenterView';

interface MatchCenterModalProps {
  match: Match;
  standings: Standing[];
  nowMs?: number;
  onClose: () => void;
}

export function MatchCenterModal({ match, standings, nowMs, onClose }: MatchCenterModalProps) {
  const [isClosing, setIsClosing] = useState(false);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const requestClose = useCallback(() => {
    if (isClosing) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      onClose();
      return;
    }
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      onClose();
    }, 165);
  }, [isClosing, onClose]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current != null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';

    const focusRaf = window.requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        requestClose();
        return;
      }
      if (e.key === 'Tab' && sheetRef.current) {
        const focusables = sheetRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.cancelAnimationFrame(focusRaf);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      prevFocused?.focus();
    };
  }, [requestClose]);

  const handleShareFromModal = useCallback(
    (tab: MatchCenterTab) => {
      void shareMatch(match, tab).catch(() => {});
    },
    [match]
  );

  return (
    <div
      className={`mc-backdrop ${isClosing ? 'is-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={`Centro del partido: ${match.homeTeam.name} vs ${match.awayTeam.name}`}
      onClick={requestClose}
    >
      <div
        ref={sheetRef}
        className={`mc-sheet ${isClosing ? 'is-closing' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <MatchCenterView
          match={match}
          standings={standings}
          nowMs={nowMs}
          mode="modal"
          onClose={requestClose}
          onShare={handleShareFromModal}
          closeBtnRef={closeBtnRef}
        />
      </div>
    </div>
  );
}

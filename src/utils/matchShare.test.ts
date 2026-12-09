import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Match } from '../types/football';
import {
  buildMatchAbsoluteUrl,
  buildMatchPath,
  buildMatchSlug,
  formatMatchShareTitle,
  parseMatchTabParam,
  shareMatch,
} from './matchShare';

const baseMatch: Match = {
  id: 1208145,
  competitionCode: 'PD',
  competitionName: 'La Liga',
  matchday: 16,
  status: 'IN_PLAY',
  minute: 68,
  homeTeam: {
    id: 10,
    name: 'Atlético de Madrid',
    shortName: 'Atlético',
    tla: 'ATM',
    crestUrl: null,
  },
  awayTeam: {
    id: 20,
    name: 'F.C. Barcelona & Co.',
    shortName: 'Barça',
    tla: 'FCB',
    crestUrl: null,
  },
  homeScore: 2,
  awayScore: 1,
  halfTimeHomeScore: 1,
  halfTimeAwayScore: 0,
  utcDate: '2026-12-09T20:00:00Z',
  lastSyncedAt: '2026-12-09T21:15:00Z',
  statistics: [],
};

describe('matchShare utilities', () => {
  const originalShare = navigator.share;
  const originalClipboard = navigator.clipboard;

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      writable: true,
      value: originalShare,
    });
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      writable: true,
      value: originalClipboard,
    });
  });

  it('normalizes accents and special characters into clean slugs and URLs', () => {
    expect(buildMatchSlug('Atlético de Madrid', 'Barça')).toBe('atletico-de-madrid-vs-barca');
    expect(buildMatchPath(baseMatch)).toBe('/partido/1208145/atletico-vs-barca');
    expect(buildMatchPath(baseMatch, 'highlights')).toBe(
      '/partido/1208145/atletico-vs-barca?tab=highlights'
    );
    expect(buildMatchAbsoluteUrl(baseMatch, 'timeline')).toContain(
      '/partido/1208145/atletico-vs-barca?tab=timeline'
    );
    expect(parseMatchTabParam('HIGHLIGHTS')).toBe('highlights');
    expect(parseMatchTabParam('unknown')).toBeUndefined();
    expect(formatMatchShareTitle(baseMatch)).toBe('Atlético 2 - 1 Barça · La Liga');
  });

  it('uses Web Share API when supported and handles user cancellation gracefully', async () => {
    const shareMock = vi.fn().mockResolvedValueOnce(undefined);
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      writable: true,
      value: shareMock,
    });

    const outcome = await shareMatch(baseMatch, 'stats');
    expect(outcome).toBe('shared');
    expect(shareMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Atlético 2 - 1 Barça · La Liga',
        url: expect.stringContaining('/partido/1208145/atletico-vs-barca?tab=stats'),
      })
    );

    shareMock.mockRejectedValueOnce(new DOMException('Cancelled', 'AbortError'));
    expect(await shareMatch(baseMatch)).toBe('cancelled');
  });

  it('falls back cleanly to clipboard copy when Web Share API is absent', async () => {
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      writable: true,
      value: undefined,
    });
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      writable: true,
      value: { writeText },
    });

    const outcome = await shareMatch(baseMatch);
    expect(outcome).toBe('copied');
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining('/partido/1208145/atletico-vs-barca')
    );
  });
});

import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, MIN } from '../src/core/defaults';
import { presetTotalMin } from '../src/core/focus';
import { normalizeSettings } from '../src/core/settings';
import { pruneHistory } from '../src/core/storage';
import { suggestedInterval } from '../src/core/schedule';
import { weekSummary } from '../src/core/stats';
import { dayKey, formatCountdown, inQuietTime, timeOnDay } from '../src/core/time';
import type { HistoryEntry } from '../src/core/types';

const at = (s: string) => new Date(s).getTime();

describe('time', () => {
  it('uses a 04:00 day boundary', () => {
    expect(dayKey(at('2026-12-08T03:59:00'))).toBe('2026-12-07');
    expect(dayKey(at('2026-12-08T04:00:00'))).toBe('2026-12-08');
  });

  it('places early-morning clock times on the next calendar day', () => {
    expect(timeOnDay('2026-12-07', '01:00')).toBe(at('2026-12-08T01:00:00'));
    expect(timeOnDay('2026-12-07', '19:00')).toBe(at('2026-12-07T19:00:00'));
  });

  it('handles quiet times across midnight', () => {
    const r = [{ start: '23:00', end: '01:00' }];
    expect(inQuietTime(at('2026-12-07T23:30:00'), r)).toBe(true);
    expect(inQuietTime(at('2026-12-08T00:30:00'), r)).toBe(true);
    expect(inQuietTime(at('2026-12-08T01:30:00'), r)).toBe(false);
  });

  it('formats countdowns', () => {
    expect(formatCountdown(65_000)).toBe('01:05');
    expect(formatCountdown(3_700_000)).toBe('1:01:40');
  });
});

describe('settings', () => {
  it('fills missing fields and repairs invalid ones', () => {
    const s = normalizeSettings({ reminders: { move: { on: false, intervalMin: 3 } }, sound: 'yes', unknown: 1 });
    expect(s.reminders.water).toEqual(DEFAULT_SETTINGS.reminders.water);
    expect(s.sound).toBe(false);
    expect('unknown' in s).toBe(false);
    // intervalMin 3 is below the minimum: the whole reminders block falls back.
    expect(s.reminders.move.intervalMin).toBe(40);
  });

  it('returns defaults for garbage', () => {
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings('x')).toEqual(DEFAULT_SETTINGS);
  });
});

describe('misc', () => {
  it('suggests sensible longer intervals', () => {
    expect(suggestedInterval(20)).toBe(30);
    expect(suggestedInterval(40)).toBe(60);
    expect(suggestedInterval(170)).toBe(180);
  });

  it('computes preset totals including long breaks', () => {
    expect(presetTotalMin({ id: 'p', name: 'P', focusMin: 25, breakMin: 5, blocks: 4, longBreakMin: 15, longBreakEvery: 4 })).toBe(115);
    expect(presetTotalMin({ id: 'p', name: 'P', focusMin: 25, breakMin: 5, blocks: 8, longBreakMin: 15, longBreakEvery: 4 })).toBe(25 * 8 + 5 * 6 + 15);
  });

  it('prunes history older than 90 days', () => {
    const now = at('2026-12-07T12:00:00');
    const old: HistoryEntry = { ts: now - 91 * 24 * 60 * MIN, kind: 'reminder', type: 'move', action: 'done' };
    const fresh: HistoryEntry = { ts: now - 1000, kind: 'reminder', type: 'move', action: 'done' };
    expect(pruneHistory([old, fresh], now)).toEqual([fresh]);
  });

  it('weekly summary suggests a longer interval when a reminder is mostly skipped', () => {
    const now = at('2026-12-07T12:00:00');
    const h: HistoryEntry[] = [];
    for (let i = 0; i < 8; i++) h.push({ ts: now - i * 60 * MIN, kind: 'reminder', type: 'water', action: i < 6 ? 'skip' : 'done' });
    const w = weekSummary(h, DEFAULT_SETTINGS, now);
    expect(w.skipped).toBe(6);
    expect(w.suggestion).toMatch(/water reminder.*every 95 min/);
  });
});

describe('stretch by area', async () => {
  const { AREA_GROUPS, EXERCISES, pickForArea } = await import('../src/content/exercises');
  it('every area group has exercises, and picks match the area', () => {
    for (const g of Object.keys(AREA_GROUPS) as Array<keyof typeof AREA_GROUPS>) {
      const areas = AREA_GROUPS[g].areas;
      for (let i = 0; i < 10; i++) {
        const e = pickForArea(g, [], () => i / 10);
        expect(e.focus.some((a) => areas.includes(a))).toBe(true);
      }
    }
  });
  it('avoids recent exercises when it can', () => {
    const neckAll = EXERCISES.filter((e) => e.focus.some((a) => a === 'neck' || a === 'shoulders')).map((e) => e.id);
    const avoid = neckAll.slice(0, -1);
    expect(pickForArea('neck', avoid, () => 0).id).toBe(neckAll[neckAll.length - 1]);
  });
  it('every exercise has an animation', async () => {
    const { ANIMATIONS } = await import('../src/ui/figure/animations');
    for (const e of EXERCISES) expect(ANIMATIONS[e.id], e.id).toBeDefined();
  });
});

describe('posture', () => {
  it('has guided posture exercises and a desk setup score', async () => {
    const { exercisesOf, pickPersonal } = await import('../src/content/exercises');
    const { DESK_ITEMS, deskScore } = await import('../src/content/desk');
    expect(exercisesOf('posture').map((e) => e.id)).toEqual(['posture-reset', 'stand-reset']);
    const prefs = { focusAreas: [], liked: [], disliked: ['posture-reset'] };
    expect(pickPersonal('posture', prefs).id).toBe('stand-reset');

    expect(DESK_ITEMS).toHaveLength(6);
    const r = deskScore({ screen: 'yes', distance: 'no', back: 'yes' });
    expect(r).toMatchObject({ good: 2, total: 6 });
    expect(r.todo.map((i) => i.id)).toEqual(['distance']);
  });

  it('keeps desk check answers through settings validation', () => {
    const s = normalizeSettings({ ...DEFAULT_SETTINGS, deskCheck: { answers: { screen: 'no', bogus: 'yes' }, doneAt: 5 } });
    expect(s.deskCheck.doneAt).toBe(5);
    expect(s.deskCheck.answers.screen).toBe('no');
  });
});

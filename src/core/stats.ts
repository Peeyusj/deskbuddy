import { MIN } from './defaults';
import { dayKey } from './time';
import { REMINDER_TYPES, type HistoryEntry, type ReminderAction, type ReminderType, type Settings } from './types';

export type ActionCounts = Record<ReminderAction, number>;

const emptyCounts = (): ActionCounts => ({ done: 0, skip: 0, snooze: 0, auto_away: 0, missed: 0 });

export interface DayStats {
  key: string;
  total: ActionCounts;
  byType: Record<ReminderType, ActionCounts>;
  focusMin: number;
  focusSessions: number;
}

function newDay(key: string): DayStats {
  return {
    key,
    total: emptyCounts(),
    byType: { move: emptyCounts(), posture: emptyCounts(), eyes: emptyCounts(), water: emptyCounts() },
    focusMin: 0,
    focusSessions: 0,
  };
}

function addEntry(d: DayStats, e: HistoryEntry) {
  if (e.kind === 'reminder') {
    d.total[e.action] += 1;
    d.byType[e.type][e.action] += 1;
  } else if (e.kind === 'focus') {
    d.focusMin += e.focusMin;
    d.focusSessions += 1;
  }
}

export function statsForDay(history: HistoryEntry[], key: string): DayStats {
  const d = newDay(key);
  for (const e of history) if (dayKey(e.ts) === key) addEntry(d, e);
  return d;
}

export function todayStats(history: HistoryEntry[], now: number): DayStats {
  return statsForDay(history, dayKey(now));
}

/** One DayStats per day for the last `days` days, oldest first. */
export function dailySeries(history: HistoryEntry[], now: number, days: number): DayStats[] {
  const keys: string[] = [];
  for (let i = days - 1; i >= 0; i--) keys.push(dayKey(now - i * 24 * 60 * MIN));
  const map = new Map(keys.map((k) => [k, newDay(k)]));
  for (const e of history) {
    const d = map.get(dayKey(e.ts));
    if (d) addEntry(d, e);
  }
  return keys.map((k) => map.get(k)!);
}

export interface WeekSummary {
  days: number;
  byType: Record<ReminderType, ActionCounts>;
  breaksTaken: number;
  awayBreaks: number;
  skipped: number;
  focusMin: number;
  focusSessions: number;
  workDays: number;
  avgDayMin: number;
  /** Rule-based schedule suggestion (the AI only rephrases it). */
  suggestion: string | null;
  facts: string[];
}

export function weekSummary(history: HistoryEntry[], settings: Settings, now: number): WeekSummary {
  const series = dailySeries(history, now, 7);
  const byType = { move: emptyCounts(), posture: emptyCounts(), eyes: emptyCounts(), water: emptyCounts() };
  let focusMin = 0;
  let focusSessions = 0;
  for (const d of series) {
    for (const t of REMINDER_TYPES) {
      for (const a of Object.keys(d.byType[t]) as ReminderAction[]) byType[t][a] += d.byType[t][a];
    }
    focusMin += d.focusMin;
    focusSessions += d.focusSessions;
  }
  const cutoff = now - 7 * 24 * 60 * MIN;
  const daysLogged = history.filter((e): e is Extract<HistoryEntry, { kind: 'day' }> => e.kind === 'day' && e.ts >= cutoff);
  const avgDayMin = daysLogged.length
    ? Math.round(daysLogged.reduce((sum, e) => sum + (e.endedAt - e.startedAt), 0) / daysLogged.length / MIN)
    : 0;

  const sum = (a: ReminderAction) => REMINDER_TYPES.reduce((n, t) => n + byType[t][a], 0);
  const breaksTaken = sum('done');
  const awayBreaks = sum('auto_away');
  const skipped = sum('skip') + sum('missed');

  // Rule-based suggestion: a reminder skipped more often than taken gets a longer interval.
  let suggestion: string | null = null;
  for (const t of REMINDER_TYPES) {
    const c = byType[t];
    const answered = c.done + c.skip + c.missed;
    if (!settings.reminders[t].on || answered < 6) continue;
    const skipRate = (c.skip + c.missed) / answered;
    if (skipRate > 0.5) {
      const label = t === 'move' ? 'move' : t === 'eyes' ? 'look-away' : t === 'posture' ? 'posture' : 'water';
      const next = Math.min(180, settings.reminders[t].intervalMin + 20);
      suggestion = `The ${label} reminder was skipped more often than taken. Try every ${next} min instead of ${settings.reminders[t].intervalMin}.`;
      break;
    }
  }

  const facts: string[] = [];
  facts.push(`Breaks taken: ${breaksTaken} (move ${byType.move.done}, posture ${byType.posture.done}, eyes ${byType.eyes.done}, water ${byType.water.done}).`);
  if (awayBreaks) facts.push(`Time away from the desk counted as a break ${awayBreaks} times.`);
  facts.push(`Skipped or missed: ${skipped}.`);
  if (focusSessions) facts.push(`Focus sessions: ${focusSessions}, ${focusMin} minutes in total.`);
  if (daysLogged.length) facts.push(`Work days tracked: ${daysLogged.length}, average length ${Math.round(avgDayMin / 6) / 10} hours.`);

  return {
    days: 7,
    byType,
    breaksTaken,
    awayBreaks,
    skipped,
    focusMin,
    focusSessions,
    workDays: daysLogged.length,
    avgDayMin,
    suggestion,
    facts,
  };
}

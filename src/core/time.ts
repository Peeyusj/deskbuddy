import { MIN, RULES } from './defaults';
import type { TimeRange } from './types';

const HM = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isHM(value: string): boolean {
  return HM.test(value);
}

/** "HH:MM" → minutes after midnight. */
export function parseHM(value: string): number {
  const m = HM.exec(value);
  if (!m) throw new Error(`Bad time "${value}"`);
  return Number(m[1]) * 60 + Number(m[2]);
}

export function toHM(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

/** The "day" a moment belongs to. Days start at 04:00 so late nights count as the same day. */
export function dayKey(now: number): string {
  const d = new Date(now - RULES.dayBoundaryHour * 60 * MIN);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function keyToDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function weekdayOfKey(key: string): number {
  return keyToDate(key).getDay();
}

/**
 * Epoch ms of a clock time within a day key. Times before the day boundary
 * (e.g. "01:00") fall on the next calendar day, because they belong to the same work day.
 */
export function timeOnDay(key: string, hm: string): number {
  const base = keyToDate(key);
  const mins = parseHM(hm);
  const d = new Date(base);
  if (mins < RULES.dayBoundaryHour * 60) d.setDate(d.getDate() + 1);
  d.setHours(Math.floor(mins / 60), mins % 60, 0, 0);
  return d.getTime();
}

/** Minutes after local midnight. */
export function minutesOfDay(now: number): number {
  const d = new Date(now);
  return d.getHours() * 60 + d.getMinutes();
}

export function inRange(now: number, range: TimeRange): boolean {
  const m = minutesOfDay(now);
  const s = parseHM(range.start);
  const e = parseHM(range.end);
  if (s === e) return false;
  return s < e ? m >= s && m < e : m >= s || m < e;
}

export function inQuietTime(now: number, ranges: TimeRange[]): boolean {
  return ranges.some((r) => isHM(r.start) && isHM(r.end) && inRange(now, r));
}

export function formatClock(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

/** "12 min", "1 h 5 min", "now". */
export function formatDuration(ms: number): string {
  if (ms <= 30_000) return 'now';
  const totalMin = Math.round(ms / MIN);
  if (totalMin < 60) return `${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** "04:59" style countdown. */
export function formatCountdown(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

import { MIN, RULES } from './defaults';
import { dayKey, isHM, timeOnDay, weekdayOfKey } from './time';
import type { DaySession, Runtime, Settings } from './types';

export function isWorkDay(settings: Settings, key: string): boolean {
  return settings.workDays.includes(weekdayOfKey(key));
}

export type DayPlan =
  | { canStart: true; endsAt: number }
  | { canStart: false; reason: 'disabled' | 'not-work-day' | 'before-start' | 'after-end' };

/** Whether an automatic day session may start right now, and when it would end. */
export function planDay(settings: Settings, now: number): DayPlan {
  if (!settings.enabled) return { canStart: false, reason: 'disabled' };
  const key = dayKey(now);
  if (!isWorkDay(settings, key)) return { canStart: false, reason: 'not-work-day' };

  if (settings.dayMode === 'fixed') {
    const start = timeOnDay(key, settings.workHours.start);
    let end = timeOnDay(key, settings.workHours.end);
    if (end <= start) end += 24 * 60 * MIN;
    if (now < start) return { canStart: false, reason: 'before-start' };
    if (now >= end) return { canStart: false, reason: 'after-end' };
    return { canStart: true, endsAt: end };
  }

  let endsAt = now + settings.autoDay.lengthMin * MIN;
  const latest = settings.autoDay.latestEnd;
  if (latest && isHM(latest)) {
    const latestAt = timeOnDay(key, latest);
    if (now >= latestAt) return { canStart: false, reason: 'after-end' };
    endsAt = Math.min(endsAt, latestAt);
  }
  return { canStart: true, endsAt };
}

export function isSessionActive(session: DaySession | null, now: number): session is DaySession {
  return !!session && session.endedAt === null && now >= session.startedAt && now < session.endsAt;
}

/** A session (open or ended) already exists for today's day key. */
export function hasSessionToday(runtime: Runtime, now: number): boolean {
  return runtime.daySession?.date === dayKey(now);
}

/**
 * Long absence late in the day means the person has gone home. End the day at
 * the moment they left instead of reminding them when they come back tomorrow.
 */
export function wentHome(session: DaySession, awayStartedAt: number, now: number): boolean {
  if (now - awayStartedAt < RULES.goneHomeAwayMs) return false;
  const length = session.endsAt - session.startedAt;
  return awayStartedAt - session.startedAt >= length * RULES.goneHomeDayFraction;
}

/** Human-readable explanation for the popup when no session is running. */
export function describeNoSession(settings: Settings, runtime: Runtime, now: number): string {
  const s = runtime.daySession;
  if (!settings.enabled) return 'Reminders are turned off.';
  if (s && s.date === dayKey(now) && s.endedAt !== null) {
    return s.endedBy === 'user' ? 'You ended your day.' : 'Your day has ended.';
  }
  const plan = planDay(settings, now);
  if (plan.canStart) return 'Your day starts when you next use the computer.';
  switch (plan.reason) {
    case 'not-work-day':
      return 'Today is not a work day.';
    case 'before-start':
      return `Your day starts at ${settings.workHours.start}.`;
    case 'after-end':
      return 'Outside your work hours.';
    default:
      return 'Reminders are turned off.';
  }
}

export function dayLengthLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

import { MIN, RULES } from './defaults';
import { REMINDER_TYPES, type ReminderType, type Runtime, type Settings } from './types';

export function intervalMs(settings: Settings, type: ReminderType): number {
  return (settings.testMode ? 1 : settings.reminders[type].intervalMin) * MIN;
}

export function snoozeMs(settings: Settings): number {
  return settings.testMode ? MIN : RULES.snoozeMs;
}

export function enabledTypes(settings: Settings): ReminderType[] {
  return REMINDER_TYPES.filter((t) => settings.reminders[t].on);
}

export const emptySchedule = (): Runtime['nextDueAt'] => ({ move: null, posture: null, eyes: null, water: null });

/**
 * True when the posture check will wait and join a move break that is due
 * soon after it, so the person isn't interrupted twice within a few minutes.
 */
export function postureJoinsMove(settings: Settings, runtime: Runtime): boolean {
  const p = runtime.nextDueAt.posture;
  const m = runtime.nextDueAt.move;
  if (!settings.reminders.posture.on || !settings.reminders.move.on || p === null || m === null) return false;
  return m >= p && m - p <= RULES.postureJoinsMoveMs;
}

/** When a reminder will actually arrive (a posture check joining a move break arrives with it). */
export function effectiveDueAt(settings: Settings, runtime: Runtime, type: ReminderType): number | null {
  if (type === 'posture' && postureJoinsMove(settings, runtime)) return runtime.nextDueAt.move;
  return runtime.nextDueAt[type];
}

/** Reminders whose time has come. */
export function dueTypes(settings: Settings, runtime: Runtime, now: number): ReminderType[] {
  return enabledTypes(settings).filter((t) => {
    const at = runtime.nextDueAt[t];
    return at !== null && at <= now;
  });
}

/** Reminders due now or within the merge window, so two reminders never arrive minutes apart. */
export function mergedDueTypes(settings: Settings, runtime: Runtime, now: number): ReminderType[] {
  return dueTypes(settings, runtime, now + RULES.mergeWindowMs);
}

/** Fresh schedule: every enabled reminder one full interval from now. */
export function freshSchedule(settings: Settings, now: number): Runtime['nextDueAt'] {
  const next = emptySchedule();
  for (const t of enabledTypes(settings)) next[t] = now + intervalMs(settings, t);
  return next;
}

/** The soonest upcoming reminder, for the popup. */
export function nextUp(
  settings: Settings,
  runtime: Runtime,
): { type: ReminderType; at: number } | null {
  let best: { type: ReminderType; at: number } | null = null;
  for (const t of enabledTypes(settings)) {
    const at = effectiveDueAt(settings, runtime, t);
    if (at !== null && (!best || at < best.at)) best = { type: t, at };
  }
  return best;
}

/** Suggested longer interval after repeated skips. */
export function suggestedInterval(current: number): number {
  const bumped = current < 30 ? current + 10 : current + 20;
  return Math.min(180, Math.round(bumped / 5) * 5);
}

export const TYPE_LABEL: Record<ReminderType, string> = {
  move: 'Move',
  posture: 'Posture',
  eyes: 'Look away',
  water: 'Water',
};

/**
 * The engine as a pure function: (settings, runtime, now, idle) + event → new runtime + effects.
 *
 * The service worker is killed constantly, so nothing is kept in memory. Every event
 * loads state from storage, runs through here, saves the result and performs the
 * effects (notifications, windows, history). This file has no chrome.* calls, so the
 * whole behaviour is unit-testable.
 */
import { MIN, RULES } from './defaults';
import { breakMinAfter, createFocusRun, plannedFocusMin, summarize } from './focus';
import {
  dueTypes,
  emptySchedule,
  enabledTypes,
  freshSchedule,
  intervalMs,
  mergedDueTypes,
  postureJoinsMove,
  snoozeMs,
  suggestedInterval,
} from './schedule';
import { hasSessionToday, isSessionActive, planDay, wentHome } from './session';
import { dayKey, inQuietTime, isHM, timeOnDay } from './time';
import { REMINDER_TYPES } from './types';
import type {
  ActiveBreak,
  BreakSource,
  Effect,
  EngineEvent,
  HistoryEntry,
  IdleState,
  NotificationAction,
  NotificationId,
  ReminderType,
  Runtime,
  Settings,
} from './types';

export interface EngineInput {
  settings: Settings;
  runtime: Runtime;
  now: number;
  /** Idle state with a short (15 s) threshold, or the state from an idle event. */
  idle: IdleState;
}

export interface EngineOutput {
  runtime: Runtime;
  effects: Effect[];
}

interface Ctx {
  s: Settings;
  r: Runtime;
  now: number;
  idle: IdleState;
  fx: Effect[];
}

export function reduce(input: EngineInput, event: EngineEvent): EngineOutput {
  const c: Ctx = {
    s: input.settings,
    r: structuredClone(input.runtime),
    now: input.now,
    idle: input.idle,
    fx: [],
  };
  housekeeping(c);

  switch (event.type) {
    case 'tick':
      tick(c);
      break;
    case 'idleChanged':
      c.idle = event.state;
      idleChanged(c, event.state);
      break;
    case 'openBreak':
      openBreak(c);
      break;
    case 'breakOpened':
      if (c.r.activeBreak) c.r.activeBreak.windowId = event.windowId;
      else c.fx.push({ kind: 'closeWindow', windowId: event.windowId });
      break;
    case 'breakDone':
      breakDone(c, event.types, event.exercises);
      break;
    case 'breakSkip':
      breakSkip(c, event.types);
      break;
    case 'breakSnooze':
      breakSnooze(c, event.types);
      break;
    case 'breakWindowClosed':
      breakWindowClosed(c, event.windowId);
      break;
    case 'notificationDismissed':
      notificationDismissed(c, event.id);
      break;
    case 'notificationAction':
      notificationAction(c, event.action);
      break;
    case 'notificationButton': {
      const action = c.r.notifActions[event.id]?.[event.index];
      if (action) notificationAction(c, action);
      break;
    }
    case 'manualBreak':
      if (!c.r.activeBreak) {
        c.r.activeBreak = {
          types: [event.area === 'eyes' ? 'eyes' : 'move'],
          firedAt: c.now,
          source: 'manual',
          windowId: null,
          ...(event.area ? { area: event.area } : {}),
        };
      }
      openBreak(c);
      break;
    case 'testNotification':
      notify(c, 'info', 'This is a DeskBuddy reminder', 'If you can see this, reminders will reach you. You can close it.', []);
      break;
    case 'setDnd':
      setDnd(c, event.minutes);
      break;
    case 'startDay':
      startDayManually(c);
      break;
    case 'endDay':
      if (isSessionActive(c.r.daySession, c.now)) endDay(c, 'user', c.now);
      break;
    case 'startFocus':
      startFocus(c, event);
      break;
    case 'pauseFocus':
      if (c.r.focus && c.r.focus.pausedAt === null) c.r.focus.pausedAt = c.now;
      break;
    case 'resumeFocus':
      resumeFocus(c);
      break;
    case 'skipFocusBreak':
      if (c.r.focus?.phase === 'break') {
        c.r.focus.phaseEndsAt = c.now;
        c.r.focus.pausedAt = null;
        advanceFocus(c, true);
      }
      break;
    case 'endFocus':
      if (c.r.focus) finishFocus(c, c.now, false, false);
      break;
    case 'acceptSuggestion': {
      const sg = c.r.suggestion;
      if (sg) {
        c.fx.push({ kind: 'setReminderInterval', type: sg.type, intervalMin: sg.toMin });
        c.r.skipStreak[sg.type] = 0;
        c.r.suggestion = null;
      }
      break;
    }
    case 'dismissSuggestion':
      if (c.r.suggestion) c.r.skipStreak[c.r.suggestion.type] = 0;
      c.r.suggestion = null;
      break;
    case 'dismissFocusSummary':
      c.r.lastFocusSummary = null;
      break;
    case 'settingsChanged':
      settingsChanged(c, event.prev);
      break;
  }

  return { runtime: c.r, effects: c.fx };
}

// ───────────────────────────── helpers ─────────────────────────────

function sessionActive(c: Ctx): boolean {
  return isSessionActive(c.r.daySession, c.now);
}

function log(c: Ctx, entries: HistoryEntry[]) {
  if (entries.length) c.fx.push({ kind: 'log', entries });
}

function notify(c: Ctx, id: NotificationId, title: string, message: string, actions: NotificationAction[]) {
  c.r.notifActions[id] = actions;
  c.fx.push({ kind: 'notify', id, title, message, actions, chime: c.s.sound });
}

/** A message with no buttons: a notification, or a small window in window style. */
function tell(c: Ctx, id: NotificationId, title: string, message: string) {
  if (c.s.reminderStyle === 'window') c.fx.push({ kind: 'notice', title, message, chime: c.s.sound });
  else notify(c, id, title, message, []);
}

function clearNotification(c: Ctx, id: NotificationId) {
  delete c.r.notifActions[id];
  c.fx.push({ kind: 'clearNotification', id });
}

/** Restart a reminder's interval from now (only while a day session runs). */
function resetType(c: Ctx, t: ReminderType) {
  c.r.nextDueAt[t] =
    c.s.reminders[t].on && sessionActive(c) ? c.now + intervalMs(c.s, t) : null;
}

function clearActiveBreak(c: Ctx, closeWindow: boolean) {
  const ab = c.r.activeBreak;
  if (!ab) return;
  if (closeWindow && ab.windowId !== null) c.fx.push({ kind: 'closeWindow', windowId: ab.windowId });
  clearNotification(c, ab.source === 'focus' ? 'focus' : 'break');
  c.r.activeBreak = null;
}

function housekeeping(c: Ctx) {
  const { r, now } = c;
  if (r.dndUntil !== null && r.dndUntil <= now) r.dndUntil = null;
  if (r.graceUntil !== null && r.graceUntil <= now) r.graceUntil = null;
  const s = r.daySession;
  if (s && s.endedAt === null && now >= s.endsAt) endDay(c, 'time', s.endsAt);
}

function startDaySession(c: Ctx, endsAt: number, manual: boolean) {
  c.r.daySession = {
    date: dayKey(c.now),
    startedAt: c.now,
    endsAt,
    endedAt: null,
    endedBy: null,
    manual,
  };
  c.r.nextDueAt = freshSchedule(c.s, c.now);
  c.r.pendingSince = null;
}

function endDay(c: Ctx, by: 'time' | 'user' | 'away', at: number) {
  const s = c.r.daySession;
  if (!s || s.endedAt !== null) return;
  s.endedAt = at;
  s.endedBy = by;
  log(c, [{ ts: at, kind: 'day', startedAt: s.startedAt, endedAt: at, endedBy: by }]);
  c.r.nextDueAt = emptySchedule();
  c.r.pendingSince = null;
  if (c.r.activeBreak?.source === 'reminder') clearActiveBreak(c, true);
}

function maybeAutoStart(c: Ctx) {
  if (c.idle !== 'active') return;
  // Test mode ignores work days and hours, so trying DeskBuddy out works on a weekend or at night.
  // "End my day" is still respected.
  const endedByUser = c.r.daySession?.endedBy === 'user' && c.r.daySession.date === dayKey(c.now);
  if (c.s.testMode && !sessionActive(c) && !endedByUser) {
    startDayManually(c);
    return;
  }
  if (sessionActive(c) || hasSessionToday(c.r, c.now)) return;
  const plan = planDay(c.s, c.now);
  if (plan.canStart) startDaySession(c, plan.endsAt, false);
}

export function breakCopy(types: ReminderType[]): { title: string; message: string } {
  const has = (t: ReminderType) => types.includes(t);
  if (types.length === 1) {
    if (has('move')) return { title: 'Time to move', message: 'Stand up for a minute. A short stretch is ready.' };
    if (has('eyes')) return { title: 'Rest your eyes', message: 'Look at something far away for 20 seconds.' };
    if (has('posture')) return { title: 'Posture check', message: '20 seconds: sit back, feet flat, shoulders down.' };
    return { title: 'Water break', message: 'Have a glass of water.' };
  }
  const parts: string[] = [];
  if (has('move')) parts.push('a quick stretch');
  if (has('eyes')) parts.push('a rest for your eyes');
  if (has('water')) parts.push('a glass of water');
  if (has('posture')) parts.push('a posture check');
  const message = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}.` : `${parts[0]}.`;
  return { title: 'Time for a short break', message: message[0].toUpperCase() + message.slice(1) };
}

// ───────────────────────────── tick ─────────────────────────────

function tick(c: Ctx) {
  const { s, r, now } = c;
  if (!s.enabled) return;
  maybeAutoStart(c);

  if (r.focus) {
    advanceFocus(c, false);
    return;
  }

  checkStaleBreak(c);

  if (!sessionActive(c)) return;
  // A reminder that is on but has no time yet (e.g. new after an update) starts counting now.
  for (const t of enabledTypes(s)) if (r.nextDueAt[t] === null) r.nextDueAt[t] = now + intervalMs(s, t);
  if (r.dndUntil !== null) return;
  if (inQuietTime(now, s.quietTimes)) return;
  if (r.graceUntil !== null) return;
  if (r.activeBreak) return; // never stack

  const due = dueTypes(s, r, now);
  // A lone posture check waits for a move break that's only minutes away, and joins it.
  if (due.length === 1 && due[0] === 'posture' && postureJoinsMove(s, r)) {
    r.pendingSince = null;
    return;
  }
  if (!due.length) {
    r.pendingSince = null;
    return;
  }
  if (c.idle === 'locked') return;

  // Prefer a natural pause (no keyboard/mouse for 15 s); otherwise fire after a short wait.
  if (r.pendingSince === null) r.pendingSince = now;
  const maxWait = s.testMode ? 0 : RULES.naturalPauseMaxWaitMs;
  if (c.idle !== 'idle' && now - r.pendingSince < maxWait) return;

  fireReminder(c, mergedDueTypes(s, r, now));
}

function fireReminder(c: Ctx, types: ReminderType[]) {
  c.r.activeBreak = { types, firedAt: c.now, source: 'reminder', windowId: null };
  c.r.pendingSince = null;
  if (c.s.reminderStyle === 'window') {
    // A small DeskBuddy window that asks first, for people whose notifications are hidden.
    c.fx.push({ kind: 'openBreak', types, source: 'reminder', prompt: true });
    return;
  }
  const { title, message } = breakCopy(types);
  const onlyWater = types.length === 1 && types[0] === 'water';
  notify(c, 'break', title, message, onlyWater ? ['done', 'snooze'] : ['start', 'snooze']);
}

function checkStaleBreak(c: Ctx) {
  const ab = c.r.activeBreak;
  if (!ab || ab.source === 'focus') return;
  if (c.r.awayStartedAt !== null) return; // the away handler will resolve it
  const limit = ab.windowId !== null ? RULES.windowStaleMs : RULES.missedAfterMs;
  if (c.now - ab.firedAt < limit) return;
  if (ab.source === 'reminder') {
    log(c, ab.types.map((t) => ({ ts: c.now, kind: 'reminder' as const, type: t, action: 'missed' as const })));
    for (const t of ab.types) resetType(c, t);
  }
  clearActiveBreak(c, true);
}

// ───────────────────────────── away ─────────────────────────────

function idleChanged(c: Ctx, state: IdleState) {
  const { s, r, now } = c;
  if (state !== 'active') {
    if (r.awayStartedAt === null) {
      // "idle" is reported after the detection interval has already passed.
      r.awayStartedAt = state === 'idle' ? now - RULES.idleDetectionSec * 1000 : now;
      r.awayLocked = false;
    }
    if (state === 'locked') r.awayLocked = true;
    return;
  }

  const leftAt = r.awayStartedAt;
  // Locking the screen means you got up. Merely not touching the keyboard may
  // just be reading or a video, so that has to last longer to count as a break.
  const breakAfter = r.awayLocked ? RULES.awayBreakMs : RULES.idleBreakMs;
  r.awayStartedAt = null;
  r.awayLocked = false;

  if (leftAt !== null && s.enabled) {
    const session = r.daySession;
    if (session && isSessionActive(session, leftAt) && !session.manual && wentHome(session, leftAt, now)) {
      endDay(c, 'away', leftAt);
    } else if (now - leftAt >= breakAfter && s.awayCountsAsBreak && sessionActive(c) && !r.focus) {
      const covered = enabledTypes(s).filter((t) => t !== 'water');
      log(c, covered.map((t) => ({ ts: now, kind: 'reminder' as const, type: t, action: 'auto_away' as const })));
      for (const t of covered) {
        resetType(c, t);
        r.skipStreak[t] = 0;
      }
      // An unanswered reminder is resolved by the time away. Water stays due and
      // will come back, merged, after the grace period.
      if (r.activeBreak?.source === 'reminder') clearActiveBreak(c, true);
      r.graceUntil = now + RULES.graceMs;
      r.pendingSince = null;
    }
  }

  maybeAutoStart(c);
}

// ───────────────────────────── break actions ─────────────────────────────

function openBreak(c: Ctx) {
  let ab = c.r.activeBreak;
  if (!ab) {
    ab = { types: ['move'], firedAt: c.now, source: 'manual', windowId: null };
    c.r.activeBreak = ab;
  }
  if (ab.windowId !== null) c.fx.push({ kind: 'focusWindow', windowId: ab.windowId });
  else c.fx.push({ kind: 'openBreak', types: ab.types, source: ab.source, ...(ab.area ? { area: ab.area } : {}) });
  clearNotification(c, ab.source === 'focus' ? 'focus' : 'break');
}

function breakDone(c: Ctx, types: ReminderType[], exercises?: Partial<Record<ReminderType, string>>) {
  const { r, now } = c;
  log(
    c,
    types.map((t) => ({
      ts: now,
      kind: 'reminder' as const,
      type: t,
      action: 'done' as const,
      ...(exercises?.[t] ? { exerciseId: exercises[t] } : {}),
    })),
  );
  for (const t of types) {
    resetType(c, t);
    r.skipStreak[t] = 0;
  }
  const ids = Object.values(exercises ?? {}).filter((x): x is string => !!x);
  r.recentExercises = [...ids, ...r.recentExercises.filter((x) => !ids.includes(x))].slice(0, 6);
  if (r.activeBreak?.source === 'focus' && r.focus?.phase === 'break') {
    r.focus.breaksTaken += 1;
  }
  clearActiveBreak(c, false);
  r.pendingSince = null;
}

function breakSkip(c: Ctx, types: ReminderType[]) {
  const { r, now } = c;
  const source: BreakSource = r.activeBreak?.source ?? 'reminder';
  if (source === 'reminder') {
    log(c, types.map((t) => ({ ts: now, kind: 'reminder' as const, type: t, action: 'skip' as const })));
    for (const t of types) {
      resetType(c, t);
      r.skipStreak[t] += 1;
      if (r.skipStreak[t] >= RULES.skipsBeforeSuggestion && !r.suggestion) {
        const from = c.s.reminders[t].intervalMin;
        const to = suggestedInterval(from);
        if (to > from) r.suggestion = { type: t, fromMin: from, toMin: to };
      }
    }
  }
  clearActiveBreak(c, false);
  r.pendingSince = null;
}

function breakSnooze(c: Ctx, types: ReminderType[]) {
  const { r, now } = c;
  log(c, types.map((t) => ({ ts: now, kind: 'reminder' as const, type: t, action: 'snooze' as const })));
  for (const t of types) {
    if (c.s.reminders[t].on) r.nextDueAt[t] = now + snoozeMs(c.s);
  }
  clearActiveBreak(c, false);
  r.pendingSince = null;
}

function breakWindowClosed(c: Ctx, windowId: number) {
  const ab = c.r.activeBreak;
  if (!ab || ab.windowId !== windowId) return;
  if (ab.source === 'reminder') breakSkip(c, ab.types);
  else if (ab.source === 'manual') c.r.activeBreak = null;
  else ab.windowId = null; // focus break keeps running
}

function notificationDismissed(c: Ctx, id: NotificationId) {
  const ab = c.r.activeBreak;
  delete c.r.notifActions[id];
  if (id === 'break' && ab?.source === 'reminder' && ab.windowId === null) breakSkip(c, ab.types);
}

function notificationAction(c: Ctx, action: NotificationAction) {
  const ab: ActiveBreak | null = c.r.activeBreak;
  switch (action) {
    case 'start':
    case 'openFocusBreak':
      openBreak(c);
      break;
    case 'done':
      if (ab) breakDone(c, ab.types);
      break;
    case 'snooze':
      if (ab) breakSnooze(c, ab.types);
      break;
    case 'skipFocusBreak':
      if (c.r.focus?.phase === 'break') {
        c.r.focus.phaseEndsAt = c.now;
        advanceFocus(c, true);
      }
      break;
  }
}

function setDnd(c: Ctx, minutes: number | null) {
  if (c.r.focus) return;
  c.r.dndUntil = minutes ? c.now + minutes * MIN : null;
  if (minutes && c.r.activeBreak?.source === 'reminder') clearActiveBreak(c, true);
  c.r.pendingSince = null;
}

function startDayManually(c: Ctx) {
  if (sessionActive(c)) return;
  const plan = planDay(c.s, c.now);
  const isFreshDay = !hasSessionToday(c.r, c.now);
  if (plan.canStart && isFreshDay) startDaySession(c, plan.endsAt, false);
  else startDaySession(c, c.now + RULES.manualSessionMs, true);
}

// ───────────────────────────── focus ─────────────────────────────

function startFocus(c: Ctx, event: Extract<EngineEvent, { type: 'startFocus' }>) {
  const { r } = c;
  if (r.focus) finishFocus(c, c.now, false, false);
  if (r.activeBreak) clearActiveBreak(c, true);
  r.focus = createFocusRun(event.preset, c.now);
  r.dndUntil = null;
  r.lastFocusSummary = null;
  r.pendingSince = null;
}

function resumeFocus(c: Ctx) {
  const f = c.r.focus;
  if (!f || f.pausedAt === null) return;
  const delta = c.now - f.pausedAt;
  f.phaseStartedAt += delta;
  f.phaseEndsAt += delta;
  f.pausedAt = null;
}

/** Move the focus run forward through any phases that have ended. */
function advanceFocus(c: Ctx, userInitiated: boolean) {
  const { r, now } = c;
  const f = r.focus;
  if (!f || f.pausedAt !== null) return;

  // The computer slept through the session: close it quietly.
  if (now - f.phaseEndsAt > RULES.focusStaleMs) {
    finishFocus(c, f.phaseEndsAt, false, false);
    return;
  }

  let entered: 'break' | 'work' | null = null;
  let guard = 0;
  while (now >= f.phaseEndsAt && guard++ < 100) {
    if (f.phase === 'work') {
      if (f.blockIndex + 1 >= f.blocks) {
        // summarize() counts the running block itself.
        finishFocus(c, f.phaseEndsAt, true, !userInitiated);
        return;
      }
      f.focusMs += f.phaseEndsAt - f.phaseStartedAt;
      const len = breakMinAfter(f, f.blockIndex) * MIN;
      f.phase = 'break';
      f.phaseStartedAt = f.phaseEndsAt;
      f.phaseEndsAt += len;
      entered = 'break';
    } else {
      endFocusBreak(c);
      f.blockIndex += 1;
      f.phase = 'work';
      f.phaseStartedAt = f.phaseEndsAt;
      f.phaseEndsAt += f.focusMin * MIN;
      entered = 'work';
    }
  }

  if (entered === 'break') startFocusBreak(c, !userInitiated);
  else if (entered === 'work' && !userInitiated) {
    tell(c, 'focus', 'Break is over', `Block ${f.blockIndex + 1} of ${f.blocks}. ${f.focusMin} minutes of focus.`);
  }
}

function startFocusBreak(c: Ctx, withNotification: boolean) {
  const { s, r } = c;
  const f = r.focus!;
  // Reminders that came due during the block (or will during the break) are folded in.
  const held = dueTypes(s, r, f.phaseEndsAt);
  const types: ReminderType[] = held.some((t) => t === 'move' || t === 'eyes') ? held : ['move', ...held];
  r.activeBreak = { types, firedAt: c.now, source: 'focus', windowId: null };
  if (withNotification && s.reminderStyle === 'window') {
    // Notifications may be hidden by the OS: open the break window, which asks first.
    c.fx.push({ kind: 'openBreak', types, source: 'focus', prompt: true });
  } else if (withNotification) {
    const mins = Math.round((f.phaseEndsAt - f.phaseStartedAt) / MIN);
    notify(
      c,
      'focus',
      `Block ${f.blockIndex + 1} of ${f.blocks} done`,
      `Take ${mins} minute${mins === 1 ? '' : 's'}. A short stretch is ready.`,
      ['openFocusBreak', 'skipFocusBreak'],
    );
  }
}

function endFocusBreak(c: Ctx) {
  const ab = c.r.activeBreak;
  if (ab?.source !== 'focus') return;
  // The focus break counts as a break for anything that was waiting.
  for (const t of ab.types) {
    const at = c.r.nextDueAt[t];
    if (at !== null && at <= c.now) resetType(c, t);
  }
  clearActiveBreak(c, true);
}

function finishFocus(c: Ctx, at: number, completed: boolean, withNotification: boolean) {
  const { r } = c;
  const f = r.focus;
  if (!f) return;
  const summary = summarize(f, at, completed);
  log(c, [
    {
      ts: at,
      kind: 'focus',
      name: f.name,
      plannedMin: plannedFocusMin(f),
      focusMin: summary.focusMin,
      completed,
      breaksTaken: f.breaksTaken,
    },
  ]);
  r.lastFocusSummary = summary;
  r.focus = null;
  if (r.activeBreak?.source === 'focus') clearActiveBreak(c, true);
  else clearNotification(c, 'focus');
  // Don't let an overdue reminder land on top of the "session complete" message.
  r.graceUntil = c.now + RULES.graceMs;
  if (withNotification) {
    tell(c, 'focus', 'Focus session complete', `${summary.blocksDone} block${summary.blocksDone === 1 ? '' : 's'} · ${summary.focusMin} min of focus.`);
  }
}

// ───────────────────────────── settings ─────────────────────────────

function settingsChanged(c: Ctx, prev: Settings | null) {
  const { s, r, now } = c;

  if (!s.enabled) {
    if (r.activeBreak && r.activeBreak.source !== 'focus') clearActiveBreak(c, true);
    if (sessionActive(c)) endDay(c, 'user', now);
    r.nextDueAt = emptySchedule();
    r.pendingSince = null;
    return;
  }

  // Turning on test mode starts reminders right away, whatever the day or time.
  if (s.testMode && !prev?.testMode && !sessionActive(c)) startDayManually(c);

  if (sessionActive(c)) {
    for (const t of REMINDER_TYPES) {
      const was = prev?.reminders[t];
      const cur = s.reminders[t];
      if (!cur.on) r.nextDueAt[t] = null;
      else if (!was || !was.on || was.intervalMin !== cur.intervalMin || prev?.testMode !== s.testMode) {
        r.nextDueAt[t] = now + intervalMs(s, t);
      }
    }

    const session = r.daySession!;
    const scheduleChanged =
      !prev ||
      prev.dayMode !== s.dayMode ||
      prev.workHours.start !== s.workHours.start ||
      prev.workHours.end !== s.workHours.end ||
      prev.autoDay.lengthMin !== s.autoDay.lengthMin ||
      prev.autoDay.latestEnd !== s.autoDay.latestEnd;

    if (scheduleChanged && !session.manual) {
      if (s.dayMode === 'fixed') {
        const plan = planDay(s, now);
        if (plan.canStart) session.endsAt = plan.endsAt;
        else endDay(c, 'time', now);
      } else {
        let endsAt = session.startedAt + s.autoDay.lengthMin * MIN;
        const latest = s.autoDay.latestEnd;
        if (latest && isHM(latest)) endsAt = Math.min(endsAt, timeOnDay(session.date, latest));
        if (endsAt <= now) endDay(c, 'time', now);
        else session.endsAt = endsAt;
      }
    }
  } else {
    maybeAutoStart(c);
  }
}

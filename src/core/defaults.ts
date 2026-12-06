import type { FocusPreset, Runtime, Settings } from './types';

export const DEFAULT_SETTINGS: Settings = {
  version: 1,
  enabled: true,
  onboarded: false,
  dayMode: 'auto',
  workHours: { start: '09:30', end: '19:00' },
  autoDay: { lengthMin: 510, latestEnd: null },
  workDays: [1, 2, 3, 4, 5],
  quietTimes: [],
  reminders: {
    move: { on: true, intervalMin: 40 },
    posture: { on: true, intervalMin: 30 },
    eyes: { on: false, intervalMin: 20 },
    water: { on: true, intervalMin: 75 },
  },
  sound: false,
  awayCountsAsBreak: true,
  customPresets: [],
  testMode: false,
  theme: 'system',
  reminderStyle: 'notification',
  voice: false,
  focusAreas: [],
  liked: [],
  disliked: [],
  deskCheck: { answers: {}, doneAt: null },
};

export const BUILT_IN_PRESETS: FocusPreset[] = [
  { id: 'pomodoro', name: 'Pomodoro', focusMin: 25, breakMin: 5, blocks: 4, longBreakMin: 15, longBreakEvery: 4 },
  { id: 'deep', name: 'Deep work', focusMin: 50, breakMin: 10, blocks: 2, longBreakMin: 0, longBreakEvery: 0 },
  { id: 'study', name: 'Study', focusMin: 90, breakMin: 15, blocks: 2, longBreakMin: 0, longBreakEvery: 0 },
];

export const TEST_PRESET: FocusPreset = {
  id: 'test',
  name: 'Quick test',
  focusMin: 2,
  breakMin: 1,
  blocks: 2,
  longBreakMin: 0,
  longBreakEvery: 0,
};

export function defaultRuntime(): Runtime {
  return {
    nextDueAt: { move: null, posture: null, eyes: null, water: null },
    dndUntil: null,
    graceUntil: null,
    awayStartedAt: null,
    awayLocked: false,
    pendingSince: null,
    activeBreak: null,
    daySession: null,
    focus: null,
    lastFocusSummary: null,
    recentExercises: [],
    skipStreak: { move: 0, posture: 0, eyes: 0, water: 0 },
    suggestion: null,
    notifActions: {},
  };
}

export const MIN = 60_000;

/** Tunables for the anti-nag rules. */
export const RULES = {
  /** Screen locked at least this long counts as a break: you got up. */
  awayBreakMs: 2 * MIN,
  /** No keyboard or mouse (but not locked) must last this long to count: you may just be reading. */
  idleBreakMs: 5 * MIN,
  /** No reminders this long after returning from away. */
  graceMs: 2 * MIN,
  /** Wait up to this long for a natural pause before firing anyway. */
  naturalPauseMaxWaitMs: 3 * MIN,
  /** Reminders due within this window are merged into the one being fired. */
  mergeWindowMs: 5 * MIN,
  /** A posture check waits for a move break due within this long, so you're not interrupted twice. */
  postureJoinsMoveMs: 10 * MIN,
  snoozeMs: 5 * MIN,
  /** An unanswered notification is marked missed after this long. */
  missedAfterMs: 10 * MIN,
  /** A break window left open this long is closed and marked missed. */
  windowStaleMs: 30 * MIN,
  skipsBeforeSuggestion: 3,
  manualSessionMs: 2 * 60 * MIN,
  /** Away longer than this near the end of the day ends the day. */
  goneHomeAwayMs: 90 * MIN,
  goneHomeDayFraction: 0.8,
  /** If the worker slept this long past a focus phase end, close the session. */
  focusStaleMs: 30 * MIN,
  /** chrome.idle detection interval in seconds. */
  idleDetectionSec: 120,
  dayBoundaryHour: 4,
  historyDays: 90,
};

export type ReminderType = 'move' | 'posture' | 'eyes' | 'water';

/** Body areas an exercise works on; used for highlighting and "stretch my …". */
export type BodyArea = 'neck' | 'shoulders' | 'upperBack' | 'lowerBack' | 'chest' | 'hips' | 'legs' | 'wrists' | 'hands' | 'eyes' | 'whole';

/** Groups offered as one-tap choices ("Stretch my …"). */
export type AreaGroup = 'neck' | 'back' | 'legs' | 'wrists' | 'eyes';

export type ThemeChoice = 'system' | 'light' | 'dark';
export const REMINDER_TYPES: readonly ReminderType[] = ['move', 'posture', 'eyes', 'water'];

export interface ReminderSetting {
  on: boolean;
  intervalMin: number;
}

/** "HH:MM" 24h local time. */
export interface TimeRange {
  start: string;
  end: string;
}

export interface FocusPreset {
  id: string;
  name: string;
  focusMin: number;
  breakMin: number;
  blocks: number;
  /** 0 = no long breaks. */
  longBreakMin: number;
  /** Take the long break after every N blocks. 0 = never. */
  longBreakEvery: number;
}

export interface Settings {
  version: 1;
  enabled: boolean;
  onboarded: boolean;
  dayMode: 'auto' | 'fixed';
  /** Used when dayMode = 'fixed'. */
  workHours: TimeRange;
  /** Used when dayMode = 'auto'. */
  autoDay: { lengthMin: number; latestEnd: string | null };
  /** 0 = Sunday … 6 = Saturday. */
  workDays: number[];
  /** Daily windows with no reminders, e.g. lunch. */
  quietTimes: TimeRange[];
  reminders: Record<ReminderType, ReminderSetting>;
  sound: boolean;
  awayCountsAsBreak: boolean;
  customPresets: FocusPreset[];
  /** Developer/test mode: every interval becomes 1 minute. */
  testMode: boolean;
  theme: ThemeChoice;
  /** How a due reminder appears: a system notification, or a small DeskBuddy window. */
  reminderStyle: 'notification' | 'window';
  /** Read exercise cues aloud with the computer's built-in voice. */
  voice: boolean;
  /** Body areas the person wants breaks to favour (from "what bothers you?"). */
  focusAreas: AreaGroup[];
  /** Exercises rated "felt good" (shown more often) and "not for me" (never shown). */
  liked: string[];
  disliked: string[];
  /** Answers from the one-time desk setup check. */
  deskCheck: DeskCheck;
}

export type DeskItem = 'screen' | 'distance' | 'elbows' | 'wrists' | 'back' | 'feet';

export interface DeskCheck {
  answers: Partial<Record<DeskItem, 'yes' | 'no'>>;
  /** When the check was last finished; null = never. */
  doneAt: number | null;
}

/** Result of chrome.idle. */
export type IdleState = 'active' | 'idle' | 'locked';

export interface DaySession {
  /** Day key (YYYY-MM-DD) using a 04:00 day boundary. */
  date: string;
  startedAt: number;
  endsAt: number;
  endedAt: number | null;
  endedBy: 'time' | 'user' | 'away' | null;
  manual: boolean;
}

export type BreakSource = 'reminder' | 'focus' | 'manual';

export interface ActiveBreak {
  types: ReminderType[];
  firedAt: number;
  source: BreakSource;
  windowId: number | null;
  /** Manual "stretch my …" choice. */
  area?: AreaGroup;
}

export interface FocusRun {
  presetId: string;
  name: string;
  focusMin: number;
  breakMin: number;
  blocks: number;
  longBreakMin: number;
  longBreakEvery: number;
  startedAt: number;
  phase: 'work' | 'break';
  phaseStartedAt: number;
  phaseEndsAt: number;
  /** 0-based index of the current (or just finished, during a break) block. */
  blockIndex: number;
  pausedAt: number | null;
  /** Focus time completed in finished work blocks. */
  focusMs: number;
  breaksTaken: number;
}

export interface FocusSummary {
  name: string;
  blocksDone: number;
  blocksPlanned: number;
  focusMin: number;
  breaksTaken: number;
  completed: boolean;
  endedAt: number;
}

export interface Suggestion {
  type: ReminderType;
  fromMin: number;
  toMin: number;
}

export type NotificationAction = 'start' | 'done' | 'snooze' | 'openFocusBreak' | 'skipFocusBreak';

export interface Runtime {
  nextDueAt: Record<ReminderType, number | null>;
  dndUntil: number | null;
  graceUntil: number | null;
  awayStartedAt: number | null;
  /** The screen was locked at some point during the current absence. */
  awayLocked: boolean;
  /** When reminders first became due and we started waiting for a natural pause. */
  pendingSince: number | null;
  activeBreak: ActiveBreak | null;
  daySession: DaySession | null;
  focus: FocusRun | null;
  lastFocusSummary: FocusSummary | null;
  recentExercises: string[];
  skipStreak: Record<ReminderType, number>;
  suggestion: Suggestion | null;
  /** Button index → action, per notification id. */
  notifActions: Record<string, NotificationAction[]>;
}

export type ReminderAction = 'done' | 'skip' | 'snooze' | 'auto_away' | 'missed';

export type HistoryEntry =
  | { ts: number; kind: 'reminder'; type: ReminderType; action: ReminderAction; exerciseId?: string }
  | {
      ts: number;
      kind: 'focus';
      name: string;
      plannedMin: number;
      focusMin: number;
      completed: boolean;
      breaksTaken: number;
    }
  | { ts: number; kind: 'day'; startedAt: number; endedAt: number; endedBy: 'time' | 'user' | 'away' };

export interface Exercise {
  id: string;
  type: ReminderType;
  name: string;
  /** Body area, shown as a small label. */
  area: string;
  /** Areas highlighted on the figure and counted in "today". */
  focus: BodyArea[];
  durationSec: number;
  steps: string[];
  note?: string;
  /** One sentence describing who it helps; used by the on-device matcher. */
  helps: string;
  tags: string[];
}

export type NotificationId = 'break' | 'focus' | 'info';

export type Effect =
  | {
      kind: 'notify';
      id: NotificationId;
      title: string;
      message: string;
      actions: NotificationAction[];
      chime: boolean;
    }
  | { kind: 'clearNotification'; id: NotificationId }
  | { kind: 'openBreak'; types: ReminderType[]; source: BreakSource; area?: AreaGroup; prompt?: boolean }
  /** A small DeskBuddy window with a short message, used instead of a notification in window style. */
  | { kind: 'notice'; title: string; message: string; chime: boolean }
  | { kind: 'focusWindow'; windowId: number }
  | { kind: 'closeWindow'; windowId: number }
  | { kind: 'log'; entries: HistoryEntry[] }
  | { kind: 'setReminderInterval'; type: ReminderType; intervalMin: number };

export type EngineEvent =
  | { type: 'tick' }
  | { type: 'idleChanged'; state: IdleState }
  | { type: 'openBreak' }
  | { type: 'breakOpened'; windowId: number }
  | { type: 'breakDone'; types: ReminderType[]; exercises?: Partial<Record<ReminderType, string>> }
  | { type: 'breakSkip'; types: ReminderType[] }
  | { type: 'breakSnooze'; types: ReminderType[] }
  | { type: 'breakWindowClosed'; windowId: number }
  | { type: 'notificationDismissed'; id: NotificationId }
  | { type: 'notificationAction'; id: NotificationId; action: NotificationAction }
  | { type: 'notificationButton'; id: NotificationId; index: number }
  | { type: 'manualBreak'; area?: AreaGroup }
  | { type: 'testNotification' }
  | { type: 'setDnd'; minutes: number | null }
  | { type: 'startDay' }
  | { type: 'endDay' }
  | { type: 'startFocus'; preset: FocusPreset }
  | { type: 'pauseFocus' }
  | { type: 'resumeFocus' }
  | { type: 'skipFocusBreak' }
  | { type: 'endFocus' }
  | { type: 'acceptSuggestion' }
  | { type: 'dismissSuggestion' }
  | { type: 'dismissFocusSummary' }
  | { type: 'settingsChanged'; prev: Settings | null };

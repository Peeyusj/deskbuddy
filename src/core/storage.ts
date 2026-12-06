import { browser } from 'wxt/browser';
import { RULES, defaultRuntime } from './defaults';
import { normalizeSettings } from './settings';
import type { HistoryEntry, Runtime, Settings } from './types';

export const KEYS = { settings: 'settings', runtime: 'runtime', history: 'history' } as const;

/** Preferences sync across the user's browsers via chrome.storage.sync. */
export async function loadSettings(): Promise<Settings> {
  const got = await browser.storage.sync.get(KEYS.settings);
  return normalizeSettings(got[KEYS.settings]);
}

export async function saveSettings(settings: Settings): Promise<void> {
  await browser.storage.sync.set({ [KEYS.settings]: normalizeSettings(settings) });
}

export async function updateSettings(fn: (s: Settings) => Settings | void): Promise<Settings> {
  const current = await loadSettings();
  const draft = structuredClone(current);
  const next = fn(draft) ?? draft;
  await saveSettings(next);
  return next;
}

export function normalizeRuntime(raw: unknown): Runtime {
  const base = defaultRuntime();
  if (typeof raw !== 'object' || raw === null) return base;
  const r = raw as Partial<Runtime>;
  return {
    ...base,
    ...r,
    nextDueAt: { ...base.nextDueAt, ...(r.nextDueAt ?? {}) },
    skipStreak: { ...base.skipStreak, ...(r.skipStreak ?? {}) },
    notifActions: { ...(r.notifActions ?? {}) },
    recentExercises: Array.isArray(r.recentExercises) ? r.recentExercises : [],
  };
}

export async function loadRuntime(): Promise<Runtime> {
  const got = await browser.storage.local.get(KEYS.runtime);
  return normalizeRuntime(got[KEYS.runtime]);
}

export async function saveRuntime(runtime: Runtime): Promise<void> {
  await browser.storage.local.set({ [KEYS.runtime]: runtime });
}

export async function loadHistory(): Promise<HistoryEntry[]> {
  const got = await browser.storage.local.get(KEYS.history);
  const list = got[KEYS.history];
  return Array.isArray(list) ? (list as HistoryEntry[]) : [];
}

export function pruneHistory(list: HistoryEntry[], now: number): HistoryEntry[] {
  const cutoff = now - RULES.historyDays * 24 * 60 * 60_000;
  return list.filter((e) => e.ts >= cutoff).slice(-8000);
}

export async function appendHistory(entries: HistoryEntry[]): Promise<void> {
  if (!entries.length) return;
  const list = await loadHistory();
  await browser.storage.local.set({ [KEYS.history]: pruneHistory([...list, ...entries], Date.now()) });
}

export async function clearHistory(): Promise<void> {
  await browser.storage.local.set({ [KEYS.history]: [] });
}

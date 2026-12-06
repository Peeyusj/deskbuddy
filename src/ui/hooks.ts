import { useCallback, useEffect, useState } from 'react';
import { browser } from 'wxt/browser';
import { KEYS, loadHistory, loadRuntime, loadSettings, normalizeRuntime, saveSettings } from '../core/storage';
import { normalizeSettings } from '../core/settings';
import type { EngineEvent, HistoryEntry, Runtime, Settings } from '../core/types';
import { applyTheme } from './theme';

/** Send an event to the background engine. */
export async function send(event: EngineEvent): Promise<void> {
  await browser.runtime.sendMessage({ target: 'bg', event });
}

export function useSettings(): [Settings | null, (next: Settings) => Promise<void>] {
  const [settings, setSettings] = useState<Settings | null>(null);
  useEffect(() => {
    let alive = true;
    loadSettings().then((s) => alive && setSettings(s));
    const onChange = (changes: Record<string, { newValue?: unknown }>, area: string) => {
      if (area === 'sync' && changes[KEYS.settings]) setSettings(normalizeSettings(changes[KEYS.settings].newValue));
    };
    browser.storage.onChanged.addListener(onChange);
    return () => {
      alive = false;
      browser.storage.onChanged.removeListener(onChange);
    };
  }, []);
  // Every page follows the saved theme, live, including changes made in another tab.
  useEffect(() => {
    if (settings) applyTheme(settings.theme);
  }, [settings?.theme]);
  const save = useCallback(async (next: Settings) => {
    setSettings(next);
    await saveSettings(next);
  }, []);
  return [settings, save];
}

export function useRuntime(): Runtime | null {
  const [runtime, setRuntime] = useState<Runtime | null>(null);
  useEffect(() => {
    let alive = true;
    loadRuntime().then((r) => alive && setRuntime(r));
    const onChange = (changes: Record<string, { newValue?: unknown }>, area: string) => {
      if (area === 'local' && changes[KEYS.runtime]) setRuntime(normalizeRuntime(changes[KEYS.runtime].newValue));
    };
    browser.storage.onChanged.addListener(onChange);
    return () => {
      alive = false;
      browser.storage.onChanged.removeListener(onChange);
    };
  }, []);
  return runtime;
}

export function useHistory(): HistoryEntry[] | null {
  const [history, setHistory] = useState<HistoryEntry[] | null>(null);
  useEffect(() => {
    let alive = true;
    loadHistory().then((h) => alive && setHistory(h));
    const onChange = (changes: Record<string, { newValue?: unknown }>, area: string) => {
      if (area === 'local' && changes[KEYS.history]) {
        const v = changes[KEYS.history].newValue;
        setHistory(Array.isArray(v) ? (v as HistoryEntry[]) : []);
      }
    };
    browser.storage.onChanged.addListener(onChange);
    return () => {
      alive = false;
      browser.storage.onChanged.removeListener(onChange);
    };
  }, []);
  return history;
}

/** Current time, re-rendered every `ms`. Countdowns are always computed from stored timestamps. */
export function useNow(ms = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

export function openOptions(tab?: string) {
  const url = browser.runtime.getURL('/options.html') + (tab ? `#${tab}` : '');
  void browser.tabs.create({ url });
}

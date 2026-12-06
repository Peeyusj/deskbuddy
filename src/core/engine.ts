/**
 * The impure shell around the reducer. Runs only in the service worker.
 * Every event: load state → reduce → save → perform effects. Events are
 * serialized through one promise chain so two listeners never race on storage.
 */
import { browser } from 'wxt/browser';
import { reduce } from './reducer';
import { appendHistory, loadRuntime, loadSettings, saveRuntime, updateSettings } from './storage';
import type { AreaGroup, BreakSource, Effect, EngineEvent, IdleState, NotificationAction, ReminderType, Runtime, Settings } from './types';

export const TICK_ALARM = 'tick';

let chain: Promise<unknown> = Promise.resolve();

export function dispatch(event: EngineEvent): Promise<void> {
  const p = chain.then(() => run(event));
  chain = p.catch((err) => console.error('[DeskBuddy] engine error', err));
  return p;
}

async function run(event: EngineEvent): Promise<void> {
  const [settings, runtime] = await Promise.all([loadSettings(), loadRuntime()]);
  const now = Date.now();
  let idle: IdleState = 'active';
  if (event.type === 'idleChanged') idle = event.state;
  else {
    try {
      idle = (await browser.idle.queryState(15)) as IdleState;
    } catch {
      idle = 'active';
    }
  }
  const out = reduce({ settings, runtime, now, idle }, event);
  await saveRuntime(out.runtime);
  for (const effect of out.effects) {
    try {
      await perform(effect, settings, out.runtime);
    } catch (err) {
      console.warn('[DeskBuddy] effect failed', effect.kind, err);
    }
  }
}

export async function ensureAlarms(): Promise<void> {
  const existing = await browser.alarms.get(TICK_ALARM);
  if (!existing) await browser.alarms.create(TICK_ALARM, { periodInMinutes: 0.5, delayInMinutes: 0.5 });
}

function buttonLabel(action: NotificationAction, settings: Settings): string {
  switch (action) {
    case 'start':
      return 'Start break';
    case 'done':
      return 'Done';
    case 'snooze':
      return settings.testMode ? 'Snooze 1 min' : 'Snooze 5 min';
    case 'openFocusBreak':
      return 'Open break';
    case 'skipFocusBreak':
      return 'Skip break';
  }
}

async function perform(effect: Effect, settings: Settings, runtime: Runtime): Promise<void> {
  switch (effect.kind) {
    case 'notify':
      // A fresh id every time: re-using an id makes Chrome *replace* the old
      // notification, which on Windows can update silently in the notification
      // centre instead of popping up. Clear the previous one first so only one shows.
      await clearNotificationsOf(effect.id);
      await browser.notifications.create(`${effect.id}:${Date.now()}`, {
        type: 'basic',
        iconUrl: browser.runtime.getURL('/icons/128.png'),
        title: effect.title,
        message: effect.message,
        buttons: effect.actions.map((a) => ({ title: buttonLabel(a, settings) })),
        priority: 0,
        silent: true,
        requireInteraction: false,
      });
      if (effect.chime) await playChime();
      break;
    case 'clearNotification':
      await clearNotificationsOf(effect.id);
      break;
    case 'openBreak': {
      const windowId = await openBreakWindow(effect.types, effect.source, effect.area, effect.prompt);
      if (windowId !== undefined) void dispatch({ type: 'breakOpened', windowId });
      break;
    }
    case 'notice':
      await openNoticeWindow(effect.title, effect.message);
      if (effect.chime) await playChime();
      break;
    case 'focusWindow':
      try {
        await browser.windows.update(effect.windowId, { focused: true, drawAttention: true });
      } catch {
        // The window is gone (e.g. closed while the worker slept). Open a fresh one.
        const ab = runtime.activeBreak;
        if (ab) {
          const windowId = await openBreakWindow(ab.types, ab.source, ab.area);
          if (windowId !== undefined) void dispatch({ type: 'breakOpened', windowId });
        }
      }
      break;
    case 'closeWindow':
      await browser.windows.remove(effect.windowId).catch(() => undefined);
      break;
    case 'log':
      await appendHistory(effect.entries);
      break;
    case 'setReminderInterval':
      await updateSettings((s) => {
        s.reminders[effect.type].intervalMin = effect.intervalMin;
      });
      break;
  }
}

/** Notification ids are "<logical id>:<timestamp>". */
export function logicalNotificationId(id: string): string {
  return id.split(':')[0];
}

async function clearNotificationsOf(logical: string): Promise<void> {
  const all = (await browser.notifications.getAll()) as Record<string, unknown>;
  await Promise.all(
    Object.keys(all)
      .filter((id) => logicalNotificationId(id) === logical)
      .map((id) => browser.notifications.clear(id)),
  );
}

const BREAK_W = 460;
const BREAK_H = 720;

async function openBreakWindow(
  types: ReminderType[],
  source: BreakSource,
  area?: AreaGroup,
  prompt?: boolean,
): Promise<number | undefined> {
  const params = new URLSearchParams({ types: types.join(','), source });
  if (area) params.set('area', area);
  if (prompt) params.set('prompt', '1');
  const url = `${browser.runtime.getURL('/break.html')}?${params}`;
  let left: number | undefined;
  let top: number | undefined;
  try {
    // Centre over the browser window the person was last using. Needs no extra permission.
    const last = await browser.windows.getLastFocused();
    if (last.left !== undefined && last.top !== undefined && last.width && last.height) {
      left = Math.round(last.left + (last.width - BREAK_W) / 2);
      top = Math.round(last.top + Math.max(40, (last.height - BREAK_H) / 2));
    }
  } catch {
    // fall back to the browser's default placement
  }
  const win = await browser.windows.create({ url, type: 'popup', width: BREAK_W, height: BREAK_H, left, top, focused: true });
  return win?.id;
}

const NOTICE_W = 380;
const NOTICE_H = 300;

/** A small message window; it closes itself after a few seconds. */
async function openNoticeWindow(title: string, message: string): Promise<void> {
  const params = new URLSearchParams({ notice: '1', title, message });
  const url = `${browser.runtime.getURL('/break.html')}?${params}`;
  let left: number | undefined;
  let top: number | undefined;
  try {
    const last = await browser.windows.getLastFocused();
    if (last.left !== undefined && last.top !== undefined && last.width && last.height) {
      left = Math.round(last.left + (last.width - NOTICE_W) / 2);
      top = Math.round(last.top + Math.max(40, (last.height - NOTICE_H) / 3));
    }
  } catch {
    // default placement
  }
  await browser.windows.create({ url, type: 'popup', width: NOTICE_W, height: NOTICE_H, left, top, focused: true });
}

async function playChime(): Promise<void> {
  const contexts = await browser.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT' as never] });
  if (!contexts.length) {
    await browser.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: ['AUDIO_PLAYBACK' as never],
      justification: 'Plays a soft chime when a reminder is due. Only used if the person turns sound on.',
    });
  }
  await browser.runtime.sendMessage({ target: 'offscreen', type: 'chime' });
}

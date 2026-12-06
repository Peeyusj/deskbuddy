import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { RULES } from '../src/core/defaults';
import { dispatch, ensureAlarms, logicalNotificationId, TICK_ALARM } from '../src/core/engine';
import { normalizeSettings } from '../src/core/settings';
import { KEYS } from '../src/core/storage';
import type { EngineEvent, IdleState, NotificationId } from '../src/core/types';

const NOTIFICATION_IDS: NotificationId[] = ['break', 'focus', 'info'];
/** Our notifications are "<break|focus|info>:<timestamp>"; returns the logical id. */
const ourNotification = (id: string): NotificationId | null => {
  const logical = logicalNotificationId(id) as NotificationId;
  return NOTIFICATION_IDS.includes(logical) ? logical : null;
};

export default defineBackground(() => {
  // All listeners are registered synchronously at the top level so Chrome can
  // wake the worker for any of them. No state lives in memory.
  browser.idle.setDetectionInterval(RULES.idleDetectionSec);
  void ensureAlarms();

  browser.runtime.onInstalled.addListener(async ({ reason }) => {
    await ensureAlarms();
    if (reason === 'install') {
      await browser.tabs.create({ url: browser.runtime.getURL('/onboarding.html') });
    }
    void dispatch({ type: 'tick' });
  });

  browser.runtime.onStartup.addListener(() => {
    void ensureAlarms();
    void dispatch({ type: 'tick' });
  });

  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === TICK_ALARM) void dispatch({ type: 'tick' });
  });

  browser.idle.onStateChanged.addListener((state) => {
    void dispatch({ type: 'idleChanged', state: state as IdleState });
  });

  browser.notifications.onClicked.addListener((raw) => {
    const id = ourNotification(raw);
    if (id === 'break' || id === 'focus') void dispatch({ type: 'openBreak' });
    else void browser.notifications.clear(raw);
  });

  browser.notifications.onButtonClicked.addListener((raw, index) => {
    const id = ourNotification(raw);
    if (id) void dispatch({ type: 'notificationButton', id, index });
  });

  browser.notifications.onClosed.addListener((raw, byUser) => {
    const id = ourNotification(raw);
    if (byUser && id) void dispatch({ type: 'notificationDismissed', id });
  });

  browser.windows.onRemoved.addListener((windowId) => {
    void dispatch({ type: 'breakWindowClosed', windowId });
  });

  browser.storage.onChanged.addListener((changes, area) => {
    const change = changes[KEYS.settings];
    if (area !== 'sync' || !change) return;
    void dispatch({
      type: 'settingsChanged',
      prev: change.oldValue ? normalizeSettings(change.oldValue) : null,
    });
  });

  browser.runtime.onMessage.addListener((msg: unknown, _sender, sendResponse) => {
    const m = msg as { target?: string; event?: EngineEvent };
    if (m?.target !== 'bg' || !m.event) return;
    dispatch(m.event).then(
      () => sendResponse({ ok: true }),
      (err) => sendResponse({ ok: false, error: String(err) }),
    );
    return true; // keep the channel open for the async response
  });
});

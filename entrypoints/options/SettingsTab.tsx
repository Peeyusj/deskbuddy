import { useState } from 'react';
import { browser } from 'wxt/browser';
import { AppWindow, BellRing, Briefcase, Droplet, Eye, FlaskConical, Footprints, Palette, PersonStanding, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { dayLengthLabel } from '../../src/core/session';
import type { ReminderType, Settings } from '../../src/core/types';
import { Button, Checkbox, DayPicker, IconButton, NumberField, Note, Row, Section, Segmented, Select, TimeField, Toggle, cx } from '../../src/ui/components';
import { send } from '../../src/ui/hooks';
import { ThemeSegmented } from '../../src/ui/ThemeToggle';
import { PageTitle } from './App';

const REMINDER_COPY: Record<ReminderType, { title: string; description: string }> = {
  move: { title: 'Move', description: 'Stand up and do one short stretch. On by default; the evidence for it is the strongest.' },
  posture: { title: 'Posture check', description: "A 20-second reset: hips back, feet flat, shoulders down. It joins your move break when one is due within 10 minutes, so you aren't interrupted twice." },
  eyes: {
    title: 'Look away',
    description: 'Rest your eyes for 20 seconds. Off by default because the evidence is contested. Worth trying if your eyes get tired.',
  },
  water: { title: 'Water', description: 'A quiet nudge to have a glass of water.' },
};

const REMINDER_ICON = { move: Footprints, posture: PersonStanding, eyes: Eye, water: Droplet } as const;

const DAY_LENGTHS = Array.from({ length: 17 }, (_, i) => 240 + i * 30); // 4 h … 12 h

export default function SettingsTab({ settings: s, save }: { settings: Settings; save: (s: Settings) => Promise<void> }) {
  const update = (fn: (d: Settings) => void) => {
    const draft = structuredClone(s);
    fn(draft);
    void save(draft);
  };

  return (
    <div className="space-y-6">
      <PageTitle title="Schedule & reminders" description="Changes save automatically and sync to your other browsers if you are signed in." />

      <Section>
        <Row>
          <Toggle
            checked={s.enabled}
            onChange={(v) => update((d) => void (d.enabled = v))}
            label="Reminders on"
            description="Turn off to stop all reminders. Focus sessions still work."
          />
        </Row>
      </Section>

      <Section icon={<Briefcase className="h-4 w-4" />} title="Your workday" description="Reminders only run during your work session. Days start at 04:00, so late nights count as the same day.">
        <Row className="space-y-4">
          <Segmented
            ariaLabel="How the workday starts"
            value={s.dayMode}
            onChange={(v) => update((d) => void (d.dayMode = v))}
            options={[
              { value: 'auto', label: 'Starts when I start' },
              { value: 'fixed', label: 'Fixed hours' },
            ]}
          />
          {s.dayMode === 'auto' ? (
            <div className="space-y-4">
              <p className="text-[13px] text-muted">The day begins the first time you use your computer on a work day.</p>
              <div className="flex flex-wrap items-center gap-3">
                <label className="w-40 text-[14px]">
                  Day length
                </label>
                <Select
                  ariaLabel="Day length"
                  value={String(s.autoDay.lengthMin)}
                  onChange={(v) => update((d) => void (d.autoDay.lengthMin = Number(v)))}
                  options={DAY_LENGTHS.map((m) => ({ value: String(m), label: dayLengthLabel(m) }))}
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="w-40 whitespace-nowrap">
                  <Checkbox
                    checked={s.autoDay.latestEnd !== null}
                    onChange={(v) => update((d) => void (d.autoDay.latestEnd = v ? '19:30' : null))}
                    label="End no later than"
                  />
                </div>
                {s.autoDay.latestEnd !== null && (
                  <TimeField ariaLabel="Latest end time" value={s.autoDay.latestEnd} onChange={(v) => update((d) => void (d.autoDay.latestEnd = v))} />
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className="w-40 text-[14px]">Hours</span>
              <TimeField ariaLabel="Start time" value={s.workHours.start} onChange={(v) => update((d) => void (d.workHours.start = v))} />
              <span className="text-muted">to</span>
              <TimeField ariaLabel="End time" value={s.workHours.end} onChange={(v) => update((d) => void (d.workHours.end = v))} />
            </div>
          )}
        </Row>
        <Row className="flex flex-wrap items-center gap-3">
          <span className="w-40 text-[14px]">Work days</span>
          <DayPicker value={s.workDays} onChange={(v) => update((d) => void (d.workDays = v))} />
        </Row>
        <Row className="space-y-3">
          <div>
            <div className="font-medium">Quiet times</div>
            <div className="text-[13px] text-muted">Daily windows with no reminders, such as lunch or a standing meeting.</div>
          </div>
          {s.quietTimes.map((q, i) => (
            <div key={i} className="flex flex-wrap items-center gap-3">
              <TimeField ariaLabel={`Quiet time ${i + 1} start`} value={q.start} onChange={(v) => update((d) => void (d.quietTimes[i].start = v))} />
              <span className="text-muted">to</span>
              <TimeField ariaLabel={`Quiet time ${i + 1} end`} value={q.end} onChange={(v) => update((d) => void (d.quietTimes[i].end = v))} />
              <IconButton label="Remove quiet time" onClick={() => update((d) => void d.quietTimes.splice(i, 1))}>
                <Trash2 className="h-4 w-4" />
              </IconButton>
            </div>
          ))}
          {s.quietTimes.length < 6 && (
            <Button size="sm" onClick={() => update((d) => void d.quietTimes.push({ start: '13:00', end: '14:00' }))}>
              <Plus className="h-3.5 w-3.5" /> Add quiet time
            </Button>
          )}
        </Row>
      </Section>

      <Section icon={<BellRing className="h-4 w-4" />} title="Reminders" description="How often each reminder comes, counted from your last break.">
        {(['move', 'posture', 'eyes', 'water'] as const).map((t) => (
          <Row key={t} className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 flex-1 gap-3">
              <ReminderGlyph type={t} on={s.reminders[t].on} />
              <div className="min-w-0 flex-1">
              <Toggle
                checked={s.reminders[t].on}
                onChange={(v) => update((d) => void (d.reminders[t].on = v))}
                label={REMINDER_COPY[t].title}
                description={REMINDER_COPY[t].description}
              />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[13px] text-muted">Every</span>
              <NumberField
                ariaLabel={`${REMINDER_COPY[t].title} interval`}
                value={s.reminders[t].intervalMin}
                min={5}
                max={240}
                step={5}
                disabled={!s.reminders[t].on}
                onChange={(v) => update((d) => void (d.reminders[t].intervalMin = v))}
              />
            </div>
          </Row>
        ))}
      </Section>

      <Section icon={<Palette className="h-4 w-4" />} title="Appearance">
        <Row className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-medium">Theme</div>
            <div className="text-[13px] text-muted">Applies to the popup, break window and this page.</div>
          </div>
          <ThemeSegmented value={s.theme} onChange={(v) => update((d) => void (d.theme = v))} />
        </Row>
      </Section>

      <ReminderStyle settings={s} update={update} />

      <Section icon={<SlidersHorizontal className="h-4 w-4" />} title="Behaviour">
        <Row>
          <Toggle
            checked={s.awayCountsAsBreak}
            onChange={(v) => update((d) => void (d.awayCountsAsBreak = v))}
            label="Time away counts as a break"
            description="Locking your screen for 2+ minutes, or not touching the keyboard or mouse for 5+ minutes, restarts the move and eye timers. Nothing pops up the moment you return."
          />
        </Row>
        <Row>
          <Toggle
            checked={s.voice}
            onChange={(v) => update((d) => void (d.voice = v))}
            label="Voice guidance"
            description="Reads each instruction aloud during a break, using your computer's built-in voice. Handy when you're looking away from the screen."
          />
        </Row>
        <Row className="space-y-3">
          <Toggle
            checked={s.sound}
            onChange={(v) => update((d) => void (d.sound = v))}
            label="Soft chime"
            description="Off by default. Notifications are silent otherwise. Eye breaks always end with a soft bell so you know when to look back."
          />
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              const a = new Audio(browser.runtime.getURL('/sounds/chime.wav'));
              a.volume = 0.5;
              void a.play();
            }}
          >
            Play sample
          </Button>
        </Row>
      </Section>

      <Section icon={<FlaskConical className="h-4 w-4" />} title="Testing">
        <Row className="space-y-3">
          <Toggle
            checked={s.testMode}
            onChange={(v) => update((d) => void (d.testMode = v))}
            label="Test mode"
            description="Every reminder interval becomes 1 minute, snooze becomes 1 minute, and a 2-minute focus preset appears. Use it to try DeskBuddy out, then turn it off."
          />
          {s.testMode && <Note tone="warn">Test mode is on. Reminders will come every minute.</Note>}
        </Row>
      </Section>
    </div>
  );
}

function ReminderGlyph({ type, on }: { type: ReminderType; on: boolean }) {
  const I = REMINDER_ICON[type];
  return (
    <div className={cx('mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors', on ? 'bg-accent-soft text-accent' : 'bg-sunken text-muted')}>
      <I className="h-4 w-4" />
    </div>
  );
}

function ReminderStyle({ settings: s, update }: { settings: Settings; update: (fn: (d: Settings) => void) => void }) {
  const [sent, setSent] = useState<'idle' | 'asked' | 'yes' | 'no'>('idle');
  return (
    <Section icon={<AppWindow className="h-4 w-4" />} title="How reminders reach you" description="Pick what works on your computer. You can switch any time.">
      <Row className="grid gap-3 sm:grid-cols-2">
        {(
          [
            { v: 'notification', title: 'Notification', body: 'A quiet system notification with Start and Snooze buttons. Least disruptive.' },
            { v: 'window', title: 'Small window', body: 'A small DeskBuddy window opens over your work, for reminders and focus sessions. Works even when notifications are turned off or hidden by Do Not Disturb.' },
          ] as const
        ).map((o) => (
          <button
            key={o.v}
            type="button"
            onClick={() => update((d) => void (d.reminderStyle = o.v))}
            aria-pressed={s.reminderStyle === o.v}
            className={cx(
              'flex flex-col justify-start rounded-xl border p-4 text-left transition-colors',
              s.reminderStyle === o.v ? 'border-accent bg-accent-soft' : 'border-line-strong hover:bg-sunken',
            )}
          >
            <div className="flex w-full items-center justify-between">
              <span className="font-medium">{o.title}</span>
              <span className={cx('h-4 w-4 rounded-full border-2', s.reminderStyle === o.v ? 'border-accent bg-accent shadow-[inset_0_0_0_2px_var(--accent-soft)]' : 'border-line-strong')} />
            </div>
            <p className="mt-1 text-[13px] text-muted">{o.body}</p>
          </button>
        ))}
      </Row>
      <Row className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            size="sm"
            onClick={() => {
              void send({ type: 'testNotification' });
              setSent('asked');
            }}
          >
            Send a test notification
          </Button>
          <Button size="sm" variant="ghost" onClick={() => void send({ type: 'manualBreak' })}>
            Open a sample break
          </Button>
        </div>
        {sent === 'asked' && (
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <span className="font-medium">Did a notification appear in the corner of your screen?</span>
            <Button size="sm" variant="ghost" onClick={() => setSent('yes')}>
              Yes
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setSent('no');
                update((d) => void (d.reminderStyle = 'window'));
              }}
            >
              No
            </Button>
          </div>
        )}
        {sent === 'yes' && <Note tone="accent">Reminders will reach you as notifications.</Note>}
        {sent === 'no' && (
          <Note tone="warn">
            <div className="font-medium">Switched to Small window, so reminders will always show. Nothing else to do.</div>
            <details className="mt-1.5">
              <summary className="cursor-pointer font-medium">Prefer notifications?</summary>
              <div className="mt-1">
                Chrome sent the notification, but your system hid it. <b>Windows</b>: Settings › System › Notifications, turn on <b>Google Chrome</b> (or
                Microsoft Edge) and turn off <b>Do not disturb</b>. <b>Mac</b>: System Settings › Notifications › Google Chrome › Allow.
              </div>
              <div className="mt-1">Tired of website notifications? Keep Chrome on and block sites instead: Chrome › Settings › Privacy and security › Site settings › Notifications › Don't allow sites to send notifications. DeskBuddy isn't affected.</div>
            </details>
          </Note>
        )}
      </Row>
    </Section>
  );
}

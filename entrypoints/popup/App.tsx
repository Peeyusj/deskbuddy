import { useMemo, useState } from 'react';
import { browser } from 'wxt/browser';
import { AnimatePresence, motion } from 'motion/react';
import { BellOff, CalendarDays, ChevronRight, Coffee, Droplet, Eye, Footprints, History, Pause, PersonStanding, Play, Settings2, Shuffle, Square, Timer, X } from 'lucide-react';
import { exerciseById } from '../../src/content/exercises';
import { BUILT_IN_PRESETS, TEST_PRESET } from '../../src/core/defaults';
import { focusMsSoFar, phaseRemainingMs, presetLabel, presetTotalMin } from '../../src/core/focus';
import { TYPE_LABEL, effectiveDueAt, intervalMs, nextUp } from '../../src/core/schedule';
import { describeNoSession, isSessionActive } from '../../src/core/session';
import { todayStats, weekSummary } from '../../src/core/stats';
import { templateReflection } from '../../src/core/reflection';
import { dayKey, formatClock, formatCountdown, formatDuration, inQuietTime, inRange, isHM } from '../../src/core/time';
import { REMINDER_TYPES, type AreaGroup, type BodyArea, type FocusPreset, type HistoryEntry, type ReminderType, type Runtime, type Settings } from '../../src/core/types';
import { Button, Card, IconButton, Ring, Tip, cx } from '../../src/ui/components';
import { BodyMap, FigureAt, WorkstationFigure } from '../../src/ui/figure/Figure';
import { openOptions, send, useHistory, useNow, useRuntime, useSettings } from '../../src/ui/hooks';
import { ThemeButton } from '../../src/ui/ThemeToggle';

const TYPE_ICON: Record<ReminderType, typeof Footprints> = { move: Footprints, posture: PersonStanding, eyes: Eye, water: Droplet };
const CHIP_LABEL: Record<ReminderType, string> = { move: 'Move', posture: 'Posture', eyes: 'Eyes', water: 'Water' };
/** "40 min", "1h 15m": short enough for the four reminder chips. */
const chipTime = (ms: number) => {
  const m = Math.max(1, Math.round(ms / 60_000));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}`;
};

export default function App() {
  const [settings, save] = useSettings();
  const runtime = useRuntime();
  const history = useHistory();
  const now = useNow(1000);

  if (!settings || !runtime) return <div className="h-[480px] w-[360px] bg-paper" />;

  return (
    <div className="w-[360px] bg-paper text-ink">
      <header className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-2">
          <img src="/icons/32.png" alt="" className="h-6 w-6 rounded-md" />
          <span className="text-[14px] font-semibold tracking-tight">DeskBuddy</span>
        </div>
        <div className="flex items-center">
          <ThemeButton settings={settings} save={save} />
          <IconButton label="History" onClick={() => openOptions('history')}>
            <History className="h-4 w-4" />
          </IconButton>
          <IconButton label="Settings" onClick={() => openOptions()}>
            <Settings2 className="h-4 w-4" />
          </IconButton>
        </div>
      </header>

      {!settings.onboarded && (
        <button
          type="button"
          className="mx-3 mb-2 flex w-[calc(100%-24px)] items-center justify-between rounded-xl bg-accent px-3.5 py-2.5 text-left text-[13px] text-accent-ink"
          onClick={() => browser.tabs.create({ url: browser.runtime.getURL('/onboarding.html') })}
        >
          <span className="font-medium">Finish the 1-minute setup</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      )}

      <main className="space-y-2.5 px-3 pb-3">
        {runtime.focus ? <FocusPanel runtime={runtime} now={now} /> : <StatusPanel settings={settings} runtime={runtime} history={history} now={now} />}

        {history && notificationsLookHidden(settings, history) && <HiddenNotificationsCard settings={settings} save={save} />}
        {runtime.suggestion && <SuggestionCard runtime={runtime} />}
        {runtime.lastFocusSummary && !runtime.focus && <FocusSummaryCard runtime={runtime} />}

        {history && <WeekCard settings={settings} history={history} now={now} />}
        {settings.onboarded && !settings.deskCheck.doneAt && !runtime.focus && <DeskCheckCard />}
        {!runtime.activeBreak && <StretchPicker focus={settings.focusAreas} />}
        {!runtime.focus && <Actions settings={settings} runtime={runtime} now={now} />}
        {history && <TodayCard history={history} now={now} />}
      </main>
    </div>
  );
}

// ───────────────────────── status ─────────────────────────

function StatusPanel({ settings, runtime, history, now }: { settings: Settings; runtime: Runtime; history: HistoryEntry[] | null; now: number }) {
  const session = runtime.daySession;
  const active = isSessionActive(session, now);

  if (!settings.enabled) {
    return (
      <Card>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sunken text-muted">
            <BellOff className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <div className="font-medium">Reminders are turned off</div>
            <div className="text-[12px] text-muted">Turn them on in settings.</div>
          </div>
          <Button size="sm" onClick={() => openOptions('settings')}>
            Settings
          </Button>
        </div>
      </Card>
    );
  }

  if (active && runtime.dndUntil && runtime.dndUntil > now) {
    const total = Math.max(3600_000, runtime.dndUntil - now);
    return (
      <Card>
        <div className="flex items-center gap-4">
          <Ring value={1 - (runtime.dndUntil - now) / Math.max(1, total)} tone="muted">
            <BellOff className="h-5 w-5 text-muted" />
          </Ring>
          <div className="flex-1">
            <div className="text-[12px] font-medium text-muted">Paused</div>
            <div className="text-[20px] leading-tight font-semibold tracking-tight">Until {formatClock(runtime.dndUntil)}</div>
            <Button size="sm" className="mt-2" onClick={() => send({ type: 'setDnd', minutes: null })}>
              <Play className="h-3.5 w-3.5" /> Resume now
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  if (!active) {
    return (
      <Card>
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sunken text-muted">
            <Coffee className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-medium">Off the clock</div>
            <div className="text-[13px] text-muted">{describeNoSession(settings, runtime, now)}</div>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <Button size="sm" variant="primary" onClick={() => send({ type: 'startDay' })}>
            <Play className="h-3.5 w-3.5" /> Start reminders now
          </Button>
          <span className="text-[12px] text-muted">For 2 hours</span>
        </div>
      </Card>
    );
  }

  const up = nextUp(settings, runtime);
  const ab = runtime.activeBreak;

  if (ab && ab.source === 'reminder') {
    return (
      <Card className="border-accent/40 bg-accent-soft">
        <div className="text-[12px] font-medium text-accent">Break ready</div>
        <div className="mt-0.5 text-[20px] font-semibold tracking-tight">{ab.types.map((t) => TYPE_LABEL[t]).join(' + ')}</div>
        <div className="mt-3 flex gap-2">
          <Button size="sm" variant="primary" onClick={() => send({ type: 'openBreak' })}>
            <Play className="h-3.5 w-3.5" /> Start break
          </Button>
          <Button size="sm" onClick={() => send({ type: 'breakSnooze', types: ab.types })}>
            Snooze
          </Button>
        </div>
      </Card>
    );
  }

  const UpIcon = up ? TYPE_ICON[up.type] : Footprints;
  const frac = up ? 1 - (up.at - now) / intervalMs(settings, up.type) : 0;

  return (
    <Card>
      {up ? (
        <div className="flex items-center gap-4">
          <Ring value={frac} size={68} stroke={5}>
            <UpIcon className="h-5 w-5 text-accent" />
          </Ring>
          <div className="min-w-0 flex-1">
            <div className="text-[12px] font-medium text-muted">Next: {TYPE_LABEL[up.type].toLowerCase()}</div>
            <div className="tnum text-[28px] leading-tight font-semibold tracking-tight">
              {up.at - now <= 30_000 ? 'Now' : formatDuration(up.at - now)}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between">
          <span className="text-[13px] text-muted">All reminders are off</span>
          <Button size="sm" onClick={() => openOptions('settings')}>
            Choose reminders
          </Button>
        </div>
      )}

      {up && <WaitReason settings={settings} history={history} at={up.at} now={now} />}

      <div className="mt-3.5 grid grid-cols-4 gap-1.5">
        {REMINDER_TYPES.map((t) => {
          const on = settings.reminders[t].on;
          const at = effectiveDueAt(settings, runtime, t);
          const I = TYPE_ICON[t];
          return (
            <div key={t} className={cx('min-w-0 rounded-xl px-2 py-2', on ? 'bg-sunken' : 'bg-sunken/50')}>
              <div className={cx('flex items-center gap-1 truncate text-[11px] font-medium', on ? 'text-ink-2' : 'text-muted')}>
                <I className="h-3 w-3 shrink-0" /> {CHIP_LABEL[t]}
              </div>
              <div className={cx('tnum mt-0.5 text-[13px] font-semibold', on ? 'text-ink' : 'text-muted')}>
                {!on ? 'Off' : at === null ? '—' : at <= now ? 'Due' : chipTime(at - now)}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between text-[12px] text-muted">
        <span>
          Started {formatClock(session!.startedAt)} · ends {formatClock(session!.endsAt)}
        </span>
        <button type="button" className="font-medium text-ink-2 hover:text-ink hover:underline" onClick={() => send({ type: 'endDay' })}>
          End my day
        </button>
      </div>
    </Card>
  );
}

/**
 * One line under the countdown saying what will happen and why it might be
 * later than expected, so a "missing" reminder is never a mystery.
 */
function WaitReason({ settings, history, at, now }: { settings: Settings; history: HistoryEntry[] | null; at: number; now: number }) {
  const quiet = settings.quietTimes.filter((r) => isHM(r.start) && isHM(r.end));
  const quietNow = quiet.find((r) => inRange(now, r));
  const quietAt = quiet.find((r) => inRange(at, r));
  const lastAway = history?.findLast((e) => e.kind === 'reminder' && e.action === 'auto_away');
  const recentAway = lastAway && now - lastAway.ts < 15 * 60_000 ? lastAway : null;
  const how = settings.reminderStyle === 'window' ? 'A small window will open' : "You'll get a notification";

  let text: string;
  if (quietNow) text = `Quiet time until ${hm12(quietNow.end)}. Reminders wait until then.`;
  else if (inQuietTime(at, settings.quietTimes) && quietAt) text = `That falls in your quiet time, so it waits until ${hm12(quietAt.end)}.`;
  else if (recentAway) text = `You were away at ${formatClock(recentAway.ts)}, which counted as a break, so the timers restarted.`;
  else text = `${how} when it's time.`;

  return <p className="mt-3 rounded-lg bg-sunken px-2.5 py-1.5 text-[12px] leading-snug text-ink-2">{text}</p>;
}

const hm12 = (hm: string) => {
  const [h, m] = hm.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return formatClock(d.getTime());
};

function FocusPanel({ runtime, now }: { runtime: Runtime; now: number }) {
  const f = runtime.focus!;
  const remaining = phaseRemainingMs(f, now);
  const phaseLen = f.phaseEndsAt - f.phaseStartedAt;
  const progress = phaseLen > 0 ? 1 - remaining / phaseLen : 0;
  const paused = f.pausedAt !== null;
  const onBreak = f.phase === 'break';

  return (
    <Card>
      <div className="flex items-center gap-4">
        <Ring value={progress} size={84} stroke={6} tone={paused ? 'muted' : 'accent'}>
          <span className={cx('tnum text-[17px] font-semibold tracking-tight', paused && 'text-muted')}>{formatCountdown(remaining)}</span>
        </Ring>
        <div className="min-w-0 flex-1">
          <div className="text-[12px] font-medium text-accent">{onBreak ? 'Break time' : paused ? 'Paused' : 'Focusing'}</div>
          <div className="truncate text-[17px] font-semibold tracking-tight">{f.name}</div>
          <div className="mt-1 flex gap-1" aria-label={`Block ${f.blockIndex + 1} of ${f.blocks}`}>
            {Array.from({ length: f.blocks }, (_, i) => (
              <span key={i} className={cx('h-1.5 flex-1 rounded-full', i < f.blockIndex ? 'bg-accent' : i === f.blockIndex ? 'bg-accent/50' : 'bg-sunken')} />
            ))}
          </div>
          <div className="mt-1 text-[12px] text-muted">
            Block {f.blockIndex + 1} of {f.blocks} · {Math.round(focusMsSoFar(f, now) / 60000)} min focused
          </div>
        </div>
      </div>
      <p className="mt-3 text-[12px] text-muted">
        {onBreak ? 'Stand up and stretch. Any reminders that came due are part of this break.' : 'Reminders are held until your next break.'}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {onBreak ? (
          <>
            <Button size="sm" variant="primary" onClick={() => send({ type: 'openBreak' })}>
              <Play className="h-3.5 w-3.5" /> Open break
            </Button>
            <Button size="sm" onClick={() => send({ type: 'skipFocusBreak' })}>
              Skip break
            </Button>
          </>
        ) : paused ? (
          <Button size="sm" variant="primary" onClick={() => send({ type: 'resumeFocus' })}>
            <Play className="h-3.5 w-3.5" /> Resume
          </Button>
        ) : (
          <Button size="sm" onClick={() => send({ type: 'pauseFocus' })}>
            <Pause className="h-3.5 w-3.5" /> Pause
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={() => send({ type: 'endFocus' })}>
          <Square className="h-3 w-3" /> End session
        </Button>
      </div>
    </Card>
  );
}

// ───────────────────────── one-tap stretches ─────────────────────────

const AREAS: Array<{ id: AreaGroup; label: string; preview: string; t: number }> = [
  { id: 'neck', label: 'Neck', preview: 'side-neck-stretch', t: 2200 },
  { id: 'back', label: 'Back', preview: 'seated-twist', t: 2400 },
  { id: 'legs', label: 'Legs', preview: 'hip-flexor-stretch', t: 2600 },
  { id: 'wrists', label: 'Wrists', preview: 'wrist-forearm-stretch', t: 2200 },
  { id: 'eyes', label: 'Eyes', preview: '20-20-20', t: 600 },
];

function StretchPicker({ focus }: { focus: AreaGroup[] }) {
  return (
    <Card pad="p-3">
      <div className="flex items-center justify-between px-1">
        <div className="text-[13px] font-semibold tracking-tight">Stretch now</div>
        <Tip label="Pick one for me">
          <button
            type="button"
            onClick={() => send({ type: 'manualBreak' })}
            className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[12px] font-medium text-muted transition-colors hover:bg-sunken hover:text-ink"
          >
            <Shuffle className="h-3 w-3" /> Surprise me
          </button>
        </Tip>
      </div>
      <div className="mt-2 grid grid-cols-5 gap-1.5">
        {AREAS.map((a) => {
          const ex = exerciseById(a.preview);
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => send({ type: 'manualBreak', area: a.id })}
              className="group flex flex-col items-center gap-1 rounded-xl p-1 transition-colors hover:bg-accent-soft"
              aria-label={`Stretch my ${a.label.toLowerCase()}`}
            >
              <div
                className={cx(
                  'aspect-square w-full overflow-hidden rounded-[10px] bg-scene transition-transform group-hover:scale-[1.04]',
                  focus.includes(a.id) && 'ring-2 ring-accent/70',
                )}
              >
                {ex && <FigureAt exercise={ex} t={a.t} className="h-full w-full" />}
              </div>
              <span className="text-[11px] font-medium text-ink-2 group-hover:text-ink">{a.label}</span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}

// ───────────────────────── cards ─────────────────────────

/** Monday: last week in two sentences, computed in code (no model, no download). Dismissable. */
function WeekCard({ settings, history, now }: { settings: Settings; history: HistoryEntry[]; now: number }) {
  const key = `deskbuddy.week.${dayKey(now)}`;
  const [hidden, setHidden] = useState(() => localStorage.getItem(key) === '1');
  const week = useMemo(() => weekSummary(history, settings, now), [history, settings, now]);
  if (new Date(now).getDay() !== 1 || hidden || week.breaksTaken + week.awayBreaks + week.skipped === 0) return null;
  return (
    <Card className="flex items-start gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
        <CalendarDays className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-semibold tracking-tight">Your last week</div>
        <p className="mt-0.5 text-[12px] leading-relaxed text-ink-2">{templateReflection(week)}</p>
      </div>
      <IconButton
        label="Dismiss"
        className="h-7 w-7"
        onClick={() => {
          localStorage.setItem(key, '1');
          setHidden(true);
        }}
      >
        <X className="h-3.5 w-3.5" />
      </IconButton>
    </Card>
  );
}

/** Until the desk setup check is done: a quiet invitation that can be dismissed. */
function DeskCheckCard() {
  const key = 'deskbuddy.deskcard.dismissed';
  const [hidden, setHidden] = useState(() => localStorage.getItem(key) === '1');
  if (hidden) return null;
  return (
    <Card pad="p-2.5" className="flex items-center gap-3">
      <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => openOptions('body')}>
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-scene">
          <WorkstationFigure guide="screen" className="h-full w-full" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-semibold tracking-tight">Check your desk setup</div>
          <div className="text-[12px] text-muted">2 minutes. The easiest way to better posture.</div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
      </button>
      <IconButton
        label="Dismiss"
        className="h-7 w-7"
        onClick={() => {
          localStorage.setItem(key, '1');
          setHidden(true);
        }}
      >
        <X className="h-3.5 w-3.5" />
      </IconButton>
    </Card>
  );
}

/** Two reminders in a row went unanswered: the system is probably hiding notifications. */
function notificationsLookHidden(settings: Settings, history: HistoryEntry[]): boolean {
  if (settings.reminderStyle !== 'notification') return false;
  const last = history.filter((e) => e.kind === 'reminder').slice(-2);
  return last.length === 2 && last.every((e) => e.kind === 'reminder' && e.action === 'missed');
}

function HiddenNotificationsCard({ settings, save }: { settings: Settings; save: (s: Settings) => Promise<void> }) {
  return (
    <Card className="border-warn/40 bg-warn-soft">
      <div className="text-[13px] font-medium text-ink">Not seeing reminders?</div>
      <p className="mt-0.5 text-[12px] text-ink-2">
        The last two went unanswered. Windows Focus Assist or notification settings may be hiding them.
      </p>
      <div className="mt-2.5 flex gap-2">
        <Button size="sm" variant="primary" onClick={() => void save({ ...settings, reminderStyle: 'window' })}>
          Use a small window instead
        </Button>
        <Button size="sm" variant="ghost" onClick={() => openOptions('settings')}>
          Fix notifications
        </Button>
      </div>
    </Card>
  );
}

function SuggestionCard({ runtime }: { runtime: Runtime }) {
  const sg = runtime.suggestion!;
  return (
    <Card>
      <div className="text-[13px] text-ink">
        The last few {TYPE_LABEL[sg.type].toLowerCase()} reminders were skipped. Want them every {sg.toMin} min instead of {sg.fromMin}?
      </div>
      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="primary" onClick={() => send({ type: 'acceptSuggestion' })}>
          Every {sg.toMin} min
        </Button>
        <Button size="sm" variant="ghost" onClick={() => send({ type: 'dismissSuggestion' })}>
          Keep {sg.fromMin} min
        </Button>
      </div>
    </Card>
  );
}

function FocusSummaryCard({ runtime }: { runtime: Runtime }) {
  const s = runtime.lastFocusSummary!;
  return (
    <Card className="flex items-start justify-between gap-3">
      <div className="text-[13px]">
        <div className="font-medium text-ink">{s.completed ? 'Focus session complete' : 'Focus session ended'}</div>
        <div className="mt-0.5 text-muted">
          {s.name} · {s.blocksDone} of {s.blocksPlanned} blocks · {s.focusMin} min focus · {s.breaksTaken} break{s.breaksTaken === 1 ? '' : 's'} taken
        </div>
      </div>
      <IconButton label="Dismiss" onClick={() => send({ type: 'dismissFocusSummary' })} className="h-7 w-7">
        <X className="h-3.5 w-3.5" />
      </IconButton>
    </Card>
  );
}

function Actions({ settings, runtime, now }: { settings: Settings; runtime: Runtime; now: number }) {
  const [picking, setPicking] = useState(false);
  const active = isSessionActive(runtime.daySession, now);
  const dnd = runtime.dndUntil !== null && runtime.dndUntil > now;
  const presets: FocusPreset[] = [...BUILT_IN_PRESETS, ...settings.customPresets, ...(settings.testMode ? [TEST_PRESET] : [])];

  return (
    <Card pad="" className="overflow-hidden">
      <div className="grid grid-cols-2 divide-x divide-line">
        <button
          type="button"
          aria-expanded={picking}
          onClick={() => setPicking((p) => !p)}
          className={cx('flex items-center gap-2.5 px-3.5 py-3 text-left transition-colors hover:bg-sunken', picking && 'bg-sunken')}
        >
          <Timer className="h-4 w-4 shrink-0 text-accent" />
          <div className="min-w-0">
            <div className="text-[13px] font-medium">Focus session</div>
            <div className="truncate text-[11px] text-muted">Holds reminders</div>
          </div>
        </button>
        <button
          type="button"
          disabled={!active || dnd}
          onClick={() => send({ type: 'setDnd', minutes: 60 })}
          className="flex items-center gap-2.5 px-3.5 py-3 text-left transition-colors hover:bg-sunken disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
        >
          <BellOff className="h-4 w-4 shrink-0 text-muted" />
          <div className="min-w-0">
            <div className="text-[13px] font-medium">Pause 1 hour</div>
            <div className="truncate text-[11px] text-muted">Meetings, calls</div>
          </div>
        </button>
      </div>
      <AnimatePresence initial={false}>
        {picking && (
          <motion.ul initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden border-t border-line">
            {presets.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => send({ type: 'startFocus', preset: p })}
                  className="group flex w-full items-center justify-between px-3.5 py-2.5 text-left transition-colors hover:bg-sunken"
                >
                  <div>
                    <div className="text-[13px] font-medium">{p.name}</div>
                    <div className="text-[11px] text-muted">{presetLabel(p)}</div>
                  </div>
                  <span className="flex items-center gap-1.5 text-[12px] text-muted">
                    <span className="tnum">{formatDuration(presetTotalMin(p) * 60000)}</span>
                    <Play className="h-3.5 w-3.5 text-accent opacity-0 transition-opacity group-hover:opacity-100" />
                  </span>
                </button>
              </li>
            ))}
            <li className="border-t border-line px-3.5 py-2.5">
              <button type="button" className="text-[12px] font-medium text-accent hover:underline" onClick={() => openOptions('focus')}>
                Create your own…
              </button>
            </li>
          </motion.ul>
        )}
      </AnimatePresence>
    </Card>
  );
}

function TodayCard({ history, now }: { history: HistoryEntry[]; now: number }) {
  const t = todayStats(history, now);
  const areas = useMemo(() => {
    const key = dayKey(now);
    const set = new Set<BodyArea>();
    for (const e of history) {
      if (e.kind !== 'reminder' || e.action !== 'done' || !e.exerciseId || dayKey(e.ts) !== key) continue;
      for (const a of exerciseById(e.exerciseId)?.focus ?? []) set.add(a);
    }
    return [...set];
  }, [history, now]);

  const stats: Array<{ icon: typeof Footprints; label: string; value: number }> = [
    { icon: Footprints, label: 'Moved', value: t.byType.move.done + t.byType.move.auto_away },
    { icon: PersonStanding, label: 'Posture', value: t.byType.posture.done },
    { icon: Eye, label: 'Eyes', value: t.byType.eyes.done + t.byType.eyes.auto_away },
    { icon: Droplet, label: 'Water', value: t.byType.water.done },
  ];

  return (
    <Card pad="p-3.5">
      <div className="flex gap-3">
        <div className="h-[92px] w-[56px] shrink-0 rounded-xl bg-scene">
          <BodyMap areas={areas} className="h-full w-full" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between">
            <div className="text-[13px] font-semibold tracking-tight">Today</div>
            {t.focusMin > 0 && <div className="tnum text-[11px] text-muted">{t.focusMin} min focus</div>}
          </div>
          <div className="mt-1.5 grid grid-cols-4 gap-1.5">
            {stats.map((s) => (
              <div key={s.label}>
                <div className="tnum text-[18px] leading-tight font-semibold">{s.value}</div>
                <div className="flex items-center gap-1 text-[11px] text-muted">
                  <s.icon className="h-3 w-3" /> {s.label}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-1.5 truncate text-[11px] text-muted">
            {areas.length ? `Stretched: ${areaWords(areas)}` : 'Body areas you stretch light up here.'}
          </div>
        </div>
      </div>
    </Card>
  );
}

const AREA_WORD: Record<BodyArea, string> = {
  neck: 'neck',
  shoulders: 'shoulders',
  upperBack: 'upper back',
  lowerBack: 'lower back',
  chest: 'chest',
  hips: 'hips',
  legs: 'legs',
  wrists: 'wrists',
  hands: 'hands',
  eyes: 'eyes',
  whole: 'whole body',
};
function areaWords(a: BodyArea[]): string {
  return a.map((x) => AREA_WORD[x]).join(', ');
}

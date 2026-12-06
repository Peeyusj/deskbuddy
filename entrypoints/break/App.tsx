/**
 * The break window. Designed so the person doesn't have to think: an animated
 * figure shows the movement, one short line says what to do right now, the timer
 * runs by itself, the next exercise follows automatically, and the window logs
 * the break and closes itself at the end.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Droplet, Eye, Footprints, Pause, PersonStanding, Play, Shuffle, Sparkles, ThumbsDown, ThumbsUp, Timer, Volume2, VolumeX, X } from 'lucide-react';
import { AREA_GROUPS, exerciseById, pickPersonal, type Preferences } from '../../src/content/exercises';
import { matchExercises, preloadMatcher, type Match } from '../../src/ai/matcher';
import { phaseRemainingMs } from '../../src/core/focus';
import { dayKey, formatCountdown } from '../../src/core/time';
import type { AreaGroup, BreakSource, EngineEvent, Exercise, HistoryEntry, ReminderType, Runtime, Settings } from '../../src/core/types';
import { Button, IconButton, Tip, cx } from '../../src/ui/components';
import { ExerciseFigure, FigureAt, type CueInfo } from '../../src/ui/figure/Figure';
import { send, useHistory, useNow, useRuntime, useSettings } from '../../src/ui/hooks';
import { bell, speak, stopSpeaking } from '../../src/ui/sound';

const params = new URLSearchParams(location.search);
const TYPES = (params.get('types') ?? 'move')
  .split(',')
  .filter((t): t is ReminderType => t === 'move' || t === 'posture' || t === 'eyes' || t === 'water');
const SOURCE = (params.get('source') ?? 'manual') as BreakSource;
const AREA = (params.get('area') as AreaGroup | null) ?? undefined;
const PROMPT = params.get('prompt') === '1';
/** A short message window (focus phase changes in window style), not a break. */
const NOTICE = params.get('notice') === '1';

/** Water has no timer of its own; give the glass animation a few calm seconds. */
const WATER_SEC = 10;
// Posture comes last: you sit back down and reset before getting back to work.
const ORDER: ReminderType[] = ['move', 'eyes', 'water', 'posture'];

function durationOf(e: Exercise): number {
  return (e.durationSec || WATER_SEC) * 1000;
}

/** Exercises for this break, picked for the person (focus areas, ratings, recent). */
function buildQueue(recent: string[], prefs: Preferences): Exercise[] {
  if (AREA) return [pickPersonal(AREA === 'eyes' ? 'eyes' : 'move', prefs, recent, Math.random, AREA)];
  return ORDER.filter((t) => TYPES.includes(t)).map((t) => pickPersonal(t, prefs, recent));
}

/** One break can log several entries (move + water) with the same timestamp. */
function breaksTakenToday(history: HistoryEntry[]): number {
  const key = dayKey(Date.now());
  const ts = new Set<number>();
  for (const e of history) if (e.kind === 'reminder' && e.action === 'done' && dayKey(e.ts) === key) ts.add(e.ts);
  return ts.size;
}

const TYPE_ICON: Record<ReminderType, typeof Footprints> = { move: Footprints, posture: PersonStanding, eyes: Eye, water: Droplet };

type Stage = 'prompt' | 'play' | 'complete';

export default function App() {
  return NOTICE ? <NoticeStage /> : <BreakApp />;
}

// ───────────────────────── notice (focus phase change, window style) ─────────────────────────

const NOTICE_SEC = 15;

function NoticeStage() {
  const title = params.get('title') ?? 'DeskBuddy';
  const message = params.get('message') ?? '';
  const [left, setLeft] = useState(NOTICE_SEC);
  const [hold, setHold] = useState(false);

  useEffect(() => {
    document.title = `${title} · DeskBuddy`;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'Escape') window.close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [title]);

  useEffect(() => {
    if (hold) return;
    if (left <= 0) {
      window.close();
      return;
    }
    const id = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [left, hold]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-6 text-center" onMouseEnter={() => setHold(true)}>
      <div className="db-pop flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
        <Timer className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-[22px] leading-tight font-semibold tracking-tight">{title}</h1>
      {message && <p className="mt-1.5 text-[14px] text-muted">{message}</p>}
      <Button variant="primary" className="mt-5 min-w-[140px]" onClick={() => window.close()} autoFocus>
        OK
      </Button>
      <p className="tnum mt-3 h-4 text-[12px] text-muted">{hold ? '' : `Closes in ${left}s`}</p>
    </div>
  );
}

function BreakApp() {
  const runtime = useRuntime();
  const [settings, saveSettings] = useSettings();
  const history = useHistory();
  const [queue, setQueue] = useState<Exercise[] | null>(null);
  const [stage, setStage] = useState<Stage>(PROMPT ? 'prompt' : 'play');
  // Breaks already taken today, frozen before this one is logged.
  const [breaksBefore, setBreaksBefore] = useState<number | null>(null);
  useEffect(() => {
    if (history && breaksBefore === null) setBreaksBefore(breaksTakenToday(history));
  }, [history, breaksBefore]);

  useEffect(() => {
    if (runtime && settings && !queue) setQueue(buildQueue(runtime.recentExercises, settings));
  }, [runtime, settings, queue]);

  useEffect(() => {
    document.title = SOURCE === 'focus' ? 'Focus break · DeskBuddy' : 'Break · DeskBuddy';
    return () => stopSpeaking();
  }, []);

  if (!runtime || !settings || !queue) return <div className="min-h-screen bg-paper" />;

  if (stage === 'prompt') {
    return <PromptStage queue={queue} settings={settings} runtime={runtime} onStart={() => setStage('play')} />;
  }
  return (
    <PlayStage
      queue={queue}
      setQueue={setQueue}
      runtime={runtime}
      settings={settings}
      saveSettings={saveSettings}
      breaksToday={breaksBefore ?? 0}
      stage={stage}
      setStage={setStage}
    />
  );
}

// ───────────────────────── prompt (window-style reminder) ─────────────────────────

function PromptStage({ queue, settings, runtime, onStart }: { queue: Exercise[]; settings: Settings; runtime: Runtime; onStart: () => void }) {
  const f = SOURCE === 'focus' && runtime.focus?.phase === 'break' ? runtime.focus : null;
  const breakMin = f ? Math.max(1, Math.round((f.phaseEndsAt - f.phaseStartedAt) / 60000)) : 0;
  const total = queue.reduce((a, e) => a + durationOf(e), 0);
  const snoozeLabel = settings.testMode ? 'Snooze 1 min' : 'Snooze 5 min';
  const close = async (event: EngineEvent) => {
    await send(event).catch(() => undefined);
    window.close();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') onStart();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  return (
    <div className="flex min-h-screen flex-col bg-paper px-6 pt-8 pb-6">
      <div className="db-rise flex flex-1 flex-col items-center text-center">
        <div className="relative w-full max-w-[300px] overflow-hidden rounded-[28px] bg-scene">
          <ExerciseFigure exercise={queue[0]} playing className="block aspect-square w-full" />
        </div>
        <h1 className="mt-6 text-[26px] leading-tight font-semibold tracking-tight">
          {f ? `Block ${f.blockIndex + 1} of ${f.blocks} done` : 'Time for a short break'}
        </h1>
        <p className="mt-1.5 text-[15px] text-muted">
          {f
            ? `Take ${breakMin} minute${breakMin === 1 ? '' : 's'}. A short stretch is ready.`
            : `About ${Math.max(1, Math.round(total / 60000))} minute. The screen will guide you.`}
        </p>
        <ul className="mt-5 w-full max-w-[320px] space-y-1.5 text-left">
          {queue.map((e) => {
            const I = TYPE_ICON[e.type];
            return (
              <li key={e.id} className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5">
                <I className="h-4 w-4 text-accent" />
                <span className="flex-1 text-[14px] font-medium">{e.name}</span>
                <span className="tnum text-[13px] text-muted">{e.durationSec ? `${e.durationSec}s` : ''}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="mt-6 space-y-2">
        <Button variant="primary" size="lg" className="w-full" onClick={onStart}>
          <Play className="h-4 w-4" /> Start break
        </Button>
        {f ? (
          <Button size="lg" variant="ghost" className="w-full" onClick={() => close({ type: 'skipFocusBreak' })}>
            Skip break, keep focusing
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button size="lg" className="flex-1" onClick={() => close({ type: 'breakSnooze', types: TYPES })}>
              {snoozeLabel}
            </Button>
            <Button size="lg" variant="ghost" className="flex-1" onClick={() => close({ type: 'breakSkip', types: TYPES })}>
              Skip
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

// ───────────────────────── guided play ─────────────────────────

function PlayStage({
  queue,
  setQueue,
  runtime,
  settings,
  saveSettings,
  breaksToday,
  stage,
  setStage,
}: {
  queue: Exercise[];
  setQueue: (q: Exercise[]) => void;
  runtime: Runtime;
  settings: Settings;
  saveSettings: (s: Settings) => Promise<void>;
  breaksToday: number;
  stage: Stage;
  setStage: (s: Stage) => void;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [cue, setCue] = useState<string | undefined>(undefined);
  const [between, setBetween] = useState<Exercise | null>(null);
  const [stepsOpen, setStepsOpen] = useState(false);
  const [finished, setFinished] = useState<string | null>(null);
  const loggedRef = useRef(false);
  const now = useNow(1000);

  const current = queue[index];
  const total = durationOf(current);
  const remaining = Math.max(0, total - elapsed);
  const voice = settings.voice;
  const running = stage === 'play' && !paused && !between && !finished;

  // Timer: counts while running, measured from real time so it never drifts.
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const id = setInterval(() => {
      const t = performance.now();
      setElapsed((e) => e + (t - last));
      last = t;
    }, 100);
    return () => clearInterval(id);
  }, [running, index]);

  const exercisesMap = useMemo(() => {
    const m: Partial<Record<ReminderType, string>> = {};
    for (const e of queue) m[e.type] = e.id;
    return m;
  }, [queue]);

  const logDone = useCallback(async () => {
    if (loggedRef.current) return;
    loggedRef.current = true;
    const types = Array.from(new Set([...TYPES, ...queue.map((e) => e.type)]));
    await send({ type: 'breakDone', types, exercises: exercisesMap }).catch(() => undefined);
  }, [queue, exercisesMap]);

  const complete = useCallback(() => {
    if (settings.sound || current.type === 'eyes') bell('done');
    if (voice) speak('Break done. Nice work.');
    setStage('complete');
    void logDone();
  }, [settings.sound, current.type, voice, setStage, logDone]);

  // Item finished → chime (always for eyes: you're looking away), then next or complete.
  useEffect(() => {
    if (!running || remaining > 0) return;
    if (index < queue.length - 1) {
      if (settings.sound || current.type === 'eyes') bell('end');
      const next = queue[index + 1];
      setBetween(next);
      if (voice) speak(`Next: ${next.name}`);
      const id = setTimeout(() => {
        setBetween(null);
        setIndex((i) => i + 1);
        setElapsed(0);
        setStepsOpen(false);
      }, 2200);
      return () => clearTimeout(id);
    }
    complete();
  }, [running, remaining, index, queue, settings.sound, current.type, voice, complete]);

  // Announce each new exercise.
  useEffect(() => {
    if (stage !== 'play') return;
    if (voice) speak(current.name);
  }, [current.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const onCue = useCallback(
    (info: CueInfo) => {
      setCue(info.cue);
      if (voice && info.cue && running) speak(info.cue);
    },
    [voice, running],
  );

  const swap = () => {
    const avoid = [current.id, ...runtime.recentExercises];
    const next = pickPersonal(current.type, settings, avoid, Math.random, AREA && current.type === 'move' ? AREA : undefined);
    replaceCurrent(next);
  };
  const replaceCurrent = (e: Exercise) => {
    const q = queue.slice();
    q[index] = e;
    setQueue(q);
    setElapsed(0);
    setPaused(false);
  };

  const toggleVoice = () => {
    if (voice) stopSpeaking();
    void saveSettings({ ...settings, voice: !voice });
  };

  // Keyboard: Space pauses, Enter finishes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const finish = async (event: EngineEvent, message: string) => {
    stopSpeaking();
    setFinished(message);
    await send(event).catch(() => undefined);
    setTimeout(() => window.close(), 900);
  };

  const focus = runtime.focus;
  const focusBreak = SOURCE === 'focus' && focus?.phase === 'break';
  const snoozeLabel = settings.testMode ? 'Snooze 1 min' : 'Snooze 5 min';
  const heading = focusBreak
    ? 'Focus break'
    : AREA
      ? AREA_GROUPS[AREA].label
      : queue.length > 1
        ? 'Short break'
        : current.type === 'move'
          ? 'Time to move'
          : current.type === 'eyes'
            ? 'Rest your eyes'
            : current.type === 'posture'
              ? 'Posture check'
              : 'Water break';

  if (finished) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-8 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent">
          <Check className="h-6 w-6" />
        </div>
        <div className="mt-3 text-[16px] font-medium">{finished}</div>
      </div>
    );
  }

  if (stage === 'complete') {
    return (
      <CompleteStage
        queue={queue}
        breaksToday={breaksToday + 1}
        focusLeft={focusBreak && focus ? phaseRemainingMs(focus, now) : null}
        settings={settings}
        saveSettings={saveSettings}
      />
    );
  }

  const progress = total ? elapsed / total : 1;

  return (
    <div className="flex h-screen flex-col bg-paper">
      {/* Header: what this is, where you are, voice, close */}
      <header className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
        <div className="min-w-0">
          <div className="text-[13px] font-semibold tracking-tight text-ink">{heading}</div>
          {focusBreak && focus ? (
            <div className="tnum text-[12px] text-muted">{formatCountdown(phaseRemainingMs(focus, now))} of break left</div>
          ) : queue.length > 1 ? (
            <div className="text-[12px] text-muted">
              Step {index + 1} of {queue.length}
            </div>
          ) : null}
        </div>
        <div className="flex items-center gap-1">
          {queue.length > 1 && <Steps queue={queue} index={index} />}
          <IconButton label={voice ? 'Voice guidance on' : 'Read instructions aloud'} onClick={toggleVoice} active={voice}>
            {voice ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </IconButton>
          {SOURCE === 'manual' && (
            <IconButton label="Close" onClick={() => window.close()}>
              <X className="h-4 w-4" />
            </IconButton>
          )}
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-5">
        {/* Animated demonstration */}
        <div className="relative overflow-hidden rounded-[24px] bg-scene">
          <ExerciseFigure key={current.id} exercise={current} playing={running} onCue={onCue} className="mx-auto block h-[270px] w-full" />
          <AnimatePresence>
            {between && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center bg-scene/95 text-center backdrop-blur-sm"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-accent-ink">
                  <Check className="h-5 w-5" />
                </div>
                <div className="mt-3 text-[13px] text-muted">Up next</div>
                <div className="mt-0.5 text-[20px] font-semibold tracking-tight">{between.name}</div>
              </motion.div>
            )}
          </AnimatePresence>
          {paused && !between && (
            <button
              type="button"
              onClick={() => setPaused(false)}
              className="absolute inset-0 flex items-center justify-center bg-scene/60 backdrop-blur-[1px]"
              aria-label="Resume"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface text-ink shadow-pop">
                <Play className="ml-0.5 h-6 w-6" />
              </span>
            </button>
          )}
        </div>

        {/* Name + the one thing to do right now */}
        <div className="mt-4">
          <div className="text-[12px] font-semibold tracking-wide text-accent uppercase">{current.area}</div>
          <h1 className="mt-0.5 text-[22px] leading-tight font-semibold tracking-tight">{current.name}</h1>
          <div className="mt-2 min-h-[52px]" aria-live="polite">
            <AnimatePresence mode="wait">
              <motion.p
                key={cue ?? current.steps[0]}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="text-[17px] leading-snug font-medium text-ink-2"
              >
                {cue ?? current.steps[0]}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>

        {/* Timer */}
        <div className="mt-3 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-sunken">
            <div className="h-full rounded-full bg-accent transition-[width] duration-150 ease-linear" style={{ width: `${Math.min(100, progress * 100)}%` }} />
          </div>
          <span className="tnum w-11 text-right text-[14px] font-semibold text-ink">{formatCountdown(remaining)}</span>
        </div>
        <div className="mt-2 flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={() => setPaused((p) => !p)}>
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? 'Resume' : 'Pause'}
          </Button>
          {current.type !== 'water' && (
            <Tip label="Show a different exercise">
              <Button size="sm" variant="ghost" onClick={swap}>
                <Shuffle className="h-3.5 w-3.5" /> Swap
              </Button>
            </Tip>
          )}
          <Button size="sm" variant="ghost" className="ml-auto" aria-expanded={stepsOpen} onClick={() => setStepsOpen((o) => !o)}>
            How to do it <ChevronDown className={cx('h-3.5 w-3.5 transition-transform', stepsOpen && 'rotate-180')} />
          </Button>
        </div>

        <AnimatePresence initial={false}>
          {stepsOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <ol className="mt-2 space-y-2 rounded-2xl border border-line bg-surface p-4">
                {current.steps.map((step, i) => (
                  <li key={i} className="flex gap-3 text-[14px] text-ink">
                    <span className="tnum mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[11px] font-semibold text-accent">{i + 1}</span>
                    <span>{step}</span>
                  </li>
                ))}
                <li className="pt-1 text-[12px] text-muted">{current.note}</li>
              </ol>
            </motion.div>
          )}
        </AnimatePresence>

        {current.type !== 'water' && <FeelingMatcher onPick={replaceCurrent} />}
        <div className="h-4" />
      </main>

      <footer className="border-t border-line bg-surface px-5 py-3.5">
        <div className="flex gap-2">
          <Button
            variant="primary"
            size="lg"
            className="flex-1"
            onClick={() => {
              stopSpeaking();
              void logDone().then(() => setStage('complete'));
            }}
          >
            <Check className="h-4 w-4" /> I'm done
          </Button>
          {SOURCE === 'reminder' && (
            <Button size="lg" onClick={() => finish({ type: 'breakSnooze', types: TYPES }, 'Snoozed. See you in a few minutes.')}>
              {snoozeLabel}
            </Button>
          )}
          {SOURCE === 'reminder' && (
            <Button size="lg" variant="ghost" onClick={() => finish({ type: 'breakSkip', types: TYPES }, 'Skipped. No problem.')}>
              Skip
            </Button>
          )}
          {focusBreak && (
            <Button size="lg" variant="ghost" onClick={() => finish({ type: 'skipFocusBreak' }, 'Back to focus.')}>
              Skip break
            </Button>
          )}
        </div>
      </footer>
    </div>
  );
}

function Steps({ queue, index }: { queue: Exercise[]; index: number }) {
  return (
    <div className="mr-1 flex items-center gap-1" aria-hidden="true">
      {queue.map((e, i) => {
        const I = TYPE_ICON[e.type];
        return (
          <span
            key={i}
            className={cx(
              'flex h-6 w-6 items-center justify-center rounded-full transition-colors',
              i < index ? 'bg-accent text-accent-ink' : i === index ? 'bg-accent-soft text-accent ring-1 ring-accent' : 'bg-sunken text-muted',
            )}
          >
            {i < index ? <Check className="h-3 w-3" /> : <I className="h-3 w-3" />}
          </span>
        );
      })}
    </div>
  );
}

// ───────────────────────── complete ─────────────────────────

function CompleteStage({
  queue,
  breaksToday,
  focusLeft,
  settings,
  saveSettings,
}: {
  queue: Exercise[];
  breaksToday: number;
  focusLeft: number | null;
  settings: Settings;
  saveSettings: (s: Settings) => Promise<void>;
}) {
  const ratable = queue.some((e) => e.type !== 'water');
  const [left, setLeft] = useState(ratable ? 8 : 5);
  const [hold, setHold] = useState(false);
  const autoClose = focusLeft === null;

  useEffect(() => {
    if (!autoClose || hold) return;
    if (left <= 0) {
      window.close();
      return;
    }
    const id = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(id);
  }, [left, hold, autoClose]);

  const ordinal = (n: number) => {
    const s = ['th', 'st', 'nd', 'rd'];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  };

  return (
    <div className="flex min-h-screen flex-col bg-paper px-6 pt-10 pb-6">
      <div className="flex flex-1 flex-col items-center text-center">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          className="relative flex h-20 w-20 items-center justify-center"
        >
          <span className="db-breathe absolute inset-0 rounded-full bg-accent-soft" />
          <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-ink">
            <Check className="h-7 w-7" strokeWidth={2.5} />
          </span>
        </motion.div>
        <h1 className="db-rise mt-6 text-[26px] font-semibold tracking-tight">Break done</h1>
        <p className="db-rise mt-1.5 text-[15px] text-muted">
          That's your {ordinal(breaksToday)} break today.
        </p>
        {ratable && <p className="db-rise mt-6 text-[13px] font-medium text-ink-2">How did that feel?</p>}
        <div className={cx('db-rise flex w-full justify-center gap-2', ratable ? 'mt-2.5' : 'mt-6')}>
          {queue.map((e) => (
            <div key={e.id} className="w-[124px] overflow-hidden rounded-2xl border border-line bg-surface">
              <div className="bg-scene">
                <FigureAt exercise={e} t={2600} className="block aspect-square w-full" />
              </div>
              <div className="truncate px-2 pt-1.5 text-[11px] font-medium text-ink-2">{e.name}</div>
              {e.type !== 'water' ? (
                <Rating
                  exercise={e}
                  settings={settings}
                  onRate={(next) => {
                    void saveSettings(next);
                    setLeft((l) => Math.max(l, 4));
                  }}
                />
              ) : (
                <div className="h-2" />
              )}
            </div>
          ))}
        </div>
        {ratable && <p className="mt-2 text-[11px] text-muted">"Not for me" won't come up again. You can undo it in Settings › Your body.</p>}
        {focusLeft !== null && (
          <div className="mt-6 rounded-2xl border border-line bg-surface px-5 py-4">
            <div className="text-[13px] text-muted">Rest of your focus break</div>
            <div className="tnum mt-0.5 text-[28px] font-semibold tracking-tight">{formatCountdown(focusLeft)}</div>
            <div className="mt-1 text-[13px] text-muted">Look away from the screen, or grab a drink.</div>
          </div>
        )}
      </div>
      <div className="space-y-2">
        <Button variant="primary" size="lg" className="w-full" onClick={() => window.close()}>
          {autoClose && !hold ? `Close (${left})` : 'Close'}
        </Button>
        {autoClose && !hold && (
          <Button variant="quiet" className="w-full text-[13px]" onClick={() => setHold(true)}>
            Keep this open
          </Button>
        )}
      </div>
    </div>
  );
}

/** One-tap rating that shapes future breaks. */
function Rating({ exercise, settings, onRate }: { exercise: Exercise; settings: Settings; onRate: (s: Settings) => void }) {
  const liked = settings.liked.includes(exercise.id);
  const disliked = settings.disliked.includes(exercise.id);
  const rate = (kind: 'like' | 'dislike') => {
    const id = exercise.id;
    const likedNext = settings.liked.filter((x) => x !== id);
    const dislikedNext = settings.disliked.filter((x) => x !== id);
    if (kind === 'like' && !liked) likedNext.unshift(id);
    if (kind === 'dislike' && !disliked) dislikedNext.unshift(id);
    onRate({ ...settings, liked: likedNext.slice(0, 40), disliked: dislikedNext.slice(0, 40) });
  };
  const btn = 'flex h-7 w-full items-center justify-center gap-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap transition-colors';
  return (
    <div className="flex flex-col gap-1 p-1.5">
      <button
        type="button"
        aria-pressed={liked}
        onClick={() => rate('like')}
        className={cx(btn, liked ? 'bg-accent text-accent-ink' : 'bg-sunken text-ink-2 hover:text-ink')}
        aria-label={`${exercise.name}: felt good`}
      >
        <ThumbsUp className="h-3.5 w-3.5" /> Felt good
      </button>
      <button
        type="button"
        aria-pressed={disliked}
        onClick={() => rate('dislike')}
        className={cx(btn, disliked ? 'bg-ink text-paper' : 'bg-sunken text-ink-2 hover:text-ink')}
        aria-label={`${exercise.name}: not for me`}
      >
        <ThumbsDown className="h-3.5 w-3.5" /> Not for me
      </button>
    </div>
  );
}

// ───────────────────────── on-device "how do you feel?" ─────────────────────────

function FeelingMatcher({ onPick }: { onPick: (e: Exercise) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [matches, setMatches] = useState<Match[]>([]);

  const run = async () => {
    if (!text.trim()) return;
    setState('loading');
    try {
      setMatches(await matchExercises(text, { k: 3 }));
      setState('done');
    } catch (err) {
      console.error(err);
      setState('error');
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          preloadMatcher();
        }}
        className="mt-3 flex w-full items-center gap-2.5 rounded-2xl border border-dashed border-line-strong px-4 py-3 text-left text-[13px] text-ink-2 transition-colors hover:border-accent hover:bg-surface"
      >
        <Sparkles className="h-4 w-4 shrink-0 text-accent" />
        <span>
          Something sore or tired? <span className="font-medium text-ink">Describe it and I'll pick a stretch.</span>
        </span>
      </button>
    );
  }

  const chips = ['Stiff neck', 'Lower back ache', 'Tired eyes', 'Tight hips', 'Sore wrists'];

  return (
    <div className="db-rise mt-3 rounded-2xl border border-line bg-surface p-4">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        <input
          autoFocus
          aria-label="How do you feel?"
          value={text}
          maxLength={300}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. my lower back is stiff"
          className="h-10 min-w-0 flex-1 rounded-[10px] border border-line-strong bg-paper px-3 text-sm text-ink outline-none placeholder:text-muted focus:border-accent"
        />
        <Button type="submit" variant="primary" className="h-10" disabled={!text.trim() || state === 'loading'}>
          Find
        </Button>
      </form>
      {state === 'idle' && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {chips.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setText(c)}
              className="rounded-full border border-line px-2.5 py-1 text-[12px] text-ink-2 transition-colors hover:border-accent hover:text-ink"
            >
              {c}
            </button>
          ))}
        </div>
      )}
      <p className="mt-2 text-[12px] text-muted">Runs on your computer. What you type never leaves this device.</p>

      {state === 'loading' && <p className="mt-3 text-[13px] text-muted">Thinking… the first time takes a few seconds.</p>}
      {state === 'error' && <p className="mt-3 text-[13px] text-warn">The on-device model couldn't load here. Try Swap instead.</p>}
      {state === 'done' && (
        <ul className="mt-3 space-y-1.5">
          {matches.map(({ exercise }) => (
            <li key={exercise.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(exerciseById(exercise.id)!);
                  setOpen(false);
                  setState('idle');
                  setText('');
                }}
                className="flex w-full items-center gap-3 rounded-xl border border-line p-2 text-left transition-colors hover:border-accent hover:bg-accent-soft"
              >
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-scene">
                  <FigureAt exercise={exercise} t={2600} className="h-full w-full" />
                </div>
                <div className="min-w-0">
                  <div className="text-[14px] font-medium">{exercise.name}</div>
                  <div className="truncate text-[12px] text-muted">{exercise.helps}</div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

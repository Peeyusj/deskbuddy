/**
 * First run. Teaches what DeskBuddy does in plain language, takes the few
 * answers it needs, explains exactly what it can and can't see, and checks that
 * reminders actually reach this computer (Focus Assist / Do Not Disturb often
 * hide notifications), offering a small-window style if they don't.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, BellRing, Check, Coffee, Droplet, Eye, EyeOff, Footprints, Globe, HardDrive, HeartPulse, Lock, MonitorSmartphone, MoonStar, PersonStanding, Pin, Puzzle, ShieldCheck, Sparkles, UserX, X } from 'lucide-react';
import { exerciseById } from '../../src/content/exercises';
import { dayLengthLabel } from '../../src/core/session';
import type { ReminderType, Settings } from '../../src/core/types';
import { Button, Checkbox, DayPicker, NumberField, Select, TimeField, Toggle, cx, formatTime12 } from '../../src/ui/components';
import { ExerciseFigure, FigureAt } from '../../src/ui/figure/Figure';
import { openOptions, send, useSettings } from '../../src/ui/hooks';
import { ThemeButton } from '../../src/ui/ThemeToggle';
import { BodyPreferences } from '../../src/ui/BodyPreferences';

const DAY_LENGTHS = Array.from({ length: 17 }, (_, i) => 240 + i * 30);

export default function App() {
  const [stored, save] = useSettings();
  const [draft, setDraft] = useState<Settings | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (stored && !draft) setDraft(structuredClone(stored));
  }, [stored, draft]);

  useEffect(() => {
    document.title = 'Welcome to DeskBuddy';
  }, []);

  if (!draft || !stored) return <div className="min-h-screen bg-paper" />;

  const set = (fn: (d: Settings) => void) => {
    const next = structuredClone(draft);
    fn(next);
    setDraft(next);
  };
  // Theme changes from the header button apply to the draft too.
  const saveAll = async (next: Settings) => {
    setDraft(next);
    await save(next);
  };
  const go = async (to: number) => {
    await save({ ...draft, onboarded: to >= 5 ? true : draft.onboarded });
    setStep(to);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-screen bg-paper">
      <div className="mx-auto max-w-[880px] px-6 py-8">
        <header className="mb-10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/icons/48.png" alt="" className="h-8 w-8 rounded-lg" />
            <span className="text-[16px] font-semibold tracking-tight">DeskBuddy</span>
          </div>
          <div className="flex items-center gap-4">
            {step > 0 && step < 5 && <Progress step={step} />}
            <ThemeButton settings={draft} save={saveAll} />
          </div>
        </header>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: [0.2, 0.9, 0.3, 1] }}
          >
            {step === 0 && (
              <Welcome
                onStart={() => void go(1)}
                onQuick={() => {
                  void go(4);
                }}
              />
            )}
            {step === 1 && (
              <StepShell
                title="When does your workday start?"
                subtitle="Reminders only run during your workday, so evenings and weekends stay quiet."
                onBack={() => setStep(0)}
                onNext={() => void go(2)}
                nextDisabled={draft.workDays.length === 0}
              >
                <WorkdayStep draft={draft} set={set} />
              </StepShell>
            )}
            {step === 2 && (
              <StepShell
                title="Which reminders do you want?"
                subtitle="Each one is counted from your last break. Time away from your desk counts as a break too."
                onBack={() => setStep(1)}
                onNext={() => void go(3)}
              >
                <RemindersStep draft={draft} set={set} />
              </StepShell>
            )}
            {step === 3 && (
              <StepShell
                title="Anything bother you at your desk?"
                subtitle="Describe it in your own words, or tap the areas. Breaks will then favour exercises for them. Optional, you can skip this."
                onBack={() => setStep(2)}
                onNext={() => void go(4)}
                nextLabel={draft.focusAreas.length ? 'Continue' : 'Skip for now'}
              >
                <div className="rounded-2xl border border-line bg-surface p-5">
                  <BodyPreferences settings={draft} update={set} />
                </div>
              </StepShell>
            )}
            {step === 4 && (
              <StepShell
                title="Make sure reminders reach you"
                subtitle="Notifications are easy to miss on some computers. Let's check yours, it takes 5 seconds."
                onBack={() => setStep(3)}
                onNext={() => void go(5)}
                nextLabel="Finish setup"
              >
                <CheckStep draft={draft} set={set} save={saveAll} />
              </StepShell>
            )}
            {step === 5 && <Finished settings={draft} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function Progress({ step }: { step: number }) {
  return (
    <ol className="hidden items-center gap-1.5 sm:flex" aria-label={`Step ${step} of 4`}>
      {[1, 2, 3, 4].map((i) => (
        <li key={i} className={cx('h-1.5 rounded-full transition-all duration-300', i === step ? 'w-8 bg-accent' : i < step ? 'w-4 bg-accent/60' : 'w-4 bg-line-strong')} />
      ))}
    </ol>
  );
}

function StepShell({
  title,
  subtitle,
  children,
  onBack,
  onNext,
  nextDisabled,
  nextLabel = 'Continue',
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  onBack: () => void;
  onNext: () => void;
  nextDisabled?: boolean;
  nextLabel?: string;
}) {
  return (
    <div className="mx-auto max-w-[600px]">
      <h1 className="text-[28px] leading-tight font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-[15px] text-muted">{subtitle}</p>
      <div className="mt-7">{children}</div>
      <div className="mt-7 flex items-center justify-between">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Button variant="primary" size="lg" onClick={onNext} disabled={nextDisabled}>
          {nextLabel} <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// ───────────────────────── welcome ─────────────────────────

function Welcome({ onStart, onQuick }: { onStart: () => void; onQuick: () => void }) {
  const demo = exerciseById('side-stretch')!;
  const benefits = [
    { icon: Sparkles, title: 'Shows you exactly what to do', body: 'An animated guide walks you through each stretch. About a minute, no thinking needed.' },
    { icon: Coffee, title: 'Knows when you are already away', body: 'Step away for a few minutes and that counts as a break. No pop-up the moment you return.' },
    { icon: HeartPulse, title: 'Picked for your body', body: 'Say what bothers you ("stiff neck, dry eyes"). A small AI model on this computer understands it, and breaks focus there.' },
    { icon: Lock, title: 'Private by design', body: 'No account, no servers. Nothing you type or do leaves this computer.' },
  ];
  return (
    <div className="grid items-center gap-10 md:grid-cols-[1.1fr_1fr]">
      <div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-[12px] font-medium text-accent">
          <Footprints className="h-3.5 w-3.5" /> Move · <PersonStanding className="h-3.5 w-3.5" /> Posture · <Eye className="h-3.5 w-3.5" /> Eyes · <Droplet className="h-3.5 w-3.5" /> Water
        </div>
        <h1 className="mt-4 text-[38px] leading-[1.1] font-semibold tracking-tight">Small breaks that your body will thank you for.</h1>
        <p className="mt-3 text-[16px] text-muted">
          DeskBuddy reminds you to get up during your workday, then shows you a quick stretch to do. It stays quiet the rest of the time.
        </p>
        <ul className="mt-7 space-y-4">
          {benefits.map((b) => (
            <li key={b.title} className="flex gap-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-accent shadow-[0_0_0_1px_var(--line)]">
                <b.icon className="h-4 w-4" />
              </div>
              <div>
                <div className="font-medium">{b.title}</div>
                <div className="text-[14px] text-muted">{b.body}</div>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button variant="primary" size="lg" onClick={onStart}>
            Set up in 1 minute <ArrowRight className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="lg" onClick={onQuick}>
            Use recommended settings
          </Button>
        </div>
        <p className="mt-3 text-[12px] text-muted">Recommended: starts when you first use your computer, Mon–Fri, a move reminder every 40 min with a posture check, and water every 75 min.</p>
      </div>
      <div className="relative">
        <div className="overflow-hidden rounded-[32px] bg-scene shadow-[0_0_0_1px_var(--line)]">
          <ExerciseFigure exercise={demo} playing className="block aspect-square w-full" />
        </div>
        <div className="absolute -bottom-4 left-6 rounded-2xl border border-line bg-raised px-4 py-3 shadow-pop">
          <div className="text-[11px] font-semibold tracking-wide text-accent uppercase">{demo.area}</div>
          <div className="text-[14px] font-semibold">{demo.name}</div>
        </div>
      </div>
    </div>
  );
}

// ───────────────────────── steps ─────────────────────────

type StepProps = { draft: Settings; set: (fn: (d: Settings) => void) => void };

function Choice({ selected, onSelect, title, description, children }: { selected: boolean; onSelect: () => void; title: string; description: string; children?: ReactNode }) {
  return (
    <div className={cx('rounded-2xl border bg-surface p-4 transition-colors', selected ? 'border-accent shadow-[0_0_0_1px_var(--accent)]' : 'border-line-strong hover:border-muted/40')}>
      <button type="button" role="radio" aria-checked={selected} onClick={onSelect} className="flex w-full items-start gap-3 text-left">
        <span className={cx('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors', selected ? 'border-accent' : 'border-line-strong')}>
          {selected && <span className="h-2.5 w-2.5 rounded-full bg-accent" />}
        </span>
        <span>
          <span className="block font-medium">{title}</span>
          <span className="block text-[13px] text-muted">{description}</span>
        </span>
      </button>
      {selected && children && <div className="mt-4 pl-8">{children}</div>}
    </div>
  );
}

function WorkdayStep({ draft, set }: StepProps) {
  return (
    <div className="space-y-6">
      <div role="radiogroup" aria-label="How the workday starts" className="space-y-3">
        <Choice
          selected={draft.dayMode === 'auto'}
          onSelect={() => set((d) => void (d.dayMode = 'auto'))}
          title="When I first use my computer (recommended)"
          description="Good if your start time varies. The day runs for a set length from then."
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="w-32 text-[14px]">Day length</span>
              <Select
                ariaLabel="Day length"
                value={String(draft.autoDay.lengthMin)}
                onChange={(v) => set((d) => void (d.autoDay.lengthMin = Number(v)))}
                options={DAY_LENGTHS.map((m) => ({ value: String(m), label: dayLengthLabel(m) }))}
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-32">
                <Checkbox checked={draft.autoDay.latestEnd !== null} onChange={(v) => set((d) => void (d.autoDay.latestEnd = v ? '19:30' : null))} label="Stop by" />
              </div>
              {draft.autoDay.latestEnd !== null && (
                <TimeField ariaLabel="Latest end time" value={draft.autoDay.latestEnd} onChange={(v) => set((d) => void (d.autoDay.latestEnd = v))} />
              )}
            </div>
          </div>
        </Choice>
        <Choice selected={draft.dayMode === 'fixed'} onSelect={() => set((d) => void (d.dayMode = 'fixed'))} title="At set hours" description="Good if you keep regular office hours.">
          <div className="flex flex-wrap items-center gap-3">
            <TimeField ariaLabel="Start time" value={draft.workHours.start} onChange={(v) => set((d) => void (d.workHours.start = v))} />
            <span className="text-muted">to</span>
            <TimeField ariaLabel="End time" value={draft.workHours.end} onChange={(v) => set((d) => void (d.workHours.end = v))} />
          </div>
        </Choice>
      </div>
      <div>
        <div className="mb-2.5 font-medium">Work days</div>
        <DayPicker value={draft.workDays} onChange={(v) => set((d) => void (d.workDays = v))} />
        {draft.workDays.length === 0 && <p className="mt-2 text-[13px] text-warn">Pick at least one day.</p>}
        <p className="mt-2 text-[13px] text-muted">On other days you can still turn reminders on from the toolbar button.</p>
      </div>
    </div>
  );
}

const REM: Array<{ t: ReminderType; title: string; description: string; icon: typeof Footprints }> = [
  { t: 'move', icon: Footprints, title: 'Move', description: 'Stand up for one short, guided stretch. The best-supported habit here.' },
  { t: 'posture', icon: PersonStanding, title: 'Posture check', description: "A 20-second reset: hips back, feet flat, shoulders down. It joins your move break when one is due within 10 minutes, so you aren't interrupted twice." },
  { t: 'eyes', icon: Eye, title: 'Rest your eyes', description: '20 seconds of looking far away. Off by default, the research is mixed. Try it if your eyes get tired.' },
  { t: 'water', icon: Droplet, title: 'Water', description: 'A quiet nudge to have a glass of water.' },
];

function RemindersStep({ draft, set }: StepProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      {REM.map(({ t, title, description, icon: I }) => (
        <div key={t} className="flex flex-wrap items-start gap-4 border-b border-line p-5 last:border-0">
          <div className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', draft.reminders[t].on ? 'bg-accent-soft text-accent' : 'bg-sunken text-muted')}>
            <I className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <Toggle checked={draft.reminders[t].on} onChange={(v) => set((d) => void (d.reminders[t].on = v))} label={title} description={description} />
            <div className="mt-3 flex items-center gap-2">
              <span className="text-[13px] text-muted">Every</span>
              <NumberField
                ariaLabel={`${title} interval`}
                value={draft.reminders[t].intervalMin}
                min={5}
                max={240}
                step={5}
                disabled={!draft.reminders[t].on}
                onChange={(v) => set((d) => void (d.reminders[t].intervalMin = v))}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function CheckStep({ draft, set, save }: StepProps & { save: (s: Settings) => Promise<void> }) {
  const [phase, setPhase] = useState<'idle' | 'sent' | 'yes' | 'no'>('idle');

  const can = [
    { icon: BellRing, text: 'Show notifications', sub: 'Your break reminders.' },
    { icon: MoonStar, text: 'Notice when you are away', sub: 'Only "active", "idle" or "locked". Never what you type or click.' },
    { icon: HardDrive, text: 'Keep timers and settings', sub: 'Stored in your browser on this computer.' },
  ];
  const cannot = [
    { icon: Globe, text: 'Read or change web pages' },
    { icon: EyeOff, text: 'See your browsing history or tabs' },
    { icon: UserX, text: 'Send anything to a server, there is none' },
  ];

  const setStyle = (style: Settings['reminderStyle']) => {
    const next = { ...structuredClone(draft), reminderStyle: style };
    set((d) => void (d.reminderStyle = style));
    void save(next);
  };

  return (
    <div className="space-y-5">
      {/* Test */}
      <div className="rounded-2xl border border-line bg-surface p-5">
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <BellRing className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-medium">Send yourself a test reminder</div>
            <p className="text-[13px] text-muted">A small notification should appear at the corner of your screen.</p>
            {phase === 'idle' && (
              <Button
                variant="primary"
                className="mt-3"
                onClick={() => {
                  void send({ type: 'testNotification' });
                  setPhase('sent');
                }}
              >
                Send test reminder
              </Button>
            )}
            {phase === 'sent' && (
              <div className="mt-3">
                <div className="text-[14px] font-medium">Did you see it?</div>
                <div className="mt-2 flex gap-2">
                  <Button variant="primary" onClick={() => setPhase('yes')}>
                    <Check className="h-4 w-4" /> Yes, I saw it
                  </Button>
                  <Button
                    onClick={() => {
                      setPhase('no');
                      setStyle('window');
                    }}
                  >
                    <X className="h-4 w-4" /> No
                  </Button>
                  <Button variant="ghost" onClick={() => void send({ type: 'testNotification' })}>
                    Send again
                  </Button>
                </div>
              </div>
            )}
            {phase === 'yes' && (
              <div className="mt-3 flex items-center gap-2 text-[14px] font-medium text-accent">
                <Check className="h-4 w-4" /> Reminders will reach you.
              </div>
            )}
          </div>
        </div>

        {phase === 'no' && (
          <div className="mt-5 space-y-4 border-t border-line pt-5">
            <div className="text-[14px] font-medium">No problem. Reminders will open as a small window instead, which doesn't need notifications.</div>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setStyle('window')}
                aria-pressed={draft.reminderStyle === 'window'}
                className={cx('flex flex-col items-start justify-start rounded-xl border p-4 text-left transition-colors', draft.reminderStyle === 'window' ? 'border-accent bg-accent-soft' : 'border-line-strong hover:bg-sunken')}
              >
                <MonitorSmartphone className="h-5 w-5 text-accent" />
                <div className="mt-2 font-medium">Use a small window instead</div>
                <p className="mt-0.5 text-[13px] text-muted">A small break window opens over your work. Always visible. (Recommended)</p>
              </button>
              <div className="rounded-xl border border-line-strong p-4">
                <BellRing className="h-5 w-5 text-muted" />
                <div className="mt-2 font-medium">Prefer notifications?</div>
                <ul className="mt-1 space-y-1 text-[13px] text-muted">
                  <li>
                    <b className="font-medium text-ink-2">Windows:</b> Settings › System › Notifications. Turn on Chrome (or Edge) and turn off Do not disturb.
                  </li>
                  <li>
                    <b className="font-medium text-ink-2">Mac:</b> System Settings › Notifications › Google Chrome › Allow notifications, and check Focus.
                  </li>
                  <li>Tired of website notifications? Keep Chrome on and block sites instead: Chrome › Settings › Privacy and security › Site settings › Notifications › Don't allow sites to send notifications. DeskBuddy isn't affected. Then switch back in Settings › How reminders reach you.</li>
                </ul>
              </div>
            </div>
            {draft.reminderStyle === 'window' && (
              <div className="flex items-center gap-2 text-[14px] font-medium text-accent">
                <Check className="h-4 w-4" /> Reminders will open as a small window.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Permissions in plain words */}
      <div className="rounded-2xl border border-line bg-surface p-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-accent" />
          <div className="font-medium">What DeskBuddy can and can't do</div>
        </div>
        <p className="mt-1 text-[13px] text-muted">
          You weren't asked to approve anything because DeskBuddy only uses low-risk permissions. Chrome shows them on the store page before install.
        </p>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <ul className="space-y-3">
            {can.map((c) => (
              <li key={c.text} className="flex gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <Check className="h-3 w-3" strokeWidth={3} />
                </span>
                <div>
                  <div className="text-[14px] font-medium">{c.text}</div>
                  <div className="text-[12px] text-muted">{c.sub}</div>
                </div>
              </li>
            ))}
          </ul>
          <ul className="space-y-3">
            {cannot.map((c) => (
              <li key={c.text} className="flex gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sunken text-muted">
                  <X className="h-3 w-3" strokeWidth={3} />
                </span>
                <div className="text-[14px] text-ink-2">{c.text}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

// ───────────────────────── finished ─────────────────────────

function Finished({ settings }: { settings: Settings }) {
  const move = settings.reminders.move;
  const demo = exerciseById('chin-tuck')!;
  const when =
    settings.dayMode === 'auto'
      ? 'Your day starts the next time you use your computer on a work day.'
      : `Your day starts at ${formatTime12(settings.workHours.start)} on work days.`;

  const how = [
    {
      title: '1. A reminder appears',
      body: settings.reminderStyle === 'window' ? 'A small break window opens.' : 'A quiet notification with Start break and Snooze.',
      art: <NotificationArt windowStyle={settings.reminderStyle === 'window'} />,
    },
    {
      title: '2. Follow the figure',
      body: 'It shows each move. The timer and next step run on their own.',
      art: <FigureAt exercise={demo} t={2400} className="h-full w-full" />,
    },
    {
      title: '3. Away counts too',
      body: 'Left your desk for a while? That counts as a break, so nothing nags you when you sit back down.',
      art: (
        <div className="flex h-full w-full items-center justify-center">
          <Coffee className="h-12 w-12 text-accent" strokeWidth={1.5} />
        </div>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-[720px]">
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-ink"
      >
        <Check className="h-7 w-7" strokeWidth={2.5} />
      </motion.div>
      <h1 className="mt-5 text-[32px] leading-tight font-semibold tracking-tight">You're all set.</h1>
      <p className="mt-2 text-[16px] text-muted">
        {when}
        {move.on && ` Your first move reminder comes ${move.intervalMin} minutes after that.`}
      </p>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {how.map((h) => (
          <div key={h.title} className="overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="h-36 bg-scene p-2">{h.art}</div>
            <div className="p-4">
              <div className="font-medium">{h.title}</div>
              <p className="mt-1 text-[13px] text-muted">{h.body}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
          <Pin className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-medium">Pin DeskBuddy to your toolbar</div>
          <p className="text-[13px] text-muted">
            Click <Puzzle className="inline h-3.5 w-3.5 align-[-2px]" /> at the top right of the browser, then <Pin className="inline h-3.5 w-3.5 align-[-2px]" /> next
            to DeskBuddy. From there you can stretch any time, pause for a meeting, or start a focus session.
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button variant="primary" size="lg" onClick={() => send({ type: 'manualBreak' })}>
          <Sparkles className="h-4 w-4" /> Try a break now
        </Button>
        <Button size="lg" onClick={() => window.close()}>
          Close
        </Button>
        <Button variant="ghost" size="lg" onClick={() => openOptions('evidence')}>
          Why this works
        </Button>
      </div>
    </div>
  );
}

function NotificationArt({ windowStyle }: { windowStyle: boolean }) {
  if (windowStyle) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="w-24 rounded-lg border border-line bg-surface p-2 shadow-pop">
          <div className="mb-1.5 flex gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-line-strong" />
            <span className="h-1.5 w-1.5 rounded-full bg-line-strong" />
          </div>
          <div className="h-10 rounded bg-scene" />
          <div className="mt-1.5 h-2 w-14 rounded bg-sunken" />
          <div className="mt-1.5 h-3 rounded bg-accent" />
        </div>
      </div>
    );
  }
  return (
    <div className="flex h-full items-end justify-end p-2">
      <div className="w-[170px] rounded-xl border border-line bg-surface p-2.5 shadow-pop">
        <div className="flex items-center gap-1.5">
          <img src="/icons/32.png" alt="" className="h-4 w-4 rounded" />
          <span className="text-[10px] font-semibold">Time to move</span>
        </div>
        <div className="mt-1 text-[9px] text-muted">A 1-minute stretch is ready.</div>
        <div className="mt-2 grid grid-cols-2 gap-1">
          <span className="rounded bg-sunken py-1 text-center text-[9px] font-medium">Start break</span>
          <span className="rounded bg-sunken py-1 text-center text-[9px] font-medium">Snooze 5 min</span>
        </div>
      </div>
    </div>
  );
}

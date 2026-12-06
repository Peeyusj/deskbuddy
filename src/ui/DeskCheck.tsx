/**
 * Desk setup check: six quick questions, each with a picture of what to look
 * for and a cheap fix. A good setup makes comfortable positions easy, which
 * helps posture more than reminders to "sit up straight".
 */
import { useState } from 'react';
import { ArrowLeft, Check, RotateCcw, Wrench } from 'lucide-react';
import { DESK_ITEMS, deskScore } from '../content/desk';
import type { Settings } from '../core/types';
import { Button, cx } from './components';
import { WorkstationFigure } from './figure/Figure';

export function DeskCheck({ settings, update, compact = false }: { settings: Settings; update: (fn: (d: Settings) => void) => void; compact?: boolean }) {
  const dc = settings.deskCheck;
  const [step, setStep] = useState<number | null>(dc.doneAt ? null : 0);

  const answer = (v: 'yes' | 'no') => {
    const item = DESK_ITEMS[step!];
    const last = step === DESK_ITEMS.length - 1;
    update((d) => {
      d.deskCheck.answers[item.id] = v;
      if (last) d.deskCheck.doneAt = Date.now();
    });
    setStep(last ? null : step! + 1);
  };

  if (step === null) return <Summary settings={settings} onRestart={() => setStep(0)} compact={compact} />;

  const item = DESK_ITEMS[step];
  const current = dc.answers[item.id];
  return (
    <div className={cx('grid items-center gap-5', !compact && 'sm:grid-cols-[200px_1fr]')}>
      <div key={item.id} className={cx('db-fade overflow-hidden rounded-2xl bg-scene', compact ? 'mx-auto w-[200px]' : 'w-full')}>
        <WorkstationFigure guide={item.id} className="block aspect-square w-full" />
      </div>
      <div className="min-w-0">
        <div className="flex gap-1" aria-hidden="true">
          {DESK_ITEMS.map((x, i) => (
            <span key={x.id} className={cx('h-1 flex-1 rounded-full transition-colors', i <= step ? 'bg-accent' : 'bg-line-strong')} />
          ))}
        </div>
        <div className="mt-3 text-[12px] font-medium text-muted">
          {step + 1} of {DESK_ITEMS.length}
        </div>
        <h3 key={`t-${item.id}`} className="db-rise mt-0.5 text-[17px] leading-snug font-semibold tracking-tight">
          {item.title}
        </h3>
        <p className="mt-1.5 text-[14px] text-ink-2">{item.check}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant={current === 'yes' ? 'primary' : 'secondary'} onClick={() => answer('yes')}>
            <Check className="h-4 w-4" /> Yes, looks right
          </Button>
          <Button variant={current === 'no' ? 'primary' : 'secondary'} onClick={() => answer('no')}>
            Not yet
          </Button>
          {step > 0 && (
            <Button variant="ghost" onClick={() => setStep(step - 1)}>
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Summary({ settings, onRestart, compact }: { settings: Settings; onRestart: () => void; compact: boolean }) {
  const { good, total, todo } = deskScore(settings.deskCheck.answers);
  return (
    <div className={cx('grid gap-5', !compact && 'sm:grid-cols-[200px_1fr]')}>
      <div className={cx('overflow-hidden rounded-2xl bg-scene', compact ? 'mx-auto w-[200px]' : 'w-full self-start')}>
        <WorkstationFigure className="block aspect-square w-full" />
      </div>
      <div className="min-w-0">
        <div className="text-[12px] font-medium text-muted">Your desk setup</div>
        <div className="text-[20px] font-semibold tracking-tight">
          {good} of {total} look good{todo.length === 0 ? '. Nice.' : ''}
        </div>
        <ul className="mt-3 space-y-2">
          {DESK_ITEMS.map((i) => {
            const a = settings.deskCheck.answers[i.id];
            return (
              <li key={i.id} className="flex gap-2.5">
                <span
                  className={cx(
                    'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full',
                    a === 'yes' ? 'bg-accent text-accent-ink' : a === 'no' ? 'bg-warn-soft text-warn' : 'bg-sunken text-muted',
                  )}
                >
                  {a === 'yes' ? <Check className="h-3 w-3" strokeWidth={3} /> : <Wrench className="h-3 w-3" />}
                </span>
                <div className="min-w-0">
                  <div className={cx('text-[14px]', a === 'no' ? 'font-medium' : 'text-ink-2')}>{i.title}</div>
                  {a === 'no' && <div className="mt-0.5 text-[13px] text-muted">{i.fix}</div>}
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-[12px] text-muted">
          There is no single perfect posture. A good setup makes comfortable positions easy; changing position often matters most.
        </p>
        <Button size="sm" className="mt-3" onClick={onRestart}>
          <RotateCcw className="h-3.5 w-3.5" /> Check again
        </Button>
      </div>
    </div>
  );
}

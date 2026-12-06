/**
 * "What bothers you at your desk?" Free text is understood by the bundled
 * on-device model and turned into body areas the person can see and correct.
 * Every break then favours exercises for those areas.
 */
import { useState } from 'react';
import { Check, Loader2, Sparkles } from 'lucide-react';
import { detectAreas } from '../ai/concerns';
import { AREA_GROUPS, exerciseById } from '../content/exercises';
import type { AreaGroup, Settings } from '../core/types';
import { Button, Note, cx } from './components';
import { FigureAt } from './figure/Figure';

const TILES: Array<{ id: AreaGroup; preview: string; t: number }> = [
  { id: 'neck', preview: 'side-neck-stretch', t: 2200 },
  { id: 'back', preview: 'seated-twist', t: 2400 },
  { id: 'legs', preview: 'hip-flexor-stretch', t: 2600 },
  { id: 'wrists', preview: 'wrist-forearm-stretch', t: 2200 },
  { id: 'eyes', preview: '20-20-20', t: 600 },
];

const EXAMPLES = ['My lower back aches by the evening', 'Stiff neck and dry eyes', 'Wrists hurt from typing'];

export function BodyPreferences({ settings, update }: { settings: Settings; update: (fn: (d: Settings) => void) => void }) {
  const [text, setText] = useState('');
  const [state, setState] = useState<'idle' | 'thinking' | 'found' | 'none' | 'error'>('idle');
  const [found, setFound] = useState<AreaGroup[]>([]);
  const areas = settings.focusAreas;

  const toggle = (g: AreaGroup) =>
    update((d) => {
      d.focusAreas = d.focusAreas.includes(g) ? d.focusAreas.filter((x) => x !== g) : [...d.focusAreas, g];
    });

  const understand = async () => {
    if (!text.trim()) return;
    setState('thinking');
    try {
      const result = await detectAreas(text);
      setFound(result);
      if (result.length) {
        update((d) => {
          d.focusAreas = Array.from(new Set([...d.focusAreas, ...result]));
        });
        setState('found');
      } else setState('none');
    } catch (err) {
      console.error(err);
      setState('error');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="bothers" className="font-medium">
          In your own words
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            id="bothers"
            value={text}
            maxLength={300}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void understand()}
            placeholder="e.g. my lower back aches by evening and my eyes get dry"
            className="h-10 min-w-0 flex-1 rounded-[10px] border border-line-strong bg-surface px-3 text-sm text-ink shadow-soft outline-none placeholder:text-muted focus:border-accent"
          />
          <Button variant="primary" className="h-10" onClick={() => void understand()} disabled={!text.trim() || state === 'thinking'}>
            {state === 'thinking' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Understand
          </Button>
        </div>
        {state === 'idle' && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {EXAMPLES.map((x) => (
              <button
                key={x}
                type="button"
                onClick={() => setText(x)}
                className="rounded-full border border-line px-2.5 py-1 text-[12px] text-ink-2 transition-colors hover:border-accent hover:text-ink"
              >
                {x}
              </button>
            ))}
          </div>
        )}
        <p className="mt-2 text-[12px] text-muted" aria-live="polite">
          {state === 'thinking' && 'Reading it on this computer… the first time takes a few seconds.'}
          {state === 'found' && (
            <span className="font-medium text-accent">
              <Check className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />
              Got it: {found.map((g) => AREA_GROUPS[g].label).join(', ')}. Adjust below if that's not right.
            </span>
          )}
          {state === 'none' && "Couldn't spot a specific body area in that. Pick the areas below instead."}
          {state === 'error' && "The on-device model couldn't load here. Pick the areas below instead."}
          {(state === 'idle' || state === 'found' || state === 'none') && ' What you type is understood on this computer and never saved.'}
        </p>
      </div>

      <div>
        <div className="mb-2 font-medium">Areas to focus on</div>
        <div className="grid grid-cols-5 gap-2">
          {TILES.map((t) => {
            const on = areas.includes(t.id);
            const ex = exerciseById(t.preview);
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(t.id)}
                className={cx(
                  'group relative flex flex-col items-center gap-1.5 rounded-2xl border p-2 transition-colors',
                  on ? 'border-accent bg-accent-soft' : 'border-line-strong bg-surface hover:border-muted/40',
                )}
              >
                <div className="aspect-square w-full overflow-hidden rounded-xl bg-scene">{ex && <FigureAt exercise={ex} t={t.t} className="h-full w-full" />}</div>
                <span className={cx('text-[12px] font-medium', on ? 'text-ink' : 'text-ink-2')}>{AREA_GROUPS[t.id].label}</span>
                {on && (
                  <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-ink">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[12px] text-muted">
          {areas.length
            ? 'Breaks will favour exercises for these areas, and still mix in others.'
            : 'Nothing selected: breaks pick from all exercises evenly.'}
        </p>
      </div>

      {areas.includes('eyes') && !settings.reminders.eyes.on && (
        <Note tone="accent">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>Eye rest reminders are off. Want a short reminder to look away every {settings.reminders.eyes.intervalMin} minutes?</span>
            <Button size="sm" variant="primary" onClick={() => update((d) => void (d.reminders.eyes.on = true))}>
              Turn on
            </Button>
          </div>
        </Note>
      )}
    </div>
  );
}

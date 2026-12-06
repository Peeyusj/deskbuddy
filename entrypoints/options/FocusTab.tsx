import { useState } from 'react';
import { BUILT_IN_PRESETS } from '../../src/core/defaults';
import { presetLabel, presetTotalMin } from '../../src/core/focus';
import { formatDuration } from '../../src/core/time';
import type { FocusPreset, Settings } from '../../src/core/types';
import { Button, NumberField, Note, Row, Section } from '../../src/ui/components';
import { send } from '../../src/ui/hooks';
import { PageTitle } from './App';

const blank = (): FocusPreset => ({
  id: `custom-${Date.now().toString(36)}`,
  name: 'My session',
  focusMin: 45,
  breakMin: 10,
  blocks: 2,
  longBreakMin: 0,
  longBreakEvery: 0,
});

export default function FocusTab({ settings: s, save }: { settings: Settings; save: (s: Settings) => Promise<void> }) {
  const [draft, setDraft] = useState<FocusPreset | null>(null);
  const [started, setStarted] = useState<string | null>(null);

  const savePreset = (p: FocusPreset) => {
    const next = structuredClone(s);
    const i = next.customPresets.findIndex((x) => x.id === p.id);
    const clean = { ...p, name: p.name.trim().slice(0, 40) || 'My session' };
    if (i >= 0) next.customPresets[i] = clean;
    else next.customPresets.push(clean);
    void save(next);
    setDraft(null);
  };

  const remove = (id: string) => {
    const next = structuredClone(s);
    next.customPresets = next.customPresets.filter((p) => p.id !== id);
    void save(next);
  };

  const start = async (p: FocusPreset) => {
    await send({ type: 'startFocus', preset: p });
    setStarted(p.name);
  };

  return (
    <div className="space-y-6">
      <PageTitle
        title="Focus sessions"
        description="Work in blocks with breaks in between. During a block, reminders wait; anything due is folded into your next break. Start a session from the toolbar popup, or here."
      />

      {started && <Note tone="accent">{started} started. The countdown is in the toolbar popup.</Note>}

      <Section title="Presets">
        {BUILT_IN_PRESETS.map((p) => (
          <PresetRow key={p.id} preset={p} onStart={() => start(p)} />
        ))}
      </Section>

      <Section
        title="Your sessions"
        description="Make your own, like a 2-hour study block with a 15-minute break."
        actions={
          !draft && s.customPresets.length < 10 ? (
            <Button size="sm" variant="primary" onClick={() => setDraft(blank())}>
              New session
            </Button>
          ) : undefined
        }
      >
        {s.customPresets.length === 0 && !draft && (
          <Row>
            <p className="text-[13px] text-muted">No custom sessions yet.</p>
          </Row>
        )}
        {s.customPresets.map((p) =>
          draft?.id === p.id ? (
            <Editor key={p.id} value={draft} onChange={setDraft} onSave={() => savePreset(draft)} onCancel={() => setDraft(null)} />
          ) : (
            <PresetRow
              key={p.id}
              preset={p}
              onStart={() => start(p)}
              extra={
                <>
                  <Button size="sm" variant="ghost" onClick={() => setDraft(structuredClone(p))}>
                    Edit
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(p.id)}>
                    Delete
                  </Button>
                </>
              }
            />
          ),
        )}
        {draft && !s.customPresets.some((p) => p.id === draft.id) && (
          <Editor value={draft} onChange={setDraft} onSave={() => savePreset(draft)} onCancel={() => setDraft(null)} />
        )}
      </Section>
    </div>
  );
}

function PresetRow({ preset, onStart, extra }: { preset: FocusPreset; onStart: () => void; extra?: React.ReactNode }) {
  return (
    <Row className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <div className="font-medium">{preset.name}</div>
        <div className="text-[13px] text-muted">
          {presetLabel(preset)}
          {preset.longBreakEvery > 0 && preset.longBreakMin > 0 && ` · ${preset.longBreakMin} min long break`} · {formatDuration(presetTotalMin(preset) * 60000)} total
        </div>
      </div>
      <div className="flex items-center gap-1">
        {extra}
        <Button size="sm" onClick={onStart}>
          Start
        </Button>
      </div>
    </Row>
  );
}

function Editor({
  value: p,
  onChange,
  onSave,
  onCancel,
}: {
  value: FocusPreset;
  onChange: (p: FocusPreset) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const set = (patch: Partial<FocusPreset>) => onChange({ ...p, ...patch });
  return (
    <Row className="space-y-4 bg-sunken/40">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="pname" className="w-36 text-[14px]">
          Name
        </label>
        <input
          id="pname"
          value={p.name}
          maxLength={40}
          onChange={(e) => set({ name: e.target.value })}
          className="h-9 w-60 rounded-[10px] border border-line-strong bg-surface px-3 text-sm shadow-soft outline-none focus:border-accent"
        />
      </div>
      <Field label="Focus block">
        <NumberField ariaLabel="Focus block length" value={p.focusMin} min={1} max={240} step={5} onChange={(v) => set({ focusMin: v })} />
      </Field>
      <Field label="Break">
        <NumberField ariaLabel="Break length" value={p.breakMin} min={1} max={60} step={1} onChange={(v) => set({ breakMin: v })} />
      </Field>
      <Field label="Blocks">
        <NumberField ariaLabel="Number of blocks" value={p.blocks} min={1} max={12} step={1} suffix="" onChange={(v) => set({ blocks: v })} />
      </Field>
      <Field label="Long break">
        <div className="flex flex-wrap items-center gap-2">
          <NumberField ariaLabel="Long break length" value={p.longBreakMin} min={0} max={60} step={5} onChange={(v) => set({ longBreakMin: v })} />
          <span className="text-[13px] text-muted">after every</span>
          <NumberField ariaLabel="Long break after blocks" value={p.longBreakEvery} min={0} max={12} step={1} suffix="blocks" onChange={(v) => set({ longBreakEvery: v })} />
          <span className="text-[12px] text-muted">(0 = none)</span>
        </div>
      </Field>
      <div className="flex items-center gap-3 pt-1">
        <Button variant="primary" onClick={onSave}>
          Save
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <span className="text-[13px] text-muted">{formatDuration(presetTotalMin(p) * 60000)} in total</span>
      </div>
    </Row>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="w-36 text-[14px]">{label}</span>
      {children}
    </div>
  );
}

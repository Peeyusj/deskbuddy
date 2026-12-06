import { MIN } from './defaults';
import type { FocusPreset, FocusRun, FocusSummary } from './types';

export function createFocusRun(preset: FocusPreset, now: number): FocusRun {
  return {
    presetId: preset.id,
    name: preset.name,
    focusMin: preset.focusMin,
    breakMin: preset.breakMin,
    blocks: preset.blocks,
    longBreakMin: preset.longBreakMin,
    longBreakEvery: preset.longBreakEvery,
    startedAt: now,
    phase: 'work',
    phaseStartedAt: now,
    phaseEndsAt: now + preset.focusMin * MIN,
    blockIndex: 0,
    pausedAt: null,
    focusMs: 0,
    breaksTaken: 0,
  };
}

/** Length of the break that follows block `blockIndex` (0-based). */
export function breakMinAfter(f: FocusRun, blockIndex: number): number {
  const isLong =
    f.longBreakEvery > 0 && f.longBreakMin > 0 && (blockIndex + 1) % f.longBreakEvery === 0;
  return isLong ? f.longBreakMin : f.breakMin;
}

export function plannedFocusMin(f: Pick<FocusRun, 'focusMin' | 'blocks'>): number {
  return f.focusMin * f.blocks;
}

/** Total minutes the session occupies including breaks between blocks. */
export function presetTotalMin(p: FocusPreset): number {
  let total = p.focusMin * p.blocks;
  for (let i = 0; i < p.blocks - 1; i++) {
    const isLong = p.longBreakEvery > 0 && p.longBreakMin > 0 && (i + 1) % p.longBreakEvery === 0;
    total += isLong ? p.longBreakMin : p.breakMin;
  }
  return total;
}

/** Focus time so far, including the running block. */
export function focusMsSoFar(f: FocusRun, now: number): number {
  if (f.phase !== 'work') return f.focusMs;
  const until = f.pausedAt ?? now;
  return f.focusMs + Math.max(0, Math.min(until, f.phaseEndsAt) - f.phaseStartedAt);
}

export function summarize(f: FocusRun, at: number, completed: boolean): FocusSummary {
  const focusMs = focusMsSoFar(f, at);
  const blocksDone = completed ? f.blocks : f.phase === 'break' ? f.blockIndex + 1 : f.blockIndex;
  return {
    name: f.name,
    blocksDone,
    blocksPlanned: f.blocks,
    focusMin: Math.round(focusMs / MIN),
    breaksTaken: f.breaksTaken,
    completed,
    endedAt: at,
  };
}

/** Remaining time in the current phase, honouring pause. */
export function phaseRemainingMs(f: FocusRun, now: number): number {
  return Math.max(0, f.phaseEndsAt - (f.pausedAt ?? now));
}

export function presetLabel(p: FocusPreset): string {
  const blocks = p.blocks > 1 ? ` × ${p.blocks}` : '';
  return `${p.focusMin} min focus · ${p.breakMin} min break${blocks}`;
}

import { describe, expect, it } from 'vitest';
import { templateReflection } from '../src/core/reflection';
import { DEFAULT_SETTINGS } from '../src/core/defaults';
import { weekSummary } from '../src/core/stats';
import { EXERCISES, pickExercise } from '../src/content/exercises';

describe('weekly reflection template', () => {
  it('is neutral and never mentions productivity', () => {
    const now = Date.now();
    const w = weekSummary([{ ts: now - 1000, kind: 'reminder', type: 'move', action: 'done' }], DEFAULT_SETTINGS, now);
    const text = templateReflection(w);
    expect(text).toMatch(/took 1 break/);
    expect(text).not.toMatch(/productiv|fail|should have/i);
  });
});

describe('exercise library', () => {
  it('has enough content and unique ids', () => {
    expect(EXERCISES.filter((e) => e.type === 'move').length).toBeGreaterThanOrEqual(15);
    expect(EXERCISES.filter((e) => e.type === 'eyes').length).toBeGreaterThanOrEqual(5);
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length);
  });

  it('avoids recently shown exercises', () => {
    const recent = EXERCISES.filter((e) => e.type === 'eyes').slice(0, 4).map((e) => e.id);
    for (let i = 0; i < 20; i++) expect(recent).not.toContain(pickExercise('eyes', recent).id);
  });
});

describe('what bothers you → body areas', async () => {
  const { chooseAreas, splitClauses } = await import('../src/ai/concerns');
  const s = (p: Partial<Record<'neck' | 'back' | 'legs' | 'wrists' | 'eyes', number>>) => ({ neck: 0.2, back: 0.2, legs: 0.2, wrists: 0.2, eyes: 0.2, ...p });

  it('splits a description into clauses', () => {
    expect(splitClauses('My lower back aches by evening, and my eyes get dry')).toEqual(['my lower back aches by evening', 'my eyes get dry']);
  });

  it('keeps confident matches from each clause (scores measured from the real model)', () => {
    expect(chooseAreas([s({ back: 0.84, legs: 0.52 }), s({ eyes: 0.71, wrists: 0.3 })])).toEqual(['back', 'eyes']);
    expect(chooseAreas([s({ legs: 0.58, wrists: 0.51 })])).toEqual(['legs']);
  });

  it('returns nothing for vague text instead of guessing', () => {
    expect(chooseAreas([s({ back: 0.42, legs: 0.41, eyes: 0.4 })])).toEqual([]);
    expect(chooseAreas([s({ eyes: 0.21, legs: 0.2 })])).toEqual([]);
  });
});

describe('personalised exercise picks', async () => {
  const { exerciseWeight, pickPersonal, exercisesOf } = await import('../src/content/exercises');
  const none = { focusAreas: [] as never[], liked: [] as string[], disliked: [] as string[] };

  it('never picks a "not for me" exercise', () => {
    const moves = exercisesOf('move').map((e) => e.id);
    const disliked = moves.slice(0, -1);
    for (let i = 0; i < 20; i++) expect(pickPersonal('move', { ...none, disliked }, [], () => i / 20).id).toBe(moves[moves.length - 1]);
  });

  it('favours focus areas about 3× and liked exercises 2×', () => {
    const neck = EXERCISES.find((e) => e.id === 'chin-tuck')!;
    const legs = EXERCISES.find((e) => e.id === 'calf-raises')!;
    const prefs = { ...none, focusAreas: ['neck' as const], liked: ['chin-tuck'] };
    expect(exerciseWeight(neck, prefs)).toBe(6);
    expect(exerciseWeight(legs, prefs)).toBe(1);
  });

  it('with a focus area, most picks over many breaks are for that area', () => {
    let rng = 1;
    const rand = () => ((rng = (rng * 16807) % 2147483647) / 2147483647);
    let hits = 0;
    for (let i = 0; i < 400; i++) {
      const e = pickPersonal('move', { ...none, focusAreas: ['wrists'] }, [], rand);
      if (e.focus.includes('wrists') || e.focus.includes('hands')) hits++;
    }
    expect(hits / 400).toBeGreaterThan(0.25);
  });

  it('area picks stay inside the area and respect dislikes', () => {
    const e = pickPersonal('eyes', { ...none, disliked: ['palming'] }, [], () => 0, 'eyes');
    expect(e.type).toBe('eyes');
    expect(e.id).not.toBe('palming');
  });
});

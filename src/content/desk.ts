/**
 * The desk setup check. Wording follows the OSHA computer workstation guidance
 * (guidance, not a standard) and avoids promising a "correct" posture: the aim
 * is a setup that is comfortable and makes changing position easy.
 */
import type { DeskItem } from '../core/types';

export interface DeskCheckItem {
  id: DeskItem;
  title: string;
  /** How to check it, in one or two short sentences. */
  check: string;
  /** Cheap fix if it's not right yet. */
  fix: string;
}

export const DESK_ITEMS: DeskCheckItem[] = [
  {
    id: 'screen',
    title: 'Top of the screen at or just below eye level',
    check: 'Sit back and look straight ahead. Can you see the top of the screen without tipping your head back or bending your neck down?',
    fix: 'Raise the screen with a stand or a stack of books. On a laptop, raise it and use a separate keyboard and mouse. If you wear varifocals, set it a little lower.',
  },
  {
    id: 'distance',
    title: 'Screen about an arm’s length away',
    check: 'Sit back and stretch your arm out. Do your fingertips roughly reach the screen?',
    fix: 'Move the screen so it sits about an arm’s length away. If text looks small, make it bigger (Ctrl and +) instead of leaning in.',
  },
  {
    id: 'elbows',
    title: 'Elbows by your sides, keyboard at elbow height',
    check: 'With your shoulders relaxed, are your elbows close to your body and bent about 90°, with forearms roughly level?',
    fix: 'Raise or lower your chair until your forearms are level with the desk. If your feet no longer reach the floor, use a footrest.',
  },
  {
    id: 'wrists',
    title: 'Wrists straight while you type',
    check: 'When typing, are your wrists in line with your forearms rather than bent up, down or sideways?',
    fix: 'Fold in the keyboard’s feet so it lies flat, and keep the mouse right next to the keyboard.',
  },
  {
    id: 'back',
    title: 'Lower back supported by the chair',
    check: 'Sitting all the way back, does the chair touch and support the curve of your lower back?',
    fix: 'Sit with your hips at the back of the seat. A small cushion or a rolled-up towel behind your lower back helps.',
  },
  {
    id: 'feet',
    title: 'Feet flat on the floor',
    check: 'Are both feet resting flat on the floor or a footrest, with your thighs roughly level?',
    fix: 'Use a footrest, a sturdy box or a thick book under your feet.',
  },
];

export function deskScore(answers: Partial<Record<DeskItem, 'yes' | 'no'>>): { good: number; total: number; todo: DeskCheckItem[] } {
  const todo = DESK_ITEMS.filter((i) => answers[i.id] === 'no');
  return { good: DESK_ITEMS.filter((i) => answers[i.id] === 'yes').length, total: DESK_ITEMS.length, todo };
}

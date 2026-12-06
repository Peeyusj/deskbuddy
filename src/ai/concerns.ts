/**
 * "What bothers you at your desk?" → body areas, using the bundled on-device
 * sentence model. The free text is split into clauses ("my lower back aches by
 * evening", "my eyes get dry after meetings") and each clause is compared with
 * short example phrases per area. Only confident matches count, so vague text
 * ("I code 10 hours a day") gives no areas instead of a wrong guess.
 *
 * The text is never stored. Only the resulting areas are saved, and the person
 * confirms them first.
 */
import type { AreaGroup } from '../core/types';
import { dot, embed } from './matcher';

export const AREA_EXAMPLES: Record<AreaGroup, string[]> = {
  neck: [
    'my neck is stiff',
    'neck pain',
    'tight shoulders',
    'tension in my neck and shoulders',
    'headache at the back of my head',
    'my head pokes forward',
    'stiff neck when I turn my head',
  ],
  back: [
    'lower back pain',
    'my back aches from sitting',
    'upper back is tight',
    'I slouch and hunch over',
    'stiff spine',
    'tight chest from hunching',
    'back hurts in the evening',
  ],
  legs: [
    'my hips are tight',
    'my legs feel stiff',
    'knees ache',
    'my bum hurts from sitting all day',
    'tight calves',
    'restless legs',
    'numb legs from sitting',
    'sciatica',
  ],
  wrists: ['wrist pain from typing', 'my hands ache', 'mouse arm', 'forearm tension', 'stiff fingers', 'carpal tunnel'],
  eyes: ['my eyes are tired', 'dry eyes', 'eye strain from the screen', 'blurry vision', 'headache from staring at the screen', 'my eyes burn'],
};

const GROUPS = Object.keys(AREA_EXAMPLES) as AreaGroup[];
/** Tuned on the bundled MiniLM: clear statements score 0.58–0.85, vague ones under 0.45. */
const MIN_SCORE = 0.5;
const MIN_MARGIN = 0.05;

export function splitClauses(text: string): string[] {
  return text
    .toLowerCase()
    .slice(0, 400)
    .split(/[.,;!?\n]|\band\b|\bbut\b|\balso\b|\bplus\b/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);
}

/** Pick areas from per-clause similarity scores (pure, unit-tested). */
export function chooseAreas(clauseScores: Array<Record<AreaGroup, number>>): AreaGroup[] {
  const found = new Set<AreaGroup>();
  for (const scores of clauseScores) {
    const ranked = GROUPS.map((g) => [g, scores[g]] as const).sort((a, b) => b[1] - a[1]);
    const [top, second] = ranked;
    if (top[1] >= MIN_SCORE && top[1] - second[1] >= MIN_MARGIN) found.add(top[0]);
  }
  return GROUPS.filter((g) => found.has(g));
}

let exampleVectors: Promise<Record<AreaGroup, number[][]>> | null = null;
function getExampleVectors() {
  exampleVectors ??= (async () => {
    const out = {} as Record<AreaGroup, number[][]>;
    for (const g of GROUPS) out[g] = await embed(AREA_EXAMPLES[g]);
    return out;
  })();
  exampleVectors.catch(() => (exampleVectors = null));
  return exampleVectors;
}

export async function detectAreas(text: string): Promise<AreaGroup[]> {
  const clauses = splitClauses(text);
  if (!clauses.length) return [];
  const [examples, vectors] = await Promise.all([getExampleVectors(), embed(clauses)]);
  const scores = vectors.map((v) => {
    const s = {} as Record<AreaGroup, number>;
    for (const g of GROUPS) s[g] = Math.max(...examples[g].map((p) => dot(v, p)));
    return s;
  });
  return chooseAreas(scores);
}

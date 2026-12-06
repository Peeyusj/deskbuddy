import { z } from 'zod';
import { DEFAULT_SETTINGS } from './defaults';
import type { Settings } from './types';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

const DESK_ITEMS = ['screen', 'distance', 'elbows', 'wrists', 'back', 'feet'] as const;
const hm = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/);
const reminder = z.object({ on: z.boolean(), intervalMin: z.number().int().min(5).max(240) });
const range = z.object({ start: hm, end: hm });

export const presetSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().min(1).max(40),
  focusMin: z.number().int().min(1).max(240),
  breakMin: z.number().int().min(1).max(60),
  blocks: z.number().int().min(1).max(12),
  longBreakMin: z.number().int().min(0).max(60),
  longBreakEvery: z.number().int().min(0).max(12),
});

export const settingsSchema = z.object({
  version: z.literal(1),
  enabled: z.boolean(),
  onboarded: z.boolean(),
  dayMode: z.enum(['auto', 'fixed']),
  workHours: range,
  autoDay: z.object({ lengthMin: z.number().int().min(60).max(960), latestEnd: hm.nullable() }),
  workDays: z.array(z.number().int().min(0).max(6)).max(7),
  quietTimes: z.array(range).max(6),
  reminders: z.object({ move: reminder, posture: reminder, eyes: reminder, water: reminder }),
  sound: z.boolean(),
  awayCountsAsBreak: z.boolean(),
  customPresets: z.array(presetSchema).max(10),
  testMode: z.boolean(),
  theme: z.enum(['system', 'light', 'dark']),
  reminderStyle: z.enum(['notification', 'window']),
  voice: z.boolean(),
  focusAreas: z.array(z.enum(['neck', 'back', 'legs', 'wrists', 'eyes'])).max(5),
  liked: z.array(z.string().max(40)).max(40),
  disliked: z.array(z.string().max(40)).max(40),
  deskCheck: z.object({
    // Unknown items (e.g. from a later version) are dropped instead of wiping every answer.
    answers: z.preprocess(
      (v) => (isObj(v) ? Object.fromEntries(Object.entries(v).filter(([k, a]) => (DESK_ITEMS as readonly string[]).includes(k) && (a === 'yes' || a === 'no'))) : {}),
      z.partialRecord(z.enum(DESK_ITEMS), z.enum(['yes', 'no'])),
    ),
    doneAt: z.number().nullable(),
  }),
}) satisfies z.ZodType<Settings>;


/** Deep-merge stored values over defaults so new fields always exist. */
function mergeDefaults(base: Obj, stored: Obj): Obj {
  const out: Obj = { ...base };
  for (const [k, v] of Object.entries(stored)) {
    if (!(k in base)) continue;
    // An empty default object is a map (e.g. desk check answers): keep the stored entries as they are.
    const bk = base[k];
    out[k] = isObj(bk) && isObj(v) && Object.keys(bk).length > 0 ? mergeDefaults(bk, v) : v;
  }
  return out;
}

/** Parse anything into valid Settings, falling back field-by-field to defaults. */
export function normalizeSettings(raw: unknown): Settings {
  if (!isObj(raw)) return structuredClone(DEFAULT_SETTINGS);
  const merged = mergeDefaults(structuredClone(DEFAULT_SETTINGS) as unknown as Obj, raw);
  const parsed = settingsSchema.safeParse(merged);
  if (parsed.success) return parsed.data;
  // Drop only the invalid top-level fields.
  const fixed: Obj = { ...merged };
  for (const issue of parsed.error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string') fixed[key] = (DEFAULT_SETTINGS as unknown as Obj)[key];
  }
  const second = settingsSchema.safeParse(fixed);
  return second.success ? second.data : structuredClone(DEFAULT_SETTINGS);
}

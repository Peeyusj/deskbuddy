import type { AreaGroup, BodyArea, Exercise, ReminderType } from '../core/types';

const STOP = 'Move gently. Stop if anything hurts.';

export const EXERCISES: Exercise[] = [
  // ───────── Move ─────────
  {
    id: 'chin-tuck',
    type: 'move',
    name: 'Chin tucks',
    area: 'Neck',
    focus: ['neck'],
    durationSec: 45,
    steps: [
      'Sit or stand tall with your shoulders relaxed.',
      'Slide your chin straight back, as if making a double chin. Keep your eyes level.',
      'Hold for 5 seconds, then relax.',
      'Repeat 6 times.',
    ],
    note: STOP,
    helps: 'For a stiff neck and a head that drifts forward towards the screen.',
    tags: ['neck', 'stiff neck', 'posture', 'head forward', 'headache', 'upper back'],
  },
  {
    id: 'shoulder-rolls',
    type: 'move',
    name: 'Shoulder rolls',
    area: 'Shoulders',
    focus: ['shoulders'],
    durationSec: 40,
    steps: [
      'Let your arms hang loosely.',
      'Lift your shoulders up towards your ears, roll them back, then down.',
      'Do 8 slow rolls backwards, then 4 forwards.',
    ],
    note: STOP,
    helps: 'For tense, raised shoulders after typing or mouse work.',
    tags: ['shoulders', 'tension', 'stress', 'tight shoulders', 'neck', 'typing'],
  },
  {
    id: 'side-neck-stretch',
    type: 'move',
    name: 'Side neck stretch',
    area: 'Neck',
    focus: ['neck', 'shoulders'],
    durationSec: 60,
    steps: [
      'Sit tall. Hold the edge of your seat with your right hand.',
      'Tilt your left ear towards your left shoulder until you feel a gentle stretch.',
      'Breathe slowly for 20 seconds.',
      'Switch sides.',
    ],
    note: STOP,
    helps: 'For tightness along the side of the neck and the top of the shoulders.',
    tags: ['neck', 'shoulders', 'tension', 'stiff neck', 'headache', 'stress'],
  },
  {
    id: 'chest-opener',
    type: 'move',
    name: 'Chest opener',
    area: 'Chest and shoulders',
    focus: ['chest', 'shoulders'],
    durationSec: 45,
    steps: [
      'Stand up. Clasp your hands behind your back (or hold a towel).',
      'Gently draw your shoulder blades together and lift your chest.',
      'Hold for 20 seconds while breathing slowly.',
      'Relax, then repeat once.',
    ],
    note: STOP,
    helps: 'For rounded shoulders and a hunched posture from leaning into the desk.',
    tags: ['chest', 'posture', 'hunched', 'rounded shoulders', 'upper back', 'slouching'],
  },
  {
    id: 'seated-back-extension',
    type: 'move',
    name: 'Seated back extension',
    area: 'Upper back',
    focus: ['upperBack'],
    durationSec: 45,
    steps: [
      'Sit near the front of your chair, feet flat.',
      'Place your hands lightly behind your head, elbows wide.',
      'Gently lean back over the top of the chair, looking slightly up.',
      'Hold 3 seconds and return. Repeat 6 times.',
    ],
    note: STOP,
    helps: 'For a stiff or achy upper back after sitting hunched for a long time.',
    tags: ['upper back', 'back', 'stiff', 'hunched', 'posture', 'mid back'],
  },
  {
    id: 'seated-twist',
    type: 'move',
    name: 'Seated twist',
    area: 'Back',
    focus: ['upperBack', 'lowerBack'],
    durationSec: 60,
    steps: [
      'Sit tall with both feet flat on the floor.',
      'Turn your chest to the right and hold the back of the chair lightly.',
      'Hold for 15 seconds, breathing slowly. Grow taller as you breathe in.',
      'Switch sides. Do each side twice.',
    ],
    note: STOP,
    helps: 'For a stiff back and lower back tightness from sitting still.',
    tags: ['back', 'lower back', 'spine', 'stiff', 'twist', 'mobility'],
  },
  {
    id: 'hip-flexor-stretch',
    type: 'move',
    name: 'Standing hip stretch',
    area: 'Hips',
    focus: ['hips'],
    durationSec: 60,
    steps: [
      'Stand and take a step back with your right foot, as if in a small lunge.',
      'Tuck your hips under slightly and bend your front knee a little.',
      'You should feel a stretch at the front of the right hip. Hold 20 seconds.',
      'Switch legs. Hold a chair or desk for balance if you need to.',
    ],
    note: STOP,
    helps: 'For tight hips and a sore lower back from long hours of sitting.',
    tags: ['hips', 'lower back', 'tight hips', 'sitting', 'legs', 'back pain'],
  },
  {
    id: 'calf-raises',
    type: 'move',
    name: 'Calf raises',
    area: 'Legs',
    focus: ['legs'],
    durationSec: 45,
    steps: [
      'Stand behind your chair and hold it lightly.',
      'Rise up onto your toes, then lower slowly.',
      'Do 15 slow raises.',
    ],
    note: STOP,
    helps: 'For heavy, restless or stiff legs and to get the blood moving after sitting.',
    tags: ['legs', 'calves', 'circulation', 'restless legs', 'tired', 'energy', 'swollen ankles'],
  },
  {
    id: 'wrist-forearm-stretch',
    type: 'move',
    name: 'Wrist and forearm stretch',
    area: 'Wrists',
    focus: ['wrists'],
    durationSec: 60,
    steps: [
      'Hold your right arm out, palm up.',
      'With your left hand, gently pull the fingers back towards you. Hold 15 seconds.',
      'Turn the palm down and gently press the back of the hand towards you. Hold 15 seconds.',
      'Switch arms.',
    ],
    note: STOP,
    helps: 'For tired or achy wrists and forearms from typing and using a mouse.',
    tags: ['wrists', 'forearms', 'hands', 'typing', 'mouse', 'rsi', 'fingers'],
  },
  {
    id: 'hand-reset',
    type: 'move',
    name: 'Hand reset',
    area: 'Hands',
    focus: ['hands'],
    durationSec: 30,
    steps: [
      'Make a soft fist, then spread your fingers as wide as you can.',
      'Repeat 10 times.',
      'Finish by shaking your hands out loosely for a few seconds.',
    ],
    note: STOP,
    helps: 'For stiff fingers and hands after a lot of typing.',
    tags: ['hands', 'fingers', 'typing', 'stiff hands', 'wrists'],
  },
  {
    id: 'sit-to-stand',
    type: 'move',
    name: 'Sit to stand',
    area: 'Legs',
    focus: ['legs', 'hips'],
    durationSec: 45,
    steps: [
      'Sit near the front of your chair, feet hip-width apart.',
      'Stand up without using your hands, then sit back down slowly.',
      'Repeat 10 times at a comfortable pace.',
    ],
    note: STOP,
    helps: 'For low energy and sleepiness; wakes up the legs and gets you moving.',
    tags: ['legs', 'energy', 'sleepy', 'tired', 'sluggish', 'circulation', 'strength'],
  },
  {
    id: 'side-stretch',
    type: 'move',
    name: 'Standing side stretch',
    area: 'Sides and back',
    focus: ['lowerBack', 'upperBack'],
    durationSec: 45,
    steps: [
      'Stand tall and reach your right arm overhead.',
      'Lean gently to the left until you feel a stretch along your right side.',
      'Hold 15 seconds, then switch.',
      'Do each side twice.',
    ],
    note: STOP,
    helps: 'For a cramped feeling in the sides and back from sitting still.',
    tags: ['back', 'sides', 'stiff', 'lower back', 'stretch', 'cramped'],
  },
  {
    id: 'hamstring-stretch',
    type: 'move',
    name: 'Standing hamstring stretch',
    area: 'Legs',
    focus: ['legs'],
    durationSec: 60,
    steps: [
      'Stand and place your right heel on the floor slightly in front of you, toes up.',
      'Keep your back straight and hinge forward a little from the hips.',
      'Feel the stretch at the back of the thigh. Hold 20 seconds.',
      'Switch legs.',
    ],
    note: STOP,
    helps: 'For tight legs and a stiff lower back after long sitting.',
    tags: ['legs', 'hamstrings', 'lower back', 'tight legs', 'stiff'],
  },
  {
    id: 'shoulder-blade-squeeze',
    type: 'move',
    name: 'Shoulder blade squeeze',
    area: 'Upper back',
    focus: ['upperBack', 'shoulders'],
    durationSec: 45,
    steps: [
      'Sit or stand tall, arms relaxed by your sides.',
      'Squeeze your shoulder blades together and slightly down.',
      'Hold 5 seconds, then relax.',
      'Repeat 8 times.',
    ],
    note: STOP,
    helps: 'For slouching and an achy area between the shoulder blades.',
    tags: ['upper back', 'posture', 'slouching', 'shoulders', 'between shoulder blades'],
  },
  {
    id: 'figure-four',
    type: 'move',
    name: 'Seated figure-four stretch',
    area: 'Hips',
    focus: ['hips'],
    durationSec: 60,
    steps: [
      'Sit tall. Cross your right ankle over your left knee.',
      'Keep your back straight and lean forward slightly until you feel a stretch in the right hip.',
      'Hold 20 seconds, then switch.',
    ],
    note: STOP,
    helps: 'For tight hips and buttocks and some lower back discomfort.',
    tags: ['hips', 'glutes', 'lower back', 'sitting', 'tight hips'],
  },
  {
    id: 'short-walk',
    type: 'move',
    name: 'Short walk',
    area: 'Whole body',
    focus: ['whole'],
    durationSec: 60,
    steps: [
      'Stand up and walk for a minute: to a window, down the hall, or around the room.',
      'Let your arms swing and your shoulders drop.',
      'If you can, refill your water on the way.',
    ],
    helps: 'For feeling sluggish, foggy or restless; a full reset from sitting.',
    tags: ['walk', 'energy', 'tired', 'foggy', 'restless', 'circulation', 'whole body', 'sleepy'],
  },

  // ───────── Posture ─────────
  {
    id: 'posture-reset',
    type: 'posture',
    name: 'Posture reset',
    area: 'Back & neck',
    focus: ['lowerBack', 'upperBack', 'neck'],
    durationSec: 20,
    steps: [
      'Slide your hips all the way to the back of the chair.',
      'Put both feet flat on the floor.',
      'Grow tall, as if a string lifts the top of your head.',
      'Let your shoulders drop down and back, relaxed.',
      'Bring your chin level, eyes towards the top of the screen.',
    ],
    note: 'There is no single perfect posture. Reset, then feel free to move: changing position often matters most.',
    helps: 'For slouching, a rounded back, and a head that creeps towards the screen.',
    tags: ['posture', 'slouching', 'hunched', 'rounded shoulders', 'head forward', 'sitting', 'back', 'neck'],
  },
  {
    id: 'stand-reset',
    type: 'posture',
    name: 'Stand and reset',
    area: 'Whole body',
    focus: ['lowerBack', 'whole'],
    durationSec: 20,
    steps: [
      'Stand up and stretch tall for a breath or two.',
      'Roll your shoulders back once.',
      'Sit back down with your hips at the back of the chair and your feet flat.',
    ],
    note: 'There is no single perfect posture. Reset, then feel free to move: changing position often matters most.',
    helps: 'For stiffness from sitting in one position for a long time.',
    tags: ['posture', 'stiff', 'sitting too long', 'lower back', 'restless', 'slouching'],
  },

  // ───────── Eyes ─────────
  {
    id: '20-20-20',
    type: 'eyes',
    name: 'Look far away',
    area: 'Eyes',
    focus: ['eyes'],
    durationSec: 20,
    steps: [
      'Find something at least 6 metres (20 feet) away, such as out of a window or across the room.',
      'Look at it for 20 seconds. Let your eyes relax.',
    ],
    helps: 'For tired, strained eyes from focusing on a screen up close.',
    tags: ['eyes', 'eye strain', 'tired eyes', 'screen', 'focus'],
  },
  {
    id: 'palming',
    type: 'eyes',
    name: 'Palming',
    area: 'Eyes',
    focus: ['eyes'],
    durationSec: 30,
    steps: [
      'Rub your palms together until they feel warm.',
      'Close your eyes and cup your palms over them without pressing.',
      'Breathe slowly in the dark for 30 seconds.',
    ],
    helps: 'For eyes that feel tired, hot or overworked, and a short mental rest.',
    tags: ['eyes', 'tired eyes', 'burning eyes', 'stress', 'rest', 'headache'],
  },
  {
    id: 'near-far',
    type: 'eyes',
    name: 'Near and far focus',
    area: 'Eyes',
    focus: ['eyes'],
    durationSec: 45,
    steps: [
      'Hold your thumb about 25 cm in front of your face and focus on it for 5 seconds.',
      'Now focus on something far away for 5 seconds.',
      'Switch back and forth 5 times.',
    ],
    helps: 'For eyes that feel stuck at screen distance or slow to refocus.',
    tags: ['eyes', 'focus', 'blurry', 'eye strain', 'screen'],
  },
  {
    id: 'slow-blinks',
    type: 'eyes',
    name: 'Slow full blinks',
    area: 'Eyes',
    focus: ['eyes'],
    durationSec: 20,
    steps: [
      'Close your eyes fully and gently, pause for a second, then open.',
      'Repeat 10 slow blinks.',
    ],
    note: 'People tend to blink less while looking at screens.',
    helps: 'For dry, gritty or itchy eyes after staring at a screen.',
    tags: ['eyes', 'dry eyes', 'gritty', 'itchy', 'blink', 'burning eyes'],
  },
  {
    id: 'window-gaze',
    type: 'eyes',
    name: 'Window break',
    area: 'Eyes',
    focus: ['eyes'],
    durationSec: 30,
    steps: [
      'Look out of a window or at the farthest point in the room.',
      'Slowly scan from left to right, noticing details.',
      'Let your face and jaw relax.',
    ],
    helps: 'For tired eyes and a tense face or jaw after concentrating hard.',
    tags: ['eyes', 'tired eyes', 'tension', 'jaw', 'stress'],
  },

  // ───────── Water ─────────
  {
    id: 'water-glass',
    type: 'water',
    name: 'Glass of water',
    area: 'Hydration',
    focus: [],
    durationSec: 0,
    steps: ['Have a glass of water.', 'If your bottle is empty, refill it now so it is ready next time.'],
    helps: 'For thirst, a dry mouth, or a slight headache.',
    tags: ['water', 'thirsty', 'dry mouth', 'headache', 'hydration'],
  },
];

export function exercisesOf(type: ReminderType): Exercise[] {
  return EXERCISES.filter((e) => e.type === type);
}

export function exerciseById(id: string): Exercise | undefined {
  return EXERCISES.find((e) => e.id === id);
}

/** Random exercise of a type, avoiding recently shown ones when possible. */
export function pickExercise(type: ReminderType, avoid: string[] = [], rand = Math.random): Exercise {
  const all = exercisesOf(type);
  const fresh = all.filter((e) => !avoid.includes(e.id));
  const pool = fresh.length ? fresh : all;
  return pool[Math.floor(rand() * pool.length)];
}

/** Text used to embed an exercise for the on-device matcher. */
export function exerciseText(e: Exercise): string {
  return `${e.name}. ${e.area}. ${e.helps} Good for: ${e.tags.join(', ')}.`;
}

export const AREA_GROUPS: Record<AreaGroup, { label: string; areas: BodyArea[] }> = {
  neck: { label: 'Neck & shoulders', areas: ['neck', 'shoulders'] },
  back: { label: 'Back', areas: ['upperBack', 'lowerBack', 'chest'] },
  legs: { label: 'Hips & legs', areas: ['hips', 'legs', 'whole'] },
  wrists: { label: 'Wrists & hands', areas: ['wrists', 'hands'] },
  eyes: { label: 'Eyes', areas: ['eyes'] },
};

/** Exercise for a "stretch my …" choice, avoiding recent ones. */
export function pickForArea(group: AreaGroup, avoid: string[] = [], rand = Math.random): Exercise {
  const areas = AREA_GROUPS[group].areas;
  const all = EXERCISES.filter((e) => e.focus.some((a) => areas.includes(a)));
  const fresh = all.filter((e) => !avoid.includes(e.id));
  const pool = fresh.length ? fresh : all;
  return pool[Math.floor(rand() * pool.length)];
}

export interface Preferences {
  focusAreas: AreaGroup[];
  liked: string[];
  disliked: string[];
}

/**
 * Weight of an exercise for this person: "not for me" is never shown, exercises
 * for the areas they care about come up about three times as often, and ones
 * they liked twice as often. Recent ones are avoided so it stays varied.
 */
export function exerciseWeight(e: Exercise, prefs: Preferences): number {
  if (prefs.disliked.includes(e.id)) return 0;
  let w = 1;
  const focus = prefs.focusAreas.flatMap((g) => AREA_GROUPS[g].areas);
  if (focus.length && e.focus.some((a) => focus.includes(a))) w *= 3;
  if (prefs.liked.includes(e.id)) w *= 2;
  return w;
}

function weightedPick(pool: Exercise[], prefs: Preferences, rand: () => number): Exercise | undefined {
  const weights = pool.map((e) => exerciseWeight(e, prefs));
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return undefined;
  let r = rand() * total;
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r < 0 && weights[i] > 0) return pool[i];
  }
  return pool.find((_, i) => weights[i] > 0);
}

/** Personalised pick for a reminder type (or an area), avoiding recent exercises. */
export function pickPersonal(
  type: ReminderType,
  prefs: Preferences,
  avoid: string[] = [],
  rand = Math.random,
  group?: AreaGroup,
): Exercise {
  const areas = group ? AREA_GROUPS[group].areas : null;
  const all = (areas ? EXERCISES.filter((e) => e.focus.some((a) => areas.includes(a))) : exercisesOf(type)).filter((e) => !prefs.disliked.includes(e.id));
  const base = all.length ? all : areas ? EXERCISES.filter((e) => e.focus.some((a) => areas.includes(a))) : exercisesOf(type);
  const fresh = base.filter((e) => !avoid.includes(e.id));
  return weightedPick(fresh.length ? fresh : base, prefs, rand) ?? base[Math.floor(rand() * base.length)];
}

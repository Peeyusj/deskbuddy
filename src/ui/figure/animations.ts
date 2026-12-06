/**
 * Choreography for every exercise: a view, an optional prop, and a looping list
 * of keyframes with short spoken/written cues. Angles follow rig.ts.
 */
import { SIT, type Frame, type Pose, type Prop, type View } from './rig';

export interface BodyAnim {
  kind: 'body';
  view: View;
  prop: Prop;
  base?: Partial<Pose>;
  frames: Frame<Pose>[];
}

export interface FacePose {
  /** Pupils −1 (left) … 1 (right). */
  lookX: number;
  lookY: number;
  /** Eyelids 0 open … 1 closed. */
  lid: number;
  /** Palms covering the eyes 0 … 1. */
  palms: number;
  /** Thumb held up near the face 0 … 1. */
  thumb: number;
  /** Pupils converge for near focus 0 … 1. */
  near: number;
}

export interface FaceAnim {
  kind: 'face';
  scene: 'window' | 'none' | 'thumb';
  frames: Frame<FacePose>[];
}

export interface WaterAnim {
  kind: 'water';
}

export type ExerciseAnim = BodyAnim | FaceAnim | WaterAnim;

export const FACE_BASE: FacePose = { lookX: 0, lookY: 0, lid: 0, palms: 0, thumb: 0, near: 0 };

const sit = (p: Partial<Pose> = {}): Partial<Pose> => ({ ...SIT, ...p });

/** At the desk: hips perched forward, leaning in, head poking towards the screen, one foot tucked. */
const SLOUCH: Partial<Pose> = sit({ x: 92, lean: 13, headShift: 3, headTilt: -8, shrug: 0.5, sBack: 3, lArm: -4, lFore: 102, rArm: -2, rFore: 104, rShin: -132 });
/** At the desk: hips back, stacked upright, feet flat, forearms level to the keyboard. */
export const UPRIGHT: Partial<Pose> = sit({ x: 80, lean: -2, headShift: -1, headTilt: 0, shrug: 0, sBack: -1, lArm: 20, lFore: 70, rArm: 24, rFore: 66, lShin: -90, rShin: -90 });

export const ANIMATIONS: Record<string, ExerciseAnim> = {
  // ───────── neck & shoulders ─────────
  'chin-tuck': {
    kind: 'body',
    view: 'sideUpper',
    prop: 'desk',
    frames: [
      { pose: { headShift: 3 }, move: 700, hold: 700, cue: 'Sit tall, eyes level' },
      { pose: { headShift: -6 }, move: 900, hold: 2600, cue: 'Slide your chin straight back · hold' },
      { pose: { headShift: 0 }, move: 800, hold: 500, cue: 'Relax' },
    ],
  },
  'shoulder-rolls': {
    kind: 'body',
    view: 'sideUpper',
    prop: 'desk',
    base: { lArm: 2, lFore: 4, rArm: 4, rFore: 4 },
    frames: [
      { pose: { shrug: 1.2, sBack: 1 }, move: 550, cue: 'Shoulders up' },
      { pose: { shrug: 1, sBack: -4 }, move: 450, cue: 'Roll them back' },
      { pose: { shrug: -0.3, sBack: -3 }, move: 500, cue: 'And down' },
      { pose: { shrug: 0, sBack: 0 }, move: 450 },
    ],
  },
  'side-neck-stretch': {
    kind: 'body',
    view: 'frontUpper',
    prop: 'desk',
    frames: [
      { pose: { headTilt: 0 }, move: 600, hold: 600, cue: 'Sit tall, shoulders down' },
      { pose: { headTilt: -30, shrug: -0.3 }, move: 1200, hold: 3500, cue: 'Left ear toward left shoulder · breathe' },
      { pose: { headTilt: 0 }, move: 1000, hold: 300, cue: 'Back to the middle' },
      { pose: { headTilt: 30, shrug: -0.3 }, move: 1200, hold: 3500, cue: 'Right ear toward right shoulder · breathe' },
      { pose: { headTilt: 0 }, move: 1000, hold: 300, cue: 'Back to the middle' },
    ],
  },
  'chest-opener': {
    kind: 'body',
    view: 'side',
    prop: 'none',
    frames: [
      { pose: {}, move: 700, hold: 400, cue: 'Stand tall' },
      { pose: { lArm: -22, rArm: -26, lFore: 0, rFore: 0 }, move: 800, hold: 500, cue: 'Clasp your hands behind your back' },
      { pose: { lArm: -44, rArm: -48, lFore: 0, rFore: 0, lean: -7, sBack: -4, headTilt: -6 }, move: 1100, hold: 3500, cue: 'Lift your chest, draw the shoulders back · hold' },
      { pose: { lArm: -22, rArm: -26, lFore: 0, rFore: 0 }, move: 900, hold: 300, cue: 'Relax' },
    ],
  },
  'shoulder-blade-squeeze': {
    kind: 'body',
    view: 'sideUpper',
    prop: 'desk',
    base: { lArm: 8, lFore: 85, rArm: 10, rFore: 85 },
    frames: [
      { pose: {}, move: 600, hold: 500, cue: 'Elbows bent, sit tall' },
      { pose: { lArm: -28, rArm: -26, sBack: -5, lean: -3 }, move: 800, hold: 2200, cue: 'Squeeze your shoulder blades together · hold' },
      { pose: {}, move: 800, hold: 400, cue: 'Release' },
    ],
  },

  // ───────── back ─────────
  'seated-back-extension': {
    kind: 'body',
    view: 'side',
    prop: 'chair',
    base: sit({ lArm: 205, lFore: 145, rArm: 200, rFore: 150 }),
    frames: [
      { pose: {}, move: 700, hold: 700, cue: 'Hands behind your head, elbows wide' },
      { pose: { lean: -16, headTilt: -10 }, move: 1300, hold: 2200, cue: 'Lean back over the chair, look up' },
      { pose: { lean: 0, headTilt: 0 }, move: 1000, hold: 300, cue: 'Come back up' },
    ],
  },
  'seated-twist': {
    kind: 'body',
    view: 'frontUpper',
    prop: 'desk',
    frames: [
      { pose: {}, move: 600, hold: 500, cue: 'Sit tall, feet flat' },
      { pose: { span: 0.5, headTurn: 0.85, lArm: 22, lFore: 55, rArm: 40, rFore: 20 }, move: 1300, hold: 3200, cue: 'Turn your chest to the right · breathe' },
      { pose: {}, move: 1100, hold: 300, cue: 'Back to the middle' },
      { pose: { span: 0.5, headTurn: -0.85, lArm: -40, lFore: -20, rArm: -22, rFore: -55 }, move: 1300, hold: 3200, cue: 'Now turn to the left · breathe' },
      { pose: {}, move: 1100, hold: 300, cue: 'Back to the middle' },
    ],
  },
  'side-stretch': {
    kind: 'body',
    view: 'front',
    prop: 'none',
    frames: [
      { pose: {}, move: 600, hold: 300, cue: 'Stand tall' },
      { pose: { rArm: 172, rFore: -8 }, move: 900, hold: 200, cue: 'Reach your right arm up' },
      { pose: { rArm: 168, rFore: -16, lean: -17, lArm: -14, lFore: 10 }, move: 1200, hold: 3000, cue: 'Lean gently to the left · hold' },
      { pose: {}, move: 1100, hold: 300, cue: 'Back to the middle' },
      { pose: { lArm: -172, lFore: 8 }, move: 900, hold: 200, cue: 'Reach your left arm up' },
      { pose: { lArm: -168, lFore: 16, lean: 17, rArm: 14, rFore: -10 }, move: 1200, hold: 3000, cue: 'Lean gently to the right · hold' },
      { pose: {}, move: 1100, hold: 300, cue: 'Back to the middle' },
    ],
  },

  // ───────── hips & legs ─────────
  'hip-flexor-stretch': {
    kind: 'body',
    view: 'side',
    prop: 'none',
    frames: [
      { pose: {}, move: 700, hold: 400, cue: 'Stand tall' },
      {
        pose: { x: 94, y: 116, rThigh: 34, rShin: -38, rFoot: 94, lThigh: -30, lShin: 8, lFoot: 64, lArm: 6, rArm: 2 },
        move: 1300,
        hold: 400,
        cue: 'Step one foot back',
      },
      {
        pose: { x: 94, y: 118, rThigh: 36, rShin: -44, rFoot: 98, lThigh: -32, lShin: 8, lFoot: 64, lean: -4, lArm: 6, rArm: 2 },
        move: 900,
        hold: 3200,
        cue: 'Tuck your hips under · feel the front of the hip',
      },
      { pose: {}, move: 1200, hold: 400, cue: 'Step back together, then switch legs' },
    ],
  },
  'calf-raises': {
    kind: 'body',
    view: 'side',
    prop: 'none',
    frames: [
      { pose: {}, move: 500, hold: 250, cue: 'Lower slowly' },
      { pose: { y: 99, lFoot: 38, rFoot: 38 }, move: 600, hold: 350, cue: 'Up onto your toes' },
    ],
  },
  'sit-to-stand': {
    kind: 'body',
    view: 'side',
    prop: 'chair',
    base: sit({ lArm: 30, lFore: 40, rArm: 34, rFore: 40 }),
    frames: [
      { pose: {}, move: 1300, hold: 500, cue: 'Sit near the front of the chair' },
      { pose: { x: 102, y: 140, lean: 32, lThigh: 70, rThigh: 70, lShin: -70, rShin: -70, lArm: 60, rArm: 64, lFore: 20, rFore: 20 }, move: 700, cue: 'Lean forward' },
      { pose: { x: 125, y: 108, lean: 0, lThigh: 0, rThigh: 0, lShin: 0, rShin: 0, lArm: 6, rArm: 4, lFore: 6, rFore: 6 }, move: 900, hold: 500, cue: 'Stand up, no hands' },
      { pose: { x: 102, y: 138, lean: 30, lThigh: 68, rThigh: 68, lShin: -68, rShin: -68, lArm: 60, rArm: 64, lFore: 20, rFore: 20 }, move: 1000, cue: 'Sit down slowly' },
    ],
  },
  'hamstring-stretch': {
    kind: 'body',
    view: 'side',
    prop: 'none',
    frames: [
      { pose: {}, move: 700, hold: 400, cue: 'Stand tall' },
      { pose: { x: 92, y: 111, rThigh: 22, rShin: 0, rFoot: 118, lThigh: -5, lShin: 28 }, move: 1000, hold: 400, cue: 'Heel forward, toes up' },
      {
        pose: { x: 90, y: 112, rThigh: 22, rShin: 0, rFoot: 118, lThigh: -5, lShin: 30, lean: 32, lArm: 52, rArm: 50, lFore: 0, rFore: 0, headTilt: -10 },
        move: 1200,
        hold: 3200,
        cue: 'Back straight, hinge forward · feel the back of the thigh',
      },
      { pose: {}, move: 1100, hold: 300, cue: 'Stand up, then switch legs' },
    ],
  },
  'figure-four': {
    kind: 'body',
    view: 'side',
    prop: 'chair',
    base: sit({ rThigh: 102, rShin: -150, rFoot: 90, rArm: 30, rFore: 30 }),
    frames: [
      { pose: {}, move: 800, hold: 900, cue: 'Cross your ankle over the other knee' },
      { pose: { lean: 20, rArm: 45, lArm: 40, headTilt: -6 }, move: 1300, hold: 3300, cue: 'Back straight, lean forward gently · hold' },
      { pose: {}, move: 1000, hold: 300, cue: 'Sit up, then switch sides' },
    ],
  },
  'short-walk': {
    kind: 'body',
    view: 'side',
    prop: 'none',
    frames: [
      { pose: { y: 109, rThigh: 24, rShin: -6, lThigh: -20, lShin: 24, lFoot: 70, rArm: -22, rFore: 20, lArm: 24, lFore: 26 }, move: 520, cue: 'Walk for a minute · let your arms swing' },
      { pose: { y: 106, rThigh: 0, rShin: 8, lThigh: 2, lShin: 30, rArm: 0, lArm: 0, lFore: 15, rFore: 15 }, move: 260 },
      { pose: { y: 109, lThigh: 24, lShin: -6, rThigh: -20, rShin: 24, rFoot: 70, lArm: -22, lFore: 20, rArm: 24, rFore: 26 }, move: 520 },
      { pose: { y: 106, lThigh: 0, lShin: 8, rThigh: 2, rShin: 30, rArm: 0, lArm: 0, lFore: 15, rFore: 15 }, move: 260 },
    ],
  },

  // ───────── posture ─────────
  'posture-reset': {
    kind: 'body',
    view: 'side',
    prop: 'workstation',
    base: SLOUCH,
    frames: [
      { pose: {}, move: 900, hold: 1600, cue: 'Notice how you are sitting right now' },
      { pose: { x: 82, lean: 10 }, move: 1200, hold: 1700, cue: 'Slide your hips to the back of the chair' },
      { pose: { x: 82, lean: 10, lShin: -90, rShin: -90 }, move: 900, hold: 1700, cue: 'Both feet flat on the floor' },
      { pose: { ...UPRIGHT, shrug: 0.4, sBack: 1 }, move: 1400, hold: 1800, cue: 'Grow tall through the top of your head' },
      { pose: { ...UPRIGHT, shrug: -0.2, sBack: -2 }, move: 900, hold: 1800, cue: 'Shoulders down and back, relaxed' },
      { pose: UPRIGHT, move: 900, hold: 3000, cue: 'Chin level, eyes to the top of the screen' },
      { pose: SLOUCH, move: 1600, hold: 600, cue: 'Notice how you are sitting right now' },
    ],
  },
  'stand-reset': {
    kind: 'body',
    view: 'side',
    prop: 'chair',
    base: sit({ lArm: 30, lFore: 40, rArm: 34, rFore: 40 }),
    frames: [
      { pose: {}, move: 900, hold: 500, cue: 'Feet flat, ready' },
      { pose: { x: 102, y: 140, lean: 32, lThigh: 70, rThigh: 70, lShin: -70, rShin: -70, lArm: 60, rArm: 64, lFore: 20, rFore: 20 }, move: 800, cue: 'Stand up' },
      { pose: { x: 125, y: 104, lean: 0, lThigh: 0, rThigh: 0, lShin: 0, rShin: 0, lArm: 178, rArm: 172, lFore: 0, rFore: 0, lFoot: 60, rFoot: 60 }, move: 1200, hold: 2000, cue: 'Stretch tall, reach up · breathe' },
      { pose: { x: 125, y: 108, lean: 0, lThigh: 0, rThigh: 0, lShin: 0, rShin: 0, lArm: 4, rArm: 2, lFore: 6, rFore: 6, shrug: 1, sBack: -3 }, move: 1000, hold: 600, cue: 'Roll your shoulders back' },
      { pose: { x: 102, y: 138, lean: 30, lThigh: 68, rThigh: 68, lShin: -68, rShin: -68, lArm: 60, rArm: 64, lFore: 20, rFore: 20 }, move: 1100, cue: 'Sit back down slowly' },
      { pose: { x: 80, lean: -2, sBack: -2 }, move: 900, hold: 2000, cue: 'Hips to the back of the chair, sit tall' },
    ],
  },

  // ───────── wrists & hands ─────────
  'wrist-forearm-stretch': {
    kind: 'body',
    view: 'sideUpper',
    prop: 'desk',
    frames: [
      { pose: {}, move: 600, hold: 300, cue: 'Ready' },
      { pose: { rArm: 88, rFore: 0, rWrist: 0, lArm: 70, lFore: 22 }, move: 900, hold: 400, cue: 'Hold one arm straight out in front' },
      { pose: { rArm: 88, rFore: 0, rWrist: -72, lArm: 74, lFore: 26 }, move: 900, hold: 2600, cue: 'Palm up: gently pull the fingers back · hold' },
      { pose: { rArm: 88, rFore: 0, rWrist: 0, lArm: 70, lFore: 22 }, move: 700, hold: 200, cue: 'Turn the palm down' },
      { pose: { rArm: 88, rFore: 0, rWrist: -72, lArm: 74, lFore: 26 }, move: 900, hold: 2600, cue: 'Press the back of the hand toward you · hold' },
      { pose: {}, move: 800, hold: 400, cue: 'Relax, then switch arms' },
    ],
  },
  'hand-reset': {
    kind: 'body',
    view: 'frontUpper',
    prop: 'desk',
    base: { lArm: -26, lFore: -150, rArm: 26, rFore: 150 },
    frames: [
      { pose: { hands: 0 }, move: 450, hold: 350, cue: 'Soft fist' },
      { pose: { hands: 1 }, move: 450, hold: 450, cue: 'Spread your fingers wide' },
    ],
  },

  // ───────── eyes ─────────
  '20-20-20': {
    kind: 'face',
    scene: 'window',
    frames: [
      { pose: { lookX: 0 }, move: 600, hold: 500, cue: 'Find something far away' },
      { pose: { lookX: 1, lookY: -0.4 }, move: 900, hold: 5000, cue: 'Look at it and let your eyes relax' },
      { pose: { lookX: 1, lookY: -0.4, lid: 1 }, move: 150, hold: 80 },
      { pose: { lookX: 1, lookY: -0.4, lid: 0 }, move: 150, hold: 3000 },
    ],
  },
  palming: {
    kind: 'face',
    scene: 'none',
    frames: [
      { pose: { palms: 0, lid: 0 }, move: 700, hold: 600, cue: 'Rub your palms together until warm' },
      { pose: { palms: 1, lid: 1 }, move: 1100, hold: 5000, cue: 'Cup them over your closed eyes · breathe slowly' },
      { pose: { palms: 0, lid: 0.2 }, move: 1000, hold: 500, cue: 'Open slowly' },
    ],
  },
  'near-far': {
    kind: 'face',
    scene: 'thumb',
    frames: [
      { pose: { thumb: 1, near: 1, lookX: 0, lookY: 0.5 }, move: 800, hold: 2400, cue: 'Focus on your thumb' },
      { pose: { thumb: 1, near: 0, lookX: 0.9, lookY: -0.6 }, move: 700, hold: 2400, cue: 'Now focus far away' },
    ],
  },
  'slow-blinks': {
    kind: 'face',
    scene: 'none',
    frames: [
      { pose: { lid: 0 }, move: 600, hold: 700, cue: 'Open' },
      { pose: { lid: 1 }, move: 700, hold: 700, cue: 'Close fully and gently' },
    ],
  },
  'window-gaze': {
    kind: 'face',
    scene: 'window',
    frames: [
      { pose: { lookX: 0.4, lookY: -0.3 }, move: 1200, hold: 400, cue: 'Look out of a window' },
      { pose: { lookX: 1, lookY: -0.3 }, move: 2200, hold: 400, cue: 'Slowly scan from left to right' },
      { pose: { lookX: 0.4, lookY: -0.5 }, move: 2200, hold: 400, cue: 'Let your face and jaw relax' },
    ],
  },

  // ───────── water ─────────
  'water-glass': { kind: 'water' },
};

export const DEFAULT_ANIM: BodyAnim = {
  kind: 'body',
  view: 'side',
  prop: 'none',
  frames: [{ pose: {}, move: 600, hold: 1000 }],
};

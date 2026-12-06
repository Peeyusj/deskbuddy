/**
 * A tiny 2D skeleton for demonstrating exercises.
 *
 * Angles are in degrees. A direction angle θ points along (sin θ, cos θ) in SVG
 * space: 0 = straight down, 90 = screen-right, 180 = straight up, -90 = left.
 * The torso and arms are relative to the torso lean, legs are absolute.
 * In side views the figure faces right; "r" limbs are the near side.
 */

export interface Pose {
  /** Pelvis position in scene units (scene is 200 × 200). */
  x: number;
  y: number;
  /** Torso lean; positive moves the top of the torso to screen-right. */
  lean: number;
  /** Head tilt relative to the torso; positive tilts the top of the head right. */
  headTilt: number;
  /** Head slide perpendicular to the torso (chin tuck = negative in side view). */
  headShift: number;
  /** Face turn −1 … 1 (front views only). */
  headTurn: number;
  /** Shoulders raised 0 … 1. */
  shrug: number;
  /** Shoulders pulled back (px, side view). */
  sBack: number;
  /** Shoulder width factor (front views); < 1 reads as a twist. */
  span: number;
  lArm: number;
  lFore: number;
  lWrist: number;
  rArm: number;
  rFore: number;
  rWrist: number;
  /** Hand open 0 (fist) … 1 (fingers spread); used by hand exercises. */
  hands: number;
  lThigh: number;
  lShin: number;
  lFoot: number;
  rThigh: number;
  rShin: number;
  rFoot: number;
}

export type View = 'front' | 'side' | 'frontUpper' | 'sideUpper';
export type Prop = 'none' | 'chair' | 'desk' | 'workstation';

export const DIM = {
  torso: 58,
  neck: 7,
  headR: 14,
  shoulder: 17,
  hip: 9,
  upperArm: 27,
  forearm: 25,
  hand: 8,
  thigh: 40,
  shin: 40,
  foot: 12,
  floorY: 188,
};

const STAND_BASE: Pose = {
  x: 100,
  y: 108,
  lean: 0,
  headTilt: 0,
  headShift: 0,
  headTurn: 0,
  shrug: 0,
  sBack: 0,
  span: 1,
  lArm: -7,
  lFore: 4,
  lWrist: 0,
  rArm: 7,
  rFore: -4,
  rWrist: 0,
  hands: 0,
  lThigh: -4,
  lShin: 0,
  lFoot: -80,
  rThigh: 4,
  rShin: 0,
  rFoot: 80,
};

export const BASE: Record<View, Pose> = {
  front: STAND_BASE,
  side: { ...STAND_BASE, lArm: 4, lFore: 6, rArm: -2, rFore: 8, lThigh: -2, rThigh: 2, lFoot: 90, rFoot: 90 },
  frontUpper: { ...STAND_BASE, y: 160, lArm: -14, lFore: 30, rArm: 14, rFore: -30 },
  sideUpper: { ...STAND_BASE, x: 96, y: 160, lArm: 12, lFore: 70, rArm: 16, rFore: 70, lFoot: 90, rFoot: 90 },
};

/** Seated on a chair, side view. */
export const SIT: Partial<Pose> = {
  x: 86,
  y: 148,
  lThigh: 90,
  rThigh: 90,
  lShin: -90,
  rShin: -90,
  lFoot: 90,
  rFoot: 90,
  lArm: 18,
  lFore: 55,
  rArm: 22,
  rFore: 55,
};

export interface Pt {
  x: number;
  y: number;
}

const rad = (d: number) => (d * Math.PI) / 180;
export function move(p: Pt, deg: number, len: number): Pt {
  return { x: p.x + Math.sin(rad(deg)) * len, y: p.y + Math.cos(rad(deg)) * len };
}

export interface Skeleton {
  pelvis: Pt;
  neckBase: Pt;
  neckTop: Pt;
  head: Pt;
  headAngle: number;
  torsoMid: Pt;
  shoulderL: Pt;
  shoulderR: Pt;
  elbowL: Pt;
  elbowR: Pt;
  wristL: Pt;
  wristR: Pt;
  handL: Pt;
  handR: Pt;
  handAngleL: number;
  handAngleR: number;
  hipL: Pt;
  hipR: Pt;
  kneeL: Pt;
  kneeR: Pt;
  ankleL: Pt;
  ankleR: Pt;
  toeL: Pt;
  toeR: Pt;
}

export function solve(p: Pose, view: View): Skeleton {
  const front = view === 'front' || view === 'frontUpper';
  const up = 180 - p.lean;
  const right = 90 - p.lean;
  const pelvis = { x: p.x, y: p.y };
  const neckBase = move(pelvis, up, DIM.torso);
  const torsoMid = move(pelvis, up, DIM.torso * 0.5);

  let s = move(neckBase, up, -4 + p.shrug * 6);
  s = move(s, right, p.sBack);
  const half = DIM.shoulder * p.span;
  const shoulderL = front ? move(s, right, -half) : move(s, right, -2);
  const shoulderR = front ? move(s, right, half) : s;

  const headAngle = up - p.headTilt;
  let neckTop = move(neckBase, headAngle, DIM.neck);
  neckTop = move(neckTop, right, p.headShift);
  const head = move(neckTop, headAngle, DIM.headR - 2);

  const armL = -p.lean + p.lArm;
  const armR = -p.lean + p.rArm;
  const elbowL = move(shoulderL, armL, DIM.upperArm);
  const elbowR = move(shoulderR, armR, DIM.upperArm);
  const foreL = armL + p.lFore;
  const foreR = armR + p.rFore;
  const wristL = move(elbowL, foreL, DIM.forearm);
  const wristR = move(elbowR, foreR, DIM.forearm);
  const handAngleL = foreL + p.lWrist;
  const handAngleR = foreR + p.rWrist;
  const handL = move(wristL, handAngleL, DIM.hand);
  const handR = move(wristR, handAngleR, DIM.hand);

  const hipL = front ? { x: p.x - DIM.hip, y: p.y } : { x: p.x - 1, y: p.y };
  const hipR = front ? { x: p.x + DIM.hip, y: p.y } : pelvis;
  const kneeL = move(hipL, p.lThigh, DIM.thigh);
  const kneeR = move(hipR, p.rThigh, DIM.thigh);
  const shinL = p.lThigh + p.lShin;
  const shinR = p.rThigh + p.rShin;
  const ankleL = move(kneeL, shinL, DIM.shin);
  const ankleR = move(kneeR, shinR, DIM.shin);
  const toeL = move(ankleL, shinL + p.lFoot, front ? 7 : DIM.foot);
  const toeR = move(ankleR, shinR + p.rFoot, front ? 7 : DIM.foot);

  return {
    pelvis,
    neckBase,
    neckTop,
    head,
    headAngle,
    torsoMid,
    shoulderL,
    shoulderR,
    elbowL,
    elbowR,
    wristL,
    wristR,
    handL,
    handR,
    handAngleL,
    handAngleR,
    hipL,
    hipR,
    kneeL,
    kneeR,
    ankleL,
    ankleR,
    toeL,
    toeR,
  };
}

// ───────────── animation timeline ─────────────

export interface Frame<P> {
  pose: Partial<P>;
  /** ms to move into this pose from the previous frame. */
  move?: number;
  /** ms to hold this pose. */
  hold?: number;
  /** Short instruction shown (and optionally spoken) while this frame plays. */
  cue?: string;
}

export function easeInOut(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

function lerpPose<P extends object>(a: P, b: P, t: number): P {
  const out = { ...a } as Record<string, number>;
  for (const k of Object.keys(b) as Array<keyof P & string>) {
    const av = (a as Record<string, number>)[k];
    const bv = (b as Record<string, number>)[k];
    if (typeof av === 'number' && typeof bv === 'number') out[k] = av + (bv - av) * t;
  }
  return out as P;
}

export interface Sample<P> {
  pose: P;
  cue: string | undefined;
  frame: number;
  loop: number;
  loopMs: number;
}

/** Pose at time t (ms) of a looping keyframe animation. */
export function sample<P extends object>(base: P, frames: Frame<P>[], t: number): Sample<P> {
  const full = frames.map((f) => ({ ...base, ...f.pose }) as P);
  const durs = frames.map((f) => (f.move ?? 600) + (f.hold ?? 0));
  const total = durs.reduce((a, b) => a + b, 0) || 1;
  const loop = Math.floor(t / total);
  let local = t - loop * total;
  let i = 0;
  while (i < frames.length - 1 && local >= durs[i]) {
    local -= durs[i];
    i++;
  }
  const mv = frames[i].move ?? 600;
  const prev = full[(i - 1 + frames.length) % frames.length];
  const pose = local < mv ? lerpPose(prev, full[i], easeInOut(local / mv)) : full[i];
  // A frame without its own cue keeps the most recent one.
  let cue: string | undefined;
  for (let j = i; j >= 0 && cue === undefined; j--) cue = frames[j].cue;
  if (cue === undefined) for (let j = frames.length - 1; j > i && cue === undefined; j--) cue = frames[j].cue;
  return { pose, cue, frame: i, loop, loopMs: total };
}

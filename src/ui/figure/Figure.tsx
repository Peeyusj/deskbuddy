import { useEffect, useId, useRef, useState } from 'react';
import type { BodyArea, Exercise } from '../../core/types';
import { ANIMATIONS, DEFAULT_ANIM, FACE_BASE, UPRIGHT, type BodyAnim, type ExerciseAnim, type FaceAnim, type FacePose } from './animations';
import { BASE, DIM, move, sample, solve, type Pose, type Pt, type View } from './rig';

const FIG = 'var(--fig)';
const FAR = 'var(--fig-far)';
const HL = 'var(--accent)';
const PROP = 'var(--prop)';
const PROP2 = 'var(--prop-2)';

export function animationFor(exercise: Exercise): ExerciseAnim {
  return ANIMATIONS[exercise.id] ?? DEFAULT_ANIM;
}

/** Elapsed animation time in ms; stops advancing while paused. */
export function useAnimationClock(playing: boolean): number {
  const [t, setT] = useState(0);
  const acc = useRef(0);
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      acc.current += Math.min(100, now - last);
      last = now;
      setT(acc.current);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing]);
  return t;
}

export interface CueInfo {
  cue: string | undefined;
  loop: number;
  frame: number;
}

/**
 * Animated demonstration of an exercise. Calls onCue whenever the instruction
 * changes so the screen (and voice) can follow along.
 */
export function ExerciseFigure({
  exercise,
  playing,
  onCue,
  className,
}: {
  exercise: Exercise;
  playing: boolean;
  onCue?: (info: CueInfo) => void;
  className?: string;
}) {
  const t = useAnimationClock(playing);
  const anim = animationFor(exercise);
  const lastCue = useRef<string | undefined>('__none__');
  const lastLoop = useRef(-1);

  let cueInfo: CueInfo = { cue: undefined, loop: 0, frame: 0 };
  let body: React.ReactNode = null;

  if (anim.kind === 'body') {
    const base = { ...BASE[anim.view], ...anim.base };
    const s = sample<Pose>(base, anim.frames, t);
    cueInfo = { cue: s.cue, loop: s.loop, frame: s.frame };
    body = <BodyScene anim={anim} pose={s.pose} highlight={exercise.focus} t={t} />;
  } else if (anim.kind === 'face') {
    const s = sample<FacePose>(FACE_BASE, anim.frames, t);
    cueInfo = { cue: s.cue, loop: s.loop, frame: s.frame };
    body = <FaceScene anim={anim} pose={s.pose} />;
  } else {
    body = <WaterScene t={t} />;
    cueInfo = { cue: 'Have a glass of water', loop: Math.floor(t / 6000), frame: 0 };
  }

  useEffect(() => {
    if (cueInfo.cue !== lastCue.current || cueInfo.loop !== lastLoop.current) {
      const changed = cueInfo.cue !== lastCue.current;
      lastCue.current = cueInfo.cue;
      lastLoop.current = cueInfo.loop;
      if (changed || cueInfo.frame === 0) onCue?.(cueInfo);
    }
  });

  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label={`Animation: ${exercise.name}`}>
      {body}
    </svg>
  );
}

/** Render an exercise at a fixed time (for previews and thumbnails). */
export function FigureAt({ exercise, t, className }: { exercise: Exercise; t: number; className?: string }) {
  const anim = animationFor(exercise);
  let body: React.ReactNode;
  if (anim.kind === 'body') {
    const s = sample<Pose>({ ...BASE[anim.view], ...anim.base }, anim.frames, t);
    body = <BodyScene anim={anim} pose={s.pose} highlight={exercise.focus} t={t} />;
  } else if (anim.kind === 'face') {
    body = <FaceScene anim={anim} pose={sample<FacePose>(FACE_BASE, anim.frames, t).pose} />;
  } else body = <WaterScene t={t} />;
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      {body}
    </svg>
  );
}

// ───────────────────────────── body ─────────────────────────────

function Seg({ a, b, w, color, opacity }: { a: Pt; b: Pt; w: number; color: string; opacity?: number }) {
  return <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={w} strokeLinecap="round" opacity={opacity} />;
}

function glowPoints(areas: BodyArea[], k: ReturnType<typeof solve>): Pt[] {
  const mid = (a: Pt, b: Pt, f = 0.5): Pt => ({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });
  const pts: Pt[] = [];
  for (const a of areas) {
    if (a === 'neck') pts.push(mid(k.neckBase, k.neckTop));
    if (a === 'shoulders') pts.push(k.shoulderL, k.shoulderR);
    if (a === 'upperBack' || a === 'chest') pts.push(mid(k.neckBase, k.torsoMid, 0.4));
    if (a === 'lowerBack') pts.push(mid(k.torsoMid, k.pelvis, 0.4));
    if (a === 'hips') pts.push(k.pelvis);
    if (a === 'legs') pts.push(k.kneeL, k.kneeR);
    if (a === 'wrists') pts.push(k.wristL, k.wristR);
    if (a === 'hands') pts.push(k.handL, k.handR);
  }
  return pts;
}

export function BodyFigure({
  view,
  pose,
  highlight,
  t = 0,
  showDesk = false,
  glow = true,
}: {
  view: View;
  pose: Pose;
  highlight: BodyArea[];
  t?: number;
  showDesk?: boolean;
  glow?: boolean;
}) {
  const k = solve(pose, view);
  const front = view === 'front' || view === 'frontUpper';
  const upper = view === 'frontUpper' || view === 'sideUpper';
  const has = (a: BodyArea) => highlight.includes(a) || highlight.includes('whole');
  const c = (area: BodyArea | BodyArea[], base = FIG) => ((Array.isArray(area) ? area : [area]).some(has) ? HL : base);
  const legColor = (base: string) => c(['legs', 'hips'], base);
  const pulse = 0.2 + 0.12 * Math.sin(t / 380);

  const torsoW = front ? 24 : 21;
  const armW = 10.5;
  const legW = 12.5;

  const hand = (w: Pt, end: Pt, angle: number, color: string, opacity?: number) => {
    if (pose.hands > 0.05 || highlight.includes('hands')) {
      const open = pose.hands;
      const palm = move(w, angle, 5);
      return (
        <g opacity={opacity}>
          <circle cx={palm.x} cy={palm.y} r={5.5 + open * 0.8} fill={color} />
          {open > 0.15 &&
            [-44, -22, 0, 22, 44].map((d) => {
              const tip = move(palm, angle + d * open, 5 + 6.5 * open);
              return <Seg key={d} a={palm} b={tip} w={3.2} color={color} />;
            })}
        </g>
      );
    }
    return <Seg a={w} b={end} w={8.5} color={color} opacity={opacity} />;
  };

  const leg = (side: 'L' | 'R', color: string, opacity?: number) => {
    const hip = side === 'L' ? k.hipL : k.hipR;
    const knee = side === 'L' ? k.kneeL : k.kneeR;
    const ankle = side === 'L' ? k.ankleL : k.ankleR;
    const toe = side === 'L' ? k.toeL : k.toeR;
    const thighC = c(['hips', 'legs'], color);
    const shinC = c('legs', color);
    return (
      <g opacity={opacity}>
        <Seg a={hip} b={knee} w={legW + 1} color={thighC} />
        <Seg a={knee} b={ankle} w={legW} color={shinC} />
        <Seg a={ankle} b={toe} w={8} color={shinC} />
      </g>
    );
  };

  const arm = (side: 'L' | 'R', color: string, opacity?: number) => {
    const sh = side === 'L' ? k.shoulderL : k.shoulderR;
    const el = side === 'L' ? k.elbowL : k.elbowR;
    const wr = side === 'L' ? k.wristL : k.wristR;
    const hd = side === 'L' ? k.handL : k.handR;
    const ang = side === 'L' ? k.handAngleL : k.handAngleR;
    const upperC = c('shoulders', color);
    const foreC = c('wrists', color);
    const handC = c(['wrists', 'hands'], color);
    return (
      <g opacity={opacity}>
        <Seg a={sh} b={el} w={armW + 0.5} color={upperC} />
        <Seg a={el} b={wr} w={armW} color={foreC} />
        {hand(wr, hd, ang, handC)}
      </g>
    );
  };

  const torsoMidPt = k.torsoMid;
  const torso = (
    <g>
      <Seg a={k.pelvis} b={k.neckBase} w={torsoW} color={FIG} />
      {(has('lowerBack') || has('hips')) && <Seg a={k.pelvis} b={torsoMidPt} w={torsoW} color={HL} />}
      {(has('upperBack') || has('chest')) && <Seg a={torsoMidPt} b={k.neckBase} w={torsoW} color={HL} />}
      {front && <Seg a={k.shoulderL} b={k.shoulderR} w={12} color={c('shoulders')} />}
    </g>
  );

  const headC = FIG;
  const head = (
    <g>
      <Seg a={k.neckBase} b={k.neckTop} w={9} color={c('neck')} />
      <circle cx={k.head.x} cy={k.head.y} r={DIM.headR} fill={headC} />
      {front ? (
        <>
          <circle cx={k.head.x - 4.6 + pose.headTurn * 5} cy={k.head.y - 1} r={1.7} fill="var(--paper)" />
          <circle cx={k.head.x + 4.6 + pose.headTurn * 5} cy={k.head.y - 1} r={1.7} fill="var(--paper)" opacity={1 - Math.max(0, Math.abs(pose.headTurn) - 0.6)} />
        </>
      ) : (
        <circle {...(() => {
          const e = move(k.head, k.headAngle - 90 - 12, 8);
          return { cx: e.x, cy: e.y };
        })()} r={1.7} fill="var(--paper)" />
      )}
    </g>
  );

  const glows = glow
    ? glowPoints(highlight, k).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={15} fill={HL} opacity={pulse} />)
    : null;

  const deskY = BASE[view].y - 10;
  const desk = showDesk ? (
    <g>
      <rect x={-20} y={deskY} width={240} height={80} fill={PROP2} />
      <line x1={-20} y1={deskY} x2={220} y2={deskY} stroke={PROP} strokeWidth={4} strokeLinecap="round" />
    </g>
  ) : null;

  if (front) {
    return (
      <g>
        {glows}
        {!upper && leg('L', FIG)}
        {!upper && leg('R', FIG)}
        {torso}
        {desk}
        {arm('L', FIG)}
        {arm('R', FIG)}
        {head}
      </g>
    );
  }
  return (
    <g>
      {glows}
      {!upper && leg('L', FAR)}
      {arm('L', FAR)}
      {torso}
      {head}
      {!upper && leg('R', legColor(FIG))}
      {desk}
      {arm('R', FIG)}
    </g>
  );
}

function Chair() {
  return (
    <g stroke={PROP} strokeLinecap="round" fill="none">
      <line x1={66} y1={156} x2={114} y2={156} strokeWidth={7} />
      <line x1={66} y1={156} x2={60} y2={98} strokeWidth={6} />
      <line x1={72} y1={160} x2={72} y2={DIM.floorY} strokeWidth={4} />
      <line x1={108} y1={160} x2={108} y2={DIM.floorY} strokeWidth={4} />
    </g>
  );
}

const FULL_BODY = (c: React.ReactNode) => <g transform="translate(100 196) scale(0.86) translate(-100 -196)">{c}</g>;
const WORKSTATION_ZOOM = 'translate(100 102) scale(1.38) translate(-122 -134)';

/** Side view of a desk with a keyboard and a monitor, for posture scenes. */
function Workstation() {
  return (
    <g strokeLinecap="round">
      <line x1={108} y1={123} x2={198} y2={123} stroke={PROP} strokeWidth={5} />
      <line x1={192} y1={125} x2={192} y2={DIM.floorY} stroke={PROP} strokeWidth={4} />
      <rect x={112} y={119} width={16} height={3.5} rx={1.5} fill={PROP} />
      <line x1={145} y1={110} x2={145} y2={121} stroke={PROP} strokeWidth={3} />
      <line x1={136} y1={121} x2={154} y2={121} stroke={PROP} strokeWidth={3} />
      <rect x={140} y={74} width={6} height={38} rx={2} fill={PROP} />
      <line x1={139.5} y1={76} x2={139.5} y2={110} stroke={HL} strokeWidth={1.5} opacity={0.6} />
    </g>
  );
}

function BodyScene({ anim, pose, highlight, t }: { anim: BodyAnim; pose: Pose; highlight: BodyArea[]; t: number }) {
  const upper = anim.view === 'frontUpper' || anim.view === 'sideUpper';
  const content = (
    <>
      {!upper && <line x1={18} y1={DIM.floorY + 4} x2={182} y2={DIM.floorY + 4} stroke={PROP} strokeWidth={3} strokeLinecap="round" />}
      {(anim.prop === 'chair' || anim.prop === 'workstation') && <Chair />}
      {anim.prop === 'workstation' && <Workstation />}
      <BodyFigure view={anim.view} pose={pose} highlight={highlight} t={t} showDesk={anim.prop === 'desk' || upper} />
    </>
  );
  // The desk scene sits low and to the right: zoom in on it.
  if (anim.prop === 'workstation') return <g transform={WORKSTATION_ZOOM}>{FULL_BODY(content)}</g>;
  // Full-body views shrink slightly towards the floor so raised arms stay in frame.
  if (!upper) return <g transform="translate(100 196) scale(0.86) translate(-100 -196)">{content}</g>;
  // Upper-body views zoom in on the torso.
  return <g transform="translate(100 104) scale(1.55) translate(-100 -112)">{content}</g>;
}

// ───────────────────────────── desk setup ─────────────────────────────

export type DeskGuide = 'screen' | 'distance' | 'elbows' | 'wrists' | 'back' | 'feet';

/**
 * A person sitting well at a desk, with one part of the setup pointed out.
 * Used by the desk setup check.
 */
export function WorkstationFigure({ guide, className }: { guide?: DeskGuide; className?: string }) {
  const pose: Pose = { ...BASE.side, ...UPRIGHT } as Pose;
  const k = solve(pose, 'side');
  const eye = move(k.head, k.headAngle - 90 - 12, 8);
  const ring = (p: Pt, r = 13) => <circle cx={p.x} cy={p.y} r={r} fill={HL} opacity={0.35} />;
  const dash = { stroke: HL, strokeWidth: 2, strokeDasharray: '4 3', strokeLinecap: 'round' as const, fill: 'none' };

  let overlay: React.ReactNode = null;
  if (guide === 'screen')
    overlay = (
      <g>
        <line x1={eye.x + 2} y1={eye.y} x2={150} y2={eye.y} {...dash} />
        {ring({ x: 143, y: 76 }, 9)}
      </g>
    );
  if (guide === 'distance') {
    const s = k.shoulderR;
    overlay = (
      <g>
        <line x1={s.x} y1={s.y} x2={138} y2={s.y} stroke={HL} strokeWidth={7} strokeLinecap="round" opacity={0.35} />
        <circle cx={138} cy={s.y} r={3.5} fill={HL} />
      </g>
    );
  }
  if (guide === 'elbows')
    overlay = (
      <g>
        {ring(k.elbowR)}
        <path d={`M${k.elbowR.x - 5} ${k.elbowR.y - 14} L${k.elbowR.x} ${k.elbowR.y + 1} L${k.elbowR.x + 16} ${k.elbowR.y + 1}`} {...dash} strokeDasharray="none" strokeWidth={2.5} />
      </g>
    );
  if (guide === 'wrists')
    overlay = (
      <g>
        {ring(k.wristR, 10)}
        <line x1={k.elbowR.x} y1={k.elbowR.y} x2={k.handR.x + 6} y2={k.elbowR.y + (k.handR.y - k.elbowR.y) * 1.2} {...dash} />
      </g>
    );
  if (guide === 'back')
    overlay = (
      <g>
        <line x1={66} y1={154} x2={60} y2={100} stroke={HL} strokeWidth={6} strokeLinecap="round" opacity={0.6} />
        {ring({ x: (k.torsoMid.x + k.pelvis.x) / 2 - 6, y: (k.torsoMid.y + k.pelvis.y) / 2 }, 12)}
      </g>
    );
  if (guide === 'feet')
    overlay = (
      <g>
        <line x1={100} y1={DIM.floorY + 4} x2={150} y2={DIM.floorY + 4} stroke={HL} strokeWidth={5} strokeLinecap="round" />
        {ring(k.ankleR, 11)}
      </g>
    );

  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      <g transform={WORKSTATION_ZOOM}>
        {FULL_BODY(
          <>
            <line x1={18} y1={DIM.floorY + 4} x2={182} y2={DIM.floorY + 4} stroke={PROP} strokeWidth={3} strokeLinecap="round" />
            <Chair />
            <Workstation />
            <BodyFigure view="side" pose={pose} highlight={[]} glow={false} />
            {overlay}
          </>,
        )}
      </g>
    </svg>
  );
}

// ───────────────────────────── face (eyes) ─────────────────────────────

function FaceScene({ anim, pose }: { anim: FaceAnim; pose: FacePose }) {
  const id = useId().replace(/:/g, '');
  const window = anim.scene === 'window';
  const cx = window ? 74 : 100;
  const cy = 100;
  const r = 52;
  const eyes = [-19, 19];
  const lid = Math.min(1, Math.max(0, pose.lid));

  return (
    <g>
      {window && (
        <g>
          <rect x={136} y={34} width={54} height={96} rx={6} fill="var(--accent-soft)" stroke={PROP} strokeWidth={4} />
          <path d="M136 112 Q152 98 168 108 T190 104 V130 H136 Z" fill={PROP} opacity={0.8} />
          <rect x={164} y={84} width={4} height={22} rx={2} fill={FAR} />
          <circle cx={166} cy={78} r={12} fill={HL} opacity={0.85} />
          <line x1={163} y1={34} x2={163} y2={130} stroke={PROP} strokeWidth={2.5} />
        </g>
      )}
      {anim.scene === 'thumb' && (
        <g>
          <rect x={150} y={24} width={3.5} height={14} rx={1.75} fill={FAR} />
          <circle cx={152} cy={21} r={8} fill={HL} opacity={0.85} />
        </g>
      )}

      <circle cx={cx} cy={cy} r={r} fill={FIG} />
      <defs>
        {eyes.map((dx, i) => (
          <clipPath key={i} id={`${id}-eye${i}`}>
            <ellipse cx={cx + dx} cy={cy - 6} rx={12} ry={Math.max(0.01, 9.5 * (1 - lid))} />
          </clipPath>
        ))}
      </defs>
      {eyes.map((dx, i) => {
        const ex = cx + dx;
        const ey = cy - 6;
        const converge = (i === 0 ? 1 : -1) * 3.5 * pose.near;
        return (
          <g key={i}>
            {lid < 0.92 ? (
              <>
                <ellipse cx={ex} cy={ey} rx={12} ry={9.5 * (1 - lid)} fill="var(--paper)" />
                <circle cx={ex + pose.lookX * 5 + converge} cy={ey + pose.lookY * 4} r={5.5} fill={FIG} clipPath={`url(#${id}-eye${i})`} />
              </>
            ) : (
              <path d={`M${ex - 11} ${ey} Q${ex} ${ey + 6} ${ex + 11} ${ey}`} stroke="var(--paper)" strokeWidth={3} fill="none" strokeLinecap="round" />
            )}
          </g>
        );
      })}
      <path d={`M${cx - 12} ${cy + 22} Q${cx} ${cy + 30} ${cx + 12} ${cy + 22}`} stroke="var(--paper)" strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.85} />

      {pose.palms > 0.01 &&
        eyes.map((dx, i) => {
          const y = 230 - (230 - (cy - 30)) * pose.palms;
          return <rect key={i} x={cx + dx - 21} y={y} width={42} height={62} rx={20} fill={FAR} transform={`rotate(${i === 0 ? 12 : -12} ${cx + dx} ${y + 30})`} />;
        })}

      {anim.scene === 'thumb' && pose.thumb > 0.01 && (
        <g transform={`translate(0 ${(1 - pose.thumb) * 80})`}>
          <rect x={cx - 9} y={cy + 30} width={18} height={70} rx={9} fill={FAR} />
          <rect x={cx - 6} y={cy + 33} width={12} height={10} rx={4} fill="var(--paper)" opacity={0.5} />
        </g>
      )}
    </g>
  );
}

// ───────────────────────────── water ─────────────────────────────

function WaterScene({ t }: { t: number }) {
  const id = useId().replace(/:/g, '');
  const cycle = 6000;
  const p = (t % cycle) / cycle;
  // Drink down over 4.2 s, refill over 1.8 s.
  const level = p < 0.7 ? 0.85 - (p / 0.7) * 0.65 : 0.2 + ((p - 0.7) / 0.3) * 0.65;
  const top = 50;
  const bottom = 162;
  const y = bottom - (bottom - top) * level;
  const wave = Math.sin(t / 260) * 2.5;
  const glass = 'M64 46 L136 46 L126 160 Q125 168 117 168 L83 168 Q75 168 74 160 Z';
  return (
    <g>
      <defs>
        <clipPath id={`${id}-glass`}>
          <path d={glass} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-glass)`}>
        <path d={`M40 ${y} Q70 ${y - wave} 100 ${y} T160 ${y} V180 H40 Z`} fill={HL} opacity={0.75} />
      </g>
      <path d={glass} fill="none" stroke={FIG} strokeWidth={5} strokeLinejoin="round" />
      <line x1={80} y1={62} x2={77} y2={120} stroke="var(--paper)" strokeWidth={4} strokeLinecap="round" opacity={0.5} />
    </g>
  );
}

// ───────────────────────────── body map ─────────────────────────────

/** Static front figure with the areas stretched today highlighted. */
export function BodyMap({ areas, className }: { areas: BodyArea[]; className?: string }) {
  const pose: Pose = { ...BASE.front, lArm: -12, rArm: 12, lFore: 6, rFore: -6 };
  return (
    <svg viewBox="40 0 120 200" className={className} role="img" aria-label={`Areas stretched today: ${areas.join(', ') || 'none yet'}`}>
      <BodyFigure view="front" pose={pose} highlight={areas} glow={false} />
    </svg>
  );
}

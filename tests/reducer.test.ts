import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, MIN, defaultRuntime } from '../src/core/defaults';
import { reduce, type EngineInput } from '../src/core/reducer';
import { normalizeSettings } from '../src/core/settings';
import type { Effect, EngineEvent, FocusPreset, IdleState, Runtime, Settings } from '../src/core/types';

// TZ is pinned in vitest.config.ts. 2026-12-07 is a Monday.
const at = (s: string) => new Date(s).getTime();
const MON_9 = at('2026-12-07T09:00:00');

/** Defaults with the posture check off, so most tests follow one reminder at a time. */
function settings(patch: Partial<Settings> = {}): Settings {
  const s = { ...structuredClone(DEFAULT_SETTINGS), onboarded: true, ...patch };
  if (!patch.reminders) s.reminders.posture.on = false;
  return s;
}

class Sim {
  s: Settings;
  r: Runtime = defaultRuntime();
  now: number;
  idle: IdleState = 'active';
  effects: Effect[] = [];
  constructor(s: Settings = settings(), now = MON_9) {
    this.s = s;
    this.now = now;
  }
  send(event: EngineEvent, idle: IdleState = this.idle) {
    const input: EngineInput = { settings: this.s, runtime: this.r, now: this.now, idle };
    const out = reduce(input, event);
    this.r = out.runtime;
    this.effects = out.effects;
    return out.effects;
  }
  tick(idle: IdleState = this.idle) {
    return this.send({ type: 'tick' }, idle);
  }
  advance(ms: number) {
    this.now += ms;
    return this;
  }
  notified(id = 'break') {
    return this.effects.find((e) => e.kind === 'notify' && e.id === id) as Extract<Effect, { kind: 'notify' }> | undefined;
  }
  logged() {
    return this.effects.flatMap((e) => (e.kind === 'log' ? e.entries : []));
  }
}

describe('daily session', () => {
  it('auto-starts on first activity of a work day with a fresh schedule', () => {
    const sim = new Sim();
    sim.tick('active');
    expect(sim.r.daySession).toMatchObject({ date: '2026-12-07', startedAt: MON_9, manual: false });
    expect(sim.r.daySession!.endsAt).toBe(MON_9 + 510 * MIN);
    expect(sim.r.nextDueAt).toEqual({ move: MON_9 + 40 * MIN, posture: null, eyes: null, water: MON_9 + 75 * MIN });
  });

  it('does not start while the user is idle, or on a weekend', () => {
    const idle = new Sim();
    idle.tick('idle');
    expect(idle.r.daySession).toBeNull();

    const sat = new Sim(settings(), at('2026-12-05T10:00:00'));
    sat.tick('active');
    expect(sat.r.daySession).toBeNull();
  });

  it('respects the latest end time in auto mode', () => {
    const sim = new Sim(settings({ autoDay: { lengthMin: 510, latestEnd: '17:00' } }));
    sim.tick('active');
    expect(sim.r.daySession!.endsAt).toBe(at('2026-12-07T17:00:00'));

    const late = new Sim(settings({ autoDay: { lengthMin: 510, latestEnd: '17:00' } }), at('2026-12-07T17:30:00'));
    late.tick('active');
    expect(late.r.daySession).toBeNull();
  });

  it('uses fixed hours in fixed mode', () => {
    const early = new Sim(settings({ dayMode: 'fixed' }), at('2026-12-07T08:00:00'));
    early.tick('active');
    expect(early.r.daySession).toBeNull();

    early.advance(2 * 60 * MIN).tick('active');
    expect(early.r.daySession!.endsAt).toBe(at('2026-12-07T19:00:00'));
  });

  it('ends at the end time, logs the day, and does not restart the same day', () => {
    const sim = new Sim();
    sim.tick('active');
    sim.advance(511 * MIN).tick('active');
    expect(sim.r.daySession!.endedBy).toBe('time');
    expect(sim.logged().some((e) => e.kind === 'day')).toBe(true);
    expect(sim.r.nextDueAt.move).toBeNull();
    sim.advance(10 * MIN).tick('active');
    expect(sim.r.daySession!.endedAt).not.toBeNull();
  });

  it('treats 02:00 as part of the previous day and starts a new day after 04:00', () => {
    const sim = new Sim(settings({ workDays: [0, 1, 2, 3, 4, 5, 6] }));
    sim.tick('active');
    sim.now = at('2026-12-08T02:00:00');
    sim.tick('active');
    expect(sim.r.daySession!.date).toBe('2026-12-07');
    sim.now = at('2026-12-08T08:00:00');
    sim.tick('active');
    expect(sim.r.daySession!.date).toBe('2026-12-08');
  });

  it('ends the day at the moment you left when you go home late in the day', () => {
    const sim = new Sim();
    sim.tick('active');
    const leftAt = MON_9 + 450 * MIN; // 88% through an 8.5 h day
    sim.now = leftAt;
    sim.send({ type: 'idleChanged', state: 'locked' });
    sim.advance(120 * MIN);
    // The day would have ended by time anyway here; check a long day to isolate the rule.
    const long = new Sim(settings({ autoDay: { lengthMin: 600, latestEnd: null } }));
    long.tick('active');
    long.now = MON_9 + 500 * MIN;
    long.send({ type: 'idleChanged', state: 'locked' });
    long.advance(95 * MIN).send({ type: 'idleChanged', state: 'active' });
    expect(long.r.daySession).toMatchObject({ endedBy: 'away', endedAt: MON_9 + 500 * MIN });
  });

  it('starts a manual session with Start now on a weekend', () => {
    const sat = new Sim(settings(), at('2026-12-05T21:00:00'));
    sat.send({ type: 'startDay' });
    expect(sat.r.daySession).toMatchObject({ manual: true, endsAt: at('2026-12-05T23:00:00') });
  });
});

describe('reminders', () => {
  function started() {
    const sim = new Sim();
    sim.tick('active');
    return sim;
  }

  it('fires at a natural pause, or after a short wait', () => {
    const sim = started();
    sim.advance(41 * MIN).tick('active');
    expect(sim.notified()).toBeUndefined();
    sim.advance(1 * MIN).tick('idle');
    expect(sim.notified()?.title).toBe('Time to move');
    expect(sim.r.activeBreak).toMatchObject({ types: ['move'], source: 'reminder' });

    const busy = started();
    busy.advance(41 * MIN).tick('active');
    busy.advance(3 * MIN).tick('active');
    expect(busy.notified()).toBeDefined();
  });

  it('merges reminders due within five minutes into one notification', () => {
    const sim = started();
    sim.r.nextDueAt.water = MON_9 + 43 * MIN;
    sim.advance(41 * MIN).tick('idle');
    expect(sim.r.activeBreak!.types).toEqual(['move', 'water']);
    expect(sim.notified()!.title).toBe('Time for a short break');
  });

  it('never stacks a second notification on an unanswered one', () => {
    const sim = started();
    sim.advance(41 * MIN).tick('idle');
    sim.r.nextDueAt.water = sim.now;
    sim.advance(1 * MIN).tick('idle');
    expect(sim.notified()).toBeUndefined();
  });

  it('marks an ignored reminder as missed and reschedules', () => {
    const sim = started();
    sim.advance(41 * MIN).tick('idle');
    sim.advance(11 * MIN).tick('active');
    expect(sim.logged()).toEqual([expect.objectContaining({ type: 'move', action: 'missed' })]);
    expect(sim.r.activeBreak).toBeNull();
    expect(sim.r.nextDueAt.move).toBe(sim.now + 40 * MIN);
  });

  it('Done resets the interval and logs the exercise', () => {
    const sim = started();
    sim.advance(41 * MIN).tick('idle');
    sim.send({ type: 'breakDone', types: ['move'], exercises: { move: 'chin-tuck' } });
    expect(sim.logged()[0]).toMatchObject({ action: 'done', exerciseId: 'chin-tuck' });
    expect(sim.r.nextDueAt.move).toBe(sim.now + 40 * MIN);
    expect(sim.r.recentExercises).toEqual(['chin-tuck']);
  });

  it('notification buttons map to actions (snooze)', () => {
    const sim = started();
    sim.advance(41 * MIN).tick('idle');
    expect(sim.r.notifActions.break).toEqual(['start', 'snooze']);
    sim.send({ type: 'notificationButton', id: 'break', index: 1 });
    expect(sim.r.nextDueAt.move).toBe(sim.now + 5 * MIN);
    expect(sim.logged()[0].kind === 'reminder' && sim.logged()[0]).toMatchObject({ action: 'snooze' });
  });

  it('water-only reminders get a Done button instead of opening a window', () => {
    const sim = started();
    sim.r.nextDueAt.move = sim.now + 100 * MIN;
    sim.advance(76 * MIN).tick('idle');
    expect(sim.r.notifActions.break).toEqual(['done', 'snooze']);
  });

  it('suggests a longer interval after three skips in a row', () => {
    const sim = started();
    for (let i = 0; i < 3; i++) {
      sim.r.nextDueAt.move = sim.now;
      sim.tick('idle');
      sim.send({ type: 'breakSkip', types: ['move'] });
    }
    expect(sim.r.suggestion).toEqual({ type: 'move', fromMin: 40, toMin: 60 });
    const fx = sim.send({ type: 'acceptSuggestion' });
    expect(fx).toContainEqual({ kind: 'setReminderInterval', type: 'move', intervalMin: 60 });
    expect(sim.r.suggestion).toBeNull();
  });

  it('closing the break window without choosing counts as a skip', () => {
    const sim = started();
    sim.advance(41 * MIN).tick('idle');
    sim.send({ type: 'openBreak' });
    expect(sim.effects).toContainEqual({ kind: 'openBreak', types: ['move'], source: 'reminder' });
    sim.send({ type: 'breakOpened', windowId: 7 });
    sim.send({ type: 'breakWindowClosed', windowId: 7 });
    expect(sim.logged()[0]).toMatchObject({ action: 'skip' });
  });

  it('does nothing during Do Not Disturb and resumes after', () => {
    const sim = started();
    sim.send({ type: 'setDnd', minutes: 60 });
    sim.advance(45 * MIN).tick('idle');
    expect(sim.notified()).toBeUndefined();
    sim.advance(16 * MIN).tick('idle');
    expect(sim.r.dndUntil).toBeNull();
    expect(sim.notified()).toBeDefined();
  });

  it('does nothing during quiet times', () => {
    const sim = new Sim(settings({ quietTimes: [{ start: '09:30', end: '10:30' }] }));
    sim.tick('active');
    sim.advance(41 * MIN).tick('idle');
    expect(sim.notified()).toBeUndefined();
    sim.now = at('2026-12-07T10:31:00');
    sim.tick('idle');
    expect(sim.notified()).toBeDefined();
  });
});

describe('away detection', () => {
  it('counts 2+ minutes away as a movement break and holds reminders for 2 minutes after', () => {
    const sim = new Sim();
    sim.tick('active');
    sim.advance(30 * MIN).send({ type: 'idleChanged', state: 'locked' });
    sim.advance(5 * MIN).send({ type: 'idleChanged', state: 'active' });
    expect(sim.logged()).toEqual([expect.objectContaining({ type: 'move', action: 'auto_away' })]);
    expect(sim.r.nextDueAt.move).toBe(sim.now + 40 * MIN);
    expect(sim.r.graceUntil).toBe(sim.now + 2 * MIN);

    sim.r.nextDueAt.water = sim.now - 1;
    sim.advance(1 * MIN).tick('idle');
    expect(sim.notified()).toBeUndefined();
    sim.advance(2 * MIN).tick('idle');
    expect(sim.notified()!.title).toBe('Water break');
  });

  it('backdates "idle" by the detection interval', () => {
    const sim = new Sim();
    sim.tick('active');
    sim.advance(10 * MIN).send({ type: 'idleChanged', state: 'idle' });
    expect(sim.r.awayStartedAt).toBe(sim.now - 120_000);
  });

  it('ignores short absences', () => {
    const sim = new Sim();
    sim.tick('active');
    const before = sim.r.nextDueAt.move;
    sim.advance(10 * MIN).send({ type: 'idleChanged', state: 'locked' });
    sim.advance(1 * MIN).send({ type: 'idleChanged', state: 'active' });
    expect(sim.r.nextDueAt.move).toBe(before);
    expect(sim.r.graceUntil).toBeNull();
  });

  it('resolves an unanswered reminder when you were away', () => {
    const sim = new Sim();
    sim.tick('active');
    sim.advance(41 * MIN).tick('idle');
    sim.send({ type: 'idleChanged', state: 'locked' });
    sim.advance(20 * MIN).tick('locked');
    expect(sim.logged()).toEqual([]); // not marked missed while away
    sim.send({ type: 'idleChanged', state: 'active' });
    expect(sim.r.activeBreak).toBeNull();
    expect(sim.logged()[0]).toMatchObject({ action: 'auto_away' });
  });
});

describe('posture check', () => {
  const withPosture = () => new Sim(settings({ reminders: structuredClone(DEFAULT_SETTINGS.reminders) }));

  it('is on by default every 30 minutes and joins a move break due within 10 minutes', () => {
    const sim = withPosture();
    sim.tick('active');
    expect(sim.r.nextDueAt.posture).toBe(MON_9 + 30 * MIN);
    sim.advance(31 * MIN).tick('idle');
    expect(sim.notified()).toBeUndefined(); // move is 9 min away: wait for it
    sim.advance(10 * MIN).tick('idle');
    expect(sim.r.activeBreak!.types).toEqual(['move', 'posture']);
    expect(sim.notified()!.message).toBe('A quick stretch and a posture check.');
  });

  it('comes on its own when no move break is near', () => {
    const sim = withPosture();
    sim.s.reminders.move.intervalMin = 90;
    sim.tick('active');
    sim.advance(31 * MIN).tick('idle');
    expect(sim.notified()).toMatchObject({ title: 'Posture check', actions: ['start', 'snooze'] });
  });

  it('comes on its own when the move reminder is off', () => {
    const sim = withPosture();
    sim.s.reminders.move.on = false;
    sim.tick('active');
    sim.advance(31 * MIN).tick('idle');
    expect(sim.notified()!.title).toBe('Posture check');
  });

  it('restarts after time away, like moving', () => {
    const sim = withPosture();
    sim.tick('active');
    sim.advance(20 * MIN).send({ type: 'idleChanged', state: 'locked' });
    sim.advance(5 * MIN).send({ type: 'idleChanged', state: 'active' });
    expect(sim.r.nextDueAt.posture).toBe(sim.now + 30 * MIN);
    expect(sim.logged().map((e) => e.kind === 'reminder' && e.type)).toEqual(['move', 'posture']);
  });

  it('starts counting mid-day after an update that adds it', () => {
    const sim = withPosture();
    sim.tick('active');
    sim.r.nextDueAt.posture = null; // runtime saved by the previous version
    sim.advance(5 * MIN).tick('active');
    expect(sim.r.nextDueAt.posture).toBe(sim.now + 30 * MIN);
  });

  it('fills in for settings saved before posture existed', () => {
    const old = structuredClone(DEFAULT_SETTINGS) as unknown as { reminders: Record<string, unknown> };
    delete old.reminders.posture;
    expect(normalizeSettings(old).reminders.posture).toEqual({ on: true, intervalMin: 30 });
  });
});

describe('focus sessions', () => {
  const preset: FocusPreset = { id: 't', name: 'Test', focusMin: 25, breakMin: 5, blocks: 2, longBreakMin: 0, longBreakEvery: 0 };

  it('runs blocks and breaks, folds reminders into breaks, and summarises', () => {
    const sim = new Sim();
    sim.tick('active');
    sim.send({ type: 'startFocus', preset });

    // Move falls due mid-block: held, no reminder notification.
    sim.advance(24 * MIN);
    sim.r.nextDueAt.move = sim.now - 1;
    sim.tick('idle');
    expect(sim.notified('break')).toBeUndefined();

    sim.advance(1 * MIN).tick('active');
    expect(sim.r.focus!.phase).toBe('break');
    expect(sim.r.activeBreak).toMatchObject({ source: 'focus', types: ['move'] });
    expect(sim.notified('focus')!.title).toBe('Block 1 of 2 done');

    sim.send({ type: 'breakDone', types: ['move'] });
    expect(sim.r.focus!.breaksTaken).toBe(1);

    sim.advance(5 * MIN).tick('active');
    expect(sim.r.focus).toMatchObject({ phase: 'work', blockIndex: 1 });
    expect(sim.notified('focus')!.title).toBe('Break is over');

    sim.advance(25 * MIN).tick('active');
    expect(sim.r.focus).toBeNull();
    expect(sim.r.lastFocusSummary).toMatchObject({ completed: true, blocksDone: 2, focusMin: 50, breaksTaken: 1 });
    expect(sim.logged()).toContainEqual(expect.objectContaining({ kind: 'focus', focusMin: 50, completed: true }));
  });

  it('uses windows instead of notifications in small-window style', () => {
    const sim = new Sim();
    sim.s.reminderStyle = 'window';
    sim.tick('active');
    sim.send({ type: 'startFocus', preset });

    sim.advance(25 * MIN).tick('active');
    expect(sim.notified('focus')).toBeUndefined();
    expect(sim.effects).toContainEqual(expect.objectContaining({ kind: 'openBreak', source: 'focus', prompt: true }));

    sim.send({ type: 'breakOpened', windowId: 7 });
    sim.advance(5 * MIN).tick('active');
    expect(sim.notified('focus')).toBeUndefined();
    expect(sim.effects).toContainEqual({ kind: 'closeWindow', windowId: 7 });
    expect(sim.effects).toContainEqual(expect.objectContaining({ kind: 'notice', title: 'Break is over' }));

    sim.advance(25 * MIN).tick('active');
    expect(sim.effects).toContainEqual(expect.objectContaining({ kind: 'notice', title: 'Focus session complete' }));
  });

  it('pause and resume shift the end of the block', () => {
    const sim = new Sim();
    sim.send({ type: 'startFocus', preset });
    const end = sim.r.focus!.phaseEndsAt;
    sim.advance(10 * MIN).send({ type: 'pauseFocus' });
    sim.advance(7 * MIN).send({ type: 'resumeFocus' });
    expect(sim.r.focus!.phaseEndsAt).toBe(end + 7 * MIN);
  });

  it('ending early records an incomplete session with the focus time so far', () => {
    const sim = new Sim();
    sim.send({ type: 'startFocus', preset });
    sim.advance(12 * MIN).send({ type: 'endFocus' });
    expect(sim.r.lastFocusSummary).toMatchObject({ completed: false, focusMin: 12, blocksDone: 0 });
  });

  it('skip break starts the next block immediately', () => {
    const sim = new Sim();
    sim.send({ type: 'startFocus', preset });
    sim.advance(25 * MIN).tick('active');
    sim.advance(1 * MIN).send({ type: 'skipFocusBreak' });
    expect(sim.r.focus).toMatchObject({ phase: 'work', blockIndex: 1, phaseEndsAt: sim.now + 25 * MIN });
    expect(sim.r.activeBreak).toBeNull();
  });

  it('closes quietly if the computer slept through it', () => {
    const sim = new Sim();
    sim.send({ type: 'startFocus', preset });
    sim.advance(3 * 60 * MIN).tick('active');
    expect(sim.r.focus).toBeNull();
    expect(sim.r.lastFocusSummary!.completed).toBe(false);
    expect(sim.notified('focus')).toBeUndefined();
  });

  it('works outside a work session (e.g. studying at night)', () => {
    const sim = new Sim(settings(), at('2026-12-05T22:00:00'));
    sim.send({ type: 'startFocus', preset });
    sim.advance(25 * MIN).tick('active');
    expect(sim.r.activeBreak).toMatchObject({ source: 'focus', types: ['move'] });
  });
});

describe('settings changes', () => {
  it('reschedules a reminder whose interval changed and clears one turned off', () => {
    const sim = new Sim();
    sim.tick('active');
    const prev = sim.s;
    sim.advance(10 * MIN);
    sim.s = structuredClone(prev);
    sim.s.reminders.move.intervalMin = 30;
    sim.s.reminders.water.on = false;
    sim.send({ type: 'settingsChanged', prev });
    expect(sim.r.nextDueAt.move).toBe(sim.now + 30 * MIN);
    expect(sim.r.nextDueAt.water).toBeNull();
  });

  it('turning reminders off ends the session and clears the schedule', () => {
    const sim = new Sim();
    sim.tick('active');
    const prev = sim.s;
    sim.s = { ...structuredClone(prev), enabled: false };
    sim.send({ type: 'settingsChanged', prev });
    expect(sim.r.daySession!.endedBy).toBe('user');
    expect(sim.r.nextDueAt.move).toBeNull();
  });

  it('test mode makes every interval one minute and fires without waiting', () => {
    const sim = new Sim(settings({ testMode: true }));
    sim.tick('active');
    expect(sim.r.nextDueAt.move).toBe(MON_9 + MIN);
    sim.advance(MIN).tick('active');
    expect(sim.notified()).toBeDefined();
  });
});

describe('test mode', () => {
  const SAT_23 = at('2026-12-05T23:00:00');
  it('starts reminders on a weekend night as soon as it is turned on', () => {
    const sim = new Sim(settings({ testMode: true }), SAT_23);
    sim.send({ type: 'settingsChanged', prev: settings() });
    expect(sim.r.daySession).toMatchObject({ manual: true });
    expect(sim.r.nextDueAt.move).toBe(SAT_23 + MIN);
    sim.advance(MIN).tick('active');
    expect(sim.notified()?.title).toBeDefined();
  });

  it('starts on activity on a weekend, restarts after the 2 hours run out, but respects End my day', () => {
    const sim = new Sim(settings({ testMode: true }), SAT_23);
    sim.tick('active');
    expect(sim.r.daySession).toMatchObject({ manual: true, endedAt: null });
    sim.advance(2 * 60 * MIN + MIN).tick('active');
    expect(sim.r.daySession?.endedAt).toBeNull();
    sim.send({ type: 'endDay' });
    sim.advance(MIN).tick('active');
    expect(sim.r.daySession?.endedBy).toBe('user');
  });
});

describe('break styles and manual breaks', () => {
  it('window-style reminders open a break window with a start prompt instead of a notification', () => {
    const sim = new Sim(settings({ reminderStyle: 'window' }));
    sim.tick('active');
    sim.advance(40 * MIN).tick('active');
    sim.advance(3 * MIN).tick('active');
    expect(sim.notified()).toBeUndefined();
    const all = [...sim.effects];
    const open = all.find((e) => e.kind === 'openBreak') as Extract<Effect, { kind: 'openBreak' }> | undefined;
    expect(open).toMatchObject({ types: ['move'], source: 'reminder', prompt: true });
    expect(sim.r.activeBreak).toMatchObject({ source: 'reminder', types: ['move'] });
  });

  it('a "stretch my eyes" break is an eyes break; other areas are movement, and the area is passed on', () => {
    const eyes = new Sim();
    eyes.send({ type: 'manualBreak', area: 'eyes' });
    expect(eyes.r.activeBreak).toMatchObject({ types: ['eyes'], source: 'manual', area: 'eyes' });
    expect(eyes.effects.find((e) => e.kind === 'openBreak')).toMatchObject({ types: ['eyes'], area: 'eyes' });

    const neck = new Sim();
    neck.send({ type: 'manualBreak', area: 'neck' });
    expect(neck.r.activeBreak).toMatchObject({ types: ['move'], area: 'neck' });
  });

  it('closing a manual break window logs nothing', () => {
    const sim = new Sim();
    sim.send({ type: 'manualBreak' });
    sim.send({ type: 'breakOpened', windowId: 7 });
    sim.send({ type: 'breakWindowClosed', windowId: 7 });
    expect(sim.logged()).toEqual([]);
    expect(sim.r.activeBreak).toBeNull();
  });

  it('test notification shows an info notification with no buttons', () => {
    const sim = new Sim();
    sim.send({ type: 'testNotification' });
    expect(sim.notified('info')).toMatchObject({ actions: [] });
  });
});

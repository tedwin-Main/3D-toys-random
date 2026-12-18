// Runs a Sprout Skyhop run or race (countdown, every runner on its own course copy, finish order, results) with no rendering, for the solo page, own-runner prediction and the relay server host.

import { axis, applyPresses } from '../common/guest-input.ts';
import { createNameSync } from '../common/snapshot-names.ts';
import { tickOrder } from '../common/seat-shuffle.ts';
import { levelAt } from './skyhop-levels.ts';
import { STEP, newRunner, stepRunner, type Runner } from './skyhop-physics.ts';
import { finishOrder, raceOver } from './skyhop-race.ts';

export const MAX_RACERS = 14;
export const COUNT_SOLO = 1.2, COUNT_RACE = 3, RESULTS_T = 9;
const f2 = (v: number) => Math.round(v * 100) / 100;

export type SkyRunner = Runner & { nick: string; color: string; ft: number | null; place: number };
const noRunners = () => new Map<number, SkyRunner>();
type Event = (string | number)[];
const noEvents = (): Event[] => [];

/**
 * onEnd(): race results shown long enough (match over); a solo run waits on the results screen instead.
 * world.time drives movers + thornbugs; world.raceTime counts from GO.
 * sim.events since the last drain: [type, runnerId, ...args] (see stepRunner), plus ['go'] and ['n', secondsLeft] countdown beeps, ['w'] results.
 */
export function createSkyhopSim({ onEnd = () => {} } = {}) {
  const world = { mode: 'attract', phase: 'count', t: 0, time: 0, raceTime: 0, firstFinish: null as number | null, level: 0, players: noRunners() };
  const names = createNameSync();
  let lastBeep = 0;
  const lv = () => levelAt(world.level);
  const everyone = () => [...world.players.values()];

  const addPlayer = (id: number, nick: string, color: string) => {
    const p: SkyRunner = Object.assign(newRunner(lv(), id), { nick, color, ft: null, place: 0 });
    world.players.set(id, p);
    return p;
  };
  const removePlayer = (id: number) => world.players.delete(id);
  const clearPlayers = () => world.players.clear();

  function begin(mode: string, level: number) {
    Object.assign(world, { mode, level: levelAt(level).id, phase: 'count', t: mode === 'match' ? COUNT_RACE : COUNT_SOLO, time: 0, raceTime: 0, firstFinish: null });
    lastBeep = 0;
    sim.events = noEvents();
  }

  // menu backdrop: the course with nobody on it
  const startAttract = (level = 0) => { clearPlayers(); begin('attract', level); world.phase = 'idle'; };
  const startSolo = (level: number, nick = 'You', color = '#7fe07a') => { clearPlayers(); begin('solo', level); addPlayer(0, nick, color); };
  // relay: settings.level picks the course; bots are not raced (ghost race of humans)
  const startMatch = ({ humans, settings }: { humans: { id: number; nick: string; color: string }[]; settings?: { level?: number } }) => {
    clearPlayers();
    names.reset();
    begin('match', Number(settings?.level) || 0);
    for (const h of humans.slice(0, MAX_RACERS)) addPlayer(h.id, h.nick, h.color);
  };

  // Multiplayer > roster: leavers drop, late joiners start from the beginning of the course
  const syncRoster = (humans: { id: number; nick: string; color: string }[]) => {
    const here = new Set(humans.map((h) => h.id));
    for (const p of everyone()) if (!here.has(p.id)) removePlayer(p.id);
    for (const h of humans) if (!world.players.has(h.id) && world.players.size < MAX_RACERS) addPlayer(h.id, h.nick, h.color);
  };

  // Multiplayer > guest input { x, z: world-space move, j: hop press counter, s: twirl press counter }
  const applyInput = (id: number, input) => {
    const p = world.players.get(id);
    if (!p) return;
    p.mx = axis(input.x); p.mz = axis(input.z);
    applyPresses(p, { jumpSeq: ['lastJump', input.j], spinSeq: ['lastSpin', input.s] });
  };

  // one runner, one fixed step; during the countdown presses are swallowed and nobody moves
  const stepPlayer = (p: SkyRunner, dt = STEP) => {
    if (world.phase === 'count') { p.mx = p.mz = 0; p.lastJump = p.jumpSeq; p.lastSpin = p.spinSeq; }
    const wasDone = p.done;
    stepRunner(lv(), p, dt, world.time, (type, ...args) => sim.events.push([type, p.id, ...args]));
    if (p.done && !wasDone) finishRunner(p);
  };

  function finishRunner(p: SkyRunner) {
    p.ft = world.raceTime;
    world.firstFinish ??= world.raceTime;
    p.place = everyone().filter((q) => q.ft != null).length;
  }

  function placeEveryone() {
    finishOrder(lv(), everyone()).forEach((id, i) => { world.players.get(id).place = i + 1; });
  }

  function phases(dt: number) {
    if (world.phase === 'count') {
      world.t -= dt;
      const left = Math.ceil(world.t);
      if (left !== lastBeep && world.t > 0) { lastBeep = left; sim.events.push(['n', 0, left]); }
      if (world.t <= 0) { world.phase = 'play'; world.raceTime = 0; sim.events.push(['go', 0]); }
    } else if (world.phase === 'play') {
      world.raceTime += dt;
      if (raceOver(everyone(), world.raceTime, world.firstFinish)) {
        placeEveryone();
        world.phase = 'final'; world.t = RESULTS_T;
        sim.events.push(['w', 0]);
      }
    } else if (world.phase === 'final' && world.mode === 'match') {
      world.t -= dt;
      if (world.t <= 0) { world.phase = 'over'; onEnd(); }
    }
  }

  // Run engine > one fixed step: clock, every runner (shuffled order), rules
  const step = () => {
    world.time += STEP;
    if (world.phase !== 'idle') for (const p of tickOrder(everyone())) stepPlayer(p);
    phases(STEP);
  };

  // Multiplayer > snapshot (JSON): clocks + course, one row per runner, events since the last one
  const flags = (p: SkyRunner) => (p.done ? 1 : 0) | (p.ground ? 2 : 0) | (p.spinT > 0 ? 4 : 0) | (p.safe > 0 ? 8 : 0);
  const snapshot = () => {
    const ps = everyone();
    const snap = names.stamp({
      g: 's', ph: world.phase, t: f2(world.t), tm: f2(world.time), rt: f2(world.raceTime), lv: world.level,
      P: ps.map((p) => [p.id, f2(p.x), f2(p.y), f2(p.z), f2(p.vx), f2(p.vy), f2(p.vz), f2(p.face), flags(p), p.gems, p.cp, p.place, p.ft == null ? -1 : f2(p.ft), p.respawns]),
    }, ps);
    if (sim.events.length) snap.ev = sim.events;
    sim.events = noEvents();
    return snap;
  };

  const sim = { world, events: noEvents(), level: lv, addPlayer, removePlayer, clearPlayers, stepPlayer, startAttract, startSolo, startMatch, syncRoster, applyInput, step, snapshot, placeEveryone };
  return sim;
}

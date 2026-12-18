// Tests Sprout Skyhop race ranking (arch times, then course progress), race end and the sim's countdown, input, finish places and results.

import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from './skyhop-levels.ts';
import { STEP } from './skyhop-physics.ts';
import { raceProgress, finishOrder, raceOver, ordinal, FINISH_GRACE, RACE_CAP, type Racer } from './skyhop-race.ts';
import { createSkyhopSim, COUNT_RACE, RESULTS_T } from './skyhop-sim.ts';

const lv = LEVELS[0];
const racer = (id: number, over: Partial<Racer> = {}): Racer => ({ id, x: lv.start.x, y: 0, z: lv.start.z, cp: -1, done: false, ft: null, gems: 0, ...over });

test('raceProgress grows along the course: start < past a post < nearer the next post < finished', () => {
  const [c0, c1] = lv.checkpoints;
  const atStart = raceProgress(lv, racer(1));
  const atPost = raceProgress(lv, racer(1, { ...c0, cp: 0 }));
  const between = raceProgress(lv, racer(1, { x: c1.x, z: (c0.z + c1.z) / 2, cp: 0 }));
  const done = raceProgress(lv, racer(1, { done: true }));
  assert.ok(atStart < atPost && atPost < between && between < done, `${atStart} ${atPost} ${between} ${done}`);
  assert.equal(done, lv.checkpoints.length + 1);
  // standing at a post you have not touched counts only as the leg before it
  assert.ok(raceProgress(lv, racer(1, { ...c1, cp: 0 })) < 2);
});

test('finishOrder: arch time first (glimmers break a tie), then runners by progress', () => {
  const [c0, c1] = lv.checkpoints;
  const order = finishOrder(lv, [
    racer(1, { ...c0, cp: 0 }),
    racer(2, { done: true, ft: 61.2, gems: 4 }),
    racer(3, { ...c1, cp: 1 }),
    racer(4, { done: true, ft: 58.9 }),
    racer(5, { done: true, ft: 61.2, gems: 9 }),
    racer(6),
  ]);
  assert.deepEqual(order, [4, 5, 2, 3, 1, 6]);
  // same input in any order, same ranking
  assert.deepEqual(finishOrder(lv, [racer(6), racer(4, { done: true, ft: 58.9 }), racer(1, { ...c0, cp: 0 })]), [4, 1, 6]);
});

test('raceOver: all in, grace after the first finisher, or the cap', () => {
  assert.equal(raceOver([], 10, null), false);
  assert.equal(raceOver([{ done: true }, { done: true }], 40, 30), true);
  assert.equal(raceOver([{ done: true }, { done: false }], 30 + FINISH_GRACE - 1, 30), false);
  assert.equal(raceOver([{ done: true }, { done: false }], 30 + FINISH_GRACE, 30), true);
  assert.equal(raceOver([{ done: false }], RACE_CAP, null), true);
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 103].map(ordinal), ['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '103rd']);
});

// drive a sim runner straight to the arch: teleport just short of it, then walk in
function walkIn(sim, id) {
  const p = sim.world.players.get(id), g = sim.level().gate;
  Object.assign(p, { x: g.x, y: g.y + 0.2, z: g.z + 4, cp: sim.level().checkpoints.length - 1, vx: 0, vy: 0, vz: 0 });
  sim.applyInput(id, { x: 0, z: -1, j: 0, s: 0 });
}

test('race sim: countdown swallows input, arch order sets places, results hold then end the match', () => {
  let ended = 0;
  const sim = createSkyhopSim({ onEnd: () => ended++ });
  sim.startMatch({ humans: [{ id: 1, nick: 'A', color: '#f00' }, { id: 2, nick: 'B', color: '#0f0' }, { id: 3, nick: 'C', color: '#00f' }], settings: { level: 1 } });
  assert.equal(sim.world.level, 1);
  assert.equal(sim.world.phase, 'count');
  sim.applyInput(1, { x: 1, z: 0, j: 0, s: 0 });
  for (let i = 0; i < 30; i++) sim.step();
  const start = sim.level().start;
  assert.ok(Math.abs(sim.world.players.get(1).x - start.x) < 0.01, 'frozen during the countdown');
  for (let i = 0; i < COUNT_RACE / STEP; i++) sim.step();
  assert.equal(sim.world.phase, 'play');
  assert.ok(sim.snapshot().P.length === 3);
  walkIn(sim, 2);
  for (let i = 0; i < 60; i++) sim.step();
  walkIn(sim, 3);
  for (let i = 0; i < 60; i++) sim.step();
  const p2 = sim.world.players.get(2), p3 = sim.world.players.get(3);
  assert.ok(p2.done && p3.done && p2.ft < p3.ft);
  assert.equal(p2.place, 1);
  assert.equal(p3.place, 2);
  assert.equal(sim.world.phase, 'play', 'racer 1 still out on the course');
  for (let i = 0; i < FINISH_GRACE / STEP + 2; i++) sim.step();
  assert.equal(sim.world.phase, 'final');
  assert.deepEqual([1, 2, 3].map((id) => sim.world.players.get(id).place), [3, 1, 2]);
  const snap = sim.snapshot();
  assert.deepEqual(snap.P.map((r) => [r[0], r[11]]).sort((a, b) => a[0] - b[0]), [[1, 3], [2, 1], [3, 2]]);
  assert.equal(ended, 0);
  for (let i = 0; i < RESULTS_T / STEP + 2; i++) sim.step();
  assert.equal(ended, 1, 'match over after the results');
});

test('race sim: hop + twirl press counters act once per new press; leavers drop and late joiners start at the start', () => {
  const sim = createSkyhopSim();
  sim.startMatch({ humans: [{ id: 1, nick: 'A', color: '#f00' }], settings: {} });
  sim.applyInput(1, { x: 0, z: 0, j: 5, s: 2 });
  for (let i = 0; i < COUNT_RACE / STEP + 10; i++) sim.step();
  const p = sim.world.players.get(1);
  assert.ok(p.ground, 'old presses never fire at GO');
  sim.applyInput(1, { x: 0, z: 0, j: 6, s: 3 });
  sim.step();
  const ev = sim.snapshot().ev.map((e) => e[0]);
  assert.ok(ev.includes('j') && ev.includes('s'));
  sim.applyInput(1, { x: 'junk', z: NaN, j: 6, s: 3 });
  for (let i = 0; i < 5; i++) sim.step();
  assert.ok(!(sim.snapshot().ev ?? []).some((e) => e[0] === 'j' || e[0] === 's'), 'same counters, nothing new');
  assert.equal(p.mx, 0);
  sim.syncRoster([{ id: 7, nick: 'Late', color: '#fff' }]);
  assert.deepEqual([...sim.world.players.keys()], [7]);
  const late = sim.world.players.get(7);
  assert.ok(Math.hypot(late.x - sim.level().start.x, late.z - sim.level().start.z) < 0.01);
});

test('solo run: short countdown, the arch ends the run with a time and the results stay up', () => {
  let ended = 0;
  const sim = createSkyhopSim({ onEnd: () => ended++ });
  sim.startSolo(2);
  assert.equal(sim.world.mode, 'solo');
  for (let i = 0; i < 90; i++) sim.step();
  assert.equal(sim.world.phase, 'play');
  walkIn(sim, 0);
  for (let i = 0; i < 90; i++) sim.step();
  const me = sim.world.players.get(0);
  assert.ok(me.done && me.ft > 0);
  assert.equal(sim.world.phase, 'final');
  for (let i = 0; i < 1200; i++) sim.step();
  assert.equal(sim.world.phase, 'final');
  assert.equal(ended, 0);
});

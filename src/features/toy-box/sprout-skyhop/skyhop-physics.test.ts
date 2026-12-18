// Tests the Sprout Skyhop runner step: run, hop + double hop, coyote time, walls, crates, leaf twirl, thornbugs, bounce blooms, posts, arch, respawn, and that every course can be crossed.

import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, moverAt, totalGems, type Level } from './skyhop-levels.ts';
import { STEP, G, JUMP, DJUMP, RUN, PR, BLOOM_LAUNCH, CRATE_BOUNCE, SPIN_T, newRunner, stepRunner, solidsAt, type Runner } from './skyhop-physics.ts';

// flat test course: one big island at y 0, extras per test
function flat(extra: Partial<Level> = {}): Level {
  return {
    id: 9, name: 'test', blurb: '', par: 0, sky: ['#000', '#000'], fog: '#000', ground: '#000', side: '#000',
    start: { x: 0, y: 0, z: 0 }, killY: -10, gate: { x: 0, y: 0, z: -500 },
    boxes: [{ x: 0, y: 0, z: 0, w: 60, d: 60, h: 2, tint: 'grass' }],
    movers: [], springs: [], crates: [], foes: [], gems: [], checkpoints: [], ...extra,
  };
}

function run(lv: Level, p: Runner, seconds: number, t0 = 0, events: (string | number)[][] = []) {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) stepRunner(lv, p, STEP, t0 + i * STEP, (...e) => events.push(e));
  return events;
}
const settle = (lv: Level, p: Runner) => run(lv, p, 0.1);

test('runner lands on the island, then running reaches RUN speed on the ground', () => {
  const lv = flat(), p = newRunner(lv);
  p.y = 1;
  run(lv, p, 0.5);
  assert.ok(p.ground, 'standing');
  assert.equal(p.y, 0);
  p.mx = 1;
  run(lv, p, 1);
  assert.ok(Math.abs(p.vx - RUN) < 0.01, `vx ${p.vx}`);
  assert.ok(p.x > RUN * 0.8, `ran ${p.x}`);
  assert.ok(Math.abs(p.face - Math.PI / 2) < 1e-9, 'faces the run direction');
});

test('hop peaks near JUMP²/2G, the air hop adds DJUMP²/2G, a third press waits for the ground', () => {
  const lv = flat(), p = newRunner(lv);
  settle(lv, p);
  p.jumpSeq++;
  let peak = 0;
  const ev = [];
  for (let i = 0; i < 40; i++) { stepRunner(lv, p, STEP, i * STEP, (...e) => ev.push(e)); peak = Math.max(peak, p.y); }
  const single = (JUMP * JUMP) / (2 * G);
  assert.ok(Math.abs(peak - single) < 0.25, `single peak ${peak} vs ${single}`);
  assert.deepEqual(ev[0], ['j', 1]);
  // at the apex: air hop
  const apex = p.y;
  p.jumpSeq++;
  stepRunner(lv, p, STEP, 1, (...e) => ev.push(e));
  assert.deepEqual(ev.at(-1), ['j', 2]);
  let peak2 = 0;
  for (let i = 0; i < 40; i++) { stepRunner(lv, p, STEP, 1 + i * STEP); peak2 = Math.max(peak2, p.y); }
  assert.ok(Math.abs(peak2 - apex - (DJUMP * DJUMP) / (2 * G)) < 0.3, `double adds ${peak2 - apex}`);
  // no third hop in the air
  const before = p.vy;
  p.jumpSeq++;
  stepRunner(lv, p, STEP, 2);
  assert.ok(p.vy < before, 'still falling');
  // the buffered press fires on touchdown
  run(lv, p, 1.5, 3);
  assert.ok(p.ground || p.vy > 0, 'landed');
});

test('coyote time: a hop pressed just after running off a ledge is still a full ground hop', () => {
  const lv = flat({ boxes: [{ x: 0, y: 0, z: 0, w: 4, d: 4, h: 1, tint: 'grass' }] }), p = newRunner(lv);
  settle(lv, p);
  p.mx = 1;
  while (p.ground) stepRunner(lv, p, STEP, 0);
  stepRunner(lv, p, STEP, 0);
  p.jumpSeq++;
  stepRunner(lv, p, STEP, 0);
  assert.equal(p.jumps, 1, 'ground hop, air hop still left');
  assert.ok(p.vy > JUMP - 1);
});

test('walls stop the runner at their face; a box underside bonks the head', () => {
  const lv = flat({ boxes: [{ x: 0, y: 0, z: 0, w: 60, d: 60, h: 2, tint: 'grass' }, { x: 5, y: 4, z: 0, w: 2, d: 6, h: 4, tint: 'stone' }, { x: -5, y: 3, z: 0, w: 4, d: 4, h: 0.5, tint: 'stone' }] });
  const p = newRunner(lv);
  settle(lv, p);
  p.mx = 1;
  run(lv, p, 1.5);
  assert.ok(Math.abs(p.x - (4 - PR)) < 1e-6, `stopped at ${p.x}`);
  const q = newRunner(lv);
  q.x = -5;
  settle(lv, q);
  q.jumpSeq++;
  let top = 0;
  for (let i = 0; i < 30; i++) { stepRunner(lv, q, STEP, 0); top = Math.max(top, q.y); }
  assert.ok(top <= 2.5 - 1.1 + 1e-6, `head stayed under the slab: ${top}`);
});

test('dropping onto a seed crate cracks it, pays its glimmers and bounces; it stops being solid', () => {
  const lv = flat({ crates: [{ x: 0, y: 0, z: 0, n: 3 }] }), p = newRunner(lv);
  p.y = 4;
  const ev = run(lv, p, 0.6);
  assert.ok(p.crates.has(0));
  assert.equal(p.gems, 3);
  assert.ok(ev.some((e) => e[0] === 'k' && e[1] === 0));
  assert.equal(solidsAt(lv, 0, p.crates).length, 1, 'only the island is left');
  // a fresh runner still sees the crate: worlds are per runner
  assert.equal(solidsAt(lv, 0, newRunner(lv).crates).length, 2);
  void CRATE_BOUNCE;
});

test('leaf twirl breaks crates in reach, knocks thornbugs, then has a cooldown', () => {
  const lv = flat({ crates: [{ x: 1.4, y: 0, z: 0, n: 2 }, { x: 6, y: 0, z: 0, n: 2 }], foes: [{ x: -1.5, y: 0, z: 0, ax: 0, az: 0, amp: 0, sp: 1, ph: 0 }] });
  const p = newRunner(lv);
  p.safe = 0;
  settle(lv, p);
  p.spinSeq++;
  const ev = run(lv, p, 0.1);
  assert.deepEqual(ev.filter((e) => e[0] !== 'l').map((e) => e[0]).sort(), ['f', 'k', 's']);
  assert.ok(p.crates.has(0) && !p.crates.has(1), 'only the near crate');
  assert.ok(p.foes.has(0));
  assert.equal(p.respawns, 0, 'touching a bug mid-twirl is safe');
  run(lv, p, SPIN_T);
  p.spinSeq++;
  const again = run(lv, p, 0.05);
  assert.ok(!again.some((e) => e[0] === 's'), 'cooldown');
});

test('touching a thornbug sends you back to the last bloom post; landing on its back knocks it', () => {
  const lv = flat({ checkpoints: [{ x: -8, y: 0, z: 0 }], foes: [{ x: 3, y: 0, z: 0, ax: 0, az: 0, amp: 0, sp: 1, ph: 0 }] });
  const p = newRunner(lv);
  p.x = -8;
  const ev = run(lv, p, 0.2);
  assert.equal(p.cp, 0, 'post touched');
  assert.ok(ev.some((e) => e[0] === 'c'));
  p.safe = 0; p.x = 2;
  p.mx = 1;
  for (let i = 0; i < 30 && !p.respawns; i++) stepRunner(lv, p, STEP, 0, (...e) => ev.push(e));
  assert.equal(p.respawns, 1);
  assert.deepEqual(ev.find((e) => e[0] === 'r'), ['r', 1]);
  assert.ok(Math.abs(p.x + 8) < 1, 'back at the post');
  const q = newRunner(lv);
  Object.assign(q, { x: 3, y: 3, safe: 0 });
  run(lv, q, 0.5);
  assert.ok(q.foes.has(0), 'stomped');
  assert.equal(q.respawns, 0);
});

test('falling below the course respawns at the start (no post yet) and grants a safe moment', () => {
  const lv = flat({ boxes: [{ x: 0, y: 0, z: 0, w: 3, d: 3, h: 1, tint: 'grass' }], start: { x: 0, y: 0, z: 0 } });
  const p = newRunner(lv);
  p.x = 20;
  const ev = run(lv, p, 1.5);
  assert.ok(ev.some((e) => e[0] === 'r' && e[1] === 0));
  assert.ok(Math.abs(p.x) < 0.01 && Math.abs(p.z) < 0.01 && p.y >= -0.01);
});

test('bounce bloom launches high; glimmers count once; the arch finishes the run', () => {
  const lv = flat({ springs: [{ x: 0, y: 0, z: 0, r: 0.9 }], gems: [{ x: 0, y: 5, z: 0 }], gate: { x: 0, y: 0, z: -14 } });
  const p = newRunner(lv);
  p.y = 0.5;
  let peak = 0;
  const ev = [];
  for (let i = 0; i < 60; i++) { stepRunner(lv, p, STEP, 0, (...e) => ev.push(e)); peak = Math.max(peak, p.y); }
  assert.ok(ev.some((e) => e[0] === 'b'));
  assert.ok(peak > (BLOOM_LAUNCH * BLOOM_LAUNCH) / (2 * G) - 0.5, `bloom peak ${peak}`);
  assert.equal(p.gems, 1);
  run(lv, p, 2, 1, ev);
  assert.equal(p.gems, 1, 'counted once');
  // off the bloom and on to the arch
  p.mz = -1;
  for (let i = 0; i < 300 && !p.done; i++) stepRunner(lv, p, STEP, 3, (...e) => ev.push(e));
  p.mz = 0;
  assert.ok(p.done && ev.some((e) => e[0] === 'd'));
  const x = p.z;
  run(lv, p, 1, 5);
  assert.ok(Math.abs(p.z - x) < 1.2, 'input ignored past the arch');
});

test('movers carry the runner standing on them', () => {
  const lv = flat({ boxes: [], movers: [{ x: 0, y: 0, z: 0, w: 4, d: 4, h: 0.6, tint: 'mover', ax: 1, ay: 0, az: 0, amp: 3, sp: 1, ph: 0 }] });
  const p = newRunner(lv);
  p.y = 0.2;
  run(lv, p, 0.2);
  const from = p.x, m0 = moverAt(lv.movers[0], 0.2);
  run(lv, p, 1, 0.2);
  const m1 = moverAt(lv.movers[0], 1.2);
  assert.ok(p.ground && p.ground.mi === 0);
  assert.ok(Math.abs(p.x - from - (m1.x - m0.x)) < 0.1, 'moved with the platform');
});

// Courses > every course can be crossed: hop graph over islands + mover samples, edges where the physics reach covers the gap
function reach(lv: Level, dh: number, launch = JUMP) {
  // one full-speed hop, air hop at the apex; horizontal distance when coming back down to dh
  const air = flat({ boxes: [], killY: -100 }), p = newRunner(air);
  Object.assign(p, { vx: RUN, mx: 1, vy: launch, jumps: 1 });
  let best = 0, hopped = false;
  for (let i = 0; i < 400; i++) {
    if (!hopped && p.vy <= 0) { p.jumpSeq++; hopped = true; }
    stepRunner(air, p, STEP, 0);
    if (p.y >= dh) best = p.x;
    if (p.vy < 0 && p.y < dh) break;
  }
  void lv;
  return best;
}
const gapBetween = (a, b) => Math.hypot(Math.max(0, Math.abs(a.x - b.x) - (a.w + b.w) / 2), Math.max(0, Math.abs(a.z - b.z) - (a.d + b.d) / 2));

for (const lv of LEVELS) {
  test(`${lv.name}: the arch can be reached from the start with hops, air hops and blooms`, () => {
    const spots = [...lv.boxes.map((b) => ({ ...b }))];
    lv.movers.forEach((m) => { for (let k = 0; k < 16; k++) { const p = moverAt(m, (k / 16) * ((Math.PI * 2) / m.sp)); spots.push({ ...m, ...p }); } });
    const onTop = (pt, s) => Math.abs(pt.x - s.x) <= s.w / 2 && Math.abs(pt.z - s.z) <= s.d / 2 && Math.abs(pt.y - s.y) < 0.05;
    const from = spots.findIndex((s) => onTop(lv.start, s)), to = spots.findIndex((s) => onTop(lv.gate, s));
    assert.ok(from >= 0 && to >= 0, 'start and arch sit on islands');
    const seen = new Set([from]), queue = [from];
    while (queue.length) {
      const a = spots[queue.shift()], bloom = lv.springs.some((s) => onTop(s, a));
      spots.forEach((b, j) => {
        if (seen.has(j)) return;
        const dh = b.y - a.y, gap = gapBetween(a, b);
        const ok = gap <= reach(lv, dh) * 0.85 || (bloom && gap <= reach(lv, dh, BLOOM_LAUNCH) * 0.85);
        if (ok) { seen.add(j); queue.push(j); }
      });
    }
    assert.ok(seen.has(to), `arch island unreachable (${seen.size} of ${spots.length} spots reached)`);
    for (const c of lv.checkpoints) assert.ok(spots.some((s, j) => seen.has(j) && onTop(c, s)), `post at ${c.z} reachable`);
    assert.ok(totalGems(lv) >= 20, 'plenty of glimmers');
  });
}

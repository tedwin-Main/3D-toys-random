// Steps one Sprout Skyhop runner (run, hop, double hop, leaf twirl, crates, glimmers, thornbugs, bounce blooms, bloom posts, sky arch, fall respawn) with no rendering; same code on the page and on the relay server.

import { moverAt, foeAt, type Level } from './skyhop-levels.ts';

export const STEP = 1 / 60;
// single hop peaks JUMP² / 2G ≈ 2.6 m, double hop adds DJUMP² / 2G ≈ 1.8 m
export const PR = 0.4, PH = 1.1, G = 30, RUN = 8.5, JUMP = 12.5, DJUMP = 10.5;
export const BLOOM_LAUNCH = 21, CRATE_BOUNCE = 9, STOMP_BOUNCE = 10;
// leaf twirl: active window, cooldown after, reach from the body center
export const SPIN_T = 0.45, SPIN_CD = 0.25, SPIN_R = 1.5;
export const COYOTE = 0.1, JUMP_BUFFER = 0.12, SAFE_T = 1.2;
export const GEM_R = 0.9, FOE_R = 0.55, FOE_H = 0.9, POST_R = 1.8, GATE_R = 2.2, CRATE = 1;

// solid under or beside the runner this step: static island, mover (mi >= 0) or seed crate (ci >= 0)
export type Solid = { x: number; y: number; z: number; w: number; d: number; h: number; mi: number; ci: number };
export type Runner = {
  id: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; face: number;
  ground: Solid | null; jumps: number; coyote: number; buffer: number; spinT: number; spinCd: number; safe: number;
  mx: number; mz: number; jumpSeq: number; lastJump: number; spinSeq: number; lastSpin: number;
  gems: number; cp: number; respawns: number; done: boolean;
  crates: Set<number>; got: Set<number>; foes: Set<number>;
};
export type Emit = (type: string, ...args: number[]) => void;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const quiet: Emit = () => {};

export function newRunner(lv: Level, id = 0): Runner {
  return {
    id, x: lv.start.x, y: lv.start.y, z: lv.start.z, vx: 0, vy: 0, vz: 0, face: Math.PI,
    ground: null, jumps: 0, coyote: 0, buffer: 0, spinT: 0, spinCd: 0, safe: 0,
    mx: 0, mz: 0, jumpSeq: 0, lastJump: 0, spinSeq: 0, lastSpin: 0,
    gems: 0, cp: -1, respawns: 0, done: false,
    crates: new Set(), got: new Set(), foes: new Set(),
  };
}

// Collision > every solid at time t: islands, movers where they are now, crates this runner has not broken
export function solidsAt(lv: Level, t: number, broken: Set<number> = new Set()): Solid[] {
  const out: Solid[] = lv.boxes.map((b) => ({ x: b.x, y: b.y, z: b.z, w: b.w, d: b.d, h: b.h, mi: -1, ci: -1 }));
  lv.movers.forEach((m, mi) => { const p = moverAt(m, t); out.push({ x: p.x, y: p.y, z: p.z, w: m.w, d: m.d, h: m.h, mi, ci: -1 }); });
  lv.crates.forEach((c, ci) => { if (!broken.has(ci)) out.push({ x: c.x, y: c.y + CRATE, z: c.z, w: CRATE, d: CRATE, h: CRATE, mi: -1, ci }); });
  return out;
}

// Collision > push a standing cylinder (radius PR, height PH) out of every box it overlaps from the side
export function pushOutSides(p: Pick<Runner, 'x' | 'y' | 'z'>, solids: Solid[]) {
  for (const q of solids) {
    if (p.y >= q.y - 0.05 || p.y + PH <= q.y - q.h) continue;
    const hx = q.w / 2, hz = q.d / 2;
    const cx = clamp(p.x, q.x - hx, q.x + hx), cz = clamp(p.z, q.z - hz, q.z + hz), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
    if (d >= PR) continue;
    if (d > 1e-4) { p.x = cx + (dx / d) * PR; p.z = cz + (dz / d) * PR; continue; }
    // center inside the box: leave by the nearer side
    const ox = hx - Math.abs(p.x - q.x), oz = hz - Math.abs(p.z - q.z);
    if (ox < oz) p.x = q.x + Math.sign(p.x - q.x || 1) * (hx + PR);
    else p.z = q.z + Math.sign(p.z - q.z || 1) * (hz + PR);
  }
}

// Collision > feet over a box top (a little grace past the edge so ledges feel fair)
const over = (p: Pick<Runner, 'x' | 'z'>, q: Solid, grace = PR * 0.5) => Math.abs(p.x - q.x) <= q.w / 2 + grace && Math.abs(p.z - q.z) <= q.d / 2 + grace;

// Collision > land on a top when falling through it this step, or bonk a head on an underside; returns the solid landed on
export function landOrBump(p: Runner, prevY: number, solids: Solid[]): Solid | null {
  let landed: Solid | null = null;
  for (const q of solids) {
    if (!over(p, q)) continue;
    if (p.vy <= 0 && prevY >= q.y - 0.1 && p.y <= q.y && (!landed || q.y > landed.y)) landed = q;
    const bottom = q.y - q.h;
    if (p.vy > 0 && prevY + PH <= bottom + 0.05 && p.y + PH > bottom) { p.y = bottom - PH; p.vy = 0; }
  }
  if (landed) { p.y = landed.y; p.vy = 0; }
  return landed;
}

export function breakCrate(lv: Level, p: Runner, ci: number, emit: Emit) {
  if (p.crates.has(ci)) return false;
  p.crates.add(ci);
  p.gems += lv.crates[ci].n;
  emit('k', ci);
  return true;
}

export function knockFoe(p: Runner, fi: number, emit: Emit) {
  if (p.foes.has(fi)) return false;
  p.foes.add(fi);
  emit('f', fi);
  return true;
}

// back to the last bloom post touched (or the start), still for a moment, thornbugs can't hurt yet
export function respawn(lv: Level, p: Runner, emit: Emit, why = 0) {
  const at = p.cp >= 0 ? lv.checkpoints[p.cp] : lv.start;
  Object.assign(p, { x: at.x, y: at.y + 0.05, z: at.z, vx: 0, vy: 0, vz: 0, ground: null, jumps: 0, coyote: 0, buffer: 0, spinT: 0, safe: SAFE_T });
  p.respawns++;
  emit('r', why);
}

// Twirl > everything inside the leaf ring this step: crates break, thornbugs get knocked away
export function twirlHits(lv: Level, p: Runner, t: number, emit: Emit) {
  const cy = p.y + PH / 2;
  lv.crates.forEach((c, ci) => {
    if (p.crates.has(ci)) return;
    if (Math.hypot(c.x - p.x, c.z - p.z) <= SPIN_R + CRATE / 2 && Math.abs(c.y + CRATE / 2 - cy) < 1.3) breakCrate(lv, p, ci, emit);
  });
  lv.foes.forEach((f, fi) => {
    if (p.foes.has(fi)) return;
    const q = foeAt(f, t);
    if (Math.hypot(q.x - p.x, q.z - p.z) <= SPIN_R + FOE_R && Math.abs(q.y + FOE_H / 2 - cy) < 1.3) knockFoe(p, fi, emit);
  });
}

// Foes > touching a thornbug: falling onto its back knocks it, anything else sends you back to the post
function foeContact(lv: Level, p: Runner, prevY: number, t: number, emit: Emit) {
  for (let fi = 0; fi < lv.foes.length; fi++) {
    if (p.foes.has(fi)) continue;
    const q = foeAt(lv.foes[fi], t);
    if (Math.hypot(q.x - p.x, q.z - p.z) >= PR + FOE_R || p.y >= q.y + FOE_H || p.y + PH <= q.y) continue;
    if (p.vy < 0 && prevY >= q.y + FOE_H * 0.5) {
      knockFoe(p, fi, emit);
      Object.assign(p, { vy: STOMP_BOUNCE, jumps: 1, ground: null });
      continue;
    }
    if (p.safe > 0 || p.spinT > 0) continue;
    respawn(lv, p, emit, 1);
    return;
  }
}

function pickups(lv: Level, p: Runner, emit: Emit) {
  const cy = p.y + PH / 2;
  lv.gems.forEach((g, gi) => {
    if (p.got.has(gi) || Math.hypot(g.x - p.x, g.y - cy, g.z - p.z) > GEM_R) return;
    p.got.add(gi); p.gems++;
    emit('g', gi);
  });
  lv.checkpoints.forEach((c, i) => {
    if (i > p.cp && Math.hypot(c.x - p.x, c.z - p.z) < POST_R && Math.abs(c.y - p.y) < 2.5) { p.cp = i; emit('c', i); }
  });
  const g = lv.gate;
  if (!p.done && Math.hypot(g.x - p.x, g.z - p.z) < GATE_R && Math.abs(g.y - p.y) < 3) { p.done = true; emit('d'); }
}

/**
 * One fixed step for one runner at sim time t (movers + thornbugs move with t).
 * Input on p: mx, mz (world-space move, length <= 1), jumpSeq / spinSeq press counters.
 * Events: j hop [1|2], s twirl, k crate [index], f thornbug knocked [index], b bloom bounce, g glimmer [index], c bloom post [index], r respawn [0 fall | 1 thornbug], d reached the arch, l landed
 */
export function stepRunner(lv: Level, p: Runner, dt: number, t: number, emit: Emit = quiet) {
  const onGround = !!p.ground;
  p.safe = Math.max(0, p.safe - dt);
  p.spinT = Math.max(0, p.spinT - dt);
  p.spinCd = Math.max(0, p.spinCd - dt);
  p.buffer = Math.max(0, p.buffer - dt);
  p.coyote = onGround ? COYOTE : Math.max(0, p.coyote - dt);
  if (p.jumpSeq !== p.lastJump) { p.lastJump = p.jumpSeq; if (!p.done) p.buffer = JUMP_BUFFER; }
  if (p.spinSeq !== p.lastSpin) {
    p.lastSpin = p.spinSeq;
    if (!p.done && p.spinT <= 0 && p.spinCd <= 0) { p.spinT = SPIN_T; p.spinCd = SPIN_T + SPIN_CD; emit('s'); }
  }

  // run: quick grip on the ground, softer steering in the air, coast to a stop past the arch
  let mx = p.done ? 0 : p.mx, mz = p.done ? 0 : p.mz;
  const ml = Math.hypot(mx, mz);
  if (ml > 1) { mx /= ml; mz /= ml; }
  const k = 1 - Math.exp(-dt * (onGround ? 14 : 5));
  p.vx += (mx * RUN - p.vx) * k; p.vz += (mz * RUN - p.vz) * k;
  if (ml > 0.15) p.face = Math.atan2(mx, mz);

  // hop: from the ground (or just after leaving it), else the one air hop
  if (p.buffer > 0) {
    if (onGround || p.coyote > 0) { p.vy = JUMP; p.jumps = 1; emit('j', 1); p.buffer = 0; p.coyote = 0; p.ground = null; }
    else if (p.jumps < 2) { p.vy = DJUMP; p.jumps = 2; emit('j', 2); p.buffer = 0; }
  }

  // ride the mover under the feet (all three axes)
  if (p.ground && p.ground.mi >= 0) {
    const m = lv.movers[p.ground.mi], a = moverAt(m, t), b = moverAt(m, t + dt);
    p.x += b.x - a.x; p.y += b.y - a.y; p.z += b.z - a.z;
  }
  const solids = solidsAt(lv, t + dt, p.crates);
  p.x += p.vx * dt; p.z += p.vz * dt;
  pushOutSides(p, solids);

  // fall: a twirl in the air floats a little
  const prevY = p.y, floating = p.spinT > 0 && p.vy < 0;
  p.vy = Math.max(p.vy - G * (floating ? 0.45 : 1) * dt, floating ? -6 : -40);
  p.y += p.vy * dt;
  const falling = p.vy;
  const landed = landOrBump(p, prevY, solids);
  p.ground = null;
  if (landed && landed.ci >= 0 && falling < -2) {
    // dropping onto a crate cracks it and bounces you
    breakCrate(lv, p, landed.ci, emit);
    Object.assign(p, { vy: CRATE_BOUNCE, jumps: 1 });
  } else if (landed) {
    if (!onGround) emit('l');
    p.ground = landed; p.jumps = 0;
    const bloom = lv.springs.findIndex((s) => Math.abs(s.y - landed.y) < 0.05 && Math.hypot(s.x - p.x, s.z - p.z) < s.r);
    if (bloom >= 0) { Object.assign(p, { vy: BLOOM_LAUNCH, jumps: 1, ground: null, coyote: 0 }); emit('b', bloom); }
  }

  if (p.spinT > 0) twirlHits(lv, p, t + dt, emit);
  foeContact(lv, p, prevY, t + dt, emit);
  pickups(lv, p, emit);
  if (p.y < lv.killY) respawn(lv, p, emit, 0);
}

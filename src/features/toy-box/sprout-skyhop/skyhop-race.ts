// Ranks Sprout Skyhop racers: finishers by arch time, everyone still running by how far along the course they are; decides when a race is over.

import type { Level, Point } from './skyhop-levels.ts';

// a race keeps going this long after the first racer reaches the arch, and never past the cap
export const FINISH_GRACE = 30, RACE_CAP = 300;

export type Racer = { id: number; x: number; y: number; z: number; cp: number; done: boolean; ft: number | null; gems: number };

const dist = (a: Point, b: Pick<Point, 'x' | 'z'>) => Math.hypot(a.x - b.x, a.z - b.z);

/** course progress: posts passed + share of the leg toward the next post (the arch after the last one); a finisher scores posts + 1 */
export function raceProgress(lv: Level, r: Pick<Racer, 'x' | 'z' | 'cp' | 'done'>) {
  const path = [lv.start, ...lv.checkpoints, lv.gate];
  if (r.done) return path.length - 1;
  const leg = Math.max(-1, Math.min(r.cp, lv.checkpoints.length - 1)) + 1;
  const a = path[leg], b = path[leg + 1];
  const share = 1 - dist(b, r) / Math.max(1e-6, dist(b, a));
  return leg + Math.max(0, Math.min(0.999, share));
}

/** ids in finishing order: arch time first (more glimmers breaks a tie), then the rest by progress; same input, same order */
export function finishOrder(lv: Level, racers: Racer[]) {
  const done = racers.filter((r) => r.done && r.ft != null).sort((a, b) => a.ft - b.ft || b.gems - a.gems || a.id - b.id);
  const running = racers.filter((r) => !(r.done && r.ft != null))
    .map((r) => ({ r, prog: raceProgress(lv, r) }))
    .sort((a, b) => b.prog - a.prog || b.r.gems - a.r.gems || a.r.id - b.r.id)
    .map(({ r }) => r);
  return [...done, ...running].map((r) => r.id);
}

/** race over: everyone reached the arch, the grace after the first finisher ran out, or the cap */
export function raceOver(racers: Pick<Racer, 'done'>[], raceTime: number, firstFinish: number | null) {
  if (!racers.length) return false;
  if (racers.every((r) => r.done)) return true;
  if (firstFinish != null && raceTime - firstFinish >= FINISH_GRACE) return true;
  return raceTime >= RACE_CAP;
}

// 1 > 1st, 2 > 2nd, 11 > 11th
export const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

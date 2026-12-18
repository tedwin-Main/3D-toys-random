// Holds the three handmade Sprout Skyhop courses as plain data (islands, movers, bounce blooms, seed crates, glimmers, thornbugs, bloom posts, sky arch); shared by the page, the sim and the relay server.

// box: x, z = center, y = top surface, w / d = size along x / z, h = thickness below the top
export type Box = { x: number; y: number; z: number; w: number; d: number; h: number; tint: string };
// mover: a box that swings along (ax, ay, az) by amp, sin(sp * t + ph)
export type Mover = Box & { ax: number; ay: number; az: number; amp: number; sp: number; ph: number };
// bounce bloom: launches anyone who lands on it; y = top of the island under it
export type Spring = { x: number; y: number; z: number; r: number };
// seed crate: 1 m cube resting on y, n glimmers inside
export type Crate = { x: number; y: number; z: number; n: number };
// thornbug: patrols base + (ax, az) * amp * sin(sp * t + ph), feet on y
export type Foe = { x: number; y: number; z: number; ax: number; az: number; amp: number; sp: number; ph: number };
export type Point = { x: number; y: number; z: number };
export type Level = {
  id: number; name: string; blurb: string; par: number;
  sky: [string, string]; fog: string; ground: string; side: string;
  start: Point; killY: number; gate: Point;
  boxes: Box[]; movers: Mover[]; springs: Spring[]; crates: Crate[]; foes: Foe[]; gems: Point[]; checkpoints: Point[];
};

const noBoxes = (): Box[] => [];
const noMovers = (): Mover[] => [];
const noSprings = (): Spring[] => [];
const noCrates = (): Crate[] => [];
const noFoes = (): Foe[] => [];
const noPoints = (): Point[] => [];

// Level > builder: short helpers so each course reads as a walk from start to arch
function course(meta: Pick<Level, 'id' | 'name' | 'blurb' | 'par' | 'sky' | 'fog' | 'ground' | 'side' | 'killY'>, build: (b: ReturnType<typeof builder>) => void): Level {
  const b = builder();
  build(b);
  return { ...meta, ...b.out };
}

function builder() {
  const out = { start: { x: 0, y: 0, z: 4 }, gate: { x: 0, y: 0, z: 0 }, boxes: noBoxes(), movers: noMovers(), springs: noSprings(), crates: noCrates(), foes: noFoes(), gems: noPoints(), checkpoints: noPoints() };
  return {
    out,
    start(x: number, y: number, z: number) { out.start = { x, y, z }; },
    gate(x: number, y: number, z: number) { out.gate = { x, y, z }; },
    box(x: number, y: number, z: number, w: number, d: number, tint = 'grass', h = 3) { out.boxes.push({ x, y, z, w, d, h, tint }); },
    mover(x: number, y: number, z: number, w: number, d: number, [ax, ay, az]: number[], amp: number, sp: number, ph = 0) { out.movers.push({ x, y, z, w, d, h: 0.6, tint: 'mover', ax, ay, az, amp, sp, ph }); },
    spring(x: number, y: number, z: number) { out.springs.push({ x, y, z, r: 0.9 }); },
    crate(x: number, y: number, z: number, n = 2) { out.crates.push({ x, y, z, n }); },
    foe(x: number, y: number, z: number, [ax, az]: number[], amp: number, sp = 1, ph = 0) { out.foes.push({ x, y, z, ax, az, amp, sp, ph }); },
    gem(x: number, y: number, z: number) { out.gems.push({ x, y: y + 1, z }); },
    // row of glimmers from a to b (inclusive), floating 1 m over y
    gems(x0: number, z0: number, x1: number, z1: number, y: number, n: number) {
      for (let i = 0; i < n; i++) { const k = n === 1 ? 0 : i / (n - 1); out.gems.push({ x: x0 + (x1 - x0) * k, y: y + 1, z: z0 + (z1 - z0) * k }); }
    },
    checkpoint(x: number, y: number, z: number) { out.checkpoints.push({ x, y, z }); },
  };
}

// Level 1 > Clover Steps: meadow islands, first crates, one thornbug per island, a step that needs the double jump
const cloverSteps = course({
  id: 0, name: 'Clover Steps', blurb: 'Meadow islands in the morning sun. Learn the hop, the double hop and the leaf twirl.', par: 55,
  sky: ['#8fd3ff', '#fff4d6'], fog: '#cfeaff', ground: '#6cc94f', side: '#a8714a', killY: -12,
}, (b) => {
  b.start(0, 0, 5);
  b.box(0, 0, 0, 12, 16);
  b.gems(0, -1, 0, -5, 0, 3);
  b.crate(3.5, 0, -4); b.crate(-3.5, 0, -4);
  b.box(0, 0, -16, 10, 10);
  b.gems(-3, -16, 3, -16, 0, 4);
  b.crate(0, 0, -19, 3);
  b.box(0, 1.5, -26, 6, 6, 'stone');
  b.box(0, 1.5, -37, 12, 10);
  b.checkpoint(0, 1.5, -34);
  b.foe(0, 1.5, -39, [1, 0], 3.5, 1.1);
  b.crate(-4.5, 1.5, -40); b.crate(4.5, 1.5, -40, 3);
  // stepping stones
  b.box(-2, 1.5, -46, 3, 3, 'stone'); b.gem(-2, 1.5, -46);
  b.box(1.5, 2, -51, 3, 3, 'stone'); b.gem(1.5, 2, -51);
  b.box(-1, 2.5, -56, 3, 3, 'stone'); b.gem(-1, 2.5, -56);
  b.box(0, 1, -66, 12, 12);
  b.foe(3, 1, -66, [0, 1], 3.5, 0.9);
  b.crate(-3.5, 1, -63); b.crate(-4.5, 1, -68); b.crate(-3.5, 1, -68, 1);
  b.gems(2, -62, 2, -70, 1, 3);
  b.mover(0, 1, -78, 4, 4, [1, 0, 0], 3, 0.9);
  b.gem(0, 1.5, -78);
  b.box(0, 2, -90, 10, 10);
  b.checkpoint(0, 2, -88);
  b.crate(3, 2, -92, 3);
  // tall step: a single hop tops out around 2.6 m, this one is 3.5 m up
  b.box(0, 5.5, -100, 6, 6, 'stone');
  b.gem(0, 5.5, -100);
  b.box(0, 7, -112, 14, 14);
  b.foe(0, 7, -110, [1, 0], 4, 1.2);
  b.gems(-4, -108, 4, -108, 7, 3);
  b.gate(0, 7, -116);
});

// Level 2 > Mushroom Hollow: bounce blooms, a log bridge, a lift, a turn to the east and a bloom up to the arch
const mushroomHollow = course({
  id: 1, name: 'Mushroom Hollow', blurb: 'Dusky woods of giant caps. Bounce blooms, a rope-free log bridge and a lazy lift.', par: 70,
  sky: ['#6b5bd6', '#ffb4c8'], fog: '#c7a8e8', ground: '#4fbf8a', side: '#7a5a8c', killY: -10,
}, (b) => {
  b.start(0, 0, 4);
  b.box(0, 0, 0, 10, 14);
  b.crate(3, 0, 1); b.crate(-3, 0, 1);
  b.gems(0, 2, 0, -2, 0, 2);
  b.spring(0, 0, -5);
  b.box(0, 7, -13, 8, 8, 'mush');
  b.gem(0, 7, -11); b.crate(2.5, 7, -15, 3);
  b.box(0, 7, -25, 1.8, 6, 'wood', 0.6);
  b.gems(0, -23, 0, -27, 7, 3);
  b.box(0, 7, -34, 10, 8);
  b.checkpoint(0, 7, -32);
  b.foe(0, 7, -34, [1, 0], 3.5, 1.2);
  b.foe(0, 7, -37, [1, 0], 3.5, 1.2, Math.PI);
  b.mover(4, 4, -44, 4, 4, [0, 1, 0], 3, 0.8);
  b.gem(4, 7.5, -44);
  b.box(6, 10, -54, 8, 8, 'mush');
  b.crate(4, 10, -52); b.crate(8, 10, -52); b.crate(6, 10, -55, 3);
  b.foe(6, 10, -56, [1, 0], 2.5, 1);
  b.box(16, 6, -58, 8, 8);
  b.checkpoint(16, 6, -58);
  b.gems(14, -61, 18, -61, 6, 3);
  // mushroom stepping caps heading east
  b.box(24, 7, -58, 3, 3, 'mush'); b.gem(24, 7, -58);
  b.box(29, 8, -56, 3, 3, 'mush'); b.gem(29, 8, -56);
  b.box(34, 9, -59, 3, 3, 'mush'); b.gem(34, 9, -59);
  b.mover(40, 9, -58, 4, 4, [0, 0, 1], 3, 1);
  b.box(50, 9, -58, 10, 12);
  b.foe(50, 9, -55, [1, 0], 3.5, 1.3);
  b.foe(48, 9, -60, [0, 1], 3, 1.1);
  b.crate(53, 9, -54); b.crate(46, 9, -62, 3);
  b.spring(52, 9, -62);
  b.box(52, 15, -71, 10, 10, 'mush');
  b.gems(49, -69, 55, -69, 15, 3);
  b.gate(52, 15, -73);
});

// Level 3 > Cloudreach Spires: narrow ledges, lifts, drifting clouds, a thornbug patrol and a final bloom into the sunset
const cloudreachSpires = course({
  id: 2, name: 'Cloudreach Spires', blurb: 'Sunset rock spires above the clouds. Narrow ledges, lifts and drifting cloud hops.', par: 85,
  sky: ['#ff8a5c', '#ffe08a'], fog: '#ffc9a0', ground: '#8fd16a', side: '#b07a6a', killY: -12,
}, (b) => {
  b.start(0, 0, 4);
  b.box(0, 0, 0, 10, 12, 'stone');
  b.crate(3, 0, -2); b.gems(-3, 2, -3, -3, 0, 3);
  b.box(0, 0, -12, 2, 8, 'stone', 1.5);
  b.gems(0, -9, 0, -15, 0, 3);
  b.mover(0, 0, -21, 3, 3, [1, 0, 0], 4, 1.1);
  b.box(0, 1, -30, 8, 8);
  b.checkpoint(0, 1, -28);
  b.foe(0, 1, -31, [1, 0], 2.5, 1.4);
  b.crate(-3, 1, -33, 3); b.crate(3, 1, -33);
  b.mover(0, 3, -39, 3, 3, [0, 1, 0], 2, 1);
  b.mover(0, 7, -46, 3, 3, [0, 1, 0], 2, 1, Math.PI);
  b.gem(0, 9, -46);
  b.box(0, 10, -55, 8, 8, 'stone');
  b.checkpoint(0, 10, -53);
  b.foe(-2, 10, -56, [0, 1], 2.5, 1.2);
  b.foe(2, 10, -56, [0, 1], 2.5, 1.2, Math.PI);
  b.crate(-3, 10, -58); b.crate(3, 10, -58, 3);
  // drifting cloud hops
  b.box(-6, 10, -64, 3, 3, 'cloud', 1); b.gem(-6, 10, -64);
  b.box(-10, 11, -70, 3, 3, 'cloud', 1); b.gem(-10, 11, -70);
  b.mover(-4, 12, -76, 3, 3, [1, 0, 0], 3, 0.9);
  b.box(2, 13, -82, 3, 3, 'cloud', 1); b.gem(2, 13, -82);
  b.box(2, 13, -92, 10, 10, 'stone');
  b.checkpoint(2, 13, -90);
  b.foe(2, 13, -91, [1, 0], 4, 1.6);
  b.foe(-1, 13, -94, [0, 1], 2, 1.1);
  b.foe(5, 13, -94, [0, 1], 2, 1.1, Math.PI);
  b.crate(-2, 13, -88); b.crate(6, 13, -88, 3);
  b.spring(2, 13, -95.5);
  b.box(2, 20, -105, 10, 10);
  b.gems(-1, -103, 5, -103, 20, 3);
  b.gate(2, 20, -107);
});

export const LEVELS: Level[] = [cloverSteps, mushroomHollow, cloudreachSpires];

export const levelAt = (i: number): Level => LEVELS[Math.max(0, Math.min(LEVELS.length - 1, Math.floor(Number(i)) || 0))];

// glimmers to find: loose ones + everything inside crates
export const totalGems = (lv: Level) => lv.gems.length + lv.crates.reduce((a, c) => a + c.n, 0);

// mover / thornbug position at sim time t
export function moverAt(m: Mover, t: number) {
  const s = Math.sin(m.sp * t + m.ph) * m.amp;
  return { x: m.x + m.ax * s, y: m.y + m.ay * s, z: m.z + m.az * s };
}
export function foeAt(f: Foe, t: number) {
  const s = Math.sin(f.sp * t + f.ph) * f.amp;
  return { x: f.x + f.ax * s, y: f.y, z: f.z + f.az * s };
}
// heading the thornbug walks: sign of the patrol velocity along its axis
export function foeFacing(f: Foe, t: number) {
  const v = Math.cos(f.sp * t + f.ph) >= 0 ? 1 : -1;
  return Math.atan2(f.ax * v, f.az * v);
}

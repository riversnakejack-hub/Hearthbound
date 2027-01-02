import { Graphics, type Container } from 'pixi.js';
import type { InteriorAreaSpec } from '../sim/dungeons';
import { createRng } from '../sim/rng';
import type { AreaId, Vec2 } from '../sim/types';

const INK = 0x17110d;

type Surface = 'earth' | 'flagstone' | 'plates' | 'planks';
export type Draw = (g: Graphics, at: Vec2, s: number, rng: () => number) => void;

interface Dressing {
  surface: Surface;
  /** Color of the back wall; left out where the room brings its own. */
  wall?: number;
  /** What hangs on the back wall, one every so often. */
  hang?: Draw;
  /** What lies about, mostly along the edges. */
  clutter?: readonly Draw[];
}

/** `by` above 1 is lighter, below 1 darker. */
export function shade(color: number, by: number): number {
  const part = (shift: number) => Math.min(255, Math.round(((color >> shift) & 0xff) * by));
  return (part(16) << 16) | (part(8) << 8) | part(0);
}

/** `share` of `b` mixed into `a`. */
export function mix(a: number, b: number, share: number): number {
  const part = (shift: number) => Math.round(((a >> shift) & 0xff) * (1 - share) + ((b >> shift) & 0xff) * share);
  return (part(16) << 16) | (part(8) << 8) | part(0);
}

const puddle = (color: number): Draw => (g, { x, y }, s) => {
  g.ellipse(x, y, 52 * s, 22 * s).fill({ color: shade(color, 0.6), alpha: 0.5 });
  g.ellipse(x, y - 1, 47 * s, 18 * s).fill({ color, alpha: 0.34 });
  g.ellipse(x - 14 * s, y - 6 * s, 15 * s, 3.5 * s).fill({ color: 0xffffff, alpha: 0.16 });
};

const toadstools: Draw = (g, { x, y }, s, rng) => {
  const cap = rng() < 0.5 ? 0xb5533c : 0xc99a4a;
  for (const [dx, dy, r] of [[-11, 3, 7], [9, 5, 6], [0, -3, 11]]) {
    const cx = x + dx * s;
    const cy = y + dy * s;
    g.roundRect(cx - 2.6 * s, cy - 2, 5.2 * s, r * 1.1 * s, 2).fill({ color: 0xe6d6b4 }).stroke({ color: INK, width: 2 });
    g.ellipse(cx, cy - 3 * s, r * s, r * 0.66 * s).fill({ color: cap }).stroke({ color: INK, width: 2 });
    g.circle(cx - r * 0.3 * s, cy - 5 * s, 1.8 * s).fill({ color: 0xf8ead0 });
  }
};

const root: Draw = (g, { x, y }, s, rng) => {
  const flip = rng() < 0.5 ? 1 : -1;
  for (const [color, width] of [[INK, 11], [0x564232, 6.5]]) {
    g.moveTo(x - 50 * s * flip, y + 4 * s)
      .bezierCurveTo(x - 18 * s * flip, y - 22 * s, x + 12 * s * flip, y + 20 * s, x + 52 * s * flip, y - 8 * s)
      .stroke({ color, width: width * s, cap: 'round' });
  }
};

const leaves = (colors: readonly number[]): Draw => (g, { x, y }, s, rng) => {
  for (let i = 0; i < 6; i++) {
    const lx = x + (rng() - 0.5) * 74 * s;
    const ly = y + (rng() - 0.5) * 36 * s;
    const a = rng() * Math.PI;
    const dx = Math.cos(a) * 8 * s;
    const dy = Math.sin(a) * 5 * s;
    g.poly([lx - dx, ly - dy, lx + dy * 0.8, ly - dx * 0.5, lx + dx, ly + dy, lx - dy * 0.8, ly + dx * 0.5])
      .fill({ color: colors[i % colors.length] })
      .stroke({ color: INK, width: 1.5, join: 'round' });
  }
};

const pebbles = (color: number): Draw => (g, { x, y }, s) => {
  for (const [dx, dy, r] of [[0, 0, 11], [17, 6, 7], [-15, 7, 6], [6, 13, 4.5]]) {
    g.ellipse(x + dx * s, y + dy * s, r * s, r * 0.68 * s).fill({ color }).stroke({ color: INK, width: 2 });
    g.ellipse(x + (dx - r * 0.25) * s, y + (dy - r * 0.25) * s, r * 0.4 * s, r * 0.18 * s).fill({ color: shade(color, 1.5), alpha: 0.7 });
  }
};

const bramble: Draw = (g, { x, y }, s) => {
  const arc = (color: number, width: number) =>
    g.moveTo(x - 44 * s, y + 10 * s).quadraticCurveTo(x - 20 * s, y - 34 * s, x + 4 * s, y + 6 * s).quadraticCurveTo(x + 24 * s, y - 20 * s, x + 46 * s, y + 8 * s).stroke({ color, width: width * s, cap: 'round' });
  arc(INK, 8);
  arc(0x6b4a2e, 4.5);
  for (const [dx, dy] of [[-32, -6], [-18, -13], [-4, -4], [18, -6], [32, -4]]) {
    g.poly([x + (dx - 4) * s, y + dy * s, x + dx * s, y + (dy - 11) * s, x + (dx + 4) * s, y + dy * s]).fill({ color: 0xc08a54 }).stroke({ color: INK, width: 1.6, join: 'round' });
  }
};

const urn: Draw = (g, { x, y }, s, rng) => {
  g.ellipse(x, y + 15 * s, 18 * s, 6 * s).fill({ color: 0x000000, alpha: 0.35 });
  g.poly([x - 9 * s, y - 20 * s, x + 9 * s, y - 20 * s, x + 16 * s, y - 2 * s, x + 8 * s, y + 15 * s, x - 8 * s, y + 15 * s, x - 16 * s, y - 2 * s])
    .fill({ color: 0x9a6b42 })
    .stroke({ color: INK, width: 2.5, join: 'round' });
  g.moveTo(x - 14 * s, y - 4 * s).lineTo(x + 14 * s, y - 4 * s).stroke({ color: 0xd9a84e, width: 3 * s });
  if (rng() < 0.5) g.poly([x + 2 * s, y - 20 * s, x + 9 * s, y - 20 * s, x + 12 * s, y - 11 * s, x + 5 * s, y - 13 * s]).fill({ color: INK });
};

const gear: Draw = (g, { x, y }, s, rng) => {
  const turn = rng() * 3;
  for (let t = 0; t < 9; t++) {
    const a = (t / 9) * Math.PI * 2 + turn;
    g.circle(x + Math.cos(a) * 23 * s, y + Math.sin(a) * 15 * s, 5 * s).fill({ color: 0x80623a }).stroke({ color: INK, width: 1.6 });
  }
  g.ellipse(x, y, 22 * s, 14.5 * s).fill({ color: 0x957244 }).stroke({ color: INK, width: 2.5 });
  g.ellipse(x - 5 * s, y - 5 * s, 9 * s, 3 * s).fill({ color: 0xe3bd76, alpha: 0.5 });
  g.ellipse(x, y, 7 * s, 4.8 * s).fill({ color: 0x241c17 }).stroke({ color: INK, width: 2 });
};

const grate: Draw = (g, { x, y }, s) => {
  g.roundRect(x - 42 * s, y - 24 * s, 84 * s, 48 * s, 6).fill({ color: 0x12181b }).stroke({ color: 0x5d5443, width: 5 });
  for (let b = 1; b < 6; b++) g.moveTo(x - 42 * s + b * 14 * s, y - 22 * s).lineTo(x - 42 * s + b * 14 * s, y + 22 * s);
  g.stroke({ color: 0x5d5443, width: 4 });
};

const lilyPads: Draw = (g, at, s, rng) => {
  puddle(0x3f8d78)(g, at, s * 1.25, rng);
  for (const [dx, dy, r] of [[-20, 2, 13], [14, -5, 16], [22, 11, 9]]) {
    const cx = at.x + dx * s;
    const cy = at.y + dy * s;
    g.ellipse(cx, cy, r * s, r * 0.6 * s).fill({ color: 0x4f9d55 }).stroke({ color: INK, width: 2 });
    g.poly([cx, cy, cx + r * s, cy - r * 0.35 * s, cx + r * s, cy + r * 0.1 * s]).fill({ color: 0x2b6354 });
  }
  if (rng() < 0.5) g.circle(at.x + 14 * s, at.y - 9 * s, 4.5 * s).fill({ color: 0xf3b6cf }).stroke({ color: INK, width: 1.6 });
};

const reeds: Draw = (g, { x, y }, s, rng) => {
  for (let i = 0; i < 6; i++) {
    const bx = x + (i - 2.5) * 8 * s;
    const h = (28 + rng() * 20) * s;
    const lean = (rng() - 0.5) * 16 * s;
    g.moveTo(bx, y + 8 * s).quadraticCurveTo(bx, y - h * 0.5, bx + lean, y - h).stroke({ color: 0x5f8a4a, width: 3.2 * s, cap: 'round' });
    if (i % 2 === 0) g.roundRect(bx + lean - 3 * s, y - h - 9 * s, 6 * s, 15 * s, 3 * s).fill({ color: 0x7a4e2c }).stroke({ color: INK, width: 1.6 });
  }
};

const BOOK_COLORS = [0x8d3f3a, 0x3f5f8d, 0x4c7a4f, 0xa07a3a, 0x6a4a86];
const books: Draw = (g, { x, y }, s, rng) => {
  const count = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < count; i++) {
    const by = y - i * 9 * s;
    const bx = x + (rng() - 0.5) * 10 * s;
    g.roundRect(bx - 20 * s, by, 40 * s, 10 * s, 2).fill({ color: BOOK_COLORS[Math.floor(rng() * BOOK_COLORS.length)] }).stroke({ color: INK, width: 2 });
    g.rect(bx + 9 * s, by + 2.5 * s, 10 * s, 5 * s).fill({ color: 0xf0e4c8 });
  }
};

const pages: Draw = (g, { x, y }, s, rng) => {
  for (let i = 0; i < 4; i++) {
    const px = x + (rng() - 0.5) * 70 * s;
    const py = y + (rng() - 0.5) * 34 * s;
    const t = (rng() - 0.5) * 7 * s;
    g.poly([px - 11 * s, py - 6 * s + t, px + 9 * s, py - 8 * s - t, px + 12 * s, py + 6 * s - t, px - 9 * s, py + 8 * s + t]).fill({ color: 0xd9ccae, alpha: 0.85 }).stroke({ color: INK, width: 1.5, join: 'round' });
    g.moveTo(px - 6 * s, py).lineTo(px + 6 * s, py - 1.5 * s).stroke({ color: 0x6b5d72, width: 1.4, alpha: 0.8 });
  }
};

const coins: Draw = (g, { x, y }, s, rng) => {
  for (let i = 0; i < 9; i++) {
    g.ellipse(x + (rng() - 0.5) * 50 * s, y + (rng() - 0.5) * 20 * s, 6.5 * s, 4.2 * s).fill({ color: i % 3 === 0 ? 0xf6d27a : 0xd9a441 }).stroke({ color: INK, width: 1.6 });
  }
};

const shells: Draw = (g, { x, y }, s) => {
  g.poly([x - 13 * s, y - 3 * s, x - 7 * s, y - 12 * s, x, y - 15 * s, x + 7 * s, y - 12 * s, x + 13 * s, y - 3 * s, x + 4 * s, y + 8 * s, x - 4 * s, y + 8 * s]).fill({ color: 0xe8a58c }).stroke({ color: INK, width: 2, join: 'round' });
  for (const dx of [-6, 0, 6]) g.moveTo(x, y + 7 * s).lineTo(x + dx * 1.3 * s, y - 10 * s);
  g.stroke({ color: 0xa9604e, width: 1.6 });
  const star: number[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = (i % 2 === 0 ? 13 : 5.5) * s;
    star.push(x + 32 * s + Math.cos(a) * r, y + 4 * s + Math.sin(a) * r * 0.75);
  }
  g.poly(star).fill({ color: 0xd9744e }).stroke({ color: INK, width: 2, join: 'round' });
};

const candles: Draw = (g, { x, y }, s) => {
  g.ellipse(x, y + 4 * s, 46 * s, 24 * s).fill({ color: 0xffcf72, alpha: 0.1 });
  for (const [dx, h] of [[-12, 14], [1, 22], [13, 10]]) {
    g.roundRect(x + (dx - 4) * s, y - h * s, 8 * s, (h + 6) * s, 2).fill({ color: 0xe9dcc0 }).stroke({ color: INK, width: 2 });
    g.ellipse(x + dx * s, y - (h + 6) * s, 2.8 * s, 5.5 * s).fill({ color: 0xffc14d });
  }
};

const chain: Draw = (g, { x, y }, s) => {
  for (let i = 0; i < 6; i++) g.ellipse(x + (i - 2.5) * 15 * s, y + Math.sin(i * 1.3) * 7 * s, (i % 2 === 0 ? 10 : 6) * s, (i % 2 === 0 ? 5.5 : 4) * s).stroke({ color: INK, width: 6 * s }).ellipse(x + (i - 2.5) * 15 * s, y + Math.sin(i * 1.3) * 7 * s, (i % 2 === 0 ? 10 : 6) * s, (i % 2 === 0 ? 5.5 : 4) * s).stroke({ color: 0x87826f, width: 3 * s });
};

/** Sea-glass growing out of the floor. */
const seaGlass = (colors: readonly number[]): Draw => (g, { x, y }, s, rng) => {
  g.ellipse(x, y + 6 * s, 40 * s, 15 * s).fill({ color: colors[0], alpha: 0.1 });
  for (const [dx, h, lean] of [[-18, 24, -7], [14, 30, 8], [0, 42, 2], [26, 15, 6]]) {
    const color = colors[Math.floor(rng() * colors.length)];
    const bx = x + dx * s;
    g.poly([bx - 7 * s, y + 6 * s, bx + (lean - 5) * s, y - h * s * 0.7, bx + lean * s, y - h * s, bx + (lean + 6) * s, y - h * s * 0.62, bx + 8 * s, y + 6 * s]).fill({ color, alpha: 0.82 }).stroke({ color: INK, width: 2.2, join: 'round' });
    g.poly([bx - 3 * s, y + 2 * s, bx + (lean - 3) * s, y - h * s * 0.66, bx + lean * s, y - h * s * 0.8, bx, y + 2 * s]).fill({ color: 0xffffff, alpha: 0.35 });
  }
};

/** Crates and coils left behind by shipwrights. */
const cargo: Draw = (g, { x, y }, s) => {
  g.ellipse(x, y + 16 * s, 42 * s, 12 * s).fill({ color: 0x000000, alpha: 0.3 });
  g.roundRect(x - 34 * s, y - 20 * s, 40 * s, 35 * s, 3).fill({ color: 0x8a6239 }).stroke({ color: INK, width: 2.6 });
  g.moveTo(x - 32 * s, y - 17 * s).lineTo(x + 4 * s, y + 13 * s).moveTo(x - 34 * s, y - 4 * s).lineTo(x + 6 * s, y - 4 * s).stroke({ color: 0x5c3f25, width: 3 * s });
  for (const r of [19, 13, 7]) g.ellipse(x + 24 * s, y + 8 * s, r * s, r * 0.5 * s).fill({ color: 0xc9a266 }).stroke({ color: INK, width: 2 });
};

/** Broken paving, half sunk. */
const slabs: Draw = (g, { x, y }, s, rng) => {
  for (const [dx, dy, w, h] of [[-24, -6, 30, 17], [10, -11, 27, 15], [-10, 13, 34, 15], [27, 9, 21, 14]]) {
    const t = (rng() - 0.5) * 8 * s;
    const cx = x + dx * s;
    const cy = y + dy * s;
    g.poly([cx - (w / 2) * s, cy - (h / 2) * s + t, cx + (w / 2) * s, cy - (h / 2) * s - t, cx + (w / 2) * s + t, cy + (h / 2) * s, cx - (w / 2) * s + t, cy + (h / 2) * s])
      .fill({ color: shade(0x52656a, 0.85 + rng() * 0.3) })
      .stroke({ color: INK, width: 2, join: 'round', alpha: 0.75 });
  }
  g.ellipse(x - 20 * s, y - 8 * s, 10 * s, 4 * s).fill({ color: 0x3f8265, alpha: 0.9 });
};

/** For the open country as well. */
export const CLUTTER = {
  slabs,
  urn,
  reeds,
  shells,
  toadstools,
  candles,
  lilyPads,
  gear,
  grate,
  chain,
  pebbles: pebbles(0x5b6d70),
  leaves: leaves([0x4f8f6a, 0x6fa36a, 0xa8853f]),
  puddle: puddle(0x3f8f9a),
} satisfies Record<string, Draw>;

// ===== Things on the back wall. `at` is where the wall meets the ceiling. =====
const hangingRoots: Draw = (g, { x, y }, _s, rng) => {
  for (let i = 0; i < 5; i++) {
    const rx = x + (i - 2) * 24;
    const len = 26 + rng() * 42;
    g.moveTo(rx, y).quadraticCurveTo(rx + 9, y + len * 0.5, rx - 4, y + len).stroke({ color: INK, width: 7, cap: 'round' });
    g.moveTo(rx, y).quadraticCurveTo(rx + 9, y + len * 0.5, rx - 4, y + len).stroke({ color: 0x6a5038, width: 3.5, cap: 'round' });
  }
};

const banner = (cloth: number, trim: number): Draw => (g, { x, y }) => {
  g.poly([x - 24, y + 8, x + 24, y + 8, x + 24, y + 62, x, y + 76, x - 24, y + 62]).fill({ color: cloth }).stroke({ color: INK, width: 3, join: 'round' });
  g.moveTo(x - 9, y + 24).bezierCurveTo(x + 22, y + 28, x - 22, y + 44, x + 9, y + 54).stroke({ color: trim, width: 4.5, cap: 'round' });
  g.roundRect(x - 31, y + 3, 62, 7, 3).fill({ color: 0x7a5432 }).stroke({ color: INK, width: 2.5 });
};

const pipes: Draw = (g, { x, y }) => {
  for (const [dy, h] of [[24, 13], [47, 9]]) {
    g.rect(x - 95, y + dy, 190, h).fill({ color: 0x7d6138 }).stroke({ color: INK, width: 3 });
    g.rect(x - 95, y + dy + 2, 190, 3).fill({ color: 0xd9b06a, alpha: 0.5 });
    for (const dx of [-64, 58]) g.roundRect(x + dx, y + dy - 3, 14, h + 6, 3).fill({ color: 0x9b7a48 }).stroke({ color: INK, width: 2.5 });
  }
  g.circle(x, y + 30, 15).fill({ color: 0xe9dcc0 }).stroke({ color: INK, width: 3.5 });
  g.moveTo(x, y + 30).lineTo(x + 8, y + 23).stroke({ color: 0xb5452f, width: 3, cap: 'round' });
};

const moss: Draw = (g, { x, y }, _s, rng) => {
  for (let i = 0; i < 7; i++) {
    const mx = x + (i - 3) * 20;
    g.roundRect(mx - 9, y, 18, 18 + rng() * 34, 9).fill({ color: i % 2 === 0 ? 0x2f6a4c : 0x3e8058 });
  }
};

const shelf: Draw = (g, { x, y }, _s, rng) => {
  g.roundRect(x - 62, y + 2, 124, 76, 4).fill({ color: 0x3a2a24 }).stroke({ color: INK, width: 3 });
  for (const dy of [36, 72]) {
    for (let bx = x - 55; bx < x + 46; ) {
      const w = 7 + rng() * 6;
      const h = 19 + rng() * 10;
      if (rng() < 0.86) g.rect(bx, y + dy - h, w, h).fill({ color: BOOK_COLORS[Math.floor(rng() * BOOK_COLORS.length)] }).stroke({ color: INK, width: 1.6 });
      bx += w + 1;
    }
    g.rect(x - 60, y + dy, 120, 5).fill({ color: 0x6a4b37 }).stroke({ color: INK, width: 2 });
  }
};

const porthole: Draw = (g, { x, y }) => {
  g.circle(x, y + 42, 27).fill({ color: 0x9b7a48 }).stroke({ color: INK, width: 3.5 });
  g.circle(x, y + 42, 19).fill({ color: 0x2f7d86 }).stroke({ color: INK, width: 2.5 });
  g.moveTo(x - 11, y + 37).quadraticCurveTo(x - 4, y + 28, x + 6, y + 29).stroke({ color: 0xc9f6f1, width: 3, cap: 'round', alpha: 0.7 });
  for (let i = 0; i < 6; i++) g.circle(x + Math.cos((i / 6) * Math.PI * 2) * 23, y + 42 + Math.sin((i / 6) * Math.PI * 2) * 23, 2).fill({ color: INK });
};

const archWindow: Draw = (g, { x, y }) => {
  const arch = (inset: number) =>
    g.moveTo(x - 27 + inset, y + 76).lineTo(x - 27 + inset, y + 32).quadraticCurveTo(x - 25 + inset, y + 7 + inset, x, y + 2 + inset).quadraticCurveTo(x + 25 - inset, y + 7 + inset, x + 27 - inset, y + 32).lineTo(x + 27 - inset, y + 76).closePath();
  arch(0).fill({ color: 0x4d5a5c }).stroke({ color: INK, width: 3 });
  arch(7).fill({ color: 0x2b6d78 });
  g.circle(x, y + 33, 10).fill({ color: 0xffd883, alpha: 0.85 });
  g.moveTo(x, y + 10).lineTo(x, y + 75).moveTo(x - 20, y + 48).lineTo(x + 20, y + 48).stroke({ color: INK, width: 2.5 });
};

/** Painted circles where the boss fights. They stay clear. */
const ARENAS: Partial<Record<AreaId, Vec2 & { radius: number }>> = {
  marcus_sanctum: { x: 940, y: 490, radius: 235 },
  sunken_belfry: { x: 1020, y: 520, radius: 280 },
  clockwork_cistern: { x: 1420, y: 560, radius: 190 },
  barnacle_vault: { x: 1140, y: 510, radius: 220 },
  seaglass_grotto: { x: 1400, y: 560, radius: 220 },
  signal_tower: { x: 1420, y: 560, radius: 240 },
  barnacle_drydock: { x: 1430, y: 560, radius: 230 },
  great_lighthouse: { x: 1050, y: 560, radius: 330 },
};

const DRESSINGS: Partial<Record<AreaId, Dressing>> = {
  mossy_burrow: { surface: 'earth', wall: 0x33402f, hang: hangingRoots, clutter: [toadstools, root, pebbles(0x55604f), leaves([0x5f8f4a, 0x7ea655, 0x4b7443])] },
  thornback_hollow: { surface: 'earth', wall: 0x43342a, hang: hangingRoots, clutter: [bramble, pebbles(0x6a5a4a), leaves([0xb9733a, 0x9a5a30, 0xc99a4a]), bramble] },
  marcus_sanctum: { surface: 'flagstone', wall: 0x414336, hang: banner(0x6e2b2a, 0xe0ad4b), clutter: [urn, pebbles(0x66634f), candles, urn] },
  clockwork_cistern: { surface: 'plates', wall: 0x3a4447, hang: pipes, clutter: [gear, grate, puddle(0x4f9aa5), gear] },
  mire_grotto: { surface: 'earth', wall: 0x25433a, hang: moss, clutter: [lilyPads, reeds, puddle(0x3f8d78), pebbles(0x4d6659)] },
  drowned_scriptorium: { surface: 'flagstone', wall: 0x35324e, hang: shelf, clutter: [books, pages, candles, puddle(0x5f62b0)] },
  barnacle_vault: { surface: 'planks', wall: 0x4a3f2f, hang: porthole, clutter: [shells, urn, puddle(0x4f9aa5), coins, pebbles(0x6b6552)] },
  sunken_belfry: { surface: 'flagstone', wall: 0x33474e, hang: archWindow, clutter: [candles, chain, pebbles(0x5b6d70), puddle(0x4fb0ac)] },
  mill_cellar: { surface: 'planks', wall: 0x4b3a28 },
  keepers_cellar: { surface: 'planks', wall: 0x4b3a28 },
  rootway_deep: { surface: 'earth' },
  engine_deeps: { surface: 'plates' },
  sunken_stacks: { surface: 'flagstone' },
  deep_kettle: { surface: 'flagstone', wall: 0x2e2420, hang: chain, clutter: [grate, gear, candles, urn] },
  boss_rush: { surface: 'flagstone', wall: 0x41352b, hang: banner(0x6e2b2a, 0xe0ad4b), clutter: [candles, urn, pebbles(0x66634f), candles] },
  seaglass_grotto: { surface: 'earth', wall: 0x2b5a5c, hang: moss, clutter: [seaGlass([0x5ce6d0, 0x8fd8ff, 0xffc98a]), shells, puddle(0x3fb0a8), pebbles(0x5d7f80), seaGlass([0x7ef5e3, 0xb6f0c8])] },
  signal_tower: { surface: 'flagstone', wall: 0x6a5a3e, hang: archWindow, clutter: [candles, seaGlass([0xffd166, 0xffe9a8, 0xffb347]), chain, pebbles(0x857757), gear] },
  barnacle_drydock: { surface: 'planks', wall: 0x3c4c5e, hang: porthole, clutter: [cargo, chain, puddle(0x4f8fc0), shells, cargo] },
  great_lighthouse: { surface: 'flagstone', wall: 0x6b5c42, hang: banner(0x2f6f86, 0xffc46a), clutter: [candles, shells, chain, pebbles(0x857757), urn] },
  steeped_pasture: { surface: 'earth', wall: 0x3b5936, hang: banner(0xc04a45, 0xf7d26b), clutter: [leaves([0x7ac762, 0xf2c94c, 0x5ea84f]), toadstools, candles, pebbles(0x7c8f6e)] },
};

/** A stump, a boulder, a boiler or a broken column, whatever would stand in such a room. Fills the same space as its obstacle. */
export function createPillar(spec: InteriorAreaSpec, r: number): Graphics {
  const g = new Graphics();
  g.ellipse(0, 14, r * 1.02, r * 0.48).fill({ color: 0x060908, alpha: 0.5 });
  const wide = r * 0.76;
  const top = -r * 1.05;
  const foot = r * 0.1;
  const body = (color: number) => {
    g.moveTo(-wide, top).lineTo(-wide, foot).quadraticCurveTo(0, foot + r * 0.52, wide, foot).lineTo(wide, top).closePath().fill({ color }).stroke({ color: INK, width: 4, join: 'round' });
    g.poly([wide * 0.42, top + 4, wide - 3, top + 4, wide - 3, foot, wide * 0.42, foot + r * 0.19]).fill({ color: 0x000000, alpha: 0.2 });
    g.poly([-wide + 4, top + 4, -wide * 0.66, top + 4, -wide * 0.66, foot + r * 0.1, -wide + 4, foot]).fill({ color: 0xffffff, alpha: 0.1 });
  };
  const lid = (color: number) => g.ellipse(0, top, wide, r * 0.32).fill({ color }).stroke({ color: INK, width: 4 });

  if (spec.id === 'mossy_burrow' || spec.id === 'rootway_deep') {
    for (const side of [-1, 1]) {
      g.poly([side * wide * 0.5, foot - r * 0.15, side * wide * 1.34, foot + r * 0.24, side * wide * 0.3, foot + r * 0.34]).fill({ color: 0x4c3a2a }).stroke({ color: INK, width: 3.5, join: 'round' });
    }
    body(0x5d4632);
    for (const dx of [-0.45, -0.1, 0.24]) g.moveTo(dx * wide, top + r * 0.4).quadraticCurveTo(dx * wide + 5, -r * 0.4, dx * wide - 2, foot + r * 0.08).stroke({ color: 0x3a2b1f, width: 3, cap: 'round' });
    lid(0xa98858);
    for (const k of [0.68, 0.38]) g.ellipse(0, top, wide * k, r * 0.32 * k).stroke({ color: 0x7a5c38, width: 2.5 });
    for (const [dx, h] of [[-0.72, 0.5], [-0.36, 0.3], [0.5, 0.44]]) g.roundRect(dx * wide - r * 0.15, top + r * 0.12, r * 0.3, r * h, r * 0.14).fill({ color: 0x4f8f52 });
    return g;
  }
  if (spec.id === 'thornback_hollow' || spec.id === 'mire_grotto') {
    const mossy = spec.id === 'mire_grotto';
    const stone = mossy ? 0x4a5f56 : 0x75624f;
    g.poly([-wide * 1.05, foot + r * 0.1, -wide * 0.98, -r * 0.55, -wide * 0.5, -r * 1.12, wide * 0.22, -r * 1.26, wide * 0.84, -r * 0.8, wide * 1.06, -r * 0.12, wide * 0.7, foot + r * 0.3, -wide * 0.5, foot + r * 0.34])
      .fill({ color: stone })
      .stroke({ color: INK, width: 4, join: 'round' });
    g.poly([-wide * 0.5, -r * 1.06, wide * 0.2, -r * 1.2, wide * 0.72, -r * 0.8, -wide * 0.1, -r * 0.62]).fill({ color: shade(stone, 1.3) });
    g.poly([wide * 0.72, -r * 0.8, wide * 1, -r * 0.12, wide * 0.66, foot + r * 0.24, wide * 0.1, foot + r * 0.26, -wide * 0.1, -r * 0.62]).fill({ color: shade(stone, 0.76) });
    g.moveTo(-wide * 0.62, -r * 0.5).lineTo(-wide * 0.4, -r * 0.2).lineTo(-wide * 0.56, foot).stroke({ color: shade(stone, 0.5), width: 3, join: 'round' });
    if (mossy) for (const [dx, dy, k] of [[-0.3, -1.06, 0.34], [0.14, -1.12, 0.38], [0.5, -0.92, 0.26]]) g.ellipse(dx * wide, dy * r, k * r, k * r * 0.5).fill({ color: 0x4f9d55 });
    return g;
  }
  if (spec.id === 'clockwork_cistern' || spec.id === 'engine_deeps') {
    body(0x8a6a3c);
    for (const dy of [0.28, 0.82]) {
      g.moveTo(-wide, top + r * dy).quadraticCurveTo(0, top + r * (dy + 0.44), wide, top + r * dy).stroke({ color: INK, width: 9 });
      g.moveTo(-wide, top + r * dy).quadraticCurveTo(0, top + r * (dy + 0.44), wide, top + r * dy).stroke({ color: 0xc69a58, width: 5 });
    }
    lid(0xb58a4c);
    g.ellipse(0, top, wide * 0.5, r * 0.15).fill({ color: 0x3c4a4c }).stroke({ color: INK, width: 3 });
    g.circle(0, top + r * 0.78, r * 0.19).fill({ color: 0xe9dcc0 }).stroke({ color: INK, width: 3 });
    g.moveTo(0, top + r * 0.78).lineTo(r * 0.1, top + r * 0.68).stroke({ color: 0xb5452f, width: 3, cap: 'round' });
    return g;
  }
  if (spec.id === 'seaglass_grotto' || spec.id === 'signal_tower' || spec.id === 'great_lighthouse') {
    // A cluster of sea-glass, or a cut prism on a stone foot. Both stop whatever runs or shines at them
    const isCut = spec.id !== 'seaglass_grotto';
    const glass = isCut ? 0xffd98a : 0x6fe3d6;
    g.circle(0, -r * 0.5, r * 1.25).fill({ color: glass, alpha: 0.1 });
    g.ellipse(0, foot + r * 0.05, wide * 1.2, r * 0.44).fill({ color: isCut ? 0x8d7d5c : 0x3a5f60 }).stroke({ color: INK, width: 4 });
    const shard = (x: number, w: number, h: number, lean: number, color: number) => {
      g.poly([x - w, foot, x - w * 0.9 + lean * 0.7, -h * 0.72, x + lean, -h, x + w * 0.9 + lean * 0.7, -h * 0.66, x + w, foot]).fill({ color, alpha: 0.94 }).stroke({ color: INK, width: 4, join: 'round' });
      g.poly([x - w * 0.55, foot - 4, x - w * 0.5 + lean * 0.7, -h * 0.7, x + lean, -h * 0.9, x - w * 0.02 + lean * 0.4, foot - 4]).fill({ color: 0xffffff, alpha: 0.34 });
    };
    if (isCut) shard(0, wide * 0.72, r * 1.75, 0, glass);
    else {
      shard(-wide * 0.55, wide * 0.38, r * 1.05, -wide * 0.3, shade(glass, 0.78));
      shard(wide * 0.52, wide * 0.4, r * 1.2, wide * 0.3, 0x8fc8ff);
      shard(0, wide * 0.52, r * 1.72, wide * 0.06, glass);
    }
    return g;
  }
  if (spec.id === 'barnacle_drydock') {
    body(0x4a5560);
    for (const dy of [0.45, 0.95]) g.moveTo(-wide, top + r * dy).quadraticCurveTo(0, top + r * (dy + 0.44), wide, top + r * dy).stroke({ color: INK, width: 12 }).moveTo(-wide, top + r * dy).quadraticCurveTo(0, top + r * (dy + 0.44), wide, top + r * dy).stroke({ color: 0xc9a266, width: 8 });
    lid(0x6d7a87);
    for (const [dx, dy, k] of [[-0.62, 0.06, 0.13], [-0.4, 0.2, 0.1], [0.5, 0.1, 0.14], [0.3, 0.24, 0.09]]) g.circle(dx * wide, foot + dy * r, k * r).fill({ color: 0xe3dcc6 }).stroke({ color: INK, width: 2 });
    return g;
  }
  // A column that broke off long ago
  const stone = mix(DRESSINGS[spec.id]?.wall ?? spec.floorColor, 0xa39b8c, 0.55);
  g.roundRect(-wide * 1.16, foot - r * 0.12, wide * 2.32, r * 0.46, 7).fill({ color: shade(stone, 0.72) }).stroke({ color: INK, width: 4 });
  body(stone);
  for (const dx of [-0.5, -0.16, 0.18, 0.52]) g.moveTo(dx * wide, top + r * 0.34).lineTo(dx * wide, foot + r * 0.12).stroke({ color: shade(stone, 0.66), width: 4, cap: 'round' });
  lid(shade(stone, 1.2));
  g.poly([-wide * 0.1, top - r * 0.2, wide * 0.5, top - r * 0.08, wide * 0.2, top + r * 0.16, -wide * 0.4, top + r * 0.08]).fill({ color: shade(stone, 0.8) });
  g.ellipse(0, top, wide * 0.94, r * 0.27).stroke({ color: spec.accentColor, width: 3, alpha: 0.4 });
  return g;
}

/** An iron bowl on three legs with a fire in it. */
export function createBrazier(): Graphics {
  const g = new Graphics();
  g.ellipse(0, 17, 21, 7).fill({ color: 0x000000, alpha: 0.4 });
  for (const [x0, x1] of [[-9, -15], [9, 15], [0, 0]]) g.moveTo(x0, 2).lineTo(x1, 17).stroke({ color: INK, width: 5, cap: 'round' });
  g.moveTo(-17, -5).quadraticCurveTo(-13, 11, 0, 11).quadraticCurveTo(13, 11, 17, -5).closePath().fill({ color: 0x5a5148 }).stroke({ color: INK, width: 3, join: 'round' });
  g.ellipse(0, -5, 17, 5.5).fill({ color: 0x2a1a12 }).stroke({ color: INK, width: 2.5 });
  g.moveTo(-11, -5).quadraticCurveTo(-14, -19, -4, -25).quadraticCurveTo(-4, -17, 1, -20).quadraticCurveTo(3, -29, 0, -35).quadraticCurveTo(13, -25, 11, -5).closePath().fill({ color: 0xf08a33 }).stroke({ color: 0xa8481f, width: 2, join: 'round' });
  g.moveTo(-5, -5).quadraticCurveTo(-6, -14, 1, -21).quadraticCurveTo(7, -13, 5, -5).closePath().fill({ color: 0xffdc7a });
  return g;
}

function drawSurface(g: Graphics, spec: InteriorAreaSpec, surface: Surface, rng: () => number): void {
  const left = 70;
  const top = 70;
  const right = spec.width - 70;
  const bottom = spec.height - 70;
  const base = spec.floorColor;
  const tone = () => shade(base, 0.9 + rng() * 0.34);

  if (surface === 'earth') {
    for (let i = 0; i < 90; i++) {
      g.ellipse(left + 40 + rng() * (right - left - 80), top + 50 + rng() * (bottom - top - 90), 40 + rng() * 90, 16 + rng() * 34).fill({ color: shade(base, rng() < 0.5 ? 0.74 : 1.42), alpha: 0.3 });
    }
    for (let i = 0; i < 170; i++) {
      g.ellipse(left + 30 + rng() * (right - left - 60), top + 40 + rng() * (bottom - top - 70), 2 + rng() * 4, 1.5 + rng() * 2).fill({ color: shade(base, 2), alpha: 0.5 });
    }
    return;
  }

  const [w, h] = surface === 'planks' ? [230, 38] : surface === 'plates' ? [148, 104] : [104, 66];
  for (let y = top, row = 0; y < bottom; y += h, row++) {
    for (let x = left - (row % 2) * (w / 2); x < right; x += w) {
      const x0 = Math.max(left, x);
      const x1 = Math.min(right, x + w);
      const y1 = Math.min(bottom, y + h);
      if (x1 - x0 < 10 || y1 - y < 10) continue;
      g.roundRect(x0 + 1.5, y + 1.5, x1 - x0 - 3, y1 - y - 3, surface === 'flagstone' ? 8 : 3).fill({ color: tone() });
      if (surface === 'plates') {
        for (const [rx, ry] of [[x0 + 9, y + 9], [x1 - 9, y + 9], [x0 + 9, y1 - 9], [x1 - 9, y1 - 9]]) g.circle(rx, ry, 2.4).fill({ color: shade(base, 1.75) });
      } else if (surface === 'planks') {
        g.moveTo(x0 + 12, y + h * 0.42).lineTo(x1 - 16, y + h * (0.36 + rng() * 0.2)).stroke({ color: shade(base, 0.78), width: 1.5 });
      } else if (rng() < 0.13) {
        const cx = (x0 + x1) / 2;
        g.moveTo(cx - 22, y + 12).lineTo(cx - 4, y + 28).lineTo(cx - 9, y + 40).lineTo(cx + 15, y + 54).stroke({ color: shade(base, 0.6), width: 2 });
      }
    }
  }
}

/** The room's far wall, seen from the front, with the shadow it throws on the floor. */
function drawBackWall(g: Graphics, spec: InteriorAreaSpec, color: number, hang: Draw | undefined, rng: () => number): void {
  const left = 64;
  const right = spec.width - 64;
  const top = 12;
  const foot = 96;
  g.rect(left + 6, foot, right - left - 12, 20).fill({ color: 0x000000, alpha: 0.16 });
  g.rect(left + 6, foot, right - left - 12, 9).fill({ color: 0x000000, alpha: 0.2 });
  g.roundRect(left, top, right - left, foot - top, 10).fill({ color: shade(color, 0.72) }).stroke({ color: INK, width: 5 });
  for (let y = top + 4, row = 0; y < foot - 6; y += 20, row++) {
    for (let x = left + 5 - (row % 2) * 29; x < right - 6; x += 58) {
      const x0 = Math.max(left + 5, x);
      const x1 = Math.min(right - 5, x + 58);
      if (x1 - x0 > 9) g.roundRect(x0 + 1.5, y + 1.5, x1 - x0 - 3, 17, 5).fill({ color: shade(color, 0.86 + rng() * 0.3) });
    }
  }
  g.rect(left + 4, foot - 5, right - left - 8, 5).fill({ color: shade(color, 1.45) });
  if (!hang) return;
  const count = Math.floor((right - left) / 250);
  for (let i = 0; i < count; i++) hang(g, { x: left + ((i + 0.5) / count) * (right - left), y: top }, 1, rng);
}

/** Spots for clutter: along the edges for the most part, and never where something else stands. */
export function planClutter(spec: InteriorAreaSpec, count: number, rng: () => number): Vec2[] {
  const taken: Vec2[] = [...spec.portals, ...spec.obstacles, ...spec.sporeTraps, ...spec.createChests(), ...spec.createHerbs(), spec.spawnPos];
  const spots: Vec2[] = [];
  for (let tries = 0; tries < count * 12 && spots.length < count; tries++) {
    const at = { x: 135 + rng() * (spec.width - 270), y: 150 + rng() * (spec.height - 280) };
    const edge = Math.min(at.x - 135, spec.width - 135 - at.x, at.y - 150, spec.height - 130 - at.y);
    if (edge > 110 && rng() < 0.85) continue;
    const clear = (gap: number) => (o: Vec2) => Math.hypot(o.x - at.x, o.y - at.y) > gap;
    if (!taken.every(clear(105)) || !spots.every(clear(95))) continue;
    const arena = ARENAS[spec.id];
    if (arena && Math.hypot(arena.x - at.x, arena.y - at.y) < arena.radius + 45) continue;
    if (spec.seal && Math.abs(at.x - spec.seal.x) < 90) continue;
    spots.push(at);
  }
  return spots;
}

/**
 * Gives a dungeon room a surface, a back wall and things lying about. All of it stays dim, so attack warnings stand
 * out. Returns false for a room that has no dressing.
 */
export function dressRoom(spec: InteriorAreaSpec, layer: Container): boolean {
  const dressing = DRESSINGS[spec.id];
  if (!dressing) return false;
  const rng = createRng(spec.width * 31 + spec.id.length * 977);
  const g = new Graphics();
  drawSurface(g, spec, dressing.surface, rng);
  for (const [inset, width] of [[78, 30], [94, 62], [112, 98]]) {
    g.roundRect(inset, inset, spec.width - inset * 2, spec.height - inset * 2, 24).stroke({ color: 0x000000, width, alpha: 0.09 });
  }
  if (dressing.wall !== undefined) drawBackWall(g, spec, dressing.wall, dressing.hang, rng);
  layer.addChild(g);

  const { clutter } = dressing;
  if (!clutter) return true;
  const things = new Graphics();
  planClutter(spec, 30, rng).forEach((at, i) => clutter[i % clutter.length](things, at, 0.85 + rng() * 0.4, rng));
  things.alpha = 0.88;
  layer.addChild(things);
  return true;
}

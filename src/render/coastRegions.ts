import { Graphics } from 'pixi.js';
import { isOnMainland } from '../sim/act3Shore';
import type { Rng } from '../sim/rng';
import type { Vec2 } from '../sim/types';
import { shade } from './floorDressing';

/** What makes one stretch of the coast look different from the next. */

const INK = 0x2a1c12;
const SHADOW = { color: 0x1b120a, alpha: 0.36 };

interface Region {
  at: Vec2;
  reach: number;
  /** Ground color, laid on in three soft rings. */
  tint: number;
  strength: number;
  detail: (g: Graphics, at: Vec2, rng: Rng) => void;
  details: number;
}

const rakedSand = (g: Graphics, { x, y }: Vec2, rng: Rng) => {
  const w = 50 + rng() * 46;
  for (let i = 0; i < 4; i += 1) g.moveTo(x - w, y + i * 9).quadraticCurveTo(x, y + i * 9 - 9, x + w, y + i * 9).stroke({ color: 0xf0cd8c, width: 2.5, alpha: 0.34, cap: 'round' });
};
const rockPool = (g: Graphics, { x, y }: Vec2, rng: Rng) => {
  const r = 20 + rng() * 30;
  g.ellipse(x, y, r + 8, r * 0.52 + 6).fill({ color: 0x4f5a4c, alpha: 0.75 });
  g.ellipse(x, y, r, r * 0.5).fill({ color: 0x3f9a96 });
  g.ellipse(x - r * 0.2, y - r * 0.12, r * 0.55, r * 0.18).fill({ color: 0x9beadb, alpha: 0.6 });
  for (let i = 0; i < 4; i += 1) {
    const a = rng() * 6.28;
    g.ellipse(x + Math.cos(a) * (r + 6), y + Math.sin(a) * (r * 0.5 + 5), 6 + rng() * 5, 4 + rng() * 3).fill({ color: shade(0x77806e, 0.85 + rng() * 0.3) }).stroke({ color: INK, width: 1.5, alpha: 0.6 });
  }
};
const coral = (g: Graphics, { x, y }: Vec2, rng: Rng) => {
  const color = [0xd9705f, 0xe59a72, 0xb86a8c][Math.floor(rng() * 3)];
  g.ellipse(x, y + 2, 24, 8).fill(SHADOW);
  for (const [wide, c] of [[9, INK], [5.5, color]] as const) {
    for (const [dx, dy] of [[-18, -26], [-6, -36], [9, -32], [20, -20]]) g.moveTo(x, y).quadraticCurveTo(x + dx * 0.3, y + dy * 0.6, x + dx, y + dy).stroke({ color: c, width: wide, cap: 'round' });
  }
};
const wreckPlank = (g: Graphics, { x, y }: Vec2, rng: Rng) => {
  const a = (rng() - 0.5) * 1.2, l = 34 + rng() * 26;
  const [cx, cy] = [Math.cos(a) * l, Math.sin(a) * l * 0.6];
  g.moveTo(x - cx, y - cy).lineTo(x + cx, y + cy).stroke({ color: INK, width: 15, cap: 'round' });
  g.moveTo(x - cx, y - cy).lineTo(x + cx, y + cy).stroke({ color: shade(0x80644a, 0.85 + rng() * 0.3), width: 10, cap: 'round' });
  for (const t of [-0.7, 0.7]) g.circle(x + cx * t, y + cy * t, 2).fill({ color: INK });
};
const flagstones = (g: Graphics, { x, y }: Vec2, rng: Rng) => {
  for (let i = 0; i < 4; i += 1) {
    const [px, py] = [x + (i % 2) * 42 - 20 + rng() * 8, y + Math.floor(i / 2) * 26 - 12 + rng() * 6];
    g.roundRect(px - 18, py - 10, 34 + rng() * 6, 19, 6).fill({ color: shade(0x8f8b78, 0.85 + rng() * 0.28) }).stroke({ color: INK, width: 2, alpha: 0.45 });
  }
};
const heather = (g: Graphics, { x, y }: Vec2, rng: Rng) => {
  for (let i = 0; i < 9; i += 1) {
    const at = { x: x + (rng() - 0.5) * 74, y: y + (rng() - 0.5) * 30 };
    g.moveTo(at.x, at.y).lineTo(at.x + (rng() - 0.5) * 8, at.y - 12 - rng() * 9).stroke({ color: 0x6f8244, width: 2.5, cap: 'round' });
    if (i % 2 === 0) g.circle(at.x, at.y - 15, 3.6).fill({ color: [0xb58ad0, 0xf0c95a, 0xf2e9d6][Math.floor(rng() * 3)] });
  }
};
const dune = (g: Graphics, { x, y }: Vec2, rng: Rng) => {
  const w = 84 + rng() * 76, h = 24 + rng() * 16;
  g.moveTo(x - w, y).quadraticCurveTo(x - w * 0.1, y - h * 2, x + w, y).quadraticCurveTo(x + w * 0.1, y - h * 0.6, x - w, y).fill({ color: 0xe9c486, alpha: 0.7 });
  g.moveTo(x - w, y).quadraticCurveTo(x + w * 0.1, y - h * 0.6, x + w, y).quadraticCurveTo(x, y + h * 0.5, x - w, y).fill({ color: 0x8d6b3c, alpha: 0.34 });
};

export const COAST_REGIONS: readonly Region[] = [
  { at: { x: 1450, y: 930 }, reach: 560, tint: 0xe3b566, strength: 0.34, detail: rakedSand, details: 26 },
  { at: { x: 2380, y: 1260 }, reach: 600, tint: 0x4d7f78, strength: 0.5, detail: rockPool, details: 26 },
  { at: { x: 2260, y: 2640 }, reach: 640, tint: 0x8b6f78, strength: 0.42, detail: (g, at, rng) => (rng() < 0.55 ? coral : wreckPlank)(g, at, rng), details: 34 },
  { at: { x: 3420, y: 1650 }, reach: 560, tint: 0x7f8272, strength: 0.5, detail: flagstones, details: 30 },
  { at: { x: 1680, y: 1880 }, reach: 520, tint: 0x7f9150, strength: 0.44, detail: heather, details: 40 },
  { at: { x: 1000, y: 3050 }, reach: 640, tint: 0xf0cf93, strength: 0.42, detail: dune, details: 22 },
  { at: { x: 3150, y: 3060 }, reach: 600, tint: 0xf0cf93, strength: 0.4, detail: dune, details: 20 },
  { at: { x: 4250, y: 2750 }, reach: 520, tint: 0x7f9150, strength: 0.4, detail: heather, details: 28 },
  { at: { x: 4200, y: 850 }, reach: 460, tint: 0x7f8272, strength: 0.4, detail: flagstones, details: 16 },
];

/** A patch with an uneven edge that never runs into the sea. */
function patch(g: Graphics, at: Vec2, reach: number, rng: Rng, color: number, alpha: number): void {
  const [a1, a2] = [rng() * 6.28, rng() * 6.28];
  const pts: number[] = [];
  for (let i = 0; i < 40; i += 1) {
    const a = (i / 40) * Math.PI * 2;
    let r = reach * (0.9 + 0.09 * Math.sin(a * 3 + a1) + 0.06 * Math.sin(a * 5 + a2));
    while (r > 40 && !isOnMainland({ x: at.x + Math.cos(a) * (r + 46), y: at.y + Math.sin(a) * (r + 46) * 0.86 })) r -= 20;
    pts.push(at.x + Math.cos(a) * r, at.y + Math.sin(a) * r * 0.86);
  }
  g.poly(pts).fill({ color, alpha });
}

export function drawRegions(ground: Graphics, rng: Rng, isOpen: (p: Vec2, spare: number) => boolean): void {
  for (const r of COAST_REGIONS) for (const [size, share] of [[1, 0.34], [0.82, 0.36], [0.6, 0.38]]) patch(ground, r.at, r.reach * size, rng, r.tint, r.strength * share * 1.5);
  const used: Vec2[] = [];
  for (const r of COAST_REGIONS) {
    let left = r.details;
    for (let tries = 0; tries < r.details * 12 && left > 0; tries += 1) {
      const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * r.reach * 0.9;
      const at = { x: r.at.x + Math.cos(a) * d, y: r.at.y + Math.sin(a) * d * 0.86 };
      if (!isOpen(at, 26) || used.some((p) => Math.hypot(p.x - at.x, p.y - at.y) < 92)) continue;
      used.push(at);
      r.detail(ground, at, rng);
      left -= 1;
    }
  }
}

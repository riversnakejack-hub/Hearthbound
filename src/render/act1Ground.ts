import { Graphics, type Container } from 'pixi.js';
import { createRng, type Rng } from '../sim/rng';
import { createSouthlandChests, createSouthlandHerbs } from '../sim/southlands';
import type { CollisionCircle, Vec2 } from '../sim/types';
import { spoilsSight } from '../sim/sights';
import { WILD_SPOTS } from '../sim/wilds';
import {
  ACT1_BRIDGES,
  ACT1_CLEARINGS,
  ACT1_OBSTACLES,
  CAMPFIRE_POS,
  createAct1Chests,
  createAct1Herbs,
  createAct1RoadLanterns,
  CREEK_CENTER_X,
  CREEK_HALF_WIDTH,
  WAYSTONE_POS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../sim/world';
import { CLUTTER, shade, type Draw } from './floorDressing';
import { walkRoad, type RoadCurve } from './scenery';

/** The forest floor of Misty Pinewood: grass, worn trails, the creek's banks, and what fell off the trees. Only for show. */

const INK = 0x17201a;
const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
/** The middle of the creek at this height. */
const creekX = (y: number) => CREEK_CENTER_X + Math.sin(y * 0.0045) * 28;

function grass(g: Graphics, x: number, y: number, s: number, color: number): void {
  g.poly([x - 9 * s, y, x - 12 * s, y - 11 * s, x - 5 * s, y - 4 * s, x - 2 * s, y - 17 * s, x + 2 * s, y - 4 * s, x + 9 * s, y - 13 * s, x + 7 * s, y]).fill({ color });
}

const fern: Draw = (g, { x, y }, s) => {
  for (const [tx, ty] of [[-32, -13], [-21, -30], [0, -37], [21, -30], [32, -13]]) {
    g.moveTo(x, y).quadraticCurveTo(x + tx * 0.4 * s, y + ty * 0.95 * s, x + tx * s, y + ty * s).stroke({ color: 0x3f7a4c, width: 3 * s, cap: 'round' });
    for (const t of [0.45, 0.65, 0.85]) {
      const px = x + tx * t * s;
      const py = y + ty * (0.3 + t * 0.7) * s;
      g.ellipse(px, py, 7 * (1.25 - t) * s + 2, 3.4 * s).fill({ color: t > 0.7 ? 0x6aa860 : 0x52914f });
    }
  }
};

const log: Draw = (g, { x, y }, s, rng) => {
  const flip = rng() < 0.5 ? 1 : -1;
  g.ellipse(x, y + 11 * s, 48 * s, 9 * s).fill({ color: 0x000000, alpha: 0.28 });
  g.roundRect(x - 44 * s, y - 11 * s, 88 * s, 22 * s, 10 * s).fill({ color: 0x664a33 }).stroke({ color: INK, width: 3 });
  for (const dy of [-4, 3]) g.moveTo(x - 30 * s, y + dy * s).lineTo(x + 28 * s, y + (dy + 1) * s).stroke({ color: 0x4a3423, width: 2 });
  g.ellipse(x + 40 * s * flip, y, 9 * s, 11 * s).fill({ color: 0xb08d5e }).stroke({ color: INK, width: 3 });
  g.ellipse(x + 40 * s * flip, y, 4.5 * s, 6 * s).stroke({ color: 0x86663f, width: 2 });
  for (const [dx, w] of [[-20, 17], [2, 12]]) g.ellipse(x + dx * s * flip, y - 10 * s, w * s, 5 * s).fill({ color: 0x5a9150 });
};

const flowers = (petal: number): Draw => (g, { x, y }, s, rng) => {
  for (let i = 0; i < 6; i++) {
    const fx = x + (rng() - 0.5) * 62 * s;
    const fy = y + (rng() - 0.5) * 32 * s;
    grass(g, fx, fy + 9 * s, 0.6 * s, 0x3f7448);
    for (let p = 0; p < 5; p++) g.circle(fx + Math.cos((p / 5) * Math.PI * 2) * 3.8 * s, fy + Math.sin((p / 5) * Math.PI * 2) * 3.2 * s, 2.7 * s).fill({ color: petal });
    g.circle(fx, fy, 2.2 * s).fill({ color: 0xf6c552 });
  }
};

const FOREST: readonly Draw[] = [fern, CLUTTER.pebbles, log, CLUTTER.toadstools, fern, flowers(0xf2a7c1), CLUTTER.leaves, flowers(0xa8d8f0), fern, flowers(0xf3e6b0)];
/** Marcus's den is no place for flowers. */
const DEN: readonly Draw[] = [CLUTTER.pebbles, CLUTTER.urn, CLUTTER.slabs, CLUTTER.leaves];

const LOOKED_FOR: readonly Vec2[] = [
  ...createAct1Chests(),
  ...createAct1Herbs(),
  ...createSouthlandChests(),
  ...createSouthlandHerbs(),
  ...createAct1RoadLanterns(),
  ...ACT1_OBSTACLES,
  ...WILD_SPOTS[1],
  WAYSTONE_POS,
];

/** Spots for things on the forest floor, clear of trails, water and whatever a hero looks for. */
export function planForestClutter(roads: readonly RoadCurve[], count: number, rng: Rng): Vec2[] {
  const road = roads.flatMap((r) => walkRoad(r, 60).map((p) => ({ ...p, half: r.width / 2 })));
  const spots: Vec2[] = [];
  for (let tries = 0; tries < count * 9 && spots.length < count; tries++) {
    const at = { x: 110 + rng() * (WORLD_WIDTH - 220), y: 120 + rng() * (WORLD_HEIGHT - 220) };
    if (Math.abs(at.x - creekX(at.y)) < CREEK_HALF_WIDTH + 80 || gap(at, CAMPFIRE_POS) < 395) continue;
    if (ACT1_CLEARINGS.some((z) => (z.id === 'old_mill' || z.id === 'moonmoss_hollow') && gap(z, at) < z.radius)) continue;
    if (spoilsSight(1, at) || LOOKED_FOR.some((p) => gap(p, at) < 88) || spots.some((p) => gap(p, at) < 110) || road.some((p) => gap(p, at) < p.half + 40)) continue;
    spots.push(at);
  }
  return spots;
}

/** Lies under the trails: light and dark patches and a great many tufts of grass. */
export function drawForestFloor(layer: Container): void {
  const rng = createRng(16101);
  const g = new Graphics();
  for (let i = 0; i < 200; i++) {
    g.ellipse(80 + rng() * (WORLD_WIDTH - 160), 80 + rng() * (WORLD_HEIGHT - 160), 60 + rng() * 120, 26 + rng() * 46).fill({ color: rng() < 0.55 ? 0x4a7d55 : 0x0c1611, alpha: 0.11 });
  }
  for (let i = 0; i < 1500; i++) {
    const x = 60 + rng() * (WORLD_WIDTH - 120);
    const y = 70 + rng() * (WORLD_HEIGHT - 140);
    if (gap({ x, y }, CAMPFIRE_POS) < 110 || ACT1_CLEARINGS.some((z) => z.id === 'rattlesnake_den' && gap(z, { x, y }) < 275)) continue;
    grass(g, x, y, 0.55 + rng() * 0.6, [0x2f5a3c, 0x3a6b45, 0x284c34][Math.floor(rng() * 3)]);
  }
  layer.addChild(g);
}

/** Lies over the trails: cart ruts, loose stones and ragged grass along both sides. */
export function wearTrails(layer: Container, roads: readonly RoadCurve[]): void {
  const rng = createRng(16102);
  const g = new Graphics();
  for (const road of roads) {
    const points = walkRoad(road, 24);
    const aside = (p: (typeof points)[number], off: number) => ({ x: p.x - Math.sin(p.angle) * off, y: p.y + Math.cos(p.angle) * off });
    for (const off of [-road.width * 0.19, road.width * 0.19]) {
      points.forEach((p, i) => {
        const at = aside(p, off + Math.sin(i * 0.7) * 2);
        if (i === 0) g.moveTo(at.x, at.y);
        else g.lineTo(at.x, at.y);
      });
      g.stroke({ color: 0x3b3023, width: 7, cap: 'round', join: 'round', alpha: 0.5 });
    }
    for (const p of points) {
      for (const side of [-1, 1]) {
        if (rng() < 0.6) {
          const at = aside(p, side * (road.width / 2 + 1 + rng() * 9));
          grass(g, at.x, at.y + 4, 0.65 + rng() * 0.5, rng() < 0.5 ? 0x3a6b45 : 0x467a4c);
        }
      }
      if (rng() < 0.45) {
        const at = aside(p, (rng() - 0.5) * road.width * 0.84);
        g.ellipse(at.x, at.y, 3 + rng() * 4.5, 2 + rng() * 2.6).fill({ color: shade(0x7c6c54, 0.8 + rng() * 0.5), alpha: 0.85 });
      }
    }
  }
  layer.addChild(g);
}

/** Stones and cattails along the creek, except where the bridges land. */
export function dressBanks(layer: Container): void {
  const rng = createRng(16103);
  const g = new Graphics();
  for (let y = 30; y < WORLD_HEIGHT - 20; y += 34) {
    if (ACT1_BRIDGES.some((b) => y > b.yMin - 46 && y < b.yMax + 40)) continue;
    for (const side of [-1, 1]) {
      const at = { x: creekX(y) + side * (CREEK_HALF_WIDTH + 5 + rng() * 12), y: y + rng() * 16 };
      if (gap(at, { x: creekX(y), y }) > 200 || rng() < 0.3) continue;
      const r = 6 + rng() * 9;
      g.ellipse(at.x, at.y, r, r * 0.66).fill({ color: shade(0x6d736a, 0.75 + rng() * 0.45) }).stroke({ color: INK, width: 2 });
      g.ellipse(at.x - r * 0.25, at.y - r * 0.25, r * 0.4, r * 0.18).fill({ color: 0xffffff, alpha: 0.18 });
      if (rng() < 0.17) CLUTTER.reeds(g, { x: at.x + side * 12, y: at.y }, 0.8 + rng() * 0.3, rng);
    }
  }
  layer.addChild(g);
}

export function dressForest(layer: Container, roads: readonly RoadCurve[]): void {
  const rng = createRng(16104);
  const g = new Graphics();
  const den = ACT1_CLEARINGS.find((z) => z.id === 'rattlesnake_den');
  planForestClutter(roads, 190, rng).forEach((at, i) => {
    const inDen = den !== undefined && gap(den, at) < den.radius;
    if (inDen && den && gap(den, at) < 290) return;
    const pool = inDen ? DEN : FOREST;
    pool[i % pool.length](g, at, 0.85 + rng() * 0.4, rng);
  });
  g.alpha = 0.9;
  layer.addChild(g);
}

/** Three skirts of needles, lit from the left. */
export function drawPine(g: Graphics, s: number): void {
  g.ellipse(0, 12, 36 * s, 13 * s).fill({ color: 0x0b130f, alpha: 0.46 });
  g.poly([-8 * s, -8 * s, -11 * s, 15 * s, 11 * s, 15 * s, 8 * s, -8 * s]).fill({ color: 0x5b412d }).stroke({ color: INK, width: 2.5, join: 'round' });
  const skirt = (top: number, foot: number, half: number, color: number) => {
    const f = foot * s;
    const w = half * s;
    g.poly([0, top * s, w * 0.52, f - 13 * s, w * 0.44, f - 9 * s, w, f, w * 0.5, f - 2 * s, w * 0.3, f + 5 * s, 0, f, -w * 0.3, f + 5 * s, -w * 0.5, f - 2 * s, -w, f, -w * 0.44, f - 9 * s, -w * 0.52, f - 13 * s])
      .fill({ color })
      .stroke({ color: INK, width: 2.5, join: 'round' });
    g.poly([0, top * s + 5 * s, -w * 0.42, f - 12 * s, -w * 0.66, f - 4 * s, -w * 0.2, f - 6 * s]).fill({ color: shade(color, 1.28) });
  };
  skirt(-58, -6, 37, 0x1d3b2b);
  skirt(-78, -29, 30, 0x244a35);
  skirt(-98, -53, 22, 0x2c5a40);
}

/** A mossy boulder that fills its obstacle. */
export function drawBoulder(g: Graphics, obs: CollisionCircle): void {
  const r = obs.radius;
  const lean = (Math.round(obs.x + obs.y) % 3) * 0.05;
  g.ellipse(0, 12, r, r * 0.44).fill({ color: 0x0b120e, alpha: 0.48 });
  g.moveTo(-r * 0.96, r * 0.06).quadraticCurveTo(-r * 1.02, -r * 0.52, -r * 0.52, -r * 0.86).quadraticCurveTo(r * lean, -r * 1.12, r * 0.52, -r * 0.84).quadraticCurveTo(r * 1, -r * 0.5, r * 0.96, r * 0.08).quadraticCurveTo(r * 0.5, r * 0.4, 0, r * 0.38).quadraticCurveTo(-r * 0.56, r * 0.38, -r * 0.96, r * 0.06).closePath()
    .fill({ color: 0x67675d })
    .stroke({ color: INK, width: 4, join: 'round' });
  g.moveTo(r * 0.34, -r * 0.82).quadraticCurveTo(r * 0.94, -r * 0.46, r * 0.88, r * 0.06).quadraticCurveTo(r * 0.5, r * 0.34, r * 0.14, r * 0.32).quadraticCurveTo(r * 0.62, -r * 0.16, r * 0.34, -r * 0.82).fill({ color: 0x000000, alpha: 0.18 });
  g.moveTo(-r * 0.36, -r * 0.3).lineTo(-r * 0.16, -r * 0.08).lineTo(-r * 0.28, r * 0.16).stroke({ color: 0x3c3c35, width: 3, join: 'round', cap: 'round' });
  g.moveTo(-r * 0.78, -r * 0.5).quadraticCurveTo(-r * 0.44, -r * 0.98, r * 0.06, -r * 0.98).quadraticCurveTo(r * 0.46, -r * 0.94, r * 0.62, -r * 0.7).quadraticCurveTo(r * 0.36, -r * 0.52, r * 0.16, -r * 0.66).quadraticCurveTo(-r * 0.06, -r * 0.34, -r * 0.3, -r * 0.58).quadraticCurveTo(-r * 0.52, -r * 0.3, -r * 0.78, -r * 0.5).fill({ color: 0x4f8450 });
  g.ellipse(-r * 0.2, -r * 0.82, r * 0.28, r * 0.09).fill({ color: 0x7fb06c, alpha: 0.7 });
}

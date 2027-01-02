import { spoilsSight } from '../sim/sights';
import { buildSights } from './sightArt';
import { Container, Graphics } from 'pixi.js';
import {
  createFrontierChests,
  createFrontierHerbs,
  createFrontierMobs,
  FRONTIER_CLEARINGS,
  FRONTIER_HEIGHT,
  FRONTIER_OBSTACLES,
  FRONTIER_POOLS,
  FRONTIER_PORTAL,
  FRONTIER_ROADS,
  FRONTIER_WAYSTONES,
  FRONTIER_WILD_SPOTS,
} from '../sim/act2Frontier';
import { KNIGHT_SHIELD_HALF_ARC, type MothBolt } from '../sim/frontierFoes';
import { SWELL_BURST_RADIUS, VINE_HALF_WIDTH, VINE_LENGTH, type VineRound } from '../sim/marrowby';
import { createRng, type Rng } from '../sim/rng';
import type { CollisionCircle, Vec2 } from '../sim/types';

/** Scenery of the Sunken Lantern Ruins' southern half. Everything solid here stands on a circle from FRONTIER_OBSTACLES. */

const INK = 0x1a1a18;
const SHADE = 0x071012;
/** The northern half ends here, and keeps its own scatter. */
export const NORTH_HEIGHT = 3000;
const ACT2_WIDTH = 4600;
const WALL_X = 3680;
const MARKET = FRONTIER_CLEARINGS[0];
const GARDENS = FRONTIER_CLEARINGS[1];
const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

const SOLID = new Set<CollisionCircle>(FRONTIER_OBSTACLES);
/** True for obstacles this module draws itself, so the Act 2 builder leaves them alone. */
export function isFrontierProp(obs: CollisionCircle): boolean {
  return SOLID.has(obs);
}

const ROAD_POINTS = FRONTIER_ROADS.flatMap((r) =>
  Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    const mix = (a: number, b: number, c: number) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t ** 2 * c;
    return { x: mix(r.from.x, r.bend.x, r.to.x), y: mix(r.from.y, r.bend.y, r.to.y) };
  }),
);
export function isOnFrontierRoad(p: Vec2, margin: number): boolean {
  return ROAD_POINTS.some((q) => gap(p, q) < margin);
}

/** Nothing a hero might come looking for should end up behind scenery. */
const KEEP_OPEN: Vec2[] = [
  ...createFrontierChests(),
  ...createFrontierHerbs(),
  ...FRONTIER_WILD_SPOTS,
  ...FRONTIER_WAYSTONES.map((w) => w.pos),
  ...FRONTIER_OBSTACLES,
  FRONTIER_PORTAL,
];

function place(entityLayer: Container, g: Graphics, at: Vec2): void {
  g.position.set(at.x, at.y);
  g.zIndex = at.y;
  entityLayer.addChild(g);
}

// ===== Between the zones =====

export function createCypress(s: number): Graphics {
  const g = new Graphics();
  g.ellipse(0, 10, 34 * s, 12 * s).fill({ color: SHADE, alpha: 0.48 });
  g.poly([-20 * s, 10, -8 * s, -10 * s, -6 * s, -70 * s, 6 * s, -70 * s, 8 * s, -10 * s, 21 * s, 10]).fill({ color: 0x4f4636 }).stroke({ color: INK, width: 3, join: 'round' });
  for (const [x, y, r, c] of [[-20, -74, 24, 0x28503f], [20, -78, 25, 0x28503f], [0, -98, 29, 0x34684e], [-6, -106, 14, 0x4a8a63]]) {
    g.ellipse(x * s, y * s, r * 1.15 * s, r * 0.8 * s).fill({ color: c });
  }
  for (const x of [-32, -14, 12, 32]) g.moveTo(x * s, -66 * s).quadraticCurveTo((x + 3) * s, -50 * s, (x - 2) * s, -38 * s).stroke({ color: 0x5f9a74, width: 2.5, alpha: 0.75 });
  return g;
}

export function createBrokenArch(s: number): Graphics {
  const g = new Graphics();
  g.ellipse(0, 10, 50 * s, 13 * s).fill({ color: SHADE, alpha: 0.45 });
  g.roundRect(-44 * s, -82 * s, 20 * s, 92 * s, 4).fill({ color: 0x526469 }).stroke({ color: INK, width: 3 });
  g.roundRect(24 * s, -50 * s, 20 * s, 60 * s, 4).fill({ color: 0x465a60 }).stroke({ color: INK, width: 3 });
  g.moveTo(-34 * s, -80 * s).quadraticCurveTo(-18 * s, -112 * s, 12 * s, -106 * s).stroke({ color: INK, width: 20 * s, cap: 'round' });
  g.moveTo(-34 * s, -80 * s).quadraticCurveTo(-18 * s, -112 * s, 12 * s, -106 * s).stroke({ color: 0x5d7075, width: 14 * s, cap: 'round' });
  g.ellipse(-34 * s, -82 * s, 15 * s, 6 * s).fill({ color: 0x3b7a60, alpha: 0.9 });
  return g;
}

function scatterSouth(groundLayer: Container, entityLayer: Container, rng: Rng): void {
  const flora = new Graphics();
  for (let i = 0; i < 130; i++) {
    const at = { x: 160 + rng() * (ACT2_WIDTH - 320), y: NORTH_HEIGHT + rng() * (FRONTIER_HEIGHT - 140 - NORTH_HEIGHT) };
    flora.circle(at.x, at.y, 2.5 + rng() * 2.5).fill({ color: [0x6ff5dd, 0x85d7ff, 0xffe27a, 0xf2a7c1][Math.floor(rng() * 4)], alpha: 0.5 });
  }
  groundLayer.addChild(flora);

  buildSights(2, groundLayer, entityLayer);
  const foes = createFrontierMobs();
  for (let i = 0; i < 120; i++) {
    const at = { x: 90 + rng() * (ACT2_WIDTH - 180), y: NORTH_HEIGHT + 60 + rng() * (FRONTIER_HEIGHT - 120 - NORTH_HEIGHT) };
    const s = 0.85 + rng() * 0.45;
    const arch = rng() < 0.28;
    if (isOnFrontierRoad(at, 74) || isOnFrontierRoad({ x: at.x, y: at.y - 60 * s }, 62)) continue;
    if (FRONTIER_CLEARINGS.some((z) => gap(at, z) < z.radius - 6)) continue;
    if (spoilsSight(2, at, 50) || Math.abs(at.x - WALL_X) < 90 || KEEP_OPEN.some((p) => gap(at, p) < 105) || foes.some((m) => gap(at, m) < 90)) continue;
    place(entityLayer, arch ? createBrokenArch(s) : createCypress(s), at);
  }

  // The ruined Belfry wall carries on to the new southern edge
  for (let y = NORTH_HEIGHT + 30; y < FRONTIER_HEIGHT; y += 74) {
    const h = 96 + rng() * 34;
    const g = new Graphics();
    g.ellipse(0, 10, 46, 18).fill({ color: SHADE, alpha: 0.5 });
    g.roundRect(-34, -h, 68, h + 12, 9).fill({ color: 0x4a5c61 }).stroke({ color: 0x1d2629, width: 4 });
    g.moveTo(-30, -h * 0.45).lineTo(30, -h * 0.45).stroke({ color: 0x2b3a3e, width: 3, alpha: 0.8 });
    g.roundRect(-32, -h - 3, 64, 15, 7).fill({ color: 0x3b7a60, alpha: 0.85 });
    place(entityLayer, g, { x: WALL_X, y });
  }
}

function createColumn(obs: CollisionCircle): Graphics {
  const r = obs.radius;
  const g = new Graphics();
  g.ellipse(0, 14, r * 1.05, r * 0.46).fill({ color: SHADE, alpha: 0.55 });
  g.roundRect(-r * 0.86, -r * 0.2, r * 1.72, r * 0.56, 8).fill({ color: 0x46575c }).stroke({ color: INK, width: 4 });
  g.poly([-r * 0.6, -r * 0.18, -r * 0.6, -r * 1.5, -r * 0.2, -r * 1.3, r * 0.1, -r * 1.72, r * 0.6, -r * 1.2, r * 0.6, -r * 0.18]).fill({ color: 0x5f7378 }).stroke({ color: INK, width: 4, join: 'round' });
  for (const x of [-0.32, 0, 0.32]) g.moveTo(r * x, -r * 0.28).lineTo(r * x, -r * 1.12).stroke({ color: 0x3f5156, width: 3.5 });
  g.ellipse(-r * 0.42, -r * 0.26, r * 0.42, r * 0.17).fill({ color: 0x3b7a60 });
  return g;
}

// ===== The Lily Market =====

function drawLilyPad(g: Graphics, x: number, y: number, r: number, turn: number, flower: boolean): void {
  const pts: number[] = [x, y];
  for (let i = 0; i <= 22; i++) {
    const a = turn + 0.26 + (i / 22) * (Math.PI * 2 - 0.52);
    pts.push(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.62);
  }
  g.ellipse(x + 3, y + 7, r, r * 0.62).fill({ color: SHADE, alpha: 0.35 });
  g.poly(pts).fill({ color: 0x3c7a55 }).stroke({ color: 0x1b3a2c, width: 3, join: 'round' });
  for (let i = 1; i < 7; i++) {
    const a = turn + (i / 7) * Math.PI * 2;
    g.moveTo(x, y).lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.48).stroke({ color: 0x5fa274, width: 2, alpha: 0.6 });
  }
  if (!flower) return;
  const fx = x + Math.cos(turn) * r * 0.5;
  const fy = y + Math.sin(turn) * r * 0.3;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.ellipse(fx + Math.cos(a) * 8, fy + Math.sin(a) * 5, 7, 5).fill({ color: 0xf6c3d4 }).stroke({ color: 0x8a4f66, width: 1.2 });
  }
  g.circle(fx, fy, 4).fill({ color: 0xffe27a });
}

const AWNINGS = [[0xc5533f, 0xf4e3c2], [0x3f7f96, 0xf4e3c2], [0xd39a36, 0xfbf0d6]];

function createStall(obs: CollisionCircle, colors: number[]): Graphics {
  const r = obs.radius;
  const g = new Graphics();
  g.ellipse(0, 12, r * 1.25, r * 0.46).fill({ color: SHADE, alpha: 0.5 });
  for (const x of [-1, 1]) g.rect(x * r * 0.98 - 4, -r * 1.9, 8, r * 2).fill({ color: 0x6b4a2e }).stroke({ color: INK, width: 2.5 });
  g.roundRect(-r * 1.1, -r * 0.6, r * 2.2, r * 0.78, 6).fill({ color: 0x80593a }).stroke({ color: INK, width: 3.5 });
  for (const x of [-0.5, 0, 0.5]) g.moveTo(r * x, -r * 0.54).lineTo(r * x, r * 0.12).stroke({ color: 0x573a23, width: 2.5 });
  // Wares: teacups, a fish and a lantern nobody has come back for
  g.ellipse(-r * 0.66, -r * 0.72, 11, 7).fill({ color: 0xe9f1ec }).stroke({ color: INK, width: 2 });
  g.ellipse(-r * 0.2, -r * 0.7, 15, 6).fill({ color: 0x8fc3cf }).stroke({ color: INK, width: 2 });
  g.poly([-r * 0.2 + 13, -r * 0.7, -r * 0.2 + 22, -r * 0.7 - 6, -r * 0.2 + 22, -r * 0.7 + 6]).fill({ color: 0x8fc3cf }).stroke({ color: INK, width: 2 });
  g.circle(r * 0.62, -r * 0.84, 9).fill({ color: 0xffd778 }).stroke({ color: INK, width: 2 });
  // Striped awning with a scalloped hem
  const strips = 6;
  const wide = r * 2.7;
  for (let i = 0; i < strips; i++) {
    const a = -wide / 2 + (i / strips) * wide;
    const b = a + wide / strips;
    const color = colors[i % 2];
    g.poly([a * 0.8, -r * 2.2, b * 0.8, -r * 2.2, b, -r * 1.5, a, -r * 1.5]).fill({ color }).stroke({ color: INK, width: 2.5, join: 'round' });
    g.ellipse((a + b) / 2, -r * 1.5, wide / strips / 2, 8).fill({ color }).stroke({ color: INK, width: 2.5 });
  }
  return g;
}

function buildMarket(groundLayer: Container, entityLayer: Container, rng: Rng): void {
  const pads = new Graphics();
  for (let i = 0; i < 34; i++) {
    const a = i * 2.39996;
    const d = 70 + Math.sqrt(i / 34) * (MARKET.radius - 60);
    const at = { x: MARKET.x + Math.cos(a) * d, y: MARKET.y + Math.sin(a) * d };
    const r = 26 + rng() * 26;
    const turn = rng() * Math.PI * 2;
    const flower = rng() < 0.34;
    if (isOnFrontierRoad(at, 50 + r) || KEEP_OPEN.some((p) => gap(at, p) < 54)) continue;
    drawLilyPad(pads, at.x, at.y, r, turn, flower);
  }
  for (const pool of FRONTIER_POOLS.slice(0, 2)) {
    for (const [dx, dy, r] of [[-0.62, -0.3, 27], [0.58, 0.42, 31], [0.34, -0.52, 20]]) drawLilyPad(pads, pool.x + pool.rx * dx, pool.y + pool.ry * dy, r, dx * 4, r > 30);
  }
  groundLayer.addChild(pads);

  const stalls = FRONTIER_OBSTACLES.filter((o) => o.look === 'stall');
  stalls.forEach((o, i) => place(entityLayer, createStall(o, AWNINGS[i % AWNINGS.length]), o));

  // Paper lanterns strung between poles
  for (const [x1, y1, x2, y2] of [[900, 3120, 1060, 3090], [1290, 3110, 1450, 3160], [860, 3770, 1010, 3820]]) {
    const g = new Graphics();
    const w = x2 - x1;
    const h = y2 - y1;
    for (const [x, y] of [[0, 0], [w, h]]) g.roundRect(x - 4, y - 96, 8, 100, 3).fill({ color: 0x6b4a2e }).stroke({ color: INK, width: 2.5 });
    g.moveTo(0, -92).quadraticCurveTo(w / 2, h / 2 - 58, w, h - 92).stroke({ color: INK, width: 2.5 });
    for (const t of [0.25, 0.5, 0.75]) {
      const y = (1 - t) ** 2 * -92 + 2 * (1 - t) * t * (h / 2 - 58) + t ** 2 * (h - 92) + 11;
      g.circle(w * t, y, 21).fill({ color: 0xffc46b, alpha: 0.16 });
      g.ellipse(w * t, y, 8.5, 10).fill({ color: t === 0.5 ? 0xe8785a : 0xffcf70 }).stroke({ color: INK, width: 2 });
    }
    place(entityLayer, g, { x: x1, y: y1 });
  }
}

// ===== The Glass Gardens =====

function createGreenhouse(obs: CollisionCircle): Graphics {
  const r = obs.radius;
  const g = new Graphics();
  const w = r * 1.12;
  g.ellipse(0, 14, r * 1.3, r * 0.46).fill({ color: SHADE, alpha: 0.5 });
  g.roundRect(-w, -r * 0.34, w * 2, r * 0.6, 6).fill({ color: 0x6b5a48 }).stroke({ color: INK, width: 4 });
  // What is growing inside has been winning for years
  for (const [x, y, s, c] of [[-0.5, -0.75, 0.42, 0x3f8a55], [0.36, -0.86, 0.5, 0x347a4d], [-0.05, -1.25, 0.42, 0x57a865]]) g.ellipse(r * x, r * y, r * s, r * s * 0.85).fill({ color: c });
  for (const [x, y, c] of [[-0.55, -0.8, 0xf2a7c1], [0.4, -0.98, 0xffe27a], [0, -1.3, 0xf2a7c1]]) g.circle(r * x, r * y, 5.5).fill({ color: c }).stroke({ color: INK, width: 1.5 });
  const pane = { color: 0xbfeee6, alpha: 0.26 };
  g.rect(-w, -r * 1.36, w * 0.66, r).fill(pane);
  g.rect(w * 0.34, -r * 1.36, w * 0.66, r).fill(pane);
  g.poly([-w, -r * 1.36, -w * 0.34, -r * 1.86, -w * 0.34, -r * 1.36]).fill(pane);
  // One broken pane
  g.poly([-w * 0.3, -r * 0.4, -w * 0.3, -r * 1.1, -w * 0.05, -r * 0.74, w * 0.1, -r * 0.98, w * 0.3, -r * 0.4]).fill({ color: 0xd8fff8, alpha: 0.42 });
  const frame = [[-w, -r * 0.3, -w, -r * 1.36], [w, -r * 0.3, w, -r * 1.36], [-w * 0.34, -r * 0.3, -w * 0.34, -r * 1.86], [w * 0.34, -r * 0.3, w * 0.34, -r * 1.86], [-w, -r * 1.36, 0, -r * 2.1], [w, -r * 1.36, 0, -r * 2.1], [-w, -r * 1.36, w, -r * 1.36]];
  for (const [x1, y1, x2, y2] of frame) g.moveTo(x1, y1).lineTo(x2, y2).stroke({ color: INK, width: 8, cap: 'round' });
  for (const [x1, y1, x2, y2] of frame) g.moveTo(x1, y1).lineTo(x2, y2).stroke({ color: 0xb99a5c, width: 4, cap: 'round' });
  g.moveTo(-w * 0.86, -r * 1.2).lineTo(-w * 0.56, -r * 0.7).stroke({ color: 0xffffff, width: 4, alpha: 0.5, cap: 'round' });
  return g;
}

function drawGear(g: Graphics, x: number, y: number, r: number, color: number): void {
  const pts: number[] = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const d = i % 4 < 2 ? r : r * 0.8;
    pts.push(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.poly(pts).fill({ color }).stroke({ color: INK, width: 3, join: 'round' });
  g.circle(x, y, r * 0.34).fill({ color: 0x5c4320 }).stroke({ color: INK, width: 2.5 });
}

function createFountain(obs: CollisionCircle): Graphics {
  const r = obs.radius;
  const g = new Graphics();
  g.ellipse(0, 12, r * 1.25, r * 0.55).fill({ color: SHADE, alpha: 0.5 });
  g.ellipse(0, 0, r * 1.16, r * 0.6).fill({ color: 0x5f7378 }).stroke({ color: INK, width: 4 });
  g.ellipse(0, -5, r * 0.96, r * 0.44).fill({ color: 0x2f8394 }).stroke({ color: INK, width: 3 });
  g.roundRect(-9, -r * 1.25, 18, r * 1.2, 5).fill({ color: 0x6d8287 }).stroke({ color: INK, width: 3.5 });
  drawGear(g, 0, -r * 1.5, r * 0.56, 0xd3a04a);
  for (const s of [-1, 1]) g.moveTo(s * 8, -r * 1.1).quadraticCurveTo(s * r * 0.72, -r * 1.16, s * r * 0.66, -r * 0.14).stroke({ color: 0xa8ecf2, width: 4, alpha: 0.75, cap: 'round' });
  return g;
}

function buildGardens(groundLayer: Container, entityLayer: Container, rng: Rng): void {
  const beds = new Graphics();
  for (const ring of [150, 330]) beds.circle(GARDENS.x, GARDENS.y, ring).stroke({ color: 0x8b9a80, width: 20, alpha: 0.28 });
  // Curved flower beds between the two paths
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    for (let k = -4; k <= 4; k++) {
      const at = { x: GARDENS.x + Math.cos(a + k * 0.055) * 240, y: GARDENS.y + Math.sin(a + k * 0.055) * 240 };
      const size = 8 + rng() * 6;
      const hue = Math.floor(rng() * 4);
      if (isOnFrontierRoad(at, 56) || KEEP_OPEN.some((p) => gap(at, p) < 62) || FRONTIER_POOLS.some((p) => gap(at, p) < 120)) continue;
      beds.ellipse(at.x, at.y, 20, 13).fill({ color: 0x2c5b3a });
      beds.circle(at.x - 4, at.y - 3, size * 0.55).fill({ color: [0xf2a7c1, 0xffe27a, 0xb79cf2, 0xf6efe0][hue] });
      beds.circle(at.x + 7, at.y + 3, size * 0.38).fill({ color: [0xf2a7c1, 0xffe27a, 0xb79cf2, 0xf6efe0][(hue + 1) % 4], alpha: 0.9 });
    }
  }
  // Shed gears, and glass nobody swept up
  for (let i = 0; i < 46; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * (GARDENS.radius - 24);
    const at = { x: GARDENS.x + Math.cos(a) * d, y: GARDENS.y + Math.sin(a) * d };
    const s = 5 + rng() * 7;
    if (KEEP_OPEN.some((p) => gap(at, p) < 60)) continue;
    if (i % 9 === 0) drawGear(beds, at.x, at.y, s + 7, 0x94713a);
    else beds.poly([at.x, at.y - s, at.x + s * 0.8, at.y + s * 0.3, at.x - s * 0.5, at.y + s * 0.6]).fill({ color: 0xcff7f0, alpha: 0.42 });
  }
  groundLayer.addChild(beds);

  for (const o of FRONTIER_OBSTACLES) {
    if (o.look === 'greenhouse') place(entityLayer, createGreenhouse(o), o);
    if (o.look === 'fountain') place(entityLayer, createFountain(o), o);
  }
}

/** Call after the pools are drawn and before the signposts. Roads, pools, portals and lanterns come from the shared Act 2 loops. */
export function buildAct2Frontier(groundLayer: Container, entityLayer: Container): void {
  // Its own stream, so this half never changes how the northern half is scattered
  const rng = createRng(31174);
  scatterSouth(groundLayer, entityLayer, rng);
  buildMarket(groundLayer, entityLayer, rng);
  buildGardens(groundLayer, entityLayer, rng);
  for (const o of FRONTIER_OBSTACLES) if (o.look === 'column') place(entityLayer, createColumn(o), o);
}

/** The Conservatory's floor: an old mosaic with roots pushing through. Draw on its floor decoration layer. */
export function drawConservatoryDecor(g: Graphics, width: number, height: number): void {
  const center = { x: 1560, y: 560 };
  g.circle(center.x, center.y, 230).fill({ color: 0x2c4a30, alpha: 0.85 }).stroke({ color: 0xb7e86a, width: 4, alpha: 0.5 });
  g.circle(center.x, center.y, 150).stroke({ color: 0xffb347, width: 3, alpha: 0.45 });
  const rng = createRng(8812);
  for (let i = 0; i < 16; i++) {
    const x = 120 + rng() * (width - 240);
    const y = rng() < 0.5 ? 96 : height - 96;
    const reach = (y < height / 2 ? 1 : -1) * (60 + rng() * 90);
    const sway = (rng() - 0.5) * 120;
    g.moveTo(x, y).quadraticCurveTo(x + sway, y + reach * 0.5, x + sway * 0.4, y + reach).stroke({ color: 0x3f7a48, width: 7, alpha: 0.6, cap: 'round' });
    g.ellipse(x + sway * 0.4, y + reach, 11, 7).fill({ color: 0x5fa85a, alpha: 0.75 });
  }
}

/** The pillars of the Conservatory: big glazed pots whose plants have long stopped listening. */
export function createPlanter(radius: number): Graphics {
  const g = new Graphics();
  const r = radius;
  g.ellipse(0, 14, r * 1.02, r * 0.46).fill({ color: SHADE, alpha: 0.55 });
  for (const [x, y, size, color] of [
    [-0.62, -1.3, 0.5, 0x2f6b41],
    [0.64, -1.26, 0.48, 0x2f6b41],
    [0, -1.72, 0.58, 0x3f8550],
    [-0.3, -1.2, 0.5, 0x4f9a5c],
    [0.34, -1.16, 0.46, 0x4f9a5c],
  ] as const) {
    g.ellipse(r * x, r * y, r * size, r * size * 0.86).fill({ color }).stroke({ color: INK, width: 3.5 });
  }
  for (const [x, y, color] of [
    [-0.66, -1.38, 0xf2a0c4],
    [0.1, -1.9, 0xffe27a],
    [0.6, -1.3, 0xc9a2f2],
    [-0.12, -1.28, 0xf2a0c4],
  ] as const) {
    g.circle(r * x, r * y, r * 0.11).fill({ color }).stroke({ color: INK, width: 2 });
  }
  g.poly([-r * 0.78, -r * 0.9, r * 0.78, -r * 0.9, r * 0.6, r * 0.22, -r * 0.6, r * 0.22]).fill({ color: 0xb5654a }).stroke({ color: INK, width: 4, join: 'round' });
  g.poly([-r * 0.7, -r * 0.5, r * 0.7, -r * 0.5, r * 0.66, -r * 0.26, -r * 0.66, -r * 0.26]).fill({ color: 0xe0a35a, alpha: 0.85 });
  g.roundRect(-r * 0.9, -r * 1.02, r * 1.8, r * 0.28, 7).fill({ color: 0xc9785a }).stroke({ color: INK, width: 4 });
  // One vine has made a run for it
  g.moveTo(r * 0.5, -r * 0.9).quadraticCurveTo(r * 0.98, -r * 0.5, r * 0.72, r * 0.02).stroke({ color: 0x4f9a5c, width: 5, cap: 'round' });
  g.ellipse(r * 0.74, r * 0.04, r * 0.15, r * 0.1).fill({ color: 0x5fa85a }).stroke({ color: INK, width: 2 });
  return g;
}

// ===== Foes and Lord Marrowby =====

/** Marks the side a diving-bell knight is covering. */
export function drawShield(g: Graphics, knight: Vec2, facing: number): void {
  // Wide enough to show around the sprite standing on it
  const r = 68;
  const from = facing - KNIGHT_SHIELD_HALF_ARC;
  const to = facing + KNIGHT_SHIELD_HALF_ARC;
  const arc = () => g.moveTo(knight.x + Math.cos(from) * r, knight.y + Math.sin(from) * r).arc(knight.x, knight.y, r, from, to);
  arc().stroke({ color: INK, width: 11, alpha: 0.7, cap: 'round' });
  arc().stroke({ color: 0xe6b558, width: 6, alpha: 0.95, cap: 'round' });
}

export function drawMothBolt(g: Graphics, bolt: MothBolt): void {
  const whole = bolt.splitInSec !== null;
  const r = whole ? 12 : 7.5;
  const a = Math.atan2(bolt.vy, bolt.vx);
  const y = bolt.y - 30;
  g.ellipse(bolt.x, bolt.y + 2, r, r * 0.45).fill({ color: SHADE, alpha: 0.4 });
  g.circle(bolt.x, y, r * 1.9).fill({ color: 0xb9f0ff, alpha: 0.2 });
  const at = (turn: number, d: number) => [bolt.x + Math.cos(a + turn) * d, y + Math.sin(a + turn) * d];
  g.poly([...at(0, r * 1.5), ...at(Math.PI / 2, r * 0.8), ...at(Math.PI, r * 1.1), ...at(-Math.PI / 2, r * 0.8)]).fill({ color: 0xe6fbff }).stroke({ color: 0x4b3a78, width: 2.5, join: 'round' });
  // A crack that widens as the split comes closer
  if (whole) g.moveTo(...(at(0, r) as [number, number])).lineTo(...(at(Math.PI, r * 0.8) as [number, number])).stroke({ color: 0x9b6bd6, width: bolt.splitInSec! < 0.25 ? 4 : 2 });
}

export function drawVineRound(g: Graphics, round: VineRound): void {
  if (round.delaySec > 0) return;
  const { center } = round;
  const ready = Math.min(1, round.elapsedSec / round.warnSec);
  const struck = ready >= 1;
  for (const a of round.angles) {
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const at = (along: number, aside: number) => [center.x + cos * along - sin * aside, center.y + sin * along + cos * aside];
    const lane = (len: number) => [...at(0, VINE_HALF_WIDTH), ...at(len, VINE_HALF_WIDTH), ...at(len, -VINE_HALF_WIDTH), ...at(0, -VINE_HALF_WIDTH)];
    if (!struck) {
      g.poly(lane(VINE_LENGTH)).fill({ color: 0xa6e05a, alpha: 0.12 + ready * 0.14 }).stroke({ color: 0xb7e86a, width: 3, alpha: 0.9 });
      g.poly(lane(VINE_LENGTH * ready)).fill({ color: 0xa6e05a, alpha: 0.24 });
      continue;
    }
    const wave: number[] = [];
    for (let d = 0; d <= VINE_LENGTH; d += 20) wave.push(...at(d, Math.sin(d * 0.05) * 9));
    g.poly(wave, false).stroke({ color: 0x1c3017, width: 27, cap: 'round', join: 'round' });
    g.poly(wave, false).stroke({ color: 0x5c9a3f, width: 18, cap: 'round', join: 'round' });
    for (let d = 50; d < VINE_LENGTH; d += 64) {
      const [x, y] = at(d, (d / 64) % 2 < 1 ? 17 : -17);
      g.ellipse(x, y, 13, 8).fill({ color: 0x86c553 }).stroke({ color: 0x1c3017, width: 2.5 });
    }
  }
}

/** `ready` runs from 0 to 1 as he fills up. `left` is the share of damage still needed to pop him. */
export function drawSwell(g: Graphics, at: Vec2, ready: number, left: number): void {
  g.circle(at.x, at.y, SWELL_BURST_RADIUS).fill({ color: 0xff9a3c, alpha: 0.1 + ready * 0.12 }).stroke({ color: 0xffb347, width: 4, alpha: 0.95 });
  g.circle(at.x, at.y, SWELL_BURST_RADIUS * ready).fill({ color: 0xff9a3c, alpha: 0.2 });
  // How much pride is left to let out
  const r = 84;
  g.circle(at.x, at.y, r).stroke({ color: INK, width: 12, alpha: 0.6 });
  if (left > 0) g.moveTo(at.x, at.y - r).arc(at.x, at.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left).stroke({ color: 0xffe27a, width: 7 });
}

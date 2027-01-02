import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { drawPine } from './act1Ground';
import { CHEESE_RADIUS, getWheelPosition, type CheeseWheel } from '../sim/baron';
import { createRng, type Rng } from '../sim/rng';
import { createSouthlandChests, createSouthlandHerbs, MILL_POS, MILL_WHEEL_POS, SCARECROW_POS } from '../sim/southlands';
import type { CollisionCircle, Vec2 } from '../sim/types';
import { LASTING_WAYSTONES, type WaystoneDef } from '../sim/waystones';
import { spoilsSight } from '../sim/sights';
import { WILD_SPOTS } from '../sim/wilds';
import { ACT1_CLEARINGS, ACT1_OBSTACLES, CREEK_CENTER_X, WORLD_HEIGHT, WORLD_WIDTH } from '../sim/world';

/** Scenery of Misty Pinewood's southern half. Everything solid here stands on a circle from ACT1_OBSTACLES. */

const ACT1_STONES = LASTING_WAYSTONES.filter((w) => w.act === 1);

export interface SouthlandVisuals {
  /** Turns around its own centre. */
  wheel: Graphics;
  capGlow: Graphics;
  /** `glow` stays hidden until the waystone is lit. */
  waystones: WaystoneVisual[];
}

/** Start, bend, end, width. */
export type Trail = readonly [x1: number, y1: number, cx: number, cy: number, x2: number, y2: number, width: number];

export const SOUTHLAND_TRAILS: readonly Trail[] = [
  // Bramblewood -> Moonmoss Hollow
  [1460, 1600, 1370, 1980, 1180, 2180, 58],
  [1180, 2180, 1020, 2380, 785, 2690, 56],
  // Moonmoss Hollow -> mill bridge -> Old Mill
  [785, 2690, 980, 2920, 1480, 2840, 56],
  [1480, 2840, 1760, 2810, 2040, 2790, 56],
  [2040, 2790, 2250, 2800, 2490, 2740, 58],
  // Down to the cellar door
  [2425, 2752, 2425, 2700, 2425, 2668, 40],
  // North road, back up to the Causeway
  [2490, 2740, 2470, 2500, 2400, 2300, 56],
  [2400, 2300, 2340, 2050, 2350, 1850, 54],
  [2350, 1850, 2360, 1500, 2330, 1100, 54],
];

const INK = 0x221a14;
const MOONMOSS = ACT1_CLEARINGS.find((z) => z.id === 'moonmoss_hollow')!;
const OLD_MILL = ACT1_CLEARINGS.find((z) => z.id === 'old_mill')!;
const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

const CAP_STALKS = ACT1_OBSTACLES.filter((o) => gap(o, MOONMOSS) < MOONMOSS.radius);
const HAY_BALES = ACT1_OBSTACLES.filter((o) => o.radius === 38 && gap(o, OLD_MILL) < OLD_MILL.radius);
const MILL_WALLS = ACT1_OBSTACLES.filter((o) => gap(o, MILL_POS) < 80);
const DRAWN_HERE = new Set<CollisionCircle>([...CAP_STALKS, ...HAY_BALES, ...MILL_WALLS]);

/** True for obstacles this module draws itself, so the world builder leaves them alone. */
export function isSouthlandProp(obs: CollisionCircle): boolean {
  return DRAWN_HERE.has(obs);
}

function scatterWoods(groundLayer: Container, entityLayer: Container, rng: Rng, isOnTrail: (p: Vec2, margin: number) => boolean, fromY: number): void {
  const flora = new Graphics();
  for (let i = 0; i < 85; i++) {
    const at = { x: 160 + rng() * (WORLD_WIDTH - 320), y: fromY + rng() * (WORLD_HEIGHT - 140 - fromY) };
    const r = 2.5 + rng() * 2;
    const hue = Math.floor(rng() * 4);
    if (Math.abs(at.x - CREEK_CENTER_X) < 90 || gap(at, MOONMOSS) < MOONMOSS.radius) continue;
    flora.circle(at.x, at.y, r).fill({ color: [0xf7d87c, 0xf2a7c1, 0xa8e0ff, 0xe8f5cf][hue], alpha: 0.62 });
  }
  groundLayer.addChild(flora);

  // Nothing a hero might come looking for should end up behind a tree
  const keepOpen: Vec2[] = [...createSouthlandChests(), ...createSouthlandHerbs(), ...WILD_SPOTS[1], ...ACT1_STONES.map((w) => w.pos), ...ACT1_OBSTACLES];
  for (let i = 0; i < 88; i++) {
    const at = { x: 80 + rng() * (WORLD_WIDTH - 160), y: fromY + rng() * (WORLD_HEIGHT - 90 - fromY) };
    const sc = 0.82 + rng() * 0.48;
    if (Math.abs(at.x - CREEK_CENTER_X) < 110 || isOnTrail(at, 62) || isOnTrail({ x: at.x, y: at.y - 58 * sc }, 58)) continue;
    if ([MOONMOSS, OLD_MILL].some((z) => gap(at, z) < z.radius - 18)) continue;
    if (spoilsSight(1, at, 50) || keepOpen.some((p) => gap(at, p) < 92)) continue;
    const tree = new Graphics();
    drawPine(tree, sc);
    tree.position.set(at.x, at.y);
    tree.zIndex = at.y;
    entityLayer.addChild(tree);
  }
}

// ===== Moonmoss Hollow =====

function drawSmallMushroom(g: Graphics, x: number, y: number, s: number, color: number): void {
  g.ellipse(x, y + 2 * s, 9 * s, 3.5 * s).fill({ color: 0x0a1719, alpha: 0.45 });
  g.circle(x, y - 7 * s, 15 * s).fill({ color, alpha: 0.13 });
  g.roundRect(x - 2.4 * s, y - 8 * s, 4.8 * s, 10 * s, 2).fill({ color: 0xe9dcc0 });
  g.poly([x - 8.5 * s, y - 7 * s, x - 6 * s, y - 13 * s, x, y - 15.5 * s, x + 6 * s, y - 13 * s, x + 8.5 * s, y - 7 * s])
    .fill({ color })
    .stroke({ color: 0x173236, width: 1.6, join: 'round' });
  g.circle(x - 2.5 * s, y - 11 * s, 1.5 * s).fill({ color: 0xf0fff8, alpha: 0.9 });
}

const SPORE_COLORS = [0x6fe3d2, 0x8fb8ff, 0xb79cf2];

function createTallCap(obs: CollisionCircle, rng: Rng): Graphics {
  const g = new Graphics();
  const r = obs.radius;
  const height = r * (3.5 + rng() * 0.6);
  const wide = r * 2.3;
  const lean = (rng() - 0.5) * r * 0.5;
  g.ellipse(0, 10, r * 1.05, r * 0.46).fill({ color: 0x0a1719, alpha: 0.55 });
  // Stalk, flared at the foot
  g.moveTo(-r * 0.86, 10)
    .quadraticCurveTo(-r * 0.36, -height * 0.25, -r * 0.34 + lean, -height)
    .lineTo(r * 0.34 + lean, -height)
    .quadraticCurveTo(r * 0.36, -height * 0.25, r * 0.86, 10)
    .closePath()
    .fill({ color: 0xcdbf9f })
    .stroke({ color: INK, width: 4, join: 'round' });
  g.moveTo(r * 0.16, 2).quadraticCurveTo(r * 0.08, -height * 0.4, r * 0.12 + lean, -height * 0.9).stroke({ color: 0x9a8b70, width: 3, alpha: 0.6 });
  g.poly([-r * 0.48 + lean, -height * 0.74, r * 0.48 + lean, -height * 0.74, r * 0.3 + lean, -height * 0.62, 0 + lean, -height * 0.67, -r * 0.3 + lean, -height * 0.62])
    .fill({ color: 0xe7dbbf })
    .stroke({ color: INK, width: 3, join: 'round' });
  // Cap, lit from below
  const capY = -height;
  g.moveTo(lean - wide, capY + 10)
    .bezierCurveTo(lean - wide * 0.95, capY - r * 1.7, lean + wide * 0.95, capY - r * 1.7, lean + wide, capY + 10)
    .quadraticCurveTo(lean, capY + r * 0.85, lean - wide, capY + 10)
    .closePath()
    .fill({ color: 0x2f7f8c })
    .stroke({ color: INK, width: 4.5, join: 'round' });
  g.ellipse(lean, capY + 11, wide * 0.84, r * 0.24).fill({ color: 0xa6fff0, alpha: 0.72 });
  g.moveTo(lean - wide * 0.72, capY - r * 0.46).quadraticCurveTo(lean - wide * 0.4, capY - r * 1.04, lean - 4, capY - r * 1.1).stroke({ color: 0x9be8dd, width: 5, alpha: 0.6, cap: 'round' });
  for (const [dx, dy, s] of [[-0.48, -0.34, 9], [0.02, -0.72, 11], [0.5, -0.4, 10], [0.18, -0.16, 6], [-0.74, 0.02, 5]]) {
    g.ellipse(lean + wide * dx, capY + r * dy, s * 1.15, s * 0.8).fill({ color: 0xd9fff4, alpha: 0.92 });
  }
  g.position.set(obs.x, obs.y);
  g.zIndex = obs.y;
  return g;
}

const FAIRY_RING = { x: 880, y: 2930, radius: 104, count: 15 };

function buildMoonmoss(groundLayer: Container, entityLayer: Container, rng: Rng, isOnTrail: (p: Vec2, margin: number) => boolean): Graphics {
  const moss = new Graphics();
  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * (MOONMOSS.radius - 50);
    moss.ellipse(MOONMOSS.x + Math.cos(a) * d, MOONMOSS.y + Math.sin(a) * d, 30 + rng() * 46, 14 + rng() * 20).fill({ color: rng() < 0.5 ? 0x2c6064 : 0x2a4f63, alpha: 0.34 });
  }
  moss.circle(FAIRY_RING.x, FAIRY_RING.y, FAIRY_RING.radius - 12).fill({ color: 0x3a7d74, alpha: 0.26 });
  groundLayer.addChild(moss);

  const capGlow = new Graphics();
  for (const cap of CAP_STALKS) {
    capGlow.circle(cap.x, cap.y - 10, cap.radius * 3.6).fill({ color: 0x5fe0d0, alpha: 0.09 });
    capGlow.circle(cap.x, cap.y - 6, cap.radius * 2.1).fill({ color: 0x8ffbe8, alpha: 0.13 });
    entityLayer.addChild(createTallCap(cap, rng));
  }
  capGlow.circle(FAIRY_RING.x, FAIRY_RING.y, FAIRY_RING.radius + 26).fill({ color: 0xa99cff, alpha: 0.09 });
  groundLayer.addChild(capGlow);

  const sprouts = new Graphics();
  for (let i = 0; i < 54; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * (MOONMOSS.radius + 30);
    const at = { x: MOONMOSS.x + Math.cos(a) * d, y: MOONMOSS.y + Math.sin(a) * d };
    const size = 0.75 + rng() * 0.75;
    const color = SPORE_COLORS[Math.floor(rng() * SPORE_COLORS.length)];
    if (isOnTrail(at, 40) || gap(at, FAIRY_RING) < FAIRY_RING.radius + 30) continue;
    drawSmallMushroom(sprouts, at.x, at.y, size, color);
  }
  for (let i = 0; i < FAIRY_RING.count; i++) {
    const a = (i / FAIRY_RING.count) * Math.PI * 2;
    drawSmallMushroom(sprouts, FAIRY_RING.x + Math.cos(a) * FAIRY_RING.radius, FAIRY_RING.y + Math.sin(a) * FAIRY_RING.radius * 0.72, 1.15 + (i % 3) * 0.14, SPORE_COLORS[i % 3]);
  }
  groundLayer.addChild(sprouts);
  return capGlow;
}

// ===== The Old Mill =====

const WHEAT = { x: 2590, y: 2590, w: 216, h: 164 };

function buildWheatField(groundLayer: Container, entityLayer: Container, rng: Rng): void {
  const field = new Graphics();
  field.roundRect(WHEAT.x - 14, WHEAT.y - 12, WHEAT.w + 28, WHEAT.h + 24, 26).fill({ color: 0x4f3d26, alpha: 0.85 });
  for (let row = 0; row < 9; row++) {
    const y = WHEAT.y + 8 + row * 18.5;
    field.moveTo(WHEAT.x - 2, y + 4).lineTo(WHEAT.x + WHEAT.w + 2, y + 4).stroke({ color: 0x3a2c1b, width: 3, alpha: 0.6 });
    for (let col = 0; col < 18; col++) {
      // Trampled gaps where the mice have been at it
      if (rng() < 0.2) continue;
      const x = WHEAT.x + 6 + col * 12.2 + (rng() - 0.5) * 5;
      const tilt = (rng() - 0.5) * 7;
      const h = 15 + rng() * 6;
      field.moveTo(x, y + 4).lineTo(x + tilt, y + 4 - h).stroke({ color: rng() < 0.5 ? 0xc99c45 : 0xdcb45b, width: 2.2 });
      field.ellipse(x + tilt, y + 2 - h, 2.6, 5).fill({ color: 0xf0cf78 });
    }
  }
  groundLayer.addChild(field);

  // What is left of the fence, along the back of the field
  for (const [x0, posts] of [[2612, 3], [2726, 4]] as const) {
    const fence = new Graphics();
    for (const railY of [-22, -11]) {
      fence.roundRect(-5, railY, (posts - 1) * 30 + 10, 5, 2).fill({ color: 0x8a6540 }).stroke({ color: INK, width: 1.8 });
    }
    for (let i = 0; i < posts; i++) {
      fence.poly([i * 30 - 4, 2, i * 30 - 4, -27, i * 30, -32, i * 30 + 4, -27, i * 30 + 4, 2]).fill({ color: 0x9b7349 }).stroke({ color: INK, width: 2 });
    }
    fence.position.set(x0, WHEAT.y - 16);
    fence.zIndex = WHEAT.y - 16;
    entityLayer.addChild(fence);
  }
}

function createHayBale(obs: CollisionCircle): Graphics {
  const g = new Graphics();
  const r = obs.radius;
  g.ellipse(0, 12, r * 1.1, r * 0.42).fill({ color: 0x0b120e, alpha: 0.5 });
  g.roundRect(-r, -r * 0.95, r * 2, r * 1.3, r * 0.42).fill({ color: 0xc79a45 }).stroke({ color: INK, width: 3.5 });
  g.ellipse(-r * 0.56, -r * 0.3, r * 0.44, r * 0.64).fill({ color: 0xe0b962 }).stroke({ color: INK, width: 3 });
  g.ellipse(-r * 0.56, -r * 0.3, r * 0.25, r * 0.38).stroke({ color: 0xa67b33, width: 2.5 });
  g.ellipse(-r * 0.56, -r * 0.3, r * 0.09, r * 0.14).fill({ color: 0xa67b33 });
  for (const x of [0.2, 0.62]) g.moveTo(r * x, -r * 0.93).lineTo(r * x, r * 0.33).stroke({ color: 0x8a6230, width: 3 });
  for (const [x, y] of [[-1.05, 0.34], [0.9, 0.38], [0.3, 0.42]]) g.moveTo(r * x, r * y).lineTo(r * x + 11, r * y - 5).stroke({ color: 0xe0b962, width: 2 });
  g.position.set(obs.x, obs.y);
  g.zIndex = obs.y;
  return g;
}

function createMill(): Graphics {
  const g = new Graphics();
  // Drawn from the middle of its front wall. The two wall circles reach from -112 to 112 across.
  g.ellipse(0, 4, 128, 24).fill({ color: 0x0b120e, alpha: 0.5 });
  // Stone ground floor
  g.roundRect(-108, -74, 216, 78, 7).fill({ color: 0x787166 }).stroke({ color: INK, width: 4.5 });
  for (const [x, y, w] of [[-98, -64, 32], [-58, -62, 24], [58, -64, 38], [-94, -42, 24], [66, -40, 30], [-98, -20, 36], [54, -18, 26], [84, -20, 18]]) {
    g.roundRect(x, y, w, 15, 5).fill({ color: 0x8e877a, alpha: 0.85 }).stroke({ color: 0x4d473f, width: 1.6 });
  }
  g.ellipse(-88, 0, 26, 7).fill({ color: 0x4d7a48, alpha: 0.9 });
  g.ellipse(92, 0, 20, 6).fill({ color: 0x4d7a48, alpha: 0.9 });
  // Timbered upper floor
  g.poly([-98, -72, -98, -138, 98, -138, 98, -72]).fill({ color: 0xd8c396 }).stroke({ color: INK, width: 4.5, join: 'round' });
  for (const [x1, y1, x2, y2] of [[-98, -106, 98, -106], [-44, -138, -44, -72], [44, -138, 44, -72], [-96, -74, -46, -104], [96, -74, 46, -104]]) {
    g.moveTo(x1, y1).lineTo(x2, y2).stroke({ color: 0x5e4029, width: 7 });
  }
  // Patched roof
  g.poly([-122, -130, -64, -216, 64, -216, 122, -130]).fill({ color: 0x8d4a35 }).stroke({ color: INK, width: 5, join: 'round' });
  for (const [y, half] of [[-192, 80], [-171, 94], [-150, 108]]) {
    g.moveTo(-half, y).lineTo(half, y).stroke({ color: 0x6a3325, width: 3 });
    for (let x = -half + 12; x < half - 6; x += 21) g.moveTo(x, y).lineTo(x + 3, y + 13).stroke({ color: 0x6a3325, width: 2 });
  }
  g.poly([22, -198, 62, -194, 58, -168, 20, -172]).fill({ color: 0xa98352 }).stroke({ color: INK, width: 3, join: 'round' });
  g.poly([-52, -212, -12, -213, -24, -196, -60, -194]).fill({ color: 0x5d8a52, alpha: 0.9 });
  // Chimney
  g.rect(70, -228, 24, 44).fill({ color: 0x6b645a }).stroke({ color: INK, width: 4 });
  g.roundRect(65, -234, 34, 11, 3).fill({ color: 0x827a6d }).stroke({ color: INK, width: 3.5 });
  // Somebody left a light on
  for (const x of [-70, 70]) {
    g.circle(x, -120, 21).fill({ color: 0xffcf6b, alpha: 0.17 });
    g.roundRect(x - 11, -132, 22, 22, 4).fill({ color: 0xffd873 }).stroke({ color: INK, width: 3.5 });
    g.moveTo(x, -132).lineTo(x, -110).moveTo(x - 11, -121).lineTo(x + 11, -121).stroke({ color: INK, width: 2.5 });
  }
  g.circle(0, -121, 13).fill({ color: 0xffd873 }).stroke({ color: INK, width: 3.5 });
  g.moveTo(-13, -121).lineTo(13, -121).moveTo(0, -134).lineTo(0, -108).stroke({ color: INK, width: 2.5 });
  // Boarded front door
  g.roundRect(-25, -62, 50, 66, 16).fill({ color: 0x6b452a }).stroke({ color: INK, width: 4 });
  g.moveTo(-8, -58).lineTo(-8, 2).moveTo(9, -58).lineTo(9, 2).stroke({ color: 0x452b17, width: 2.5 });
  g.poly([-33, -42, 31, -54, 33, -44, -31, -32]).fill({ color: 0xa57b4b }).stroke({ color: INK, width: 3 });
  g.poly([-32, -24, 32, -16, 31, -6, -33, -14]).fill({ color: 0xa57b4b }).stroke({ color: INK, width: 3 });
  // Flour sacks by the step
  for (const [x, y, s] of [[46, -2, 1], [64, 2, 0.84]]) {
    g.ellipse(x, y - 11 * s, 13 * s, 15 * s).fill({ color: 0xe5d8ba }).stroke({ color: INK, width: 3 });
    g.poly([x - 6 * s, y - 24 * s, x + 6 * s, y - 24 * s, x + 9 * s, y - 32 * s, x - 9 * s, y - 32 * s]).fill({ color: 0xd3c29c }).stroke({ color: INK, width: 2.5 });
  }
  g.position.set(MILL_POS.x, MILL_POS.y + 62);
  g.zIndex = MILL_POS.y + 62;
  return g;
}

const WHEEL_RADIUS = 60;

function createWheel(): Graphics {
  const g = new Graphics();
  const spokes = 8;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const at = (r: number, turn = 0): [number, number] => [Math.cos(a + turn) * r, Math.sin(a + turn) * r];
    g.moveTo(0, 0).lineTo(...at(WHEEL_RADIUS)).stroke({ color: INK, width: 10 });
    g.moveTo(0, 0).lineTo(...at(WHEEL_RADIUS)).stroke({ color: 0x8c633b, width: 5.5 });
    // Paddles
    g.poly([...at(WHEEL_RADIUS - 7, -0.15), ...at(WHEEL_RADIUS + 11, -0.13), ...at(WHEEL_RADIUS + 11, 0.13), ...at(WHEEL_RADIUS - 7, 0.15)])
      .fill({ color: i === 3 ? 0xb58a55 : 0x7a5431 })
      .stroke({ color: INK, width: 3, join: 'round' });
  }
  for (const r of [WHEEL_RADIUS - 5, WHEEL_RADIUS * 0.56]) {
    g.circle(0, 0, r).stroke({ color: INK, width: 11 });
    g.circle(0, 0, r).stroke({ color: 0x9a6e42, width: 6 });
  }
  g.circle(0, 0, 11).fill({ color: 0x5f5a52 }).stroke({ color: INK, width: 3.5 });
  g.circle(-2, -2, 4).fill({ color: 0xa39c8f });
  g.position.set(MILL_WHEEL_POS.x, MILL_WHEEL_POS.y);
  g.zIndex = MILL_POS.y + 63;
  return g;
}

function createScarecrow(): Graphics {
  const g = new Graphics();
  g.ellipse(0, 4, 20, 7).fill({ color: 0x0b120e, alpha: 0.45 });
  g.roundRect(-4, -72, 8, 76, 3).fill({ color: 0x7a5532 }).stroke({ color: INK, width: 2.5 });
  g.roundRect(-40, -62, 80, 7, 3).fill({ color: 0x7a5532 }).stroke({ color: INK, width: 2.5 });
  // Coat that used to belong to the miller
  g.poly([-34, -66, 34, -66, 36, -50, 19, -50, 23, -14, 9, -20, 0, -12, -9, -20, -23, -14, -19, -50, -36, -50]).fill({ color: 0x5b6d8c }).stroke({ color: INK, width: 3.5, join: 'round' });
  g.poly([2, -44, 16, -42, 14, -30, 1, -32]).fill({ color: 0xc7763f }).stroke({ color: INK, width: 2 });
  for (const side of [-1, 1]) for (const dy of [-5, 0, 5]) g.moveTo(side * 36, -58).lineTo(side * 49, -58 + dy).stroke({ color: 0xe0b962, width: 2.6 });
  g.circle(0, -82, 16).fill({ color: 0xdcc28d }).stroke({ color: INK, width: 3.5 });
  g.circle(-6, -84, 2.6).fill({ color: INK });
  g.circle(6, -84, 2.6).fill({ color: INK });
  g.moveTo(-7, -75).quadraticCurveTo(0, -70, 7, -75).stroke({ color: INK, width: 2.5 });
  g.ellipse(0, -93, 27, 7).fill({ color: 0x8d6a3a }).stroke({ color: INK, width: 3 });
  g.poly([-14, -95, -9, -117, 7, -121, 14, -95]).fill({ color: 0x9d7845 }).stroke({ color: INK, width: 3, join: 'round' });
  // A crow, entirely unimpressed
  g.ellipse(31, -73, 10, 7).fill({ color: 0x2b2c3b }).stroke({ color: INK, width: 2 });
  g.circle(39, -80, 6).fill({ color: 0x2b2c3b }).stroke({ color: INK, width: 2 });
  g.poly([44, -82, 53, -79, 44, -77]).fill({ color: 0xe0a33a });
  g.circle(41, -81, 1.5).fill({ color: 0xffffff });
  g.position.set(SCARECROW_POS.x, SCARECROW_POS.y);
  g.zIndex = SCARECROW_POS.y;
  return g;
}

// ===== Waystones =====

export interface WaystoneVisual {
  id: string;
  glow: Graphics;
  label: Text;
}

export function createWaystone(def: WaystoneDef, groundLayer: Container, entityLayer: Container): WaystoneVisual {
  const glow = new Graphics();
  glow.circle(0, 0, 74).fill({ color: 0x5cf2d6, alpha: 0.22 });
  glow.position.set(def.pos.x, def.pos.y);
  glow.visible = false;
  groundLayer.addChild(glow);

  const stone = new Container();
  stone.position.set(def.pos.x, def.pos.y);
  stone.zIndex = def.pos.y;
  const g = new Graphics();
  g.ellipse(0, 10, 28, 12).fill({ color: 0x0a130e, alpha: 0.5 });
  g.poly([0, -76, -22, -16, -16, 10, 16, 10, 22, -16]).fill({ color: 0x596662 }).stroke({ color: 0x222926, width: 3.5 });
  g.poly([0, -56, -8, -28, 0, -10, 8, -28]).fill({ color: 0x6ff5dd });
  const label = new Text({
    text: `✦ ${def.name} Waystone (Walk near to light)`,
    style: new TextStyle({
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#9ef7e8',
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
    }),
  });
  label.anchor.set(0.5, 1);
  label.y = -82;
  stone.addChild(g, label);
  entityLayer.addChild(stone);
  return { id: def.id, glow, label };
}

export function buildSouthlands(groundLayer: Container, entityLayer: Container, isOnTrail: (p: Vec2, margin: number) => boolean, woodsFromY: number): SouthlandVisuals {
  // Its own stream, so this half never changes how the northern half is scattered
  const rng = createRng(20417);
  scatterWoods(groundLayer, entityLayer, rng, isOnTrail, woodsFromY);
  const capGlow = buildMoonmoss(groundLayer, entityLayer, rng, isOnTrail);
  buildWheatField(groundLayer, entityLayer, rng);
  const wheel = createWheel();
  entityLayer.addChild(createMill(), wheel, createScarecrow(), ...HAY_BALES.map(createHayBale));
  return { wheel, capGlow, waystones: ACT1_STONES.map((w) => createWaystone(w, groundLayer, entityLayer)) };
}

// ===== Baron von Crumb =====

const CHEESE_LANE = 0xffd05c;
const LANE_HALF_WIDTH = CHEESE_RADIUS + 14;

/** Warns along the whole lane, then shows the cheese rolling down what is left of it. */
export function drawCheeseWheel(g: Graphics, wheel: CheeseWheel): void {
  const { from, dir, length } = wheel;
  const nx = -dir.y * LANE_HALF_WIDTH;
  const ny = dir.x * LANE_HALF_WIDTH;
  const lane = (a: number, b: number) => [
    from.x + dir.x * a + nx,
    from.y + dir.y * a + ny,
    from.x + dir.x * b + nx,
    from.y + dir.y * b + ny,
    from.x + dir.x * b - nx,
    from.y + dir.y * b - ny,
    from.x + dir.x * a - nx,
    from.y + dir.y * a - ny,
  ];
  if (wheel.delaySec > 0) {
    const ready = Math.min(1, 1 - wheel.delaySec / wheel.warnSec);
    g.poly(lane(0, length)).fill({ color: CHEESE_LANE, alpha: 0.12 + ready * 0.14 }).stroke({ color: CHEESE_LANE, width: 3, alpha: 0.9 });
    g.poly(lane(0, length * ready)).fill({ color: CHEESE_LANE, alpha: 0.24 });
    return;
  }
  if (wheel.travelled < length) g.poly(lane(wheel.travelled, length)).fill({ color: CHEESE_LANE, alpha: 0.13 });

  const at = getWheelPosition(wheel);
  const r = CHEESE_RADIUS;
  const y = at.y - r * 0.62;
  const turn = (wheel.travelled / r) * (dir.x < 0 ? -1 : 1);
  g.ellipse(at.x, at.y + 6, r * 1.02, r * 0.4).fill({ color: 0x0b0906, alpha: 0.5 });
  // Rind showing behind the face gives it some thickness
  g.circle(at.x + 7, y - 2, r).fill({ color: 0xb5452f }).stroke({ color: INK, width: 4 });
  g.circle(at.x, y, r).fill({ color: 0xf6c552 }).stroke({ color: INK, width: 4 });
  g.circle(at.x, y, r - 5).stroke({ color: 0xd9992f, width: 3 });
  for (const [angle, dist, size] of [[0.2, 0.55, 6.5], [1.9, 0.42, 5], [3.1, 0.66, 5.5], [4.4, 0.36, 7], [5.4, 0.7, 4]]) {
    g.circle(at.x + Math.cos(angle + turn) * r * dist, y + Math.sin(angle + turn) * r * dist, size).fill({ color: 0xd08f2a });
  }
  g.circle(at.x - r * 0.34, y - r * 0.42, 4.5).fill({ color: 0xfff0b5, alpha: 0.75 });
}

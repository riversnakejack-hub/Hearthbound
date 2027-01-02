import { Graphics, type Container } from 'pixi.js';
import {
  ACT2_CLEARINGS,
  ACT2_FLOODGATES,
  ACT2_OBSTACLES,
  ACT2_PORTALS,
  ACT2_WATER_POOLS,
  ACT2_WAYSTONE_POS,
  ACT2_WIDTH,
  BELFRY_GATE_X,
  createAct2Chests,
  createAct2Herbs,
  createAct2RoadLanterns,
  createAct2WorldMobs,
} from '../sim/act2World';
import { createRng, type Rng } from '../sim/rng';
import type { Vec2 } from '../sim/types';
import { spoilsSight } from '../sim/sights';
import { WILD_SPOTS } from '../sim/wilds';
import { createBrokenArch, createCypress } from './act2FrontierBuilder';
import { CLUTTER, mix, shade, type Draw } from './floorDressing';
import { walkRoad, type RoadCurve } from './scenery';

/** What makes the older, northern half of the Sunken Lantern Ruins look lived in, and then drowned. Only for show. */

const INK = 0x1a1a18;
const PAVING = 0x5a6b6c;
const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

/** Old paving: three stones across, worn, cracked, and missing here and there. */
export function pave(layer: Container, roads: readonly RoadCurve[]): void {
  const rng = createRng(4411);
  const g = new Graphics();
  for (const road of roads) {
    const rows = 3;
    const across = (road.width - 8) / rows;
    walkRoad(road, 40).forEach((p, step) => {
      const along = { x: Math.cos(p.angle), y: Math.sin(p.angle) };
      const side = { x: -along.y, y: along.x };
      for (let r = 0; r < rows; r++) {
        if (rng() < 0.13) continue;
        const off = (r - (rows - 1) / 2) * across;
        const shift = r % 2 === step % 2 ? 9 : -5;
        const cx = p.x + side.x * off + along.x * shift;
        const cy = p.y + side.y * off + along.y * shift;
        const l = 15 + rng() * 4;
        const w = across / 2 - 2.5;
        const corner = (a: number, b: number) => [cx + along.x * a * l + side.x * b * w + rng() * 3, cy + along.y * a * l + side.y * b * w + rng() * 3];
        g.poly([...corner(-1, -1), ...corner(1, -1), ...corner(1, 1), ...corner(-1, 1)]).fill({ color: shade(PAVING, 0.84 + rng() * 0.3), alpha: 0.72 });
      }
      if (rng() < 0.16) {
        const edge = (rng() < 0.5 ? -1 : 1) * (road.width / 2 + 9);
        g.ellipse(p.x + side.x * edge, p.y + side.y * edge, 9 + rng() * 6, 6 + rng() * 3).fill({ color: mix(PAVING, 0x3b7a60, rng() * 0.6) }).stroke({ color: INK, width: 2, alpha: 0.7 });
      }
    });
  }
  layer.addChild(g);
}

/** What each zone has lying about. */
const ZONE_CLUTTER: Record<string, readonly Draw[]> = {
  drowned_causeway: [CLUTTER.slabs, CLUTTER.urn, CLUTTER.reeds, CLUTTER.slabs, CLUTTER.shells],
  moss_cloister: [CLUTTER.slabs, CLUTTER.leaves, CLUTTER.toadstools, CLUTTER.candles, CLUTTER.pebbles],
  amber_mire: [CLUTTER.lilyPads, CLUTTER.reeds, CLUTTER.leaves, CLUTTER.reeds, CLUTTER.pebbles],
  sunken_aqueduct: [CLUTTER.slabs, CLUTTER.puddle, CLUTTER.gear, CLUTTER.shells, CLUTTER.grate],
  belfry_approach: [CLUTTER.slabs, CLUTTER.candles, CLUTTER.chain, CLUTTER.urn, CLUTTER.slabs],
};
const WILD_CLUTTER: readonly Draw[] = [CLUTTER.reeds, CLUTTER.lilyPads, CLUTTER.pebbles, CLUTTER.slabs, CLUTTER.puddle, CLUTTER.reeds, CLUTTER.leaves, CLUTTER.shells];

/** Nothing a hero might come looking for should end up behind or under scenery. */
const LOOKED_FOR: readonly Vec2[] = [
  ...createAct2Chests(),
  ...createAct2Herbs(),
  ...createAct2RoadLanterns(),
  ...ACT2_PORTALS,
  ...ACT2_FLOODGATES,
  ...ACT2_OBSTACLES,
  ...WILD_SPOTS[2],
  ACT2_WAYSTONE_POS,
];

const isInPool = (p: Vec2, spare: number) => ACT2_WATER_POOLS.some((w) => ((p.x - w.x) / (w.rx + spare)) ** 2 + ((p.y - w.y) / (w.ry + spare)) ** 2 < 1);

/** Small things on the ground of the northern half, in and between the zones. */
export function planNorthClutter(roads: readonly RoadCurve[], northHeight: number, rng: Rng): (Vec2 & { zone: string | null })[] {
  const road = roads.flatMap((r) => walkRoad(r, 60).map((p) => ({ ...p, half: r.width / 2 })));
  const spots: (Vec2 & { zone: string | null })[] = [];
  for (let tries = 0; tries < 1500 && spots.length < 210; tries++) {
    const at = { x: 120 + rng() * (ACT2_WIDTH - 240), y: 130 + rng() * (northHeight - 200) };
    if (spoilsSight(2, at) || isInPool(at, 60) || LOOKED_FOR.some((p) => gap(p, at) < 85) || spots.some((p) => gap(p, at) < 105)) continue;
    if (road.some((p) => gap(p, at) < p.half + 42)) continue;
    const zone = ACT2_CLEARINGS.find((z) => gap(z, at) < z.radius);
    if (zone?.id === 'dry_pier') continue;
    spots.push({ ...at, zone: zone && zone.id in ZONE_CLUTTER ? zone.id : null });
  }
  return spots;
}

export function dressNorth(layer: Container, roads: readonly RoadCurve[], northHeight: number): void {
  const rng = createRng(26011);
  // Patches of weed and silt, so the ground is not one flat color
  const silt = new Graphics();
  for (let i = 0; i < 190; i++) {
    const x = 90 + rng() * (ACT2_WIDTH - 180);
    const y = 90 + rng() * (northHeight - 160);
    silt.ellipse(x, y, 60 + rng() * 130, 24 + rng() * 48).fill({ color: rng() < 0.5 ? 0x3d6a62 : 0x0b1a1e, alpha: 0.13 });
  }
  layer.addChildAt(silt, Math.min(2, layer.children.length));

  const things = new Graphics();
  planNorthClutter(roads, northHeight, rng).forEach((at, i) => {
    const pool = at.zone ? ZONE_CLUTTER[at.zone] : WILD_CLUTTER;
    pool[i % pool.length](things, at, 0.9 + rng() * 0.45, rng);
  });
  things.alpha = 0.86;
  layer.addChild(things);
}

/** One piece of scenery between the zones, or nothing where it would hide something. */
export function createNorthRuin(at: Vec2, size: number, roll: number, roads: readonly RoadCurve[]): Graphics | null {
  if (Math.abs(at.x - BELFRY_GATE_X) < 100 || spoilsSight(2, at, 50)) return null;
  // Neither on the road nor tall enough to hide it from just below
  if (roads.some((r) => walkRoad(r, 50).some((p) => gap(p, at) < r.width / 2 + 45 || gap(p, { x: at.x, y: at.y - 60 * size }) < r.width / 2 + 25))) return null;
  if (LOOKED_FOR.some((p) => gap(p, at) < 105) || FOES.some((m) => gap(m, at) < 90)) return null;
  if (roll < 0.42) return createCypress(size);
  if (roll < 0.66) return createBrokenArch(size);
  return createStump(size);
}
const FOES = createAct2WorldMobs();

/** What is left of a tall column: some still stand, some lost their heads. */
function createStump(s: number): Graphics {
  const g = new Graphics();
  g.ellipse(0, 12, 30 * s, 12 * s).fill({ color: 0x071012, alpha: 0.45 });
  g.roundRect(-22 * s, -4 * s, 44 * s, 16 * s, 4).fill({ color: 0x3f5156 }).stroke({ color: INK, width: 3 });
  g.poly([-15 * s, -4 * s, -15 * s, -66 * s, -5 * s, -58 * s, 2 * s, -74 * s, 15 * s, -62 * s, 15 * s, -4 * s]).fill({ color: 0x5b6f74 }).stroke({ color: INK, width: 3, join: 'round' });
  for (const x of [-7, 0, 7]) g.moveTo(x * s, -9 * s).lineTo(x * s, -50 * s).stroke({ color: 0x40535a, width: 2.5 });
  g.poly([8 * s, -62 * s, 13 * s, -61 * s, 13 * s, -6 * s, 8 * s, -6 * s]).fill({ color: 0x000000, alpha: 0.17 });
  g.ellipse(-9 * s, -5 * s, 12 * s, 5 * s).fill({ color: 0x3f8265 });
  g.ellipse(25 * s, 8 * s, 11 * s, 7 * s).fill({ color: 0x5b6f74 }).stroke({ color: INK, width: 2.5 });
  return g;
}

import { Container, Graphics, Sprite, Text, TextStyle, type Texture } from 'pixi.js';
import { getEastShore, getNorthShore, getSouthShore, getWestShore, GULL_ROCK, isOnMainland, SANDBAR } from '../sim/act3Shore';
import {
  ACT3_CLEARINGS,
  ACT3_DRIFT_BOTTLES,
  ACT3_GUST_LANES,
  ACT3_HEIGHT,
  ACT3_OBSTACLES,
  ACT3_PORTALS,
  ACT3_ROAD_CURVES,
  ACT3_TIDE_POOLS,
  ACT3_WAYSTONE_POS,
  ACT3_WIDTH,
  createAct3Chests,
  createAct3Herbs,
  createAct3RoadLanterns,
  createAct3WorldMobs,
  FOGHORN_SHRINE_POS,
  LIGHTHOUSE_GATE_HALF_OPENING,
  LIGHTHOUSE_GATE_X,
  LIGHTHOUSE_GATE_Y,
  type TideState,
} from '../sim/act3World';
import { ACT_HOMES } from '../sim/actHomes';
import { createRng, type Rng } from '../sim/rng';
import type { CollisionCircle, PortalDef, RoadLantern, Vec2 } from '../sim/types';
import { WAYSTONES } from '../sim/waystones';
import { WILD_SPOTS } from '../sim/wilds';
import { createPortalArchway } from './dungeonBuilder';
import { drawRegions } from './coastRegions';
import { buildSights } from './sightArt';
import type { Sight } from '../data/sights';
import { spoilsSight } from '../sim/sights';
import { CLUTTER, shade, type Draw } from './floorDressing';
import { createCottageGateProp } from './housingRenderer';
import { createKettleHatchProp } from './kettleVisuals';
import { createMasonry, walkRoad, type RoadCurve } from './scenery';
import { createWaystone, type WaystoneVisual } from './southlandsBuilder';
import { addTalkBubble } from './talkBubble';

/** The Amber Tidecoast: golden sand with the sea on all sides, and everything the tide covers and uncovers. */

const INK = 0x2a1c12;
const SAND = 0xb98f55;
const WOOD = 0x7d5634;
const HOME = ACT_HOMES[3];
const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

export interface CoastVisuals {
  campfireGlow: Graphics;
  campfireFlame: Graphics;
  /** Waves, the sandbar, the coves and the wind: drawn again every frame. */
  waves: Graphics;
  sandbar: Graphics;
  coves: Graphics[];
  bottles: Map<string, Container>;
  lanternGlows: Map<string, Graphics>;
  waystone: WaystoneVisual;
  shrineFlame: Graphics;
  shrineLabel: Text;
  gate: Container;
  portalRings: Graphics[];
  beam: Graphics;
}

export interface CoastCallbacks {
  onClickRowan: () => void;
  onClickOrin: () => void;
  onClickStash: () => void;
  onClickSkiff: () => void;
  onClickPortal: (portal: PortalDef) => void;
  onClickGate: () => void;
  onClickKettle: () => void;
  onClickCottage: () => void;
  onClickBottle: (id: string) => void;
  kettleBestFloor: number;
  gardenReadyCount: number;
}

function label(text: string, y: number, fill = '#ffe49e', font = 'Georgia, serif'): Text {
  const t = new Text({
    text,
    style: new TextStyle({ fontFamily: font, fontSize: 11, fontWeight: 'bold', fill, align: 'center', dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' } }),
  });
  t.anchor.set(0.5, 1);
  t.y = y;
  return t;
}

/** Something standing in the world, sorted by its feet, with an optional click. */
function stand(layer: Container, at: Vec2, parts: Container[], onClick?: () => void): Container {
  const c = new Container();
  c.position.set(at.x, at.y);
  c.zIndex = at.y;
  if (onClick) {
    c.eventMode = 'static';
    c.cursor = 'pointer';
    c.on('pointerdown', (ev) => {
      if (ev.button === 0) onClick();
    });
  }
  c.addChild(...parts);
  layer.addChild(c);
  return c;
}

/** The outline of the land, pushed `out` pixels into the sea. */
function landOutline(out: number): number[] {
  const pts: number[] = [];
  const top = getNorthShore(getWestShore(600));
  const west = (y: number) => getWestShore(y) - out;
  const east = (y: number) => getEastShore(y) + out;
  for (let x = west(top); x <= east(top); x += 40) pts.push(x, getNorthShore(x) - out);
  for (let y = getNorthShore(ACT3_WIDTH - 240); y <= getSouthShore(ACT3_WIDTH - 240); y += 40) pts.push(east(y), y);
  for (let x = east(3400); x >= west(3400); x -= 40) pts.push(x, getSouthShore(x) + out);
  for (let y = getSouthShore(120); y >= top; y -= 40) pts.push(west(y), y);
  return pts;
}

const COAST_ROADS: readonly RoadCurve[] = ACT3_ROAD_CURVES.map((r, i) => ({ ...r, width: i >= 6 ? 54 : 66 }));

// ===== Small things on the sand =====

const duneGrass: Draw = (g, { x, y }, s, rng) => {
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.24 + (rng() - 0.5) * 0.15;
    const l = (20 + rng() * 14) * s;
    g.moveTo(x + (i - 3) * 3 * s, y).quadraticCurveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.8, x + Math.cos(a) * l * 1.1, y + Math.sin(a) * l).stroke({ color: i % 2 ? 0x9aa553 : 0x7c8c45, width: 2.4 * s, cap: 'round' });
  }
};

const driftwood: Draw = (g, { x, y }, s, rng) => {
  const flip = rng() < 0.5 ? 1 : -1;
  g.ellipse(x, y + 9 * s, 42 * s, 7 * s).fill({ color: 0x000000, alpha: 0.2 });
  g.moveTo(x - 40 * s * flip, y + 4 * s).quadraticCurveTo(x, y - 12 * s, x + 40 * s * flip, y).stroke({ color: INK, width: 15 * s, cap: 'round' });
  g.moveTo(x - 40 * s * flip, y + 4 * s).quadraticCurveTo(x, y - 12 * s, x + 40 * s * flip, y).stroke({ color: 0xb49a78, width: 10 * s, cap: 'round' });
  g.moveTo(x + 8 * s * flip, y - 5 * s).lineTo(x + 20 * s * flip, y - 22 * s).stroke({ color: 0xa58a68, width: 5 * s, cap: 'round' });
};

const starfish: Draw = (g, { x, y }, s, rng) => {
  const turn = rng() * 2;
  const pts: number[] = [];
  for (let i = 0; i < 10; i++) {
    const r = (i % 2 === 0 ? 13 : 5) * s;
    pts.push(x + Math.cos(turn + (i / 10) * Math.PI * 2) * r, y + Math.sin(turn + (i / 10) * Math.PI * 2) * r * 0.75);
  }
  g.poly(pts).fill({ color: rng() < 0.5 ? 0xe07a4f : 0xd9a24a }).stroke({ color: INK, width: 2, join: 'round' });
};

const seaGlass: Draw = (g, { x, y }, s, rng) => {
  for (let i = 0; i < 5; i++) {
    const at = { x: x + (rng() - 0.5) * 46 * s, y: y + (rng() - 0.5) * 22 * s };
    const r = (4 + rng() * 4) * s;
    g.poly([at.x - r, at.y, at.x, at.y - r * 0.8, at.x + r, at.y - r * 0.2, at.x + r * 0.4, at.y + r * 0.7]).fill({ color: [0x6bf0dd, 0x8fd8b2, 0xf4c46a, 0x8ec5ff][Math.floor(rng() * 4)], alpha: 0.85 }).stroke({ color: INK, width: 1.5, alpha: 0.5 });
  }
};

const seaRoses: Draw = (g, { x, y }, s, rng) => {
  g.ellipse(x, y, 26 * s, 13 * s).fill({ color: 0x5f7a45 }).stroke({ color: INK, width: 2, alpha: 0.5 });
  for (let i = 0; i < 6; i++) g.circle(x + (rng() - 0.5) * 40 * s, y + (rng() - 0.6) * 18 * s, 4.5 * s).fill({ color: i % 2 ? 0xf29ab0 : 0xf7d2c4 });
};

const BEACH: readonly Draw[] = [duneGrass, CLUTTER.shells, duneGrass, driftwood, CLUTTER.pebbles, starfish, seaRoses, duneGrass, seaGlass, CLUTTER.shells];

const LOOKED_FOR: readonly Vec2[] = [
  ...createAct3Chests(),
  ...createAct3Herbs(),
  ...createAct3RoadLanterns(),
  ...ACT3_OBSTACLES,
  ...ACT3_PORTALS,
  ...ACT3_DRIFT_BOTTLES,
  ...WILD_SPOTS[3],
  ACT3_WAYSTONE_POS,
  FOGHORN_SHRINE_POS,
];
const FOES = createAct3WorldMobs();

const inCove = (p: Vec2, spare: number) => ACT3_TIDE_POOLS.some((w) => ((p.x - w.x) / (w.rx + spare)) ** 2 + ((p.y - w.y) / (w.ry + spare)) ** 2 < 1);
const onRoad = (p: Vec2, spare: number) => COAST_ROADS.some((r) => walkRoad(r, 60).some((q) => gap(p, q) < r.width / 2 + spare));
const isOpenSand = (p: Vec2, spare: number) =>
  [[0, 0], [45, 0], [-45, 0], [0, 45], [0, -45]].every(([dx, dy]) => isOnMainland({ x: p.x + dx, y: p.y + dy })) &&
  !inCove(p, spare) &&
  !onRoad(p, spare) &&
  gap(p, HOME.pos) > ACT3_CLEARINGS[0].radius &&
  Math.abs(p.x - LIGHTHOUSE_GATE_X) > 100 &&
  LOOKED_FOR.every((q) => gap(p, q) > spare + 45);

/** Open sand that no sight takes up either. */
const isClear = (p: Vec2, spare: number) => isOpenSand(p, spare) && !spoilsSight(3, p, spare);

/** Whether a sight stands on free ground, all of its width. */
export const hasRoomFor = ({ at, half }: Sight): boolean => [-1, -0.5, 0, 0.5, 1].every((t) => isOpenSand({ x: at.x + half * t, y: at.y }, 30));

/** Spots for small things, clear of roads, coves and whatever a hero looks for. */
export function planBeachClutter(count: number, rng: Rng): Vec2[] {
  const spots: Vec2[] = [];
  for (let tries = 0; tries < count * 8 && spots.length < count; tries++) {
    const at = { x: rng() * ACT3_WIDTH, y: rng() * ACT3_HEIGHT };
    if (isClear(at, 42) && spots.every((p) => gap(p, at) > 105)) spots.push(at);
  }
  return spots;
}

/** Spots for trees: tall things, so nothing may stand just behind them either. */
export function planPines(count: number, rng: Rng): Vec2[] {
  const spots: Vec2[] = [];
  for (let tries = 0; tries < count * 14 && spots.length < count; tries++) {
    const at = { x: rng() * ACT3_WIDTH, y: rng() * ACT3_HEIGHT };
    const behind = { x: at.x, y: at.y - 95 };
    if (!isClear(at, 60) || !isOpenSand(behind, 30)) continue;
    if (ACT3_CLEARINGS.some((z) => gap(z, at) < z.radius * 0.8) || FOES.some((m) => gap(m, at) < 105 || gap(m, behind) < 85)) continue;
    if (spots.every((p) => gap(p, at) > 150)) spots.push(at);
  }
  return spots;
}

/** A wind-bent umbrella pine. */
function createPine(s: number, lean: number): Graphics {
  const g = new Graphics();
  g.ellipse(6, 4, 34 * s, 12 * s).fill({ color: 0x1b120a, alpha: 0.35 });
  const top = { x: lean * 34 * s, y: -112 * s };
  g.moveTo(0, 2).quadraticCurveTo(lean * 4 * s, -60 * s, top.x, top.y).stroke({ color: INK, width: 15 * s, cap: 'round' });
  g.moveTo(0, 2).quadraticCurveTo(lean * 4 * s, -60 * s, top.x, top.y).stroke({ color: 0x8a5f3c, width: 9 * s, cap: 'round' });
  for (const [dx, dy, rx, ry, c] of [[-26, 6, 36, 17, 0x49683a], [28, 4, 38, 18, 0x49683a], [0, -10, 48, 22, 0x5f8446], [6, -18, 30, 12, 0x7d9f54]]) {
    g.ellipse(top.x + dx * s, top.y + dy * s, rx * s, ry * s).fill({ color: c });
    if (dy !== -18) g.stroke({ color: INK, width: 3, alpha: 0.8 });
  }
  return g;
}

/** A leaning stack of sea-worn rock, banded gold and brown. */
function createSeaStack(obs: CollisionCircle): Graphics {
  const g = new Graphics();
  const rng = createRng(Math.round(obs.x * 3 + obs.y));
  const r = obs.radius;
  g.ellipse(0, 10, r * 1.08, r * 0.48).fill({ color: 0x1b120a, alpha: 0.42 });
  const layers = 5;
  const high = (r * 1.75) / layers;
  for (let i = 0; i < layers; i++) {
    const w = r * (0.98 - i * 0.13) + (rng() - 0.5) * 8;
    const y = r * 0.3 - i * high;
    const dx = (rng() - 0.5) * 10;
    g.poly([dx - w, y, dx - w * 0.94, y - high - 3, dx + w * 0.92, y - high - 3, dx + w, y, dx + w * 0.5, y + 7, dx - w * 0.5, y + 8]).fill({ color: shade(i % 2 === 0 ? 0xa9814f : 0x8a6440, 0.86 + i * 0.07) }).stroke({ color: INK, width: 3.5, join: 'round' });
    g.poly([dx + w * 0.45, y + 4, dx + w * 0.42, y - high, dx + w * 0.9, y - high, dx + w * 0.97, y]).fill({ color: 0x000000, alpha: 0.13 });
  }
  const topY = r * 0.3 - layers * high;
  g.ellipse(0, topY + 1, r * 0.42, r * 0.15).fill({ color: 0x8b9a4e }).stroke({ color: INK, width: 2.5 });
  for (const s of [-0.8, -0.3, 0.5]) g.circle(s * r, r * 0.26, 5).fill({ color: 0xe9ddc2 }).stroke({ color: INK, width: 1.5 });
  return g;
}

/** A rib of some old ship, with a plank or two still holding on. */
function createHullRib(obs: CollisionCircle): Graphics {
  const g = new Graphics();
  const r = obs.radius;
  const flip = Math.round(obs.x) % 2 === 0 ? 1 : -1;
  g.ellipse(0, 10, r * 1.05, r * 0.42).fill({ color: 0x1b120a, alpha: 0.42 });
  for (const [dx, s] of [[-0.55, 0.82], [0.05, 1], [0.62, 0.7]]) {
    const from = { x: dx * r, y: r * 0.24 };
    const draw = (color: number, width: number) => g.moveTo(from.x, from.y).bezierCurveTo(from.x - flip * r * 0.5, -r * 0.7 * s, from.x - flip * r * 0.1, -r * 1.5 * s, from.x + flip * r * 0.5, -r * 1.75 * s).stroke({ color, width, cap: 'round' });
    draw(INK, 20);
    draw(0x8b6240, 13);
  }
  for (const y of [-0.28, -0.72]) g.roundRect(-r * 0.95, y * r, r * 1.8, 13, 4).fill({ color: 0xa27a50 }).stroke({ color: INK, width: 3 });
  g.ellipse(0, r * 0.28, r * 0.9, r * 0.2).fill({ color: 0xb08a56 });
  return g;
}

/** The Great Lighthouse itself, seen from a long way off. */
function createLighthouse(): { container: Container; beam: Graphics } {
  const g = new Graphics();
  g.ellipse(0, 6, 120, 38).fill({ color: 0x1b120a, alpha: 0.4 });
  g.poly([-82, 0, -50, -360, 50, -360, 82, 0]).fill({ color: 0xe8dcc0 }).stroke({ color: INK, width: 5, join: 'round' });
  for (const [y, h] of [[-70, 52], [-190, 48], [-300, 40]]) {
    const w = (at: number) => 82 + (at / 360) * 32;
    g.poly([-w(y), y, -w(y - h), y - h, w(y - h), y - h, w(y), y]).fill({ color: 0xc4573c });
  }
  g.poly([30, -2, 20, -358, 48, -358, 80, -2]).fill({ color: 0x000000, alpha: 0.12 });
  g.roundRect(-64, -378, 128, 20, 6).fill({ color: 0x5f4630 }).stroke({ color: INK, width: 4 });
  g.roundRect(-38, -440, 76, 62, 6).fill({ color: 0x6b5233 }).stroke({ color: INK, width: 4 });
  g.roundRect(-28, -432, 56, 46, 4).fill({ color: 0xffd98a });
  g.poly([-50, -438, 0, -492, 50, -438]).fill({ color: 0xc4573c }).stroke({ color: INK, width: 4, join: 'round' });
  const beam = new Graphics();
  beam.poly([0, -6, -760, -95, -760, 95]).fill({ color: 0xffe2a0, alpha: 0.12 });
  beam.y = -410;
  const container = new Container();
  container.addChild(beam, g);
  return { container, beam };
}

function drawBoardwalk(layer: Container): void {
  const rng = createRng(36021);
  const g = new Graphics();
  for (const road of COAST_ROADS) {
    g.moveTo(road.from.x, road.from.y).quadraticCurveTo(road.bend.x, road.bend.y, road.to.x, road.to.y).stroke({ color: 0x6f5230, width: road.width + 16, cap: 'round', alpha: 0.4 });
  }
  for (const road of COAST_ROADS) {
    for (const p of walkRoad(road, 17)) {
      if (rng() < 0.09) continue;
      const along = { x: Math.cos(p.angle), y: Math.sin(p.angle) };
      const side = { x: -along.y, y: along.x };
      const half = road.width / 2 + (rng() - 0.5) * 9;
      const skew = (rng() - 0.5) * 3;
      const corner = (a: number, b: number) => [p.x + along.x * (a * 7 + b * skew) + side.x * b * half, p.y + along.y * (a * 7 + b * skew) + side.y * b * half];
      g.poly([...corner(-1, -1), ...corner(1, -1), ...corner(1, 1), ...corner(-1, 1)]).fill({ color: shade(WOOD, 0.88 + rng() * 0.34) }).stroke({ color: INK, width: 1.6, alpha: 0.5 });
    }
  }
  layer.addChild(g);
}

/** How far from the hero anything that moves is still drawn: half a large screen and a bit. */
const VIEW = { x: 1400, y: 900 };
const STEP = 24;

/** Water over the coves, the sandbar and the shoreline near the hero, for this moment of the tide. Drawn anew every frame, so only what can be seen. */
export function drawTide(v: CoastVisuals, tide: TideState, elapsed: number, hero: Vec2): void {
  v.sandbar.alpha = Math.max(0.16, Math.min(1, 1.5 - tide.level * 1.7));
  ACT3_TIDE_POOLS.forEach((pool, i) => {
    const g = v.coves[i];
    g.visible = Math.abs(pool.x - hero.x) < VIEW.x + pool.rx && Math.abs(pool.y - hero.y) < VIEW.y + pool.ry;
    if (!g.visible) return;
    const size = 0.34 + tide.level * 0.66;
    g.clear();
    g.ellipse(pool.x, pool.y, pool.rx * size, pool.ry * size).fill({ color: 0x2f8f93, alpha: 0.38 + tide.level * 0.4 }).stroke({ color: 0xfff1cf, width: 3, alpha: 0.3 + tide.level * 0.35 });
    for (let w = 0; w < 3; w++) {
      const x = pool.x + Math.sin(elapsed * 0.9 + w * 2.1 + pool.x) * pool.rx * 0.5 * size;
      const y = pool.y + (w - 1) * pool.ry * 0.42 * size;
      g.moveTo(x - 20, y).quadraticCurveTo(x, y - 5, x + 20, y).stroke({ color: 0xd6fff4, width: 2, alpha: 0.5 });
    }
  });

  const g = v.waves;
  g.clear();
  // Two lines of foam wash up and back with the tide
  for (const [lag, alpha] of [[0, 0.7], [1.7, 0.35]]) {
    const reach = (1 - tide.level) * 26 + Math.sin(elapsed * 0.9 + lag) * 9 + lag * 9;
    const wob = (along: number) => Math.sin(along / 46 + elapsed * 1.3 + lag) * 4;
    /** One unbroken line along a shore, over the stretch on screen. */
    const foam = (from: number, to: number, at: (along: number) => Vec2) => {
      let drawing = false;
      for (let s = from; s <= to; s += STEP) {
        const p = at(s);
        const seen = Math.abs(p.x - hero.x) < VIEW.x && Math.abs(p.y - hero.y) < VIEW.y;
        if (seen && drawing) g.lineTo(p.x, p.y);
        else if (seen) g.moveTo(p.x, p.y);
        drawing = seen;
      }
    };
    foam(120, ACT3_WIDTH - 260, (x) => ({ x, y: getNorthShore(x) - reach + wob(x) }));
    foam(120, ACT3_WIDTH - 260, (x) => ({ x, y: getSouthShore(x) + reach + wob(x) }));
    foam(440, 3460, (y) => ({ x: getWestShore(y) - reach + wob(y), y }));
    foam(440, 3460, (y) => ({ x: getEastShore(y) + reach + wob(y), y }));
    g.stroke({ color: 0xfff6df, width: 4, alpha });
  }
  for (const lane of ACT3_GUST_LANES) {
    const len = gap(lane.from, lane.to);
    const ux = (lane.to.x - lane.from.x) / len;
    const uy = (lane.to.y - lane.from.y) / len;
    for (let i = 0; i < 9; i++) {
      const t = ((elapsed * 190 + i * (len / 9)) % len) / len;
      const off = Math.sin(i * 2.4) * lane.halfWidth * 0.72;
      const x = lane.from.x + ux * len * t - uy * off;
      const y = lane.from.y + uy * len * t + ux * off;
      if (Math.abs(x - hero.x) > VIEW.x || Math.abs(y - hero.y) > VIEW.y) continue;
      g.moveTo(x - ux * 44, y - uy * 44).quadraticCurveTo(x - uy * 6, y + ux * 6, x + ux * 30, y + uy * 30).stroke({ color: 0xfff3d2, width: 2.5, alpha: 0.42 * Math.sin(t * Math.PI), cap: 'round' });
    }
  }
}

export function buildCoast(ground: Container, entities: Container, lanterns: readonly RoadLantern[], elderTex: Texture | null, orinTex: Texture | null, cb: CoastCallbacks): CoastVisuals {
  const rng = createRng(36005);

  // Sea first, then everything the sea has not taken
  const sea = new Graphics();
  sea.rect(-600, -600, ACT3_WIDTH + 1200, ACT3_HEIGHT + 1200).fill({ color: 0x1e6470 });
  for (let i = 0; i < 420; i++) {
    const x = rng() * ACT3_WIDTH;
    const y = rng() * ACT3_HEIGHT;
    if (isOnMainland({ x, y })) continue;
    sea.moveTo(x - 26, y).quadraticCurveTo(x, y - 8, x + 26, y).stroke({ color: rng() < 0.5 ? 0x3c97a0 : 0xe8c987, width: 2.5, alpha: 0.32, cap: 'round' });
  }
  sea.poly(landOutline(70)).fill({ color: 0x2f8a8f, alpha: 0.75 });
  sea.poly(landOutline(34)).fill({ color: 0x5fb0a4, alpha: 0.6 });
  sea.poly(landOutline(8)).fill({ color: 0x95723f });
  sea.poly(landOutline(-22)).fill({ color: SAND });
  ground.addChild(sea);

  const sand = new Graphics();
  for (let i = 0; i < 260; i++) {
    const at = { x: rng() * ACT3_WIDTH, y: rng() * ACT3_HEIGHT };
    const rx = 60 + rng() * 120;
    if (!isOnMainland({ x: at.x - rx, y: at.y }) || !isOnMainland({ x: at.x + rx, y: at.y }) || !isOnMainland({ x: at.x, y: at.y - 60 }) || !isOnMainland({ x: at.x, y: at.y + 60 })) continue;
    sand.ellipse(at.x, at.y, rx, 20 + rng() * 34).fill({ color: rng() < 0.6 ? 0xe0b878 : 0x86673c, alpha: 0.18 });
  }
  drawRegions(sand, createRng(36021), isClear);
  ground.addChild(sand);

  // Gull Rock, and the bar that leads to it
  const sandbar = new Graphics();
  const { from, to, halfWidth } = SANDBAR;
  sandbar.moveTo(from.x, from.y - 30).quadraticCurveTo((from.x + to.x) / 2 - 16, (from.y + to.y) / 2, to.x, to.y).stroke({ color: 0xc59c60, width: halfWidth * 2 + 22, cap: 'round', alpha: 0.6 });
  sandbar.moveTo(from.x, from.y - 30).quadraticCurveTo((from.x + to.x) / 2 - 16, (from.y + to.y) / 2, to.x, to.y).stroke({ color: 0xd8b274, width: halfWidth * 2 - 6, cap: 'round' });
  ground.addChild(sandbar);
  const rock = new Graphics();
  rock.ellipse(GULL_ROCK.x, GULL_ROCK.y + 10, GULL_ROCK.rx + 26, GULL_ROCK.ry + 24).fill({ color: 0x5fb0a4, alpha: 0.6 });
  rock.ellipse(GULL_ROCK.x, GULL_ROCK.y + 6, GULL_ROCK.rx + 6, GULL_ROCK.ry + 8).fill({ color: 0x6e5434 }).stroke({ color: INK, width: 4 });
  rock.ellipse(GULL_ROCK.x, GULL_ROCK.y, GULL_ROCK.rx, GULL_ROCK.ry).fill({ color: 0xb08850 });
  for (const [dx, dy] of [[-120, -20], [-60, 34], [30, -42], [150, 26]]) duneGrass(rock, { x: GULL_ROCK.x + dx, y: GULL_ROCK.y + dy }, 1, rng);
  ground.addChild(rock);

  drawBoardwalk(ground);

  const coves = ACT3_TIDE_POOLS.map((pool) => {
    const bed = new Graphics();
    bed.ellipse(pool.x, pool.y, pool.rx + 12, pool.ry + 9).fill({ color: 0x6e5431, alpha: 0.75 });
    bed.ellipse(pool.x, pool.y, pool.rx, pool.ry).fill({ color: 0x8b6c45 });
    for (let i = 0; i < 10; i++) {
      const a = rng() * Math.PI * 2;
      const at = { x: pool.x + Math.cos(a) * pool.rx * 0.9, y: pool.y + Math.sin(a) * pool.ry * 0.9 };
      if (i % 3 === 0) starfish(bed, at, 0.7, rng);
      else bed.ellipse(at.x, at.y, 6 + rng() * 9, 4 + rng() * 5).fill({ color: shade(0x8a8068, 0.8 + rng() * 0.4) }).stroke({ color: INK, width: 1.5, alpha: 0.6 });
    }
    const water = new Graphics();
    ground.addChild(bed, water);
    return water;
  });

  const things = new Graphics();
  planBeachClutter(190, createRng(36011)).forEach((at, i) => BEACH[i % BEACH.length](things, at, 0.9 + rng() * 0.4, rng));
  ground.addChild(things);
  const waves = new Graphics();
  ground.addChild(waves);

  // The harbor: planks underfoot, and a jetty out to the skiff
  const quay = new Graphics();
  quay.circle(HOME.pos.x, HOME.pos.y + 20, 350).fill({ color: 0xb78f56, alpha: 0.28 });
  quay.roundRect(70, HOME.skiff!.y - 46, 190, 92, 8).fill({ color: shade(WOOD, 0.8) }).stroke({ color: INK, width: 4 });
  quay.roundRect(HOME.pos.x - 205, HOME.pos.y - 130, 400, 262, 14).fill({ color: WOOD }).stroke({ color: INK, width: 4 });
  for (let x = HOME.pos.x - 183; x < HOME.pos.x + 185; x += 23) quay.moveTo(x, HOME.pos.y - 126).lineTo(x, HOME.pos.y + 128).stroke({ color: 0x573a22, width: 2, alpha: 0.75 });
  for (let x = 90; x < 250; x += 20) quay.moveTo(x, HOME.skiff!.y - 42).lineTo(x, HOME.skiff!.y + 42).stroke({ color: 0x573a22, width: 2, alpha: 0.75 });
  for (const [x, y] of [[74, -46], [74, 46], [255, -46], [255, 46]]) quay.circle(x, HOME.skiff!.y + y, 8).fill({ color: 0x5f4127 }).stroke({ color: INK, width: 2.5 });
  ground.addChild(quay);

  for (const z of ACT3_CLEARINGS) {
    const sign = new Text({
      text: `${z.name} · ${z.levelLabel}`,
      style: new TextStyle({ fontFamily: 'Georgia, serif', fontSize: 14, fontWeight: 'bold', fill: '#ffe9bd', dropShadow: { alpha: 0.9, blur: 3, distance: 1, color: '#2a1608' } }),
    });
    sign.anchor.set(0.5);
    sign.position.set(z.x, z.y - z.radius + 46);
    ground.addChild(sign);
  }

  for (const obs of ACT3_OBSTACLES) {
    const isHull = obs.y > 2300;
    const g = obs.x === LIGHTHOUSE_GATE_X || obs.x > 3000 ? createMasonry(obs, 0xb39a6e, 0x7d8c4a) : isHull ? createHullRib(obs) : createSeaStack(obs);
    stand(entities, obs, [g]);
  }
  buildSights(3, ground, entities);
  planPines(46, createRng(36012)).forEach((at, i) => stand(entities, at, [createPine(0.85 + (i % 4) * 0.12, i % 3 === 0 ? -1 : 1)]));

  // Sea-wall: one block per row, so the hero passes in front of and behind it correctly
  for (let y = getNorthShore(LIGHTHOUSE_GATE_X) + 20; y < getSouthShore(LIGHTHOUSE_GATE_X); y += 72) {
    if (Math.abs(y - LIGHTHOUSE_GATE_Y) < LIGHTHOUSE_GATE_HALF_OPENING + 95) continue;
    const h = 88 + rng() * 30;
    const block = new Graphics();
    block.ellipse(0, 10, 46, 17).fill({ color: 0x1b120a, alpha: 0.42 });
    block.roundRect(-34, -h, 68, h + 12, 9).fill({ color: shade(0xab9268, 0.9 + rng() * 0.16) }).stroke({ color: INK, width: 4 });
    block.moveTo(-30, -h * 0.5).lineTo(30, -h * 0.5).stroke({ color: 0x7a6543, width: 3 });
    block.roundRect(-36, -h - 5, 72, 15, 6).fill({ color: 0xcbb283 }).stroke({ color: INK, width: 3 });
    stand(entities, { x: LIGHTHOUSE_GATE_X, y }, [block]);
  }
  const bars = new Graphics();
  bars.roundRect(-13, -190, 26, 380, 8).fill({ color: 0x7a5a2c }).stroke({ color: INK, width: 4 });
  for (const y of [-130, -45, 40, 125]) bars.roundRect(-22, y, 44, 14, 5).fill({ color: 0xd9a84e }).stroke({ color: INK, width: 3 });
  const gate = stand(entities, { x: LIGHTHOUSE_GATE_X, y: LIGHTHOUSE_GATE_Y }, [bars, label('🔒 Lighthouse Gate\n(3 Lenses & 45 foes)', -198, '#ffe49e')], cb.onClickGate);

  const lanternGlows = new Map<string, Graphics>();
  for (const lan of lanterns) {
    const glow = new Graphics();
    glow.circle(0, 0, 66).fill({ color: 0xffb84a, alpha: 0.2 });
    glow.circle(0, 0, 28).fill({ color: 0xffe6a4, alpha: 0.34 });
    glow.position.set(lan.x, lan.y);
    glow.visible = lan.lit;
    ground.addChild(glow);
    lanternGlows.set(lan.id, glow);
    const post = new Graphics();
    post.ellipse(0, 6, 13, 5).fill({ color: 0x1b120a, alpha: 0.4 });
    post.roundRect(-4, -34, 8, 40, 2).fill({ color: 0x8a5f3c }).stroke({ color: INK, width: 2 });
    post.roundRect(-9, -50, 18, 18, 4).fill({ color: 0xc9953f }).stroke({ color: INK, width: 2.5 });
    post.circle(0, -41, 5).fill({ color: 0xfff0b8 });
    stand(entities, lan, [post]);
  }

  const waystone = createWaystone(WAYSTONES.find((w) => w.id === 'driftwood_piers')!, ground, entities);

  const horn = new Graphics();
  horn.ellipse(0, 10, 34, 13).fill({ color: 0x1b120a, alpha: 0.42 });
  horn.roundRect(-22, -24, 44, 34, 7).fill({ color: 0xa08a62 }).stroke({ color: INK, width: 3.5 });
  horn.poly([-12, -24, -6, -58, 40, -78, 44, -48, 8, -24]).fill({ color: 0xd9a84e }).stroke({ color: INK, width: 3.5, join: 'round' });
  horn.ellipse(43, -63, 9, 17).fill({ color: 0x7a5524 }).stroke({ color: INK, width: 3 });
  const shrineFlame = new Graphics();
  shrineFlame.y = -74;
  const shrineLabel = label('', -96, '#ffe285', 'system-ui, sans-serif');
  stand(entities, FOGHORN_SHRINE_POS, [horn, shrineFlame, shrineLabel]);

  const campfireGlow = new Graphics();
  campfireGlow.circle(0, 0, 150).fill({ color: 0xffa63d, alpha: 0.16 });
  campfireGlow.circle(0, 0, 78).fill({ color: 0xffc66d, alpha: 0.24 });
  campfireGlow.position.set(HOME.pos.x, HOME.pos.y);
  ground.addChild(campfireGlow);
  const hearth = new Graphics();
  for (let i = 0; i < 8; i++) hearth.circle(Math.cos((i / 8) * Math.PI * 2) * 24, Math.sin((i / 8) * Math.PI * 2) * 16, 7).fill({ color: 0x9a8560 }).stroke({ color: INK, width: 2 });
  hearth.roundRect(-14, -4, 28, 8, 3).fill({ color: 0x5c3a21 });
  stand(entities, HOME.pos, [hearth]);
  const campfireFlame = new Graphics();
  campfireFlame.position.set(HOME.pos.x, HOME.pos.y - 4);
  campfireFlame.zIndex = HOME.pos.y + 1;
  entities.addChild(campfireFlame);

  const boat = new Graphics();
  boat.ellipse(0, 8, 46, 19).fill({ color: 0x8a5a31 }).stroke({ color: INK, width: 3.5 });
  boat.ellipse(0, 5, 35, 12).fill({ color: 0x5f3c20 });
  boat.moveTo(-4, 4).lineTo(-4, -70).stroke({ color: INK, width: 6 }).moveTo(-4, 4).lineTo(-4, -70).stroke({ color: 0xa27a50, width: 3 });
  boat.poly([0, -68, 0, -14, 34, -20]).fill({ color: 0xf0dcae }).stroke({ color: INK, width: 3, join: 'round' });
  stand(entities, { x: HOME.skiff!.x - 60, y: HOME.skiff!.y }, [boat, label('⛵ Lantern Skiff → Act 2 [E]', -80)], cb.onClickSkiff);

  const person = (at: Vec2, tex: Texture | null, size: number, name: string, color: number, onClick: () => void) => {
    const shadow = new Graphics().ellipse(0, 4, 22, 9).fill({ color: 0x1b120a, alpha: 0.4 });
    const body = tex ? new Sprite(tex) : new Graphics().circle(0, -34, 20).fill({ color });
    if (body instanceof Sprite) {
      body.anchor.set(0.5, 0.92);
      body.scale.set(size);
    }
    addTalkBubble(stand(entities, at, [shadow, body, label(name, -104)], onClick));
  };
  person(HOME.orin!, orinTex, 0.45, '⚒️ Tinker-Smith Orin [E]', 0xd9a84e, cb.onClickOrin);
  person(HOME.rowan, elderTex, 0.42, 'Kettle-Keeper Rowan [E]', 0xc9883a, cb.onClickRowan);

  const vault = new Graphics();
  vault.circle(0, 0, 34).fill({ color: 0xffd56b, alpha: 0.16 });
  vault.ellipse(0, 12, 26, 10).fill({ color: 0x1b120a, alpha: 0.45 });
  vault.roundRect(-22, -16, 44, 26, 5).fill({ color: 0x6b3e1f }).stroke({ color: INK, width: 3 });
  vault.roundRect(-22, -22, 44, 11, 5).fill({ color: 0x8f562c }).stroke({ color: INK, width: 3 });
  for (const x of [-15, 10]) vault.rect(x, -22, 5, 32).fill({ color: 0xd9a84e });
  vault.roundRect(-5, -11, 10, 11, 2).fill({ color: 0xffe27a }).stroke({ color: INK, width: 2 });
  stand(entities, HOME.stash, [vault, label('📦 Campfire Vault [E]', -28)], cb.onClickStash);

  entities.addChild(createKettleHatchProp(HOME.kettleHatch, cb.kettleBestFloor, cb.onClickKettle).container);
  entities.addChild(createCottageGateProp(HOME.cottageGate, cb.gardenReadyCount, cb.onClickCottage).container);

  const bottles = new Map<string, Container>();
  for (const b of ACT3_DRIFT_BOTTLES) {
    const g = new Graphics();
    g.ellipse(0, 6, 17, 6).fill({ color: 0x1b120a, alpha: 0.35 });
    g.roundRect(-16, -9, 24, 15, 7).fill({ color: 0x8fe3c8, alpha: 0.9 }).stroke({ color: INK, width: 2.5 });
    g.roundRect(7, -6, 9, 8, 3).fill({ color: 0x8fe3c8 }).stroke({ color: INK, width: 2.5 });
    g.roundRect(15, -5, 5, 6, 2).fill({ color: 0xb07a45 }).stroke({ color: INK, width: 2 });
    g.roundRect(-11, -5, 13, 7, 2).fill({ color: 0xf7e6bd });
    bottles.set(b.id, stand(entities, b, [g, label('🍾 Message in a Bottle [E]', -18)], () => cb.onClickBottle(b.id)));
  }

  const portalRings: Graphics[] = [];
  const { container: tower, beam } = createLighthouse();
  tower.position.set(4430, 1560);
  tower.zIndex = 1560;
  entities.addChild(tower);
  for (const p of ACT3_PORTALS) {
    const { container, ring } = createPortalArchway(p, () => cb.onClickPortal(p));
    entities.addChild(container);
    portalRings.push(ring);
  }

  return { campfireGlow, campfireFlame, waves, sandbar, coves, bottles, lanternGlows, waystone, shrineFlame, shrineLabel, gate, portalRings, beam };
}

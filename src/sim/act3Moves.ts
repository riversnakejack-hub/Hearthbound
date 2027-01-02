import { BARNACLE_REEF_DR_MULT, SEARCHLIGHT_HALF_ANGLE, SEARCHLIGHT_MAX_RANGE, stepSearchlightBeam } from './act3Bosses';
import type { RushBounds } from './bear';
import type { Rng } from './rng';
import type { CollisionCircle, MobEntity, MobKind, Vec2, WorldTier } from './types';

/**
 * The moves that layer on top of act3Bosses.ts. Cozy bosses have two or three moves, Adventurer adds one, and Heroic
 * runs several at once. Every one of them shows itself first and can be walked, hopped or hidden from.
 */

const ACT3_BOSS_KINDS: readonly MobKind[] = ['captain_clackclaw', 'lighthouse_wisp', 'tideglass_kraken', 'old_barnacle_king'];
export const isAct3Boss = (kind: MobKind): boolean => ACT3_BOSS_KINDS.includes(kind);

/** Parts of a fight that stand still and can be broken. They pay nothing and bite nobody. */
export const isAct3Piece = (kind: MobKind): boolean => kind === 'harbor_buoy' || kind === 'kraken_tentacle';

/** Helpers a boss calls up. They leave with it. */
export const CREW_ID_PREFIX = 'crew3-';
export const isAct3Helper = (mob: Pick<MobEntity, 'id' | 'kind'>): boolean => isAct3Piece(mob.kind) || mob.id.startsWith(CREW_ID_PREFIX);

function makeHelper(id: string, kind: MobKind, name: string, level: number, at: Vec2, hp: number, scale: number, seq: number): MobEntity {
  return {
    id: `${CREW_ID_PREFIX}${id}-${seq}`,
    kind,
    isSummon: true,
    tier: 'normal',
    name,
    level,
    nativeLevel: level,
    isElite: false,
    x: at.x,
    y: at.y,
    homeX: at.x,
    homeY: at.y,
    hp,
    maxHp: hp,
    alive: true,
    respawnTimer: 0,
    hitFlash: 0,
    knockVx: 0,
    knockVy: 0,
    wanderPhase: seq % 7,
    scale,
    attackCooldown: 1.6,
    specialCooldown: 2.2,
    aggroTimer: 20,
  };
}

/** How many of `marks` (shares of full health, highest first) the boss has dropped past. */
export const countPassedMarks = (hp: number, maxHp: number, marks: readonly number[]): number => marks.filter((m) => hp <= maxHp * m).length;

// ===== 1. Captain Clackclaw =====
export type ClawMove = 'drag' | 'bubbles' | 'spin';
interface ClawPace {
  moves: readonly ClawMove[];
  cooldownSec: number;
  /** Drags in a row. Each one can be steered into a pillar. */
  drags: number;
  dazedSec: number;
  spinSec: number;
  spinWarnSec: number;
  /** Shares of health at which he pulls on a fresh shell of sea-glass. */
  shellMarks: readonly number[];
  shellSec: number;
  /** Sharp glass that falls off a pillar he runs into. */
  shards: number;
  crew: number;
}
const CLAW_PACE: Record<WorldTier, ClawPace> = {
  cozy: { moves: ['drag', 'bubbles'], cooldownSec: 4.4, drags: 1, dazedSec: 3.8, spinSec: 0, spinWarnSec: 0, shellMarks: [0.5], shellSec: 12, shards: 0, crew: 0 },
  adventurer: { moves: ['drag', 'bubbles', 'drag', 'spin'], cooldownSec: 4, drags: 1, dazedSec: 3.2, spinSec: 3, spinWarnSec: 1.1, shellMarks: [0.66, 0.33], shellSec: 15, shards: 0, crew: 0 },
  heroic: { moves: ['drag', 'bubbles', 'spin'], cooldownSec: 3.8, drags: 2, dazedSec: 3, spinSec: 2.8, spinWarnSec: 1.05, shellMarks: [0.7, 0.3], shellSec: 14, shards: 5, crew: 2 },
};
export const getClawPace = (tier: WorldTier): ClawPace => CLAW_PACE[tier];
export const CLAW_SPIN = { radius: 116, tickSec: 0.6, hitShare: 0.45 } as const;
/** On Heroic the crew climbs out of the walls once, at half health. */
export const CREW_MARK = 0.5;

/** A ring of falling glass with gaps to walk in through. */
export function planGlassShards(at: Vec2, count: number, turn = 0): Array<Vec2 & { radius: number; landsAtSec: number }> {
  return Array.from({ length: count }, (_, i) => {
    const a = turn + (i / Math.max(1, count)) * Math.PI * 2;
    return { x: Math.round(at.x + Math.cos(a) * 172), y: Math.round(at.y + Math.sin(a) * 172), radius: 60, landsAtSec: Number((1.05 + (i % 2) * 0.3).toFixed(2)) };
  });
}

export function createClawCrew(boss: Vec2, level: number, count: number, seq: number): MobEntity[] {
  return Array.from({ length: count }, (_, i) =>
    makeHelper(`hand-${i + 1}`, 'coral_hermit_crab', i === 0 ? 'First Mate Nip' : 'Second Mate Nap', level - 2, { x: boss.x + 20, y: boss.y + (i === 0 ? -170 : 170) }, 430, 0.42, seq));
}

// ===== 2. The Lighthouse Wisp =====
export type WispMove = 'beam' | 'rings' | 'flash';
interface WispPace {
  moves: readonly WispMove[];
  cooldownSec: number;
  beamWarnSec: number;
  /** Full turns of the light. */
  beamTurns: number;
  /** Beams at once, spread evenly. More of them come out below half health. */
  beams: readonly [number, number];
  flashSec: number;
  /** Burned out after a flash that hit nobody. */
  dimSec: number;
  boltSec: number;
  bolts: number;
  boltSpeed: number;
}
const WISP_PACE: Record<WorldTier, WispPace> = {
  cozy: { moves: ['rings', 'beam', 'flash'], cooldownSec: 4.2, beamWarnSec: 1.5, beamTurns: 0.75, beams: [1, 1], flashSec: 4.4, dimSec: 4.2, boltSec: 2.6, bolts: 1, boltSpeed: 240 },
  adventurer: { moves: ['rings', 'beam', 'flash'], cooldownSec: 4, beamWarnSec: 1.25, beamTurns: 1, beams: [1, 1], flashSec: 3.6, dimSec: 3.5, boltSec: 2.4, bolts: 1, boltSpeed: 280 },
  heroic: { moves: ['rings', 'flash', 'beam'], cooldownSec: 3.9, beamWarnSec: 1.1, beamTurns: 1, beams: [1, 2], flashSec: 3, dimSec: 3, boltSec: 2.3, bolts: 3, boltSpeed: 290 },
};
export const getWispPace = (tier: WorldTier): WispPace => WISP_PACE[tier];
export const WISP_RANGE = 620;
export const BEAM_TICK_SEC = 0.8;
export const FLASH_SHARE = 1.35;

export interface Searchlight {
  at: Vec2;
  angle: number;
  /** Which way round it turns. */
  dir: 1 | -1;
  beams: number;
  /** Counts down before the light burns. */
  warnSec: number;
  /** How much further it turns. */
  leftRad: number;
  /** Nobody is burned twice within this. */
  graceSec: number;
  /** Share of the usual turning speed. */
  pace: number;
}

/** Comes up well away from the hero, so there is time to see which way it turns. */
export function startSearchlight(at: Vec2, hero: Vec2, rng: Rng, opts: { beams: number; warnSec: number; turns: number; pace?: number }): Searchlight {
  const dir = rng() < 0.5 ? 1 : -1;
  const away = (Math.PI * 0.85) / opts.beams;
  const angle = Math.atan2(hero.y - at.y, hero.x - at.x) - dir * away;
  return { at: { x: at.x, y: at.y }, angle, dir, beams: opts.beams, warnSec: opts.warnSec, leftRad: opts.turns * Math.PI * 2, graceSec: 0, pace: opts.pace ?? 1 };
}

export const getBeamAngles = (light: Searchlight): number[] => Array.from({ length: light.beams }, (_, i) => light.angle + (i / light.beams) * Math.PI * 2);

/** Distance the light travels before a pillar stops it. */
export function getBeamReach(from: Vec2, angle: number, pillars: readonly CollisionCircle[], max = SEARCHLIGHT_MAX_RANGE): number {
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  let reach = max;
  for (const p of pillars) {
    const along = (p.x - from.x) * ux + (p.y - from.y) * uy;
    const off = Math.abs((p.x - from.x) * uy - (p.y - from.y) * ux);
    if (along > 0 && off < p.radius) reach = Math.min(reach, along);
  }
  return reach;
}

/** True when a pillar stands between the light and the hero. */
export function isSheltered(from: Vec2, hero: Vec2, pillars: readonly CollisionCircle[]): boolean {
  const dist = Math.hypot(hero.x - from.x, hero.y - from.y);
  if (dist < 1) return false;
  // A little kinder than what is drawn: the edge of a shadow still counts
  const grown = pillars.map((p) => ({ ...p, radius: p.radius + 10 }));
  return getBeamReach(from, Math.atan2(hero.y - from.y, hero.x - from.x), grown, dist) < dist - 1;
}

function angleGap(a: number, b: number): number {
  const d = Math.abs((((a - b) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
  return d > Math.PI ? Math.PI * 2 - d : d;
}

export function stepSearchlight(
  light: Searchlight,
  hero: Vec2,
  isHopping: boolean,
  tier: WorldTier,
  pillars: readonly CollisionCircle[],
  dt: number,
): { light: Searchlight; touchesHero: boolean; done: boolean } {
  if (light.warnSec > 0) return { light: { ...light, warnSec: light.warnSec - dt }, touchesHero: false, done: false };
  const turned = stepSearchlightBeam(0, dt * light.pace, tier);
  const next = { ...light, angle: light.angle + light.dir * turned, leftRad: light.leftRad - turned, graceSec: Math.max(0, light.graceSec - dt) };
  const dist = Math.hypot(hero.x - light.at.x, hero.y - light.at.y);
  const to = Math.atan2(hero.y - light.at.y, hero.x - light.at.x);
  const lit = dist > 1 && dist < SEARCHLIGHT_MAX_RANGE && getBeamAngles(next).some((a) => angleGap(a, to) <= SEARCHLIGHT_HALF_ANGLE) && !isSheltered(light.at, hero, pillars);
  const touchesHero = lit && !isHopping && next.graceSec <= 0;
  if (touchesHero) next.graceSec = BEAM_TICK_SEC;
  return { light: next, touchesHero, done: next.leftRad <= 0 };
}

/** The dark strip behind a pillar, as four corners. */
export function getShadow(from: Vec2, pillar: CollisionCircle, length = 210): [Vec2, Vec2, Vec2, Vec2] {
  const dist = Math.hypot(pillar.x - from.x, pillar.y - from.y) || 1;
  const ux = (pillar.x - from.x) / dist;
  const uy = (pillar.y - from.y) / dist;
  const side = (r: number, far: number, s: 1 | -1): Vec2 => ({ x: pillar.x + ux * far - uy * r * s, y: pillar.y + uy * far + ux * r * s });
  const wide = pillar.radius * ((dist + length) / dist);
  return [side(pillar.radius, 0, 1), side(wide, length, 1), side(wide, length, -1), side(pillar.radius, 0, -1)];
}

// ===== 3. Tide-Glass Kraken =====
export type KrakenMove = 'slams' | 'whirlpool' | 'dive';
interface KrakenPace {
  moves: readonly KrakenMove[];
  cooldownSec: number;
  pullSec: number;
  pullSpeed: number;
  /** Times it comes up under the hero. */
  dives: number;
  diveSec: number;
  /** High and dry after the last one. */
  beachedSec: number;
  /** Ink left where an arm came down. */
  inkSec: number;
  /** Arms that come up through the dock at each mark. */
  arms: number;
  armMarks: readonly number[];
  armSec: number;
}
const KRAKEN_PACE: Record<WorldTier, KrakenPace> = {
  cozy: { moves: ['slams', 'whirlpool', 'dive'], cooldownSec: 4.4, pullSec: 2, pullSpeed: 70, dives: 2, diveSec: 1.55, beachedSec: 4, inkSec: 0, arms: 1, armMarks: [0.5], armSec: 4.4 },
  adventurer: { moves: ['slams', 'whirlpool', 'dive'], cooldownSec: 4.1, pullSec: 1.8, pullSpeed: 105, dives: 3, diveSec: 1.35, beachedSec: 3.4, inkSec: 4.5, arms: 1, armMarks: [0.66, 0.33], armSec: 3.8 },
  heroic: { moves: ['slams', 'dive', 'whirlpool'], cooldownSec: 3.9, pullSec: 1.7, pullSpeed: 130, dives: 3, diveSec: 1.15, beachedSec: 2.9, inkSec: 7, arms: 2, armMarks: [0.7, 0.35], armSec: 3.3 },
};
export const getKrakenPace = (tier: WorldTier): KrakenPace => KRAKEN_PACE[tier];
export const KRAKEN_BURST = { radius: 122, share: 1 } as const;
export const INK = { tickSec: 0.9, share: 0.22, slowSec: 0.5, most: 7 } as const;
export const ARM_SLAM = { radius: 82, share: 0.7 } as const;

/** The pull toward the middle of a whirlpool. Hopping breaks free of it, and it never drags anyone right in. */
export function getWhirlpoolPull(eye: Vec2, hero: Vec2, isHopping: boolean, tier: WorldTier, dt: number): Vec2 {
  const dx = eye.x - hero.x;
  const dy = eye.y - hero.y;
  const dist = Math.hypot(dx, dy);
  if (isHopping || dist < 130 || dist > 640) return { x: 0, y: 0 };
  const step = Math.min(dist - 130, KRAKEN_PACE[tier].pullSpeed * dt);
  // Turns as it pulls
  return { x: (dx / dist) * step - (dy / dist) * step * 0.5, y: (dy / dist) * step + (dx / dist) * step * 0.5 };
}

/** Around the middle of its room, clear of the bollards. */
const ARM_SPOTS: readonly Vec2[] = [{ x: -155, y: -90 }, { x: -155, y: 130 }, { x: 115, y: -140 }, { x: 115, y: 200 }];
export function createKrakenArms(home: Vec2, hero: Vec2, level: number, count: number, seq: number, taken: readonly Vec2[] = []): MobEntity[] {
  const far = (at: Vec2) => Math.hypot(at.x - hero.x, at.y - hero.y);
  const free = ARM_SPOTS.map((s) => ({ x: home.x + s.x, y: home.y + s.y })).filter((s) => !taken.some((t) => Math.hypot(t.x - s.x, t.y - s.y) < 40)).sort((a, b) => far(a) - far(b));
  return free.slice(0, count).map((at, i) => ({ ...makeHelper(`arm-${i + 1}`, 'kraken_tentacle', 'Grasping Arm', level, at, 1150, 0.6, seq), isWave: true, specialCooldown: 1.6 + i * 1.5 }));
}

// ===== 4. Old Barnacle King =====
export type KingMove = 'scepter' | 'undertow' | 'maelstrom' | 'tide' | 'lamp';
interface KingPace {
  moves: Record<1 | 2 | 3, readonly KingMove[]>;
  cooldownSec: number;
  rings: Record<1 | 2 | 3, number>;
  /** Maelstroms in a row. The safe slices move on by one each time. */
  storms: Record<1 | 2 | 3, number>;
  /** Walls of water in a row, each with a gap. */
  walls: number;
  wallSpeed: number;
  gapHalf: number;
  /** Blinded by his own lamp once the last buoy breaks. */
  dazzledSec: number;
  crew: number;
}
const KING_PACE: Record<WorldTier, KingPace> = {
  cozy: {
    moves: { 1: ['scepter', 'maelstrom', 'undertow'], 2: ['tide', 'scepter', 'undertow'], 3: ['maelstrom', 'undertow', 'tide'] },
    cooldownSec: 4.2, rings: { 1: 1, 2: 1, 3: 2 }, storms: { 1: 1, 2: 1, 3: 2 }, walls: 1, wallSpeed: 250, gapHalf: 125, dazzledSec: 5, crew: 0,
  },
  adventurer: {
    moves: { 1: ['scepter', 'maelstrom', 'undertow'], 2: ['tide', 'scepter', 'undertow'], 3: ['maelstrom', 'lamp', 'undertow', 'tide'] },
    cooldownSec: 4, rings: { 1: 1, 2: 2, 3: 2 }, storms: { 1: 1, 2: 1, 3: 3 }, walls: 2, wallSpeed: 300, gapHalf: 105, dazzledSec: 4.2, crew: 0,
  },
  heroic: {
    moves: { 1: ['scepter', 'maelstrom', 'undertow', 'tide'], 2: ['tide', 'maelstrom', 'scepter'], 3: ['maelstrom', 'lamp', 'tide'] },
    cooldownSec: 3.8, rings: { 1: 2, 2: 2, 3: 3 }, storms: { 1: 2, 2: 2, 3: 4 }, walls: 2, wallSpeed: 335, gapHalf: 92, dazzledSec: 3.6, crew: 2,
  },
};
export const getKingPace = (tier: WorldTier): KingPace => KING_PACE[tier];
export const getReefTakenMult = (livingBuoys: number): number => (livingBuoys > 0 ? BARNACLE_REEF_DR_MULT : 1);

/** A line of blows from the throne straight through the hero. */
export function planScepterLine(boss: Vec2, hero: Vec2, tier: WorldTier): Array<Vec2 & { radius: number; landsAtSec: number }> {
  const count = tier === 'cozy' ? 4 : 5;
  const first = tier === 'heroic' ? 0.95 : tier === 'adventurer' ? 1.15 : 1.4;
  const a = Math.atan2(hero.y - boss.y, hero.x - boss.x);
  // Heroic swings twice, the second time across the first
  const lines = tier === 'heroic' ? [0, Math.PI / 2] : [0];
  return lines.flatMap((turn, l) =>
    Array.from({ length: count }, (_, i) => {
      const far = l === 0 ? 110 + i * 125 : (i - (count - 1) / 2) * 135;
      const from = l === 0 ? boss : hero;
      return { x: Math.round(from.x + Math.cos(a + turn) * far), y: Math.round(from.y + Math.sin(a + turn) * far), radius: 74, landsAtSec: Number((first + i * 0.12 + l * 0.85).toFixed(2)) };
    }));
}

export interface TideWall {
  x: number;
  dir: 1 | -1;
  gapY: number;
  gapHalf: number;
  speed: number;
  delaySec: number;
  /** It has gone past the hero, one way or the other. */
  spent: boolean;
}

/** Walls of water that cross the whole room from the side farther from the hero. The gaps are always within a run of each other. */
export function planTideWalls(hero: Vec2, room: RushBounds, tier: WorldTier, rng: Rng): TideWall[] {
  const pace = KING_PACE[tier];
  const fromLeft = hero.x - room.minX > room.maxX - hero.x;
  let gapY = hero.y;
  return Array.from({ length: pace.walls }, (_, i) => {
    const room4gap = [room.minY + pace.gapHalf, room.maxY - pace.gapHalf] as const;
    const shift = (rng() < 0.5 ? -1 : 1) * (150 + rng() * 90);
    const wanted = gapY + shift;
    gapY = Math.round(Math.max(room4gap[0], Math.min(room4gap[1], wanted < room4gap[0] || wanted > room4gap[1] ? gapY - shift : wanted)));
    return { x: fromLeft ? room.minX : room.maxX, dir: fromLeft ? 1 : -1, gapY, gapHalf: pace.gapHalf, speed: pace.wallSpeed, delaySec: 1.1 + i * 1.7, spent: false } as TideWall;
  });
}

export function stepTideWall(wall: TideWall, hero: Vec2, room: RushBounds, dt: number): { wall: TideWall; touchesHero: boolean; done: boolean } {
  if (wall.delaySec > 0) return { wall: { ...wall, delaySec: wall.delaySec - dt }, touchesHero: false, done: false };
  const x = wall.x + wall.dir * wall.speed * dt;
  const passes = !wall.spent && (hero.x - wall.x) * wall.dir >= 0 && (hero.x - x) * wall.dir < 0;
  return {
    wall: { ...wall, x, spent: wall.spent || passes },
    touchesHero: passes && Math.abs(hero.y - wall.gapY) > wall.gapHalf,
    done: wall.dir === 1 ? x > room.maxX : x < room.minX,
  };
}

export interface Storm {
  at: Vec2;
  slices: number;
  turn: number;
  /** One of the two safe slices. The other lies straight across. */
  safe: number;
  warnSec: number;
  leftSec: number;
  radius: number;
}

const STORM_SLICES: Record<WorldTier, number> = { cozy: 4, adventurer: 6, heroic: 8 };
const STORM_WARN_SEC: Record<WorldTier, number> = { cozy: 2, adventurer: 1.6, heroic: 1.35 };
export const STORM_RADIUS = 620;

export const getStormSlice = (storm: Pick<Storm, 'at' | 'turn' | 'slices'>, hero: Vec2): number => {
  const full = Math.PI * 2;
  const a = (((Math.atan2(hero.y - storm.at.y, hero.x - storm.at.x) - storm.turn) % full) + full) % full;
  return Math.floor(a / (full / storm.slices)) % storm.slices;
};
export const isSafeSlice = (storm: Pick<Storm, 'safe' | 'slices'>, slice: number): boolean => slice % (storm.slices / 2) === storm.safe % (storm.slices / 2);

/** The first storm leaves a slice next to the hero dry. Each one after it moves the dry slices on by one, always the same way round. */
export function planStorms(at: Vec2, hero: Vec2, tier: WorldTier, count: number, rng: Rng): Storm[] {
  const slices = STORM_SLICES[tier];
  const warnSec = STORM_WARN_SEC[tier];
  const shape = { at: { x: at.x, y: at.y }, slices, turn: rng() * ((Math.PI * 2) / slices), warnSec, leftSec: warnSec, radius: STORM_RADIUS };
  const step = rng() < 0.5 ? 1 : slices - 1;
  const first = getStormSlice(shape, hero) + step;
  return Array.from({ length: count }, (_, i) => ({ ...shape, safe: (first + i * step) % slices }));
}

/** Close to the throne the slices are too thin to stand in, so the eye of the storm is calm. */
export const STORM_EYE = 46;
export const isCaughtInStorm = (storm: Storm, hero: Vec2): boolean => {
  const dist = Math.hypot(hero.x - storm.at.x, hero.y - storm.at.y);
  return dist > STORM_EYE && dist <= storm.radius && !isSafeSlice(storm, getStormSlice(storm, hero));
};

export function createReefGuards(boss: Vec2, level: number, count: number, seq: number): MobEntity[] {
  return Array.from({ length: count }, (_, i) =>
    makeHelper(`guard-${i + 1}`, 'coral_hermit_crab', 'Reef Guard', level - 1, { x: boss.x + (i === 0 ? -190 : 190), y: boss.y + 150 }, 620, 0.5, seq));
}

import type { GroundSpot } from './act2Moves';
import type { MobEntity, Vec2, WorldTier } from './types';

/** How the foes of the Lily Market and the Glass Gardens fight. Damage is a share of a regular hit, before World Tier. */

// ===== Snapping Teapot: pours a line of scalding tea, then has to sit and refill =====
export const TEAPOT_RANGE = 270;
export const TEAPOT_COOLDOWN_SEC = 5.2;
export const TEAPOT_SPOUT_HIT_MULT = 1.3;

/** `drySec`: boiled dry after pouring, it sits there dazed. */
const TEAPOT_PACE: Record<WorldTier, { warnSec: number; stepSec: number; drySec: number }> = {
  cozy: { warnSec: 1.15, stepSec: 0.16, drySec: 2.4 },
  adventurer: { warnSec: 0.95, stepSec: 0.13, drySec: 1.9 },
  heroic: { warnSec: 0.78, stepSec: 0.1, drySec: 1.5 },
};

export function getTeapotDrySec(tier: WorldTier): number {
  return TEAPOT_PACE[tier].drySec;
}

/** Three splashes end to end, wider further out. Step to either side, or stand behind it. */
export function planTeaSpout(from: Vec2, hero: Vec2, tier: WorldTier): GroundSpot[] {
  const pace = TEAPOT_PACE[tier];
  const aim = Math.atan2(hero.y - from.y, hero.x - from.x);
  return [
    { dist: 66, radius: 40 },
    { dist: 156, radius: 50 },
    { dist: 264, radius: 58 },
  ].map(({ dist, radius }, i) => ({
    x: from.x + Math.cos(aim) * dist,
    y: from.y + Math.sin(aim) * dist,
    radius,
    appearsAtSec: 0,
    landsAtSec: pace.warnSec + i * pace.stepSec,
  }));
}

// ===== Mirror Moth: a slow bolt that shatters into a fan on its way =====
/** A bolt is easy to sidestep, so moths wait less for each other than the rest of a pack does. */
export const MOTH_TURN_SHARE = 0.5;
export const MOTH_RANGE = 360;
export const MOTH_BOLT_HIT_MULT = 0.85;
/** Each splinter stings less than the whole bolt. */
export const MOTH_SPLINTER_MULT = 0.55;
const BOLT_REACH = 24;
const SPLINTER_LIFE_SEC = 1.5;

interface MothPace {
  cooldownSec: number;
  speed: number;
  /** Time from the cast to the split: inside that distance there is only one bolt to dodge. */
  splitSec: number;
  splinters: readonly number[];
}

const MOTH_PACE: Record<WorldTier, MothPace> = {
  cozy: { cooldownSec: 3.2, speed: 200, splitSec: 0.85, splinters: [-0.42, 0.42] },
  adventurer: { cooldownSec: 2.8, speed: 235, splitSec: 0.7, splinters: [-0.45, 0, 0.45] },
  heroic: { cooldownSec: 2.5, speed: 270, splitSec: 0.58, splinters: [-0.8, -0.4, 0, 0.4, 0.8] },
};

export function getMothPace(tier: WorldTier): MothPace {
  return MOTH_PACE[tier];
}

export interface MothBolt {
  mobId: string;
  sourceName: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Splits when this runs out. Splinters have none left to do. */
  splitInSec: number | null;
  lifeSec: number;
  damage: number;
  tier: WorldTier;
}

export function createMothBolt(moth: Pick<MobEntity, 'id' | 'name' | 'x' | 'y'>, hero: Vec2, tier: WorldTier, damage: number): MothBolt {
  const pace = MOTH_PACE[tier];
  const aim = Math.atan2(hero.y - moth.y, hero.x - moth.x);
  return {
    mobId: moth.id,
    sourceName: moth.name,
    x: moth.x,
    y: moth.y,
    vx: Math.cos(aim) * pace.speed,
    vy: Math.sin(aim) * pace.speed,
    splitInSec: pace.splitSec,
    lifeSec: pace.splitSec + SPLINTER_LIFE_SEC,
    damage,
    tier,
  };
}

function splitBolt(bolt: MothBolt): MothBolt[] {
  const speed = Math.hypot(bolt.vx, bolt.vy);
  const aim = Math.atan2(bolt.vy, bolt.vx);
  return MOTH_PACE[bolt.tier].splinters.map((turn) => ({
    ...bolt,
    vx: Math.cos(aim + turn) * speed,
    vy: Math.sin(aim + turn) * speed,
    splitInSec: null,
    lifeSec: SPLINTER_LIFE_SEC,
    damage: Math.max(1, Math.round(bolt.damage * MOTH_SPLINTER_MULT)),
  }));
}

/** Moves every bolt on. Those that reach the hero are returned in `hits` and are gone from `bolts`. */
export function stepMothBolts(bolts: readonly MothBolt[], hero: Vec2, dt: number): { bolts: MothBolt[]; hits: MothBolt[]; splits: Vec2[] } {
  const next: MothBolt[] = [];
  const hits: MothBolt[] = [];
  const splits: Vec2[] = [];
  for (const b of bolts) {
    // Checked along the whole step, so a slow frame cannot carry it past the hero
    const speedSq = b.vx * b.vx + b.vy * b.vy || 1;
    const t = Math.max(0, Math.min(dt, ((hero.x - b.x) * b.vx + (hero.y - b.y) * b.vy) / speedSq));
    if (Math.hypot(hero.x - b.x - b.vx * t, hero.y - b.y - b.vy * t) <= BOLT_REACH) {
      hits.push(b);
      continue;
    }
    const moved = { ...b, x: b.x + b.vx * dt, y: b.y + b.vy * dt, lifeSec: b.lifeSec - dt, splitInSec: b.splitInSec === null ? null : b.splitInSec - dt };
    if (moved.lifeSec <= 0) continue;
    if (moved.splitInSec !== null && moved.splitInSec <= 0) {
      splits.push({ x: moved.x, y: moved.y });
      next.push(...splitBolt(moved));
    } else next.push(moved);
  }
  return { bolts: next, hits, splits };
}

// ===== Diving-Bell Knight: a great brass shield in front, nothing behind =====
export const KNIGHT_FRONT_TAKEN_MULT = 0.2;
/** Half the width of the shield, as an angle from straight ahead. */
export const KNIGHT_SHIELD_HALF_ARC = 1.2;
export const KNIGHT_ANCHOR = { range: 200, cooldownSec: 5.6, radius: 84, hitMult: 1.45 };

interface KnightPace {
  /** Radians per second. A hero circling up close always outruns it. */
  turnSpeed: number;
  anchorWarnSec: number;
  /** Anchor stuck in the ground: dazed, it cannot move or turn. */
  stuckSec: number;
}

const KNIGHT_PACE: Record<WorldTier, KnightPace> = {
  cozy: { turnSpeed: 0.9, anchorWarnSec: 1.25, stuckSec: 2.6 },
  adventurer: { turnSpeed: 1.25, anchorWarnSec: 1.05, stuckSec: 2.1 },
  heroic: { turnSpeed: 1.6, anchorWarnSec: 0.85, stuckSec: 1.7 },
};

export function getKnightPace(tier: WorldTier): KnightPace {
  return KNIGHT_PACE[tier];
}

/** Shortest turn from one angle to another, between -π and π. */
function turnBetween(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

/** A giant hides less well behind the same shield. Without this, a ranged hero needs minutes to beat one. */
export const ELITE_KNIGHT_FRONT_TAKEN_MULT = 0.5;

/** Turns the shield toward the hero, no faster than the knight can. Not called while the anchor is swinging or stuck. */
export function turnShield(facing: number | undefined, knight: Vec2, hero: Vec2, tier: WorldTier, dt: number): number {
  const want = Math.atan2(hero.y - knight.y, hero.x - knight.x);
  if (facing === undefined) return want;
  const turn = turnBetween(facing, want);
  const most = KNIGHT_PACE[tier].turnSpeed * dt;
  return facing + Math.max(-most, Math.min(most, turn));
}

export function isShieldedFrom(facing: number, knight: Vec2, attacker: Vec2): boolean {
  return Math.abs(turnBetween(facing, Math.atan2(attacker.y - knight.y, attacker.x - knight.x))) <= KNIGHT_SHIELD_HALF_ARC;
}

/** Share of a hit that gets through, by where the hero stands. */
export function getShieldTakenMult(facing: number | undefined, knight: Vec2 & { isElite?: boolean }, attacker: Vec2): number {
  if (facing === undefined || !isShieldedFrom(facing, knight, attacker)) return 1;
  return knight.isElite ? ELITE_KNIGHT_FRONT_TAKEN_MULT : KNIGHT_FRONT_TAKEN_MULT;
}

import { planRush, type RushBounds } from './bear';
import { getRegularMobHit } from './difficulty';
import type { CollisionCircle, MobCharge, MobEntity, MobKind, Vec2, WorldTier } from './types';

/** How the foes of the Amber Tidecoast fight. Every move shows itself first, and every one can be walked or hopped out of. */

export const COAST_RANGE = { crab: 250, jelly: 150, shade: 400, gull: 380, automaton: 260 } as const;
export const COAST_COOLDOWN_SEC = { crab: 4.4, jelly: 4.6, shade: 2.9, gull: 4.2, automaton: 5.6 } as const;

const COAST_KINDS: readonly MobKind[] = ['coral_hermit_crab', 'tidepool_jelly', 'driftwood_shade', 'saltglass_gull', 'kelp_automaton'];
export const isCoastFoe = (kind: MobKind): boolean => COAST_KINDS.includes(kind);

interface CoastPace {
  pinchWindupSec: number;
  /** Claws stuck open after the pinch. */
  openSec: number;
  brineWarnSec: number;
  swoopWindupSec: number;
  anchorWarnSec: number;
  haulSec: number;
  /** Salt bolts thrown at once, a fan with gaps to stand in. */
  bolts: number;
  boltSpeed: number;
}

const PACE: Record<WorldTier, CoastPace> = {
  cozy: { pinchWindupSec: 0.95, openSec: 1.5, brineWarnSec: 1.45, swoopWindupSec: 1, anchorWarnSec: 1.5, haulSec: 2.4, bolts: 1, boltSpeed: 250 },
  adventurer: { pinchWindupSec: 0.8, openSec: 1.2, brineWarnSec: 1.25, swoopWindupSec: 0.85, anchorWarnSec: 1.3, haulSec: 2, bolts: 1, boltSpeed: 290 },
  heroic: { pinchWindupSec: 0.66, openSec: 1, brineWarnSec: 1.1, swoopWindupSec: 0.7, anchorWarnSec: 1.1, haulSec: 1.6, bolts: 3, boltSpeed: 310 },
};
export const getCoastPace = (tier: WorldTier): CoastPace => PACE[tier];

type Rusher = Vec2 & Pick<MobEntity, 'level' | 'nativeLevel'>;
/** In ordinary hits of a foe at its own level. Harder tiers raise it from there. */
export const RUSH_HIT = { pinch: 1.2, dive: 1.3 } as const;
const getRushDamage = (mob: Rusher, mult: number) => Math.round(getRegularMobHit(mob.nativeLevel ?? mob.level) * mult);

// ===== Coral Hermit Crab: tucks in, then scuttles forward snapping =====
export function planPinch(from: Rusher, hero: Vec2, tier: WorldTier, rocks: readonly CollisionCircle[], bounds: RushBounds): MobCharge {
  const windupSec = PACE[tier].pinchWindupSec;
  return planRush(from, hero, { windupSec, speed: 560, overshoot: 90, maxLength: 320, bodyRadius: 14, damage: getRushDamage(from, RUSH_HIT.pinch), label: 'Snapping Pinch' }, rocks, bounds);
}

// ===== Saltglass Gull: dives down a marked wind-lane, over rocks and all =====
export function planDive(from: Rusher, hero: Vec2, tier: WorldTier, bounds: RushBounds): MobCharge {
  const windupSec = PACE[tier].swoopWindupSec;
  return planRush(from, hero, { windupSec, speed: 760, overshoot: 190, maxLength: 540, bodyRadius: 0, damage: getRushDamage(from, RUSH_HIT.dive), label: 'Gull Dive' }, [], bounds);
}

// ===== Tidepool Jelly: a ring of brine around itself =====
export const BRINE_PULSE = { radius: 128, hitMult: 1.2 } as const;

// ===== Kelp-Woven Automaton: drops its anchor ring where the hero stands, then has to haul it back up =====
export const ANCHOR_SLAM = { radius: 96, hitMult: 1.5 } as const;

// ===== Driftwood Shade: salt bolts that fly straight on =====
export const SALT_BOLT = { hitMult: 0.9, lifeSec: 1.9, spread: 0.34 } as const;

/** Cuts a rush short at the water's edge, at the same running speed. */
export function stopAtShore(charge: MobCharge, isLand: (at: Vec2) => boolean): MobCharge {
  const { from, to } = charge;
  for (let t = 1; t > 0; t -= 0.05) {
    const at = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
    if (isLand(at)) return t === 1 ? charge : { ...charge, to: at, dashSec: Math.max(0.12, charge.dashSec * t) };
  }
  return { ...charge, to: { ...from }, dashSec: 0.12 };
}

/** The angles of one throw, the first straight at the hero. */
export function planSaltBolts(from: Vec2, hero: Vec2, tier: WorldTier): number[] {
  const aim = Math.atan2(hero.y - from.y, hero.x - from.x);
  return Array.from({ length: PACE[tier].bolts }, (_, i) => aim + (i === 0 ? 0 : (i % 2 === 0 ? 1 : -1) * Math.ceil(i / 2) * SALT_BOLT.spread));
}

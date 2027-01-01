import { planRush, type RushBounds, type RushSpec } from './bear';
import { getRegularMobHit } from './difficulty';
import type { CollisionCircle, MobCharge, MobEntity, Vec2, WorldTier } from './types';

/** How the foes of Moonmoss Hollow and the Old Mill fight. */

/** A pack takes turns: this long passes between one foe's special move and the next. */
export const PACK_TURN_SEC: Record<WorldTier, number> = { cozy: 1.5, adventurer: 1, heroic: 0.65 };

// ===== Spore Puffcap: bursts where it stands, and once more when beaten =====
export const PUFFCAP_BURST = { range: 150, cooldownSec: 4.8, radius: 98, warnSec: 1.2, hitMult: 1.25 };
export const PUFFCAP_POP = { radius: 86, warnSec: 1, hitMult: 0.85 };

/** Before World Tier damage. */
export function getSporeDamage(mob: Pick<MobEntity, 'level'>, burst: { hitMult: number }): number {
  return getRegularMobHit(mob.level) * burst.hitMult;
}

// ===== Dusk Owl: swoops down a marked lane =====
export const OWL_SWOOP_RANGE = 330;
export const OWL_SWOOP_COOLDOWN_SEC = 4.6;
const SWOOP_WINDUP_SEC: Record<WorldTier, number> = { cozy: 0.95, adventurer: 0.8, heroic: 0.65 };

export function planOwlSwoop(from: Vec2, hero: Vec2, tier: WorldTier, bounds: RushBounds): MobCharge {
  const spec: RushSpec = { windupSec: SWOOP_WINDUP_SEC[tier], speed: 700, overshoot: 170, maxLength: 460, bodyRadius: 0, damage: 16, label: 'Owl Swoop' };
  // She flies over rocks
  return planRush(from, hero, spec, [], bounds);
}

// ===== Thistle Hedgehog: rolls a few times, then sits down dizzy =====
export const HEDGEHOG_ROLL_RANGE = 300;
export const HEDGEHOG_COOLDOWN_SEC = 5.4;
/** Curled up, its quills turn most of a hit aside. */
export const HEDGEHOG_CURLED_TAKEN_MULT = 0.4;

interface HedgehogPace {
  rolls: number;
  firstWindupSec: number;
  nextWindupSec: number;
  dizzySec: number;
}

const HEDGEHOG_PACE: Record<WorldTier, HedgehogPace> = {
  cozy: { rolls: 2, firstWindupSec: 0.85, nextWindupSec: 0.55, dizzySec: 2.4 },
  adventurer: { rolls: 3, firstWindupSec: 0.7, nextWindupSec: 0.5, dizzySec: 2 },
  heroic: { rolls: 4, firstWindupSec: 0.55, nextWindupSec: 0.45, dizzySec: 1.6 },
};

export function getHedgehogPace(tier: WorldTier): HedgehogPace {
  return HEDGEHOG_PACE[tier];
}

/** A rock in the way ends the whole tumble early. */
export function planHedgehogRoll(
  from: Vec2,
  hero: Vec2,
  tier: WorldTier,
  first: boolean,
  rocks: readonly CollisionCircle[],
  bounds: RushBounds,
): MobCharge {
  const pace = HEDGEHOG_PACE[tier];
  const windupSec = first ? pace.firstWindupSec : pace.nextWindupSec;
  return planRush(from, hero, { windupSec, speed: 560, overshoot: 110, maxLength: 340, bodyRadius: 14, damage: 11, label: 'Hedgehog Roll' }, rocks, bounds);
}

export function isCurled(mob: Pick<MobEntity, 'kind' | 'charge'>): boolean {
  return mob.kind === 'thistle_hedgehog' && mob.charge?.rush !== undefined;
}

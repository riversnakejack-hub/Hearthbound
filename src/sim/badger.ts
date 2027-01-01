import type { ChargeSpec } from './encounters';
import type { MobEntity, Vec2, WorldTier } from './types';

export const HONEY_BADGER_ID = 'honey-badger';

/** Burrow pacing per tier: slow, obvious mounds on Cozy; quick chained eruptions on Heroic. */
const BURROW_PACE: Record<WorldTier, { digSec: number; lockSec: number }> = {
  cozy: { digSec: 1.7, lockSec: 0.85 },
  adventurer: { digSec: 1.25, lockSec: 0.55 },
  heroic: { digSec: 0.95, lockSec: 0.35 },
};

/** She dives, a mound chases the hero, then it stops (locks) and she erupts there. */
export function getBadgerBurrow(tier: WorldTier): ChargeSpec {
  const pace = BURROW_PACE[tier];
  return {
    range: 620,
    windupSec: 0.35,
    dashSec: pace.digSec,
    slowSec: 0,
    radius: 88,
    damage: 40,
    cooldownSec: 5.5,
    label: 'Honey Badger Eruption',
    color: 0xd9a25a,
    burrow: true,
    lockSec: pace.lockSec,
  };
}

/** With both babies beaten she is faster, but careless enough to take more damage. */
export const BADGER_RAGE = { speedMult: 1.25, damageTakenMult: 1.3 };

export function isBadgerEnraged(mobs: readonly MobEntity[]): boolean {
  return !mobs.some((m) => m.kind === 'honey_badger_kit' && m.alive);
}

/** Honey badger don't care: staggers and knockback do nothing to her. */
export function isUnshakeable(mob: Pick<MobEntity, 'kind'>): boolean {
  return mob.kind === 'honey_badger';
}

/** Underground foes cannot be hit. */
export function isBurrowed(mob: Pick<MobEntity, 'charge'>): boolean {
  return Boolean(mob.charge?.burrow);
}

/** Where the family surfaces around whoever disturbed the gate: mama cuts off the way back. */
export function getAmbushSpots(hero: Vec2): { mama: Vec2; kits: [Vec2, Vec2] } {
  return {
    mama: { x: hero.x - 190, y: hero.y },
    kits: [
      { x: hero.x - 95, y: hero.y - 130 },
      { x: hero.x - 95, y: hero.y + 130 },
    ],
  };
}

export const AMBUSH_DIG = { windupSec: 0.3, dashSec: 1.5 };

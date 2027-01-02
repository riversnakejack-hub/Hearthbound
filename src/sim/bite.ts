import { distance } from './combat';
import type { MobBite, Vec2, WorldTier } from './types';

/**
 * A boss draws back before it bites, so health is lost to a mistake and not to standing next to it. Stepping out of
 * the arc makes it snap at nothing, and for a moment it is wide open.
 */
export const BITE = {
  /** Time to get out. Longer than a person needs to notice and walk clear. */
  windupSec: { cozy: 0.8, adventurer: 0.68, heroic: 0.58 } satisfies Record<WorldTier, number>,
  /** A bite can be avoided now, so one that lands says so. */
  hitMult: { cozy: 1.2, adventurer: 1.2, heroic: 1.15 } satisfies Record<WorldTier, number>,
  /** Further than where the bite began, so a small step back is not enough. */
  slack: 16,
  /** Half the width of the arc, in radians. */
  halfAngle: 0.75,
  openSec: 1.8,
  /** What an open boss takes. */
  openMult: 1.25,
} as const;

export function startBite(mob: Vec2, hero: Vec2, range: number, tier: WorldTier): MobBite {
  return { angle: Math.atan2(hero.y - mob.y, hero.x - mob.x), reach: range + BITE.slack, sec: BITE.windupSec[tier], ofSec: BITE.windupSec[tier] };
}

export function isInBite(mob: Vec2, bite: MobBite, at: Vec2): boolean {
  const gap = distance(mob, at);
  if (gap > bite.reach) return false;
  // Right on top of it there is no beside
  if (gap < 18) return true;
  const turn = Math.atan2(at.y - mob.y, at.x - mob.x) - bite.angle;
  return Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) <= BITE.halfAngle;
}

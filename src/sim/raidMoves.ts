import type { RushBounds } from './bear';
import type { MobEntity, MobKind, Vec2, WorldTier } from './types';

/** Moves borrowed from raids, one for each of four bosses. Only the ones a hero can answer alone. */
export type RaidMoveId = 'venom_mark' | 'fireflies' | 'wound_spring' | 'two_bells';

/** Each waits for the boss to drop to these shares of its health, and comes once for each. */
export const RAID_MOVES: Partial<Record<MobKind, { id: RaidMoveId; at: readonly number[] }>> = {
  marcus_rattlesnake: { id: 'venom_mark', at: [0.6] },
  mire_lantern_frog: { id: 'fireflies', at: [0.75, 0.4] },
  clockwork_mosskeeper: { id: 'wound_spring', at: [0.7, 0.35] },
  bellkeeper_sentinel: { id: 'two_bells', at: [0.8, 0.5, 0.2] },
};

export const VENOM_MARK = { warnSec: 4, radius: 92, graceSec: 1.2, sec: 24, tickSec: 0.6, damage: 14 };
export const FIREFLIES = { radius: 125, sec: 12, warnSec: 1.2, healPerSec: 0.012 };
export const WOUND_SPRING = { warnSec: 1.6, sec: 3.5, everySec: 0.5, damage: 20 };
export const TWO_BELLS = { warnSec: 4.5, damage: 66 };

/** How many of its raid moves should have started by now. */
export function countDueRaidMoves(mob: Pick<MobEntity, 'kind' | 'tier' | 'hp' | 'maxHp'>, tier: WorldTier): number {
  if (tier !== 'heroic' || mob.tier === 'normal') return 0;
  return RAID_MOVES[mob.kind]?.at.filter((share) => mob.hp <= mob.maxHp * share).length ?? 0;
}

export const isInPool = (at: Vec2, pool: Vec2, radius: number): boolean => Math.hypot(at.x - pool.x, (at.y - pool.y) / 0.8) < radius;

export type BellSide = 'sun' | 'moon';
export interface TwoBells {
  middleX: number;
  /** Who rings on the left. */
  left: BellSide;
  /** The hero's own. */
  hero: BellSide;
}

/** The room is split down the middle. Two rolls decide the sides. */
export const splitRoom = (bounds: RushBounds, rollLeft: number, rollHero: number): TwoBells => ({
  middleX: (bounds.minX + bounds.maxX) / 2,
  left: rollLeft < 0.5 ? 'sun' : 'moon',
  hero: rollHero < 0.5 ? 'sun' : 'moon',
});

export const isOnOwnSide = (bells: TwoBells, at: Vec2): boolean => (at.x < bells.middleX) === (bells.left === bells.hero);

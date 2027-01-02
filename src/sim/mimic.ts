import type { ActId, ChestNode, MobEntity, Vec2, WorldTier } from './types';
import { createCompanyFoe, getFoeHpAtLevel } from './wilds';

/** Long enough to leap a few times: a scare, not a boss. Heroes outgrow Act 1's foes faster, so its chests are sturdier. */
const MIMIC_HP: Record<ActId, number> = { 1: 4.5, 2: 2.8, 3: 2.8 };
const MIMIC_NAMES: Record<ActId, string> = { 1: 'Peckish Chest', 2: 'Ravenous Sea Chest', 3: 'Hungry Strongbox' };

export const getMimicId = (chestId: string) => `mimic-${chestId}`;

/** Belongs to a surprise (`eventId`), so it never counts toward clearing the run. */
export function createMimic(chest: Pick<ChestNode, 'id' | 'x' | 'y'>, act: ActId, level: number, heroLevel: number, tier: WorldTier): MobEntity {
  const id = getMimicId(chest.id);
  return createCompanyFoe(
    {
      id,
      kind: 'chest_mimic',
      name: MIMIC_NAMES[act],
      level,
      hp: getFoeHpAtLevel(act, level) * MIMIC_HP[act],
      at: chest,
      extras: { eventId: id, isSummon: true, affix: 'Bites its tongue when it misses', aggroTimer: 14, specialCooldown: 1.1, attackCooldown: 2 },
    },
    heroLevel,
    tier,
  );
}

export interface MimicPace {
  /** From the mark on the ground to the bite. */
  warnSec: number;
  /** Tongue caught in its own lid: it cannot move, and takes more damage. */
  dazedSec: number;
  cooldownSec: number;
}

const PACE: Record<WorldTier, MimicPace> = {
  cozy: { warnSec: 1.25, dazedSec: 2.6, cooldownSec: 4.4 },
  adventurer: { warnSec: 1.0, dazedSec: 2.0, cooldownSec: 3.8 },
  heroic: { warnSec: 0.85, dazedSec: 1.5, cooldownSec: 3.2 },
};

export const getMimicPace = (tier: WorldTier): MimicPace => PACE[tier];

export const MIMIC_LEAP = { range: 340, radius: 88, dashSec: 0.3, hitMult: 1.5 };
export const MIMIC_COINS = { radius: 54, count: 3, gapSec: 0.28, hitMult: 1.1 };

/** Every third move it coughs up loose change instead: three coins that land along the hero's path. */
export const isCoinTurn = (moves: number) => moves % 3 === 2;

export function planCoins(from: Vec2, hero: Vec2, tier: WorldTier): Array<Vec2 & { landsAtSec: number }> {
  const d = Math.max(1, Math.hypot(hero.x - from.x, hero.y - from.y));
  const dir = { x: (hero.x - from.x) / d, y: (hero.y - from.y) / d };
  return Array.from({ length: MIMIC_COINS.count }, (_, i) => ({
    x: hero.x + dir.x * (i - 1) * 96,
    y: hero.y + dir.y * (i - 1) * 96,
    landsAtSec: PACE[tier].warnSec + i * MIMIC_COINS.gapSec,
  }));
}

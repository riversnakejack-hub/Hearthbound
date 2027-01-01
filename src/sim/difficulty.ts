import { generateSmartLootItem } from './loot';
import type { Rng } from './rng';
import type { ClassId, GearItem, GearSlot, MobEntity, WorldTier } from './types';

export interface WorldTierConfig {
  id: WorldTier;
  label: string;
  badge: string;
  description: string;
  scaleToHeroLevel: boolean;
  levelOffset: number;
  hpMult: number;
  dmgMult: number;
  /** Extra boss health on top of hpMult, so harder tiers ask for a longer clean performance. */
  bossHpMult: number;
  /** Applied to telegraphed ground attacks only: damage a careful player can avoid entirely. */
  groundAttackMult: number;
  /** Applied to volleys Act 2 bosses fire in straight lines: a sidestep avoids them, but several can land at once. */
  volleyMult: number;
  /** Each ground attack that lands makes the next one within OFF_BALANCE_SEC hurt this much more. */
  offBalanceStep: number;
  /** Multiplies the pause between Marcus's attacks. Warning times never shrink. */
  bossTempo: number;
  /** How many lunges or eruptions a boss strings together. */
  chargeChain: number;
  /** How much of a stagger sticks to a boss. */
  bossStaggerMult: number;
  /** After a stagger breaks a boss's move, how long the boss holds firm against the next one. */
  bossBraceSec: number;
  /**
   * Boss lunges and venom rain follow the hero, then lock this long before landing. null = aimed once, never
   * follows. Short enough on Heroic that walking out is not an option: hop.
   */
  trackLockSec: number | null;
  /** Share of max HP each venom stack drains per tick. */
  venomPctPerStack: number;
  magicFindBonus: number;
  xpBonusPct: number;
  epicChanceMult: number;
  enableHeroicAffixes: boolean;
}

export const WORLD_TIERS: Record<WorldTier, WorldTierConfig> = {
  cozy: {
    id: 'cozy',
    label: 'Cozy',
    badge: '🌿 Cozy',
    description: 'Foes keep their own level, at a chill pace. Mistakes are forgiven.',
    scaleToHeroLevel: false,
    levelOffset: 0,
    hpMult: 1.0,
    dmgMult: 1.0,
    bossHpMult: 1.0,
    groundAttackMult: 0.8,
    volleyMult: 1,
    offBalanceStep: 0,
    bossTempo: 1.0,
    chargeChain: 1,
    bossStaggerMult: 1,
    bossBraceSec: 0,
    trackLockSec: null,
    venomPctPerStack: 0.015,
    magicFindBonus: 0,
    xpBonusPct: 0,
    epicChanceMult: 1.0,
    enableHeroicAffixes: false,
  },
  adventurer: {
    id: 'adventurer',
    label: 'Adventurer',
    badge: '⚔️ Adventurer',
    description: 'Foes match your Level · +35% HP/Dmg, tougher bosses · +40% MF & +25% XP.',
    scaleToHeroLevel: true,
    levelOffset: 0,
    hpMult: 1.35,
    dmgMult: 1.35,
    bossHpMult: 1.3,
    groundAttackMult: 1.6,
    volleyMult: 1.5,
    offBalanceStep: 0.2,
    bossTempo: 0.85,
    chargeChain: 2,
    bossStaggerMult: 0.7,
    bossBraceSec: 4,
    trackLockSec: 0.5,
    venomPctPerStack: 0.026,
    magicFindBonus: 0.4,
    xpBonusPct: 0.25,
    epicChanceMult: 1.35,
    enableHeroicAffixes: false,
  },
  heroic: {
    id: 'heroic',
    label: 'Heroic',
    badge: '🔥 Heroic',
    description: 'Foes at Lv+2 with Elite Affixes · Dodge ground attacks & cure venom, or fall · +90% MF & 2× Epics!',
    scaleToHeroLevel: true,
    levelOffset: 2,
    hpMult: 1.75,
    dmgMult: 1.65,
    bossHpMult: 1.3,
    groundAttackMult: 2.7,
    volleyMult: 2.5,
    offBalanceStep: 0.4,
    bossTempo: 0.7,
    chargeChain: 3,
    bossStaggerMult: 0.4,
    bossBraceSec: 7,
    trackLockSec: 0.35,
    venomPctPerStack: 0.034,
    magicFindBonus: 0.9,
    xpBonusPct: 0.55,
    epicChanceMult: 2.0,
    enableHeroicAffixes: true,
  },
};

/**
 * Standing in one attack after another is what gear must not carry, so hits stack up. A hero who slips once and then
 * dodges for this long pays nothing extra.
 */
export const OFF_BALANCE_SEC = 7;
const OFF_BALANCE_MAX_STACKS = 4;

export function getOffBalanceMult(recentHits: number, tier: WorldTier): number {
  return 1 + Math.min(OFF_BALANCE_MAX_STACKS, recentHits) * WORLD_TIERS[tier].offBalanceStep;
}

const HEROIC_AFFIXES: ReadonlyArray<{ id: 'swift' | 'venomous' | 'ember_ringed'; label: string }> = [
  { id: 'swift', label: 'Swift' },
  { id: 'venomous', label: 'Venomous' },
  { id: 'ember_ringed', label: 'Ember-Ringed' },
];

/** HP per level above native. Bosses start with far more HP, so they grow slower to keep fight length steady. */
const NORMAL_HP_GROWTH = 1.13;
const ELITE_HP_GROWTH = 1.07;

export function scaleMobForWorldTier(
  mob: MobEntity,
  heroLevel: number,
  tier: WorldTier,
  rng: Rng,
): MobEntity {
  if (mob.isDummy) return { ...mob };
  const cfg = WORLD_TIERS[tier];
  const baseLevel = mob.level;
  const scaledLevel = cfg.scaleToHeroLevel
    ? Math.max(baseLevel, heroLevel + cfg.levelOffset + (mob.tier === 'actboss' ? 1 : 0))
    : baseLevel;
  const levelDiff = Math.max(0, scaledLevel - baseLevel);
  const levelHpMult = Math.pow(mob.isElite ? ELITE_HP_GROWTH : NORMAL_HP_GROWTH, levelDiff);
  const scaledHp = Math.round(mob.maxHp * levelHpMult * cfg.hpMult * (mob.isElite ? cfg.bossHpMult : 1));

  let heroicAffix = mob.heroicAffix;
  let affix = mob.affix;
  if (cfg.enableHeroicAffixes && mob.tier !== 'actboss' && rng() < (mob.isElite ? 0.85 : 0.35)) {
    const picked = HEROIC_AFFIXES[Math.floor(rng() * HEROIC_AFFIXES.length) % HEROIC_AFFIXES.length];
    heroicAffix = picked.id;
    affix = affix ? `${affix} · ${picked.label}` : picked.label;
  }

  return {
    ...mob,
    level: scaledLevel,
    nativeLevel: baseLevel,
    hp: scaledHp,
    maxHp: scaledHp,
    heroicAffix,
    affix,
  };
}

export const GAMBLE_SLOT_COSTS: Record<GearSlot, number> = {
  weapon: 50,
  trinket: 50,
  chest: 40,
  helm: 35,
  boots: 35,
};

/** Kettle-Keeper Rowan's Mystery Relic Gamble: targeted-slot Smart-Loot with boosted Rare/Epic odds. */
export function rollMysteryRelic(params: {
  slot: GearSlot;
  heroLevel: number;
  classId: ClassId;
  magicFind: number;
  worldTier: WorldTier;
  rng: Rng;
  idSeed: string;
}): GearItem {
  const { slot, heroLevel, classId, magicFind, worldTier, rng, idSeed } = params;
  const tierCfg = WORLD_TIERS[worldTier];
  const epicChance = Math.min(0.26, 0.08 * tierCfg.epicChanceMult * (1 + magicFind * 0.35));
  const rareChance = 0.44;
  const roll = rng();
  const forcedRarity = roll < epicChance ? 'epic' : roll < epicChance + rareChance ? 'rare' : 'uncommon';

  return generateSmartLootItem({
    itemLevel: Math.max(2, heroLevel + (worldTier === 'heroic' ? 1 : 0)),
    classId,
    tier: 'miniboss',
    magicFind,
    rng,
    idSeed,
    forcedRarity,
    forcedSlot: slot,
    sourceLabel: "Rowan's Mystery Relic Gamble",
  });
}

/** What a regular melee foe of this level hits for, before the World Tier multiplier. */
export function getRegularMobHit(level: number): number {
  return 8 + level * 3;
}

/** Scaled-up bosses always out-hit a regular foe of their level by at least this much in melee. */
export const BOSS_MELEE_EDGE = 1.15;

/**
 * Elite & boss damage is authored at the foe's native level, then grows at the same rate as regular foes.
 * At native level (all of Cozy) the authored number is used untouched.
 */
/** Bosses shake staggers off sooner on harder tiers, or a Knight could hold one still for the whole fight. */
export function getStaggerSec(mob: Pick<MobEntity, 'isElite'>, sec: number, tier: WorldTier): number {
  return mob.isElite ? sec * WORLD_TIERS[tier].bossStaggerMult : sec;
}

export function computeBossDamage(
  mob: Pick<MobEntity, 'level' | 'nativeLevel'>,
  authoredDamage: number,
  tier: WorldTier,
  opts?: { melee?: boolean },
): number {
  const native = mob.nativeLevel ?? mob.level;
  let damage = authoredDamage;
  if (mob.level > native) {
    damage = (authoredDamage * getRegularMobHit(mob.level)) / getRegularMobHit(native);
    if (opts?.melee) damage = Math.max(damage, getRegularMobHit(mob.level) * BOSS_MELEE_EDGE);
  }
  return Math.round(damage * WORLD_TIERS[tier].dmgMult);
}

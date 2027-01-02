import type { MobEntity, SpellDefinition, SpellRank, SpellRankSpec, SpellRollResult, Vec2, WildRank } from './types';
import type { Rng } from './rng';

export const GLOBAL_COOLDOWN_SEC = 0.85;
export const BASE_CRIT_CHANCE = 0.16;
export const CRIT_MULTIPLIER = 1.65;
export const TAB_TARGET_MAX_RANGE = 440;

export function distance(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function getSpellRankSpec(spell: SpellDefinition, rank: SpellRank): SpellRankSpec {
  return spell.ranks[rank];
}

export function getUnlockedSpellRank(level: number): SpellRank {
  if (level >= 24) return 5;
  if (level >= 12) return 4;
  if (level >= 6) return 3;
  if (level >= 3) return 2;
  return 1;
}

export function applyHasteToCooldown(baseSec: number, haste: number): number {
  const clamped = Math.max(0, Math.min(0.5, haste));
  return Number(Math.max(0.35, baseSec / (1 + clamped)).toFixed(2));
}

/** How much of a hero's Power goes into every hit and heal. */
export const POWER_SHARE = 0.65;

export function rollSpellEffect(
  spell: SpellDefinition,
  rank: SpellRank,
  spellPower: number,
  rng: Rng,
  critChance: number = BASE_CRIT_CHANCE,
  bonusMultiplier: number = 1,
): SpellRollResult {
  const spec = getSpellRankSpec(spell, rank);
  const spread = spec.maxValue - spec.minValue;
  const baseRoll = (spec.minValue + rng() * spread + spellPower * POWER_SHARE) * bonusMultiplier;
  const isCrit = rng() < critChance;
  const finalAmount = Math.max(1, Math.round(isCrit ? baseRoll * CRIT_MULTIPLIER : baseRoll));
  return {
    amount: finalAmount,
    isCrit,
    isHeal: spell.targetMode === 'self',
  };
}

/** Slot 4 heals restore at least this share of max HP, so they keep up with gear and harder tiers. */
export const MIN_HEAL_PCT = 0.2;

export function computeHeal(rolledAmount: number, maxHp: number): number {
  return Math.max(rolledAmount, Math.round(maxHp * MIN_HEAL_PCT));
}

export function isWithinSpellRange(
  caster: Vec2,
  target: Vec2,
  spell: SpellDefinition,
): boolean {
  if (spell.targetMode === 'self' || spell.targetMode === 'aoe_self') return true;
  return distance(caster, target) <= spell.range;
}

/**
 * Classic MMO Tab-target cycling:
 * Picks living mobs within maxRange ordered nearest-first, advancing past currentTargetId.
 */
export function selectNextTabTarget(
  caster: Vec2,
  mobs: readonly MobEntity[],
  currentTargetId: string | null,
  maxRange: number = TAB_TARGET_MAX_RANGE,
): string | null {
  const inRange = mobs.filter((m) => m.alive && distance(caster, m) <= maxRange);
  const realHostiles = inRange.filter((m) => !m.isDummy);
  // Skip the Campfire Training Dummy whenever any real hostile mob is within range
  const pool = realHostiles.length > 0 ? realHostiles : inRange;
  const candidates = pool.sort((a, b) => {
    const diff = distance(caster, a) - distance(caster, b);
    return Math.abs(diff) > 0.001 ? diff : a.id.localeCompare(b.id);
  });

  if (candidates.length === 0) return null;
  if (!currentTargetId) return candidates[0].id;

  const currentIdx = candidates.findIndex((m) => m.id === currentTargetId);
  if (currentIdx === -1) return candidates[0].id;

  return candidates[(currentIdx + 1) % candidates.length].id;
}

/**
 * A boss is always worth more than a regular foe of its level, but not by much: one full clear of an act already
 * gives most of its levels.
 */
const ACT2_LAST_LEVEL = 20;
/** Extra for each level past the end of Act 2, so that the coast lifts a hero into its own levels. */
const ACT3_KILL_XP = 75;

/** Relative to a regular foe of the same level. */
const WILD_XP: Record<WildRank, number> = { named: 1.6, helper: 0.35, champion: 1.15 };

export function getKillXp(mob: Pick<MobEntity, 'tier' | 'isElite' | 'level' | 'wildRank'>): number {
  const regular = mob.level * 18 + 10 + Math.max(0, mob.level - ACT2_LAST_LEVEL) * ACT3_KILL_XP;
  if (mob.wildRank) return Math.round(regular * WILD_XP[mob.wildRank]);
  if (mob.tier === 'actboss') return Math.round(regular * 2.5);
  return mob.isElite ? Math.round(regular * 1.25) : regular;
}

/** Act 3 ends here. Past it, levels slow down sharply, so endless farming does not outgrow the game. */
const LAST_STORY_LEVEL = 30;
/** A clear of Act 3 is worth about as much as the last ones of Act 2, so its levels hardly ask for more. */
const ACT3_STEP = 0.03;
/** Both acts grew a southern half, six quests and second floors, and their levels ask for more to match. */
const ACT1_EXTRA_XP = 50;
const ACT2_EXTRA_XP = 120;

function getLongActXp(level: number): number {
  return (level <= 10 ? ACT1_EXTRA_XP : ACT2_EXTRA_XP) * level * level;
}

/** On Cozy, one full Act 1 clear with its quests reaches level 9 and three reach 12. About five Act 2 clears go from there to 20, and six or so of Act 3 on to 30. */
export function xpForLevel(level: number): number {
  const early = Math.min(ACT2_LAST_LEVEL, Math.max(1, level));
  const act3Levels = Math.min(LAST_STORY_LEVEL, Math.max(ACT2_LAST_LEVEL, level)) - ACT2_LAST_LEVEL;
  const needed = (34 + 34 * early * early + getLongActXp(early)) * (1 + act3Levels * ACT3_STEP);
  return Math.round(needed * Math.pow(1.5, Math.max(0, level - LAST_STORY_LEVEL)));
}

export function awardExperience(
  level: number,
  xp: number,
  gainedXp: number,
): { level: number; xp: number; xpToNext: number; leveledUp: boolean } {
  let nextLevel = level;
  let nextXp = xp + gainedXp;
  let leveledUp = false;

  while (nextXp >= xpForLevel(nextLevel)) {
    nextXp -= xpForLevel(nextLevel);
    nextLevel += 1;
    leveledUp = true;
  }

  return {
    level: nextLevel,
    xp: nextXp,
    xpToNext: xpForLevel(nextLevel),
    leveledUp,
  };
}

/** How far a point is from the nearest part of a line, for beams and dashes. */
export function pointToSegmentDistance(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 0.0001) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  return Math.hypot(px - (ax + t * abx), py - (ay + t * aby));
}

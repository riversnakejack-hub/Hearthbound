import type { Rng } from './rng';
import type { GearItem, GearSlot, ItemRarity, StatBlock, StatKey } from './types';

export const REFORGE_STAT_POOL: readonly StatKey[] = [
  'power',
  'vitality',
  'critChance',
  'haste',
  'moveSpeed',
  'magicFind',
];

const REFORGE_STAT_SET: ReadonlySet<string> = new Set<string>(REFORGE_STAT_POOL);

export const MAX_REFORGE_COST_TIER = 10;

const RARITY_MULTIPLIER: Record<ItemRarity, number> = {
  common: 1.0,
  uncommon: 1.28,
  rare: 1.62,
  epic: 2.05,
};

export interface ReforgeCost {
  dust: number;
  brass: number;
}

export interface ReforgeCandidate {
  statKey: StatKey;
  oldValue: number;
  newKey: StatKey;
  newValue: number;
}

function isIntegerStat(key: StatKey): boolean {
  return key === 'power' || key === 'vitality';
}

function rollStatValue(key: StatKey, itemLevel: number, rarity: ItemRarity, slot: GearSlot, rng: Rng): number {
  const ilvl = Number.isFinite(itemLevel) && itemLevel >= 1 ? itemLevel : 1;
  const mult = RARITY_MULTIPLIER[rarity] ?? 1.0;
  const variance = 0.88 + rng() * 0.24;
  const slotPowerBias = slot === 'weapon' && key === 'power' ? 1.35 : 1.0;

  switch (key) {
    case 'power':
      return Math.max(2, Math.round((3 + ilvl * 1.45) * mult * slotPowerBias * variance));
    case 'vitality':
      return Math.max(2, Math.round((2 + ilvl * 1.15) * mult * variance));
    case 'critChance':
      return Number(Math.max(0.005, Math.min(0.14, (0.02 + ilvl * 0.004) * mult * variance)).toFixed(3));
    case 'haste':
      return Number(Math.max(0.005, Math.min(0.14, (0.02 + ilvl * 0.004) * mult * variance)).toFixed(3));
    case 'moveSpeed':
      return Number(Math.max(0.005, Math.min(0.15, (0.025 + ilvl * 0.003) * mult * variance)).toFixed(3));
    case 'magicFind':
      return Number(Math.max(0.005, Math.min(0.2, (0.03 + ilvl * 0.006) * mult * variance)).toFixed(3));
  }
}

function nudgeDistinctValue(key: StatKey, value: number): number {
  if (isIntegerStat(key)) {
    return value > 2 ? value - 1 : value + 1;
  }
  const step = 0.005;
  const lower = Number((value - step).toFixed(3));
  if (lower >= 0.005 && lower !== value) return lower;
  return Number((value + step).toFixed(3));
}

/** Only Rare or Epic gear with at least one valid rolled stat can be reforged at Orin's bench. */
export function canReforgeItem(item: GearItem | null | undefined): boolean {
  if (!item) return false;
  if (item.rarity !== 'rare' && item.rarity !== 'epic') return false;
  if (!item.stats || typeof item.stats !== 'object') return false;
  for (const [k, v] of Object.entries(item.stats)) {
    if (REFORGE_STAT_SET.has(k) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
      return true;
    }
  }
  return false;
}

/**
 * Gentle escalating reforge cost:
 * Rare starts at 20 Dust + 2 Brass; Epic starts at 30 Dust + 3 Brass.
 * Each prior reforge adds +10 Dust / +1 Brass, capped at 10 prior reforges.
 */
export function getReforgeCost(item: GearItem, reforgeCount: number): ReforgeCost {
  const safeCount = Number.isFinite(reforgeCount) ? Math.floor(reforgeCount) : 0;
  const tier = Math.max(0, Math.min(MAX_REFORGE_COST_TIER, safeCount));
  const epicDust = item.rarity === 'epic' ? 10 : 0;
  const epicBrass = item.rarity === 'epic' ? 1 : 0;
  return {
    dust: 20 + epicDust + tier * 10,
    brass: 2 + epicBrass + tier,
  };
}

/**
 * Rolls a candidate replacement stat for `statKey` scaled to the item's level, rarity, and slot.
 * Never duplicates another stat already on the item, never returns an identical (key, value) pair,
 * and never produces NaN or non-positive values.
 */
export function rollReforgeCandidate(item: GearItem, statKey: StatKey, rng: Rng): ReforgeCandidate {
  const rawOld = item.stats[statKey];
  const oldValue = typeof rawOld === 'number' && Number.isFinite(rawOld) && rawOld >= 0 ? rawOld : 0;

  const occupiedOtherKeys = new Set<StatKey>();
  for (const [k, v] of Object.entries(item.stats) as Array<[StatKey, number | undefined]>) {
    if (k !== statKey && REFORGE_STAT_SET.has(k) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
      occupiedOtherKeys.add(k);
    }
  }

  const eligibleKeys = REFORGE_STAT_POOL.filter((k) => !occupiedOtherKeys.has(k));
  const pool = eligibleKeys.length > 0 ? eligibleKeys : [statKey];

  let newKey: StatKey = pool[0];
  let newValue = 0;

  for (let attempt = 0; attempt < 16; attempt++) {
    newKey = pool[Math.floor(rng() * pool.length) % pool.length];
    newValue = rollStatValue(newKey, item.itemLevel, item.rarity, item.slot, rng);
    if (Number.isFinite(newValue) && newValue > 0 && !(newKey === statKey && newValue === oldValue)) {
      return { statKey, oldValue, newKey, newValue };
    }
  }

  // Deterministic fallback when repeated rolls hit a clamped identical value
  const altKey = pool.find((k) => k !== statKey);
  if (altKey) {
    const altVal = rollStatValue(altKey, item.itemLevel, item.rarity, item.slot, rng);
    return {
      statKey,
      oldValue,
      newKey: altKey,
      newValue: Number.isFinite(altVal) && altVal > 0 ? altVal : isIntegerStat(altKey) ? 2 : 0.01,
    };
  }

  const safeBase = Number.isFinite(newValue) && newValue > 0 ? newValue : oldValue > 0 ? oldValue : isIntegerStat(statKey) ? 2 : 0.01;
  return {
    statKey,
    oldValue,
    newKey: statKey,
    newValue: safeBase === oldValue ? nudgeDistinctValue(statKey, safeBase) : safeBase,
  };
}

/**
 * Pure immutable application of a reforge decision:
 * - `keepNew === false`: leaves the item completely intact (zero bricking).
 * - `keepNew === true`: replaces `candidate.statKey` with `candidate.newKey: candidate.newValue`.
 */
export function applyReforgeChoice(item: GearItem, candidate: ReforgeCandidate, keepNew: boolean): GearItem {
  if (!keepNew) {
    return { ...item, stats: { ...item.stats } };
  }
  if (!REFORGE_STAT_SET.has(candidate.newKey) || !Number.isFinite(candidate.newValue) || candidate.newValue <= 0) {
    return { ...item, stats: { ...item.stats } };
  }

  const nextStats: StatBlock = { ...item.stats };
  delete nextStats[candidate.statKey];
  nextStats[candidate.newKey] = candidate.newValue;

  return {
    ...item,
    stats: nextStats,
  };
}

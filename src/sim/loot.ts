import { CLASSES } from '../data/classes';
import {
  ACT1_CHASE_EPICS,
  ACT2_CHASE_EPICS,
  ACT3_CHASE_EPICS,
  ALL_CHASE_EPICS,
  ITEM_PREFIXES,
  SLOT_BASE_NOUNS,
  SLOT_ICONS,
  type ChaseEpicTemplate,
} from '../data/items';
import { rollSpecial } from './relics';
import type { Rng } from './rng';
import type {
  ActId,
  ClassId,
  GearItem,
  GearSlot,
  ItemRarity,
  MobKind,
  MobTier,
  StatBlock,
  StatKey,
} from './types';

const ALL_SLOTS: readonly GearSlot[] = ['weapon', 'helm', 'chest', 'boots', 'trinket'];
const ALL_STATS: readonly StatKey[] = ['power', 'vitality', 'critChance', 'haste', 'moveSpeed', 'magicFind'];

export const RARITY_DROP_CHANCES: Record<MobTier, { dropChance: number; epic: number; rare: number; uncommon: number }> = {
  // Regular foes drop seldom but well, so a drop is worth reading. Epics: ~0.5% regular, ~6% mini-boss, ~18% act boss
  normal: { dropChance: 0.18, epic: 0.005, rare: 0.16, uncommon: 0.5 },
  miniboss: { dropChance: 1.0, epic: 0.06, rare: 0.34, uncommon: 0.45 },
  actboss: { dropChance: 1.0, epic: 0.18, rare: 0.52, uncommon: 0.3 },
};

const RARITY_STAT_COUNT: Record<ItemRarity, number> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  epic: 3,
};

const RARITY_MULTIPLIER: Record<ItemRarity, number> = {
  common: 1.0,
  uncommon: 1.28,
  rare: 1.62,
  epic: 2.05,
};

function pickOne<T>(list: readonly T[], rng: Rng): T {
  return list[Math.floor(rng() * list.length) % list.length];
}

/** Soft bad-luck protection: each boss kill without an Epic adds +4% Epic chance (max +24%), resetting on drop. */
export const BOSS_PITY_STEP = 0.04;
export const BOSS_PITY_MAX_BONUS = 0.24;

export function getBossPityBonus(pityCount: number): number {
  return Math.min(BOSS_PITY_MAX_BONUS, Math.max(0, Math.floor(pityCount)) * BOSS_PITY_STEP);
}

export function rollItemRarity(tier: MobTier, magicFind: number, rng: Rng, epicChanceMult = 1, pityBonus = 0): ItemRarity {
  const table = RARITY_DROP_CHANCES[tier];
  // Magic Find scales Epic and Rare chances gently (diminishing-friendly)
  const mfFactor = 1 + Math.max(0, magicFind) * 0.45;
  const epicChance = Math.min(0.55, table.epic * mfFactor * Math.max(1, epicChanceMult) + (tier !== 'normal' ? pityBonus : 0));
  const rareChance = Math.min(0.65, table.rare * (1 + Math.max(0, magicFind) * 0.5));
  const uncommonChance = table.uncommon;

  const roll = rng();
  if (roll < epicChance) return 'epic';
  if (roll < epicChance + rareChance) return 'rare';
  if (roll < epicChance + rareChance + uncommonChance) return 'uncommon';
  return 'common';
}

function rollStatValue(key: StatKey, itemLevel: number, rarity: ItemRarity, slot: GearSlot, rng: Rng): number {
  const mult = RARITY_MULTIPLIER[rarity];
  const variance = 0.88 + rng() * 0.24;
  const slotPowerBias = slot === 'weapon' && key === 'power' ? 1.35 : 1.0;

  switch (key) {
    case 'power':
      return Math.max(2, Math.round((3 + itemLevel * 1.45) * mult * slotPowerBias * variance));
    case 'vitality':
      return Math.max(2, Math.round((2 + itemLevel * 1.15) * mult * variance));
    case 'critChance':
      return Number(Math.min(0.14, (0.02 + itemLevel * 0.004) * mult * variance).toFixed(3));
    case 'haste':
      return Number(Math.min(0.14, (0.02 + itemLevel * 0.004) * mult * variance).toFixed(3));
    case 'moveSpeed':
      return Number(Math.min(0.15, (0.025 + itemLevel * 0.003) * mult * variance).toFixed(3));
    case 'magicFind':
      return Number(Math.min(0.2, (0.03 + itemLevel * 0.006) * mult * variance).toFixed(3));
  }
}

function buildChaseEpic(chase: ChaseEpicTemplate, itemLevel: number, idSeed: string, sourceLabel?: string): GearItem {
  const levelScale = Math.max(1, itemLevel / chase.minLevel);
  const scaledStats: StatBlock = {};
  for (const [k, v] of Object.entries(chase.stats) as Array<[StatKey, number]>) {
    scaledStats[k] = k === 'power' || k === 'vitality' ? Math.round(v * (0.85 + levelScale * 0.15)) : v;
  }
  return {
    id: `item-${idSeed}`,
    name: chase.name,
    slot: chase.slot,
    rarity: 'epic',
    itemLevel: Math.max(itemLevel, chase.minLevel),
    icon: SLOT_ICONS[chase.slot],
    stats: scaledStats,
    passiveId: chase.passiveId,
    passiveText: chase.passiveText,
    sourceLabel: sourceLabel ?? chase.sourceLabel,
  };
}

export function generateSmartLootItem(params: {
  itemLevel: number;
  classId: ClassId;
  tier: MobTier;
  magicFind: number;
  rng: Rng;
  idSeed: string;
  forcedRarity?: ItemRarity;
  /** Rolls gear for exactly this slot, so its name, icon, stats and passive all belong together. */
  forcedSlot?: GearSlot;
  bossKind?: MobKind;
  actNumber?: ActId;
  sourceLabel?: string;
  epicChanceMult?: number;
  /** Soft boss bad-luck protection bonus Epic probability. */
  pityBonus?: number;
  /** Everything the hero has, so set pieces still missing turn up first. */
  owned?: readonly GearItem[];
  /** Keeps a rare plain: no set piece, no named rare. */
  plain?: boolean;
}): GearItem {
  const {
    itemLevel,
    classId,
    tier,
    magicFind,
    rng,
    idSeed,
    forcedRarity,
    forcedSlot,
    bossKind,
    actNumber = 1,
    sourceLabel,
    epicChanceMult = 1,
    pityBonus = 0,
    owned = [],
    plain = false,
  } = params;
  const rarity = forcedRarity ?? rollItemRarity(tier, magicFind, rng, epicChanceMult, pityBonus);

  // If Epic rolled on a Mini-Boss/Act Boss (or lucky 50% chance on world epic), roll a Named Chase Epic!
  if (rarity === 'epic' && (tier !== 'normal' || rng() < 0.5)) {
    const bossKeyMap: Partial<Record<MobKind, string>> = {
      grumble_bear: 'grumblepaw_helm',
      honey_badger: 'badger_burrow_boots',
      hollow_stalker: 'eclipse_lantern_band',
      elder_bramble_slime: 'bramblecrown_signet',
      mouse_baron: 'crumb_baker_crown',
      clockwork_mosskeeper: 'clockwork_gear_helm',
      mire_lantern_frog: 'mirehopper_treads',
      archivist_veyra: 'veyra_mirror_lantern',
      gilded_dredge_crab: 'dredge_king_carapace',
      prize_pumpkin: 'marrowby_vine_greaves',
      admiral_pelican: 'admiral_brass_tricorne',
      captain_clackclaw: 'clackclaw_reefbreaker',
      lighthouse_wisp: 'lighthouse_prism_mantle',
      tideglass_kraken: 'kraken_ink_greaves',
      old_barnacle_king: 'barnacle_king_crown',
    };
    const specificKey = bossKind ? bossKeyMap[bossKind] : undefined;
    const specificPool = specificKey ? ALL_CHASE_EPICS.filter((e) => e.key === specificKey && !e.soon) : [];
    const coastEpics = ACT3_CHASE_EPICS.filter((e) => !e.soon);
    const baseActPool = actNumber === 3 ? coastEpics : actNumber === 2 ? ACT2_CHASE_EPICS : ACT1_CHASE_EPICS;
    const actBossPool =
      actNumber === 3
        ? coastEpics.filter((e) => e.key === 'barnacle_king_crown' || e.key === 'clackclaw_reefbreaker' || e.key === 'tideglass_charm')
        : actNumber === 2
          ? ACT2_CHASE_EPICS.filter((e) => e.key === 'bellkeeper_clapper' || e.key === 'sunken_stoneguard' || e.key === 'tideglass_band')
          : ACT1_CHASE_EPICS.filter((e) => e.key.startsWith('marcus_'));
    const tierPool =
      specificPool.length > 0
        ? specificPool
        : tier === 'actboss' && actBossPool.length > 0
          ? actBossPool
          : baseActPool;
    const chasePool = forcedSlot ? tierPool.filter((e) => e.slot === forcedSlot) : tierPool;
    if (chasePool.length > 0) return buildChaseEpic(pickOne(chasePool, rng), itemLevel, idSeed, sourceLabel);
  }

  const special = rarity === 'rare' && !plain ? rollSpecial({ tier, act: actNumber, classId, itemLevel, forcedSlot, owned, rng }) : null;
  const slot = special?.slot ?? forcedSlot ?? pickOne(ALL_SLOTS, rng);
  const cls = CLASSES[classId];
  const statCount = RARITY_STAT_COUNT[rarity];
  const chosenStats: StatKey[] = [];

  for (let i = 0; i < statCount; i++) {
    // Smart Loot 2.0: 80% chance to pull from active class preferred pools, 20% wildcard
    const useSmart = rng() < 0.8;
    const pool = useSmart
      ? i === 0
        ? cls.smartPrimaryStats
        : [...cls.smartPrimaryStats, ...cls.smartSecondaryStats]
      : ALL_STATS;

    const available = pool.filter((k) => !chosenStats.includes(k));
    const finalPool = available.length > 0 ? available : ALL_STATS.filter((k) => !chosenStats.includes(k));
    if (finalPool.length === 0) break;
    chosenStats.push(pickOne(finalPool, rng));
  }

  const stats: StatBlock = {};
  for (const key of chosenStats) {
    stats[key] = rollStatValue(key, itemLevel, rarity, slot, rng);
  }

  const prefix = pickOne(ITEM_PREFIXES[rarity], rng);
  const noun = pickOne(SLOT_BASE_NOUNS[slot], rng);

  return {
    id: `item-${idSeed}`,
    name: `${prefix} ${noun}`,
    slot,
    rarity,
    itemLevel,
    icon: SLOT_ICONS[slot],
    stats,
    sourceLabel:
      sourceLabel ??
      (actNumber === 3
        ? 'Act 3 · Amber Tidecoast'
        : actNumber === 2
          ? 'Act 2 · Sunken Lantern Ruins'
          : 'Act 1 · Misty Pinewood'),
    ...special,
  };
}

export function shouldMobDropLoot(tier: MobTier, magicFind: number, rng: Rng): boolean {
  const base = RARITY_DROP_CHANCES[tier].dropChance;
  if (base >= 1) return true;
  const boosted = Math.min(0.5, base * (1 + Math.max(0, magicFind) * 0.35));
  return rng() < boosted;
}

export function getSalvageDustValue(item: GearItem): number {
  const baseByRarity: Record<ItemRarity, number> = {
    common: 3,
    uncommon: 8,
    rare: 20,
    epic: 60,
  };
  return baseByRarity[item.rarity] + Math.floor(item.itemLevel * 0.6);
}

export const ENCHANT_DUST_COST = 15;

/** Campfire Hearth Enchant: imbues an equipped item with +Power/+Crit/+Vitality warmth. */
export function applyCampfireEnchant(item: GearItem, rng: Rng): GearItem {
  const options: Array<{ key: StatKey; bonus: number; label: string }> = [
    { key: 'power', bonus: 4, label: 'Hearth Enchant: +4 Power' },
    { key: 'vitality', bonus: 5, label: 'Hearth Enchant: +5 Vitality' },
    { key: 'critChance', bonus: 0.04, label: 'Hearth Enchant: +4% Crit' },
    { key: 'haste', bonus: 0.04, label: 'Hearth Enchant: +4% Haste' },
  ];
  const pick = pickOne(options, rng);
  const nextStats: StatBlock = { ...item.stats };
  nextStats[pick.key] = Number(((nextStats[pick.key] ?? 0) + pick.bonus).toFixed(3));

  return {
    ...item,
    stats: nextStats,
    enchanted: true,
    enchantLabel: pick.label,
  };
}

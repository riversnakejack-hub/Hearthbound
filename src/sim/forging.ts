import type { Rng } from './rng';
import type { GearItem, GearSlot, RuneId, StatBlock, StatKey } from './types';

export const MAX_FORGE_RANK = 5;
export const FORGE_STAT_MULT_PER_RANK = 0.08;
export const MASTERWORK_CRIT_CHANCE = 0.15;

export interface HearthRuneDefinition {
  id: RuneId;
  name: string;
  icon: string;
  color: string;
  summary: string;
  stats: StatBlock;
}

export const HEARTH_RUNES: readonly HearthRuneDefinition[] = [
  {
    id: 'bellstrike',
    name: 'Bellstrike Rune',
    icon: '🔔',
    color: '#ffe27a',
    summary: '+6 Power · Critical hits echo a golden bell chime for 22% AoE damage.',
    stats: { power: 6 },
  },
  {
    id: 'tideglass',
    name: 'Tideglass Rune',
    icon: '🌊',
    color: '#6ff5dd',
    summary: '+5% Haste & +6% Move Speed · Stride unhindered through Shallow Water!',
    stats: { haste: 0.05, moveSpeed: 0.06 },
  },
  {
    id: 'mossguard',
    name: 'Mossguard Rune',
    icon: '🛡️',
    color: '#6ef096',
    summary: '+10 Vitality · Drinking your Q Hearth Flask grants 3.5s of Ironbark Ward (-30% dmg).',
    stats: { vitality: 10 },
  },
  {
    id: 'amberfang',
    name: 'Amberfang Rune',
    icon: '🟠',
    color: '#ffae52',
    summary: '+4% Crit · Deal +18% bonus damage to Dazed, Overheated, or Lantern-Marked foes.',
    stats: { critChance: 0.04 },
  },
  {
    id: 'lantern_eye',
    name: 'Lantern-Eye Rune',
    icon: '🏮',
    color: '#c97dff',
    summary: '+15% Magic Find & +4 Power for richer Act 2 Chase Epic and Brass Shard hunts.',
    stats: { magicFind: 0.15, power: 4 },
  },
  {
    id: 'cinderheart',
    name: 'Cinderheart Rune',
    icon: '🔥',
    color: '#ff7847',
    summary: '+8 Power · Casting your Slot 5 ultimate ignites a 3s ember ring beneath your hero.',
    stats: { power: 8 },
  },
];

export const HEARTH_RUNE_MAP: Record<RuneId, HearthRuneDefinition> = Object.fromEntries(
  HEARTH_RUNES.map((r) => [r.id, r]),
) as Record<RuneId, HearthRuneDefinition>;

export const SOCKETABLE_SLOTS: readonly GearSlot[] = ['weapon', 'chest', 'trinket'];

export function isSocketableSlot(slot: GearSlot): boolean {
  return SOCKETABLE_SLOTS.includes(slot);
}

export function getForgeCost(currentRank: number): { dust: number; brass: number } {
  const rank = Math.max(0, Math.min(MAX_FORGE_RANK, currentRank));
  return {
    dust: 20 + rank * 15,
    brass: 2 + rank * 2,
  };
}

export function canForgeItem(item: GearItem | null, dust: number, brass: number): boolean {
  if (!item) return false;
  const rank = item.forgeRank ?? 0;
  if (rank >= MAX_FORGE_RANK) return false;
  const cost = getForgeCost(rank);
  return dust >= cost.dust && brass >= cost.brass;
}

/**
 * Cozy 100% guaranteed Hearth-Forging (+0 -> +5) with a 15% Masterwork Crit chance
 * that awards a permanent bonus stat on top!
 */
export function applyHearthForge(
  item: GearItem,
  rng: Rng,
): { item: GearItem; masterworkTriggered: boolean; masterworkText?: string } {
  const nextRank = Math.min(MAX_FORGE_RANK, (item.forgeRank ?? 0) + 1);
  const rolledCrit = rng() < MASTERWORK_CRIT_CHANCE;

  let masterworkBonus = item.masterworkBonus ? { ...item.masterworkBonus } : undefined;
  let masterworkLabel = item.masterworkLabel;
  let masterworkText: string | undefined;

  if (rolledCrit) {
    const roll = rng();
    if (roll < 0.34) {
      masterworkBonus = { ...(masterworkBonus ?? {}), power: (masterworkBonus?.power ?? 0) + 3 };
      masterworkText = '+3 Power';
    } else if (roll < 0.67) {
      masterworkBonus = {
        ...(masterworkBonus ?? {}),
        critChance: Number(((masterworkBonus?.critChance ?? 0) + 0.02).toFixed(3)),
      };
      masterworkText = '+2% Crit';
    } else {
      masterworkBonus = {
        ...(masterworkBonus ?? {}),
        haste: Number(((masterworkBonus?.haste ?? 0) + 0.02).toFixed(3)),
      };
      masterworkText = '+2% Haste';
    }
    masterworkLabel = masterworkLabel ? `${masterworkLabel}, ${masterworkText}` : `Masterwork: ${masterworkText}`;
  }

  return {
    item: {
      ...item,
      forgeRank: nextRank,
      masterworkBonus,
      masterworkLabel,
    },
    masterworkTriggered: rolledCrit,
    masterworkText,
  };
}

export function socketRuneOnItem(item: GearItem, runeId: RuneId): GearItem {
  if (!isSocketableSlot(item.slot)) return item;
  return { ...item, runeId };
}

/** Returns total effective stats of an item including Hearth-Forging (+8%/rank), Masterwork Crits, and Socketed Rune. */
export function getEffectiveItemStats(item: GearItem): StatBlock {
  const rank = item.forgeRank ?? 0;
  const mult = 1 + rank * FORGE_STAT_MULT_PER_RANK;
  const out: StatBlock = {};

  for (const [k, v] of Object.entries(item.stats) as Array<[StatKey, number]>) {
    if (!v) continue;
    if (k === 'power' || k === 'vitality') {
      out[k] = Math.round(v * mult);
    } else {
      out[k] = Number((v * mult).toFixed(3));
    }
  }

  const addBonus = (block?: StatBlock) => {
    if (!block) return;
    for (const [k, v] of Object.entries(block) as Array<[StatKey, number]>) {
      if (!v) continue;
      if (k === 'power' || k === 'vitality') {
        out[k] = Math.round((out[k] ?? 0) + v);
      } else {
        out[k] = Number(((out[k] ?? 0) + v).toFixed(3));
      }
    }
  };

  addBonus(item.masterworkBonus);
  if (item.runeId && HEARTH_RUNE_MAP[item.runeId]) {
    addBonus(HEARTH_RUNE_MAP[item.runeId].stats);
  }

  return out;
}

export function rollRandomRune(rng: Rng): RuneId {
  return HEARTH_RUNES[Math.floor(rng() * HEARTH_RUNES.length) % HEARTH_RUNES.length].id;
}

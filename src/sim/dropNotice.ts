import { isCollectible } from './relics';
import type { GearItem, ItemRarity } from './types';

const RARITY_WEIGHT: Record<ItemRarity, number> = { common: 0, uncommon: 1, rare: 2, epic: 4 };

/** How much a drop deserves to be looked at. Set pieces and named rares stand between a rare and an epic. */
export const getDropWeight = (item: GearItem): number => Math.max(RARITY_WEIGHT[item.rarity], isCollectible(item) ? 3 : 0);

/** By weight. What is special lies there for a moment, so a hero standing right on it sees it too. */
const LIES_SEC = [0.45, 0.45, 0.7, 1.1, 1.6] as const;
export const getLiesSec = (item: GearItem): number => LIES_SEC[getDropWeight(item)];

/** How long the card of something better is left alone by what is picked up after it. */
export const CARD_HOLDS_MS = 3000;

interface DropCard {
  item: GearItem;
  timestamp: number;
}

/** The card shown after picking something up. */
export function nextDropCard(shown: DropCard | null, item: GearItem, nowMs: number): DropCard {
  if (shown && nowMs - shown.timestamp < CARD_HOLDS_MS && getDropWeight(item) < getDropWeight(shown.item)) return shown;
  return { item, timestamp: nowMs };
}

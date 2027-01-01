import { getSalvageDustValue } from './loot';
import { isCollectible } from './relics';
import { computeItemDpsScore, evaluateItemUpgrade } from './stats';
import type { ClassId, EquipmentMap, GearItem, GearSlot, ItemRarity } from './types';

export const BAG_MAX_SLOTS = 30;
export const STASH_MAX_SLOTS = 48;

const SLOT_ORDER: Record<GearSlot, number> = {
  weapon: 0,
  helm: 1,
  chest: 2,
  boots: 3,
  trinket: 4,
};

const RARITY_ORDER: Record<ItemRarity, number> = {
  epic: 3,
  rare: 2,
  uncommon: 1,
  common: 0,
};

export function toggleItemLock(lockedIds: readonly string[], itemId: string): string[] {
  if (lockedIds.includes(itemId)) {
    return lockedIds.filter((id) => id !== itemId);
  }
  return [...lockedIds, itemId];
}

export function moveBagToStash(
  bag: readonly GearItem[],
  stash: readonly GearItem[],
  itemId: string,
  stashMax: number = STASH_MAX_SLOTS,
): { bag: GearItem[]; stash: GearItem[]; moved: GearItem | null; full: boolean } {
  const idx = bag.findIndex((i) => i.id === itemId);
  if (idx === -1) return { bag: [...bag], stash: [...stash], moved: null, full: false };
  if (stash.length >= stashMax) return { bag: [...bag], stash: [...stash], moved: null, full: true };

  const item = bag[idx];
  const nextBag = bag.filter((i) => i.id !== itemId);
  const nextStash = [item, ...stash];
  return { bag: nextBag, stash: nextStash, moved: item, full: false };
}

export function moveStashToBag(
  bag: readonly GearItem[],
  stash: readonly GearItem[],
  itemId: string,
  bagMax: number = BAG_MAX_SLOTS,
): { bag: GearItem[]; stash: GearItem[]; moved: GearItem | null; full: boolean } {
  const idx = stash.findIndex((i) => i.id === itemId);
  if (idx === -1) return { bag: [...bag], stash: [...stash], moved: null, full: false };
  if (bag.length >= bagMax) return { bag: [...bag], stash: [...stash], moved: null, full: true };

  const item = stash[idx];
  const nextStash = stash.filter((i) => i.id !== itemId);
  const nextBag = [item, ...bag];
  return { bag: nextBag, stash: nextStash, moved: item, full: false };
}

export function salvageNonUpgrades(
  bag: readonly GearItem[],
  equipped: EquipmentMap,
  classId: ClassId,
  lockedIds: readonly string[],
): { kept: GearItem[]; salvagedCount: number; gainedDust: number } {
  const lockSet = new Set(lockedIds);
  const kept: GearItem[] = [];
  let salvagedCount = 0;
  let gainedDust = 0;

  for (const item of bag) {
    if (lockSet.has(item.id) || isCollectible(item)) {
      kept.push(item);
      continue;
    }
    const evalUp = evaluateItemUpgrade(item, equipped[item.slot], classId, equipped);
    if (evalUp.verdict === 'upgrade') {
      kept.push(item);
    } else {
      salvagedCount += 1;
      gainedDust += getSalvageDustValue(item);
    }
  }

  return { kept, salvagedCount, gainedDust };
}

export function sortGearItems(items: readonly GearItem[], classId: ClassId): GearItem[] {
  return [...items].sort((a, b) => {
    const slotDiff = SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot];
    if (slotDiff !== 0) return slotDiff;
    const rarDiff = RARITY_ORDER[b.rarity] - RARITY_ORDER[a.rarity];
    if (rarDiff !== 0) return rarDiff;
    return computeItemDpsScore(b, classId) - computeItemDpsScore(a, classId);
  });
}

export interface DamageEvent {
  timestampMs: number;
  amount: number;
}

export function computeDpsMeterSnapshot(
  events: readonly DamageEvent[],
  nowMs: number,
  idleResetMs = 6000,
): { dps: number; totalDamage: number; peakHit: number; elapsedSec: number } | null {
  if (events.length === 0) return null;
  const last = events[events.length - 1];
  if (nowMs - last.timestampMs > idleResetMs) return null;

  const first = events[0];
  let totalDamage = 0;
  let peakHit = 0;
  for (const ev of events) {
    totalDamage += ev.amount;
    if (ev.amount > peakHit) peakHit = ev.amount;
  }

  const elapsedSec = Math.max(1.0, (last.timestampMs - first.timestampMs) / 1000);
  const dps = Math.round(totalDamage / elapsedSec);
  return {
    dps,
    totalDamage: Math.round(totalDamage),
    peakHit: Math.round(peakHit),
    elapsedSec: Number(elapsedSec.toFixed(1)),
  };
}

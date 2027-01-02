import { ASK_MAP, BUYERS, KILL_SPEEDS_SEC, STALL_SLOTS, WISH_MULT, WISHERS, type AskId } from '../data/stall';
import { getSalvageDustValue } from './loot';
import { isCollectible } from './relics';
import { createRng } from './rng';
import type { GearItem, GearSlot, ItemRarity } from './types';

export interface StallGood {
  item: GearItem;
  ask: AskId;
  /** Sold from then on. */
  soldAtMs: number;
}
export interface StallState {
  goods: StallGood[];
  /** Pieces sold so far. Also picks who buys next. */
  sold: number;
  /** Which wish is being asked. Goes up when it is granted, or when a new run brings somebody else. */
  wish: number;
}
export interface StallWish {
  who: string;
  asks: string;
  slot: GearSlot;
  rarity: Extract<ItemRarity, 'uncommon' | 'rare'>;
}

const SLOTS: readonly GearSlot[] = ['weapon', 'helm', 'chest', 'boots', 'trinket'];
const RANK: Record<ItemRarity, number> = { common: 0, uncommon: 1, rare: 2, epic: 3 };

export const createStallState = (): StallState => ({ goods: [], sold: 0, wish: 0 });
/** Epics and pieces that belong to something teach or hold a power, so they are never for sale. */
export const canSell = (item: GearItem): boolean => item.rarity !== 'epic' && !isCollectible(item);
export const getPrice = (item: GearItem, ask: AskId): number => Math.round(getSalvageDustValue(item) * ASK_MAP[ask].mult);
export const isSold = (good: StallGood, nowMs: number): boolean => nowMs >= good.soldAtMs;

export function putOnStall(stall: StallState, item: GearItem, ask: AskId, nowMs: number): StallState | null {
  if (stall.goods.length >= STALL_SLOTS || !canSell(item)) return null;
  return { ...stall, goods: [...stall.goods, { item, ask, soldAtMs: nowMs + ASK_MAP[ask].minutes * 60_000 }] };
}

/** Changed your mind. Too late once somebody has paid. */
export function takeBack(stall: StallState, itemId: string, nowMs: number): { stall: StallState; item: GearItem } | null {
  const good = stall.goods.find((g) => g.item.id === itemId);
  if (!good || isSold(good, nowMs)) return null;
  return { stall: { ...stall, goods: stall.goods.filter((g) => g !== good) }, item: good.item };
}

/** Empties the till. */
export function collectSales(stall: StallState, nowMs: number): { stall: StallState; dust: number; stories: string[] } | null {
  const sold = stall.goods.filter((g) => isSold(g, nowMs));
  if (sold.length === 0) return null;
  const stories = sold.map((g, i) => {
    const buyer = BUYERS[(stall.sold + i) % BUYERS.length];
    return `${buyer.name} bought the ${g.item.name}. ${buyer.said}`;
  });
  return { stall: { ...stall, goods: stall.goods.filter((g) => !sold.includes(g)), sold: stall.sold + sold.length }, dust: sold.reduce((sum, g) => sum + getPrice(g.item, g.ask), 0), stories };
}

export function countStallKill(stall: StallState, nowMs: number): StallState {
  if (!stall.goods.some((g) => !isSold(g, nowMs))) return stall;
  return { ...stall, goods: stall.goods.map((g) => (isSold(g, nowMs) ? g : { ...g, soldAtMs: g.soldAtMs - KILL_SPEEDS_SEC * 1000 })) };
}

export function getWish(stall: StallState): StallWish {
  const rng = createRng((stall.wish * 7919 + 31) >>> 0);
  const wisher = WISHERS[stall.wish % WISHERS.length];
  return { who: wisher.name, asks: wisher.asks, slot: SLOTS[Math.floor(rng() * SLOTS.length)], rarity: rng() < 0.55 ? 'rare' : 'uncommon' };
}
export const fitsWish = (wish: StallWish, item: GearItem): boolean => item.slot === wish.slot && RANK[item.rarity] >= RANK[wish.rarity] && canSell(item);
export const getWishPrice = (item: GearItem): number => Math.round(getSalvageDustValue(item) * WISH_MULT);

export function cleanStall(raw: unknown, cleanItem: (raw: unknown) => GearItem | null): StallState {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  const goods = (Array.isArray(src.goods) ? src.goods : []).flatMap((g): StallGood[] => {
    const good = (g && typeof g === 'object' ? g : {}) as Record<string, unknown>;
    const item = cleanItem(good.item);
    if (!item) return [];
    const ask: AskId = typeof good.ask === 'string' && Object.hasOwn(ASK_MAP, good.ask) ? (good.ask as AskId) : 'quick';
    // A piece whose time was lost counts as sold, never as gone
    return [{ item, ask, soldAtMs: count(good.soldAtMs) }];
  });
  return { goods: goods.slice(0, STALL_SLOTS), sold: count(src.sold), wish: count(src.wish) };
}

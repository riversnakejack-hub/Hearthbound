import {
  CROSS_CHANCE,
  CROSSES,
  GARDEN_TOOLS,
  NEXT_ORDER_SEC,
  NIGHT_SEED,
  ORDER_GIFTS,
  ORDER_LINES,
  ORDER_SLOTS,
  SEED_DROP_CHANCE,
  WILD_SEEDS,
  type GardenToolId,
} from '../data/garden';
import { GARDEN_SEEDS, SEED_MAP } from '../data/housing';
import { VISITOR_MAP, VISITORS } from '../data/visitors';
import type { Rng } from './rng';
import type { ActId, FurnitureId, GardenOrder, GardenPlotState, HousingState, MobEntity, SeedId, VisitorId } from './types';

const pick = <T,>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length) % list.length];

/** "45s", "12m", "1h 20m": nobody wants to read 14400 seconds. */
export function formatGrowTime(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  if (s < 100) return `${s}s`;
  const m = Math.ceil(s / 60);
  if (m < 60) return `${m}m`;
  return m % 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m / 60}h`;
}

/** Cannot be bought: it is found, crossed or paid with. */
export const isWildSeed = (id: SeedId): boolean => SEED_MAP[id].dustCost === 0;

/** What E plants: the hero's last choice, or else whatever is in the pouch. Rare seeds are never picked for them. */
export function getNextSeed(housing: Pick<HousingState, 'seeds' | 'pickedSeed'>): SeedId | null {
  const has = (id: SeedId) => (housing.seeds[id] ?? 0) > 0;
  if (housing.pickedSeed && has(housing.pickedSeed)) return housing.pickedSeed;
  return GARDEN_SEEDS.find((s) => s.dustCost > 0 && has(s.id))?.id ?? null;
}

// ===== Crossing =====

/** Beds that touch: beside, above and below. */
export function getNeighbours(index: number): number[] {
  return [index ^ 1, index - 2, index + 2].filter((i) => i >= 0 && i < 6);
}

/** What the plant in this bed could make together with one growing next to it. */
export function getCrossFor(plots: readonly GardenPlotState[], index: number): SeedId | null {
  const own = plots[index]?.seedId;
  if (!own) return null;
  const near = getNeighbours(index).map((i) => plots[i]?.seedId);
  return CROSSES.find(({ from: [a, b] }) => (a === own && near.includes(b)) || (b === own && near.includes(a)))?.gives ?? null;
}

export function getCrossChance(tries: number): number {
  return Math.min(1, CROSS_CHANCE.base + CROSS_CHANCE.perTry * tries);
}

// ===== Seeds from the road =====

export function rollWildSeed(mob: Pick<MobEntity, 'tier' | 'isElite' | 'isSummon' | 'isDummy'>, act: ActId, isNight: boolean, rng: Rng): SeedId | null {
  if (mob.isSummon || mob.isDummy) return null;
  const chance = mob.tier === 'actboss' ? SEED_DROP_CHANCE.actboss : mob.tier === 'miniboss' ? SEED_DROP_CHANCE.miniboss : mob.isElite ? SEED_DROP_CHANCE.elite : SEED_DROP_CHANCE.normal;
  if (rng() >= chance) return null;
  return isNight && rng() < 0.5 ? NIGHT_SEED : pick(WILD_SEEDS[act], rng);
}

export function addSeeds(housing: HousingState, id: SeedId, count: number): HousingState {
  return { ...housing, seeds: { ...housing.seeds, [id]: Math.min(999, (housing.seeds[id] ?? 0) + count) } };
}

// ===== Sprinkler and scarecrow =====

export const hasTool = (housing: Pick<HousingState, 'tools'>, id: GardenToolId): boolean => housing.tools?.includes(id) === true;

export function buyGardenTool(housing: HousingState, id: GardenToolId, dust: number): { ok: boolean; housing: HousingState; dustSpent: number; message: string } {
  const tool = GARDEN_TOOLS.find((t) => t.id === id);
  if (!tool || hasTool(housing, id)) return { ok: false, housing, dustSpent: 0, message: 'That is already standing in the garden.' };
  if (dust < tool.cost) return { ok: false, housing, dustSpent: 0, message: `Need ${tool.cost} Hearth Dust for ${tool.name}.` };
  return { ok: true, housing: { ...housing, tools: [...(housing.tools ?? []), id] }, dustSpent: tool.cost, message: `${tool.icon} ${tool.name} moves into the garden. ${tool.text}.` };
}

// ===== The orders board =====

interface OrderHero {
  act1Completed: boolean;
  act2Completed?: boolean;
}

function makeOrder(housing: HousingState, hero: OrderHero, taken: readonly GardenOrder[], id: number, rng: Rng): GardenOrder {
  const folk = VISITORS.filter((v) => !v.act2 || hero.act1Completed);
  const free = folk.filter((v) => !taken.some((o) => o.who === v.id));
  const who = pick(free.length ? free : folk, rng).id;
  // Something for sale, or a slow crop the hero has already grown, so it can always be done
  const known = GARDEN_SEEDS.filter((s) => !taken.some((o) => o.seedId === s.id) && (s.dustCost > 0 || (housing.grown?.[s.id] ?? 0) > 0));
  const wanted = pick(known, rng);
  const slow = isWildSeed(wanted.id);
  const count = slow ? 2 : wanted.yieldCount === 1 ? 2 : 4;
  const wild = [...WILD_SEEDS[1], ...(hero.act1Completed ? WILD_SEEDS[2] : []), ...(hero.act2Completed ? WILD_SEEDS[3] : [])];
  // Slow crops are paid with others of their kind less often, or they would pay for themselves
  const seed = rng() < (slow ? 0.35 : 0.6) ? pick(wild, rng) : undefined;
  const dust = Math.round((slow ? 60 : 18 + wanted.dustCost * 1.2) * (seed ? 0.6 : 1));
  return { id, who, seedId: wanted.id, count, dust, ...(seed ? { seed } : {}), line: Math.floor(rng() * ORDER_LINES[who].length) };
}

/** Puts up whatever arrived since the last look. The first time, the board is full at once. */
export function refreshOrders(housing: HousingState, hero: OrderHero, nowMs: number, rng: Rng): HousingState {
  const old = housing.orders ?? [];
  if (old.length >= ORDER_SLOTS) return housing;
  const wait = NEXT_ORDER_SEC * 1000;
  // A clock that was set back must not leave the board empty for a year
  let next = housing.orders ? Math.min(housing.nextOrderAtMs ?? 0, nowMs + wait) : 0;
  const orders = [...old];
  let seq = housing.orderSeq ?? 0;
  while (orders.length < ORDER_SLOTS && next <= nowMs) {
    orders.push(makeOrder(housing, hero, orders, ++seq, rng));
    if (next > 0) next += wait;
  }
  if (orders.length === old.length) return housing;
  return { ...housing, orders, orderSeq: seq, nextOrderAtMs: orders.length < ORDER_SLOTS ? next : 0 };
}

export const canFillOrder = (housing: Pick<HousingState, 'harvests'>, order: GardenOrder): boolean => (housing.harvests[order.seedId] ?? 0) >= order.count;

export function countFillableOrders(housing: Pick<HousingState, 'harvests' | 'orders'>): number {
  return (housing.orders ?? []).filter((o) => canFillOrder(housing, o)).length;
}

const takeDown = (housing: HousingState, orderId: number, nowMs: number): Pick<HousingState, 'orders' | 'nextOrderAtMs'> => {
  const orders = housing.orders ?? [];
  return {
    orders: orders.filter((o) => o.id !== orderId),
    // Only a full board was not waiting for anything yet
    nextOrderAtMs: orders.length >= ORDER_SLOTS ? nowMs + NEXT_ORDER_SEC * 1000 : housing.nextOrderAtMs,
  };
};

export function fillOrder(
  housing: HousingState,
  orderId: number,
  nowMs: number,
): { ok: boolean; housing: HousingState; dust: number; gift: FurnitureId | null; message: string } {
  const order = housing.orders?.find((o) => o.id === orderId);
  if (!order) return { ok: false, housing, dust: 0, gift: null, message: 'That order is gone.' };
  const crop = SEED_MAP[order.seedId];
  const left = (housing.harvests[order.seedId] ?? 0) - order.count;
  if (left < 0) return { ok: false, housing, dust: 0, gift: null, message: `${VISITOR_MAP[order.who].name} needs ${-left} more ${crop.icon} ${crop.cropName}.` };
  const harvests = { ...housing.harvests, [order.seedId]: left };
  const golden = { ...housing.golden };
  // The ordinary ones go first
  const kept = Math.min(golden[order.seedId] ?? 0, left);
  if (left === 0) delete harvests[order.seedId];
  if (kept > 0) golden[order.seedId] = kept;
  else delete golden[order.seedId];
  const ordersDone = (housing.ordersDone ?? 0) + 1;
  const gift = ORDER_GIFTS.find((g) => ordersDone >= g.at && !housing.ownedFurniture.includes(g.piece))?.piece ?? null;
  const paid: HousingState = {
    ...housing,
    ...takeDown(housing, orderId, nowMs),
    harvests,
    golden,
    ordersDone,
    ownedFurniture: gift ? [...housing.ownedFurniture, gift] : housing.ownedFurniture,
  };
  const { name, icon } = VISITOR_MAP[order.who];
  return {
    ok: true,
    housing: order.seed ? addSeeds(paid, order.seed, 2) : paid,
    dust: order.dust,
    gift,
    message: `${icon} ${name} is delighted! +${order.dust} Dust${order.seed ? ` and 2 ${SEED_MAP[order.seed].icon} ${SEED_MAP[order.seed].name}` : ''}.`,
  };
}

/** No hard feelings: the next one arrives as if it had been filled. */
export function declineOrder(housing: HousingState, orderId: number, nowMs: number): HousingState {
  return housing.orders?.some((o) => o.id === orderId) ? { ...housing, ...takeDown(housing, orderId, nowMs) } : housing;
}

export function cleanOrders(raw: unknown): GardenOrder[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const whole = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
  const isSeed = (v: unknown): v is SeedId => typeof v === 'string' && Object.hasOwn(SEED_MAP, v);
  const seen = new Set<number>();
  return raw
    .filter((o): o is GardenOrder => {
      if (!o || typeof o !== 'object') return false;
      const { id, who, seedId, count, dust } = o as Record<string, unknown>;
      if (!whole(id, 1, 1e9) || seen.has(id) || typeof who !== 'string' || !Object.hasOwn(VISITOR_MAP, who) || !isSeed(seedId) || !whole(count, 1, 10) || !whole(dust, 0, 200)) return false;
      seen.add(id);
      return true;
    })
    .slice(0, ORDER_SLOTS)
    .map(({ id, who, seedId, count, dust, seed, line }) => ({
      id,
      who,
      seedId,
      count,
      dust,
      ...(isSeed(seed) ? { seed } : {}),
      line: whole(line, 0, ORDER_LINES[who as VisitorId].length - 1) ? line : 0,
    }));
}

// ===== The crop journal =====

export function countGrownKinds(housing: Pick<HousingState, 'grown'> | undefined): number {
  return GARDEN_SEEDS.filter((s) => (housing?.grown?.[s.id] ?? 0) > 0).length;
}

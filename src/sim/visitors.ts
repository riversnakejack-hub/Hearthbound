import { FURNITURE_CATALOG, FURNITURE_MAP, GARDEN_SEEDS, SEED_MAP } from '../data/housing';
import { GUEST_BOOK_VISITS, KILLS_PER_VISIT, VISITOR_MAP, VISITORS, WISH_REWARD } from '../data/visitors';
import type { Rng } from './rng';
import type { FurnitureId, HousingState, SeedId, VisitorId, VisitorState, VisitorWish } from './types';

const pick = <T,>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length) % list.length];

export function countVisitorKill(housing: HousingState): HousingState {
  const kills = housing.visitorKills ?? 0;
  return housing.visitor || kills >= KILLS_PER_VISIT ? housing : { ...housing, visitorKills: kills + 1 };
}

/** Somebody the hero may know by now, with a wish that can always be granted. */
export function inviteVisitor(housing: HousingState, hero: { act1Completed: boolean }, rng: Rng): HousingState {
  if (housing.visitor || (housing.visitorKills ?? 0) < KILLS_PER_VISIT) return housing;
  const who = pick(VISITORS.filter((v) => !v.act2 || hero.act1Completed), rng).id;
  const standing = new Set(housing.placed.map((p) => p.furnitureId));
  // Only things the hero has, or can make
  const shown = FURNITURE_CATALOG.filter((f) => !standing.has(f.id) && (housing.ownedFurniture.includes(f.id) || (f.dustCost > 0 && f.dustCost <= 40)));
  const wish: VisitorWish =
    shown.length > 0 && rng() < 0.45
      ? { kind: 'furniture', id: pick(shown, rng).id }
      : { kind: 'crop', seedId: pick(GARDEN_SEEDS.filter((s) => s.dustCost > 0 && s.dustCost <= 14), rng).id, count: 2 };
  return { ...housing, visitor: { who, wish }, visitorKills: 0 };
}

export function canGrantWish(housing: HousingState): boolean {
  const wish = housing.visitor?.wish;
  if (!wish) return false;
  return wish.kind === 'crop' ? (housing.harvests[wish.seedId] ?? 0) >= wish.count : housing.placed.some((p) => p.furnitureId === wish.id);
}

export function describeWish(wish: VisitorWish): string {
  return wish.kind === 'crop'
    ? `Would love ${wish.count} ${SEED_MAP[wish.seedId].icon} ${SEED_MAP[wish.seedId].cropName}`
    : `Would love to see a ${FURNITURE_MAP[wish.id].icon} ${FURNITURE_MAP[wish.id].name} in here`;
}

export function grantWish(
  housing: HousingState,
  rng: Rng,
): { housing: HousingState; dust: number; seeds: { id: SeedId; count: number } | null; guestBook: boolean; thanks: string } | null {
  const { visitor } = housing;
  if (!visitor || !canGrantWish(housing)) return null;
  const { wish } = visitor;
  const harvests = { ...housing.harvests };
  const golden = { ...housing.golden };
  if (wish.kind === 'crop') {
    const left = (harvests[wish.seedId] ?? 0) - wish.count;
    if (left > 0) harvests[wish.seedId] = left;
    else delete harvests[wish.seedId];
    // The ordinary ones go first
    const kept = Math.min(golden[wish.seedId] ?? 0, Math.max(0, left));
    if (kept > 0) golden[wish.seedId] = kept;
    else delete golden[wish.seedId];
  }
  const seedId = pick(GARDEN_SEEDS.filter((s) => s.dustCost > 0), rng).id;
  const visits = (housing.visits ?? 0) + 1;
  const guestBook = visits >= GUEST_BOOK_VISITS && !housing.ownedFurniture.includes('guest_book');
  return {
    housing: {
      ...housing,
      harvests,
      golden,
      seeds: { ...housing.seeds, [seedId]: (housing.seeds[seedId] ?? 0) + WISH_REWARD.seeds },
      visits,
      visitor: null,
      visitorKills: 0,
      ownedFurniture: guestBook ? [...housing.ownedFurniture, 'guest_book'] : housing.ownedFurniture,
    },
    dust: WISH_REWARD.dust,
    seeds: { id: seedId, count: WISH_REWARD.seeds },
    guestBook,
    thanks: VISITOR_MAP[visitor.who].thanks,
  };
}

export function cleanVisitor(raw: unknown): VisitorState | null {
  if (!raw || typeof raw !== 'object') return null;
  const { who, wish } = raw as { who?: unknown; wish?: Record<string, unknown> };
  if (typeof who !== 'string' || !Object.hasOwn(VISITOR_MAP, who) || !wish || typeof wish !== 'object') return null;
  if (wish.kind === 'furniture' && typeof wish.id === 'string' && Object.hasOwn(FURNITURE_MAP, wish.id)) {
    return { who: who as VisitorId, wish: { kind: 'furniture', id: wish.id as FurnitureId } };
  }
  if (wish.kind === 'crop' && typeof wish.seedId === 'string' && Object.hasOwn(SEED_MAP, wish.seedId)) {
    return { who: who as VisitorId, wish: { kind: 'crop', seedId: wish.seedId as SeedId, count: 2 } };
  }
  return null;
}

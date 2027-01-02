import {
  COTTAGE_HEIGHT,
  COTTAGE_WIDTH,
  FIND_CHANCE,
  FIND_CHANCE_PER_DRY_WIN,
  FIND_TIER_BONUS,
  FOUND_FURNITURE,
  FURNITURE_CATALOG,
  FURNITURE_MAP,
  GARDEN_PLOT_SPOTS,
  GARDEN_RECIPE_MAP,
  GARDEN_SEEDS,
  GIANT_CHANCE,
  GIANT_EXTRA_YIELD,
  GOLDEN_CHANCE,
  GOLDEN_MEAL_BONUS,
  KILL_GROWTH_BONUS_SEC,
  ROOM_CATALOG,
  ROOM_MAP,
  LUNCHBOX_SIZE,
  SEED_MAP,
  SOIL_RANKS,
  STARTER_FURNITURE_IDS,
  WATER_GROWTH_FRACTION,
  FISH_PLAQUES,
} from '../data/housing';
import { COMFORT_LEVELS } from '../data/homeSets';
import { DYE_MAP } from '../data/dyes';
import { KILLS_PER_VISIT } from '../data/visitors';
import { DRY_PIER_POS } from './act2World';
import { getMealDurationMult } from './comfort';
import { canTurn, cleanTurn, findWallSpot, fitInRoom, getNextTurn, getRoomOf, hasRoomFor, isOnWall } from './cottageRoom';
import { CROSS_SEEDS, GARDEN_TOOLS } from '../data/garden';
import { addSeeds, cleanOrders, formatGrowTime, getCrossChance, getCrossFor, hasTool, isWildSeed } from './garden';
import type { InteriorAreaSpec } from './dungeons';
import { cleanKeepsakes } from './holidays';
import type { Rng } from './rng';
import type {
  ActiveGardenBuff,
  DyeId,
  FurnitureId,
  GardenBuffId,
  FurnishedRoomId,
  GardenPlotState,
  HeroComputedStats,
  BuiltRoomId,
  HomeRoomId,
  HousingState,
  MobEntity,
  PackedMeal,
  PersistentRpgState,
  PlacedFurniture,
  SeedId,
  Vec2,
  WorldTier,
  CampState,
  FishId,
} from './types';
import { cleanVisitor } from './visitors';
import { CAMPFIRE_POS } from './world';

/** Cottage Gate positions in Act 1 Campfire Sanctuary & Act 2 The Dry Pier (clear of HUD & NPCs). */
export const COTTAGE_GATE_ACT1_POS: Vec2 = { x: CAMPFIRE_POS.x + 195, y: CAMPFIRE_POS.y + 185 };
export const COTTAGE_GATE_ACT2_POS: Vec2 = { x: DRY_PIER_POS.x + 215, y: DRY_PIER_POS.y + 195 };

export const PLAYER_COTTAGE_SPEC: InteriorAreaSpec = {
  id: 'player_cottage',
  name: 'Hearthside Cottage & Garden',
  subtitle: 'Your Personal Home · Decorate & Grow Buff Ingredients',
  width: COTTAGE_WIDTH,
  height: COTTAGE_HEIGHT,
  floorColor: 0x3b2c20,
  wallColor: 0x1b1510,
  accentColor: 0xffd27a,
  spawnPos: { x: 310, y: 420 },
  portals: [],
  obstacles: [],
  sporeTraps: [],
  createMobs: () => [],
  createHerbs: () => [],
  createChests: () => [],
};

function makeEmptyPlots(): GardenPlotState[] {
  return GARDEN_PLOT_SPOTS.map((p) => ({
    index: p.index,
    seedId: null,
    plantedAtMs: 0,
    bonusSec: 0,
    watered: false,
  }));
}

export function createDefaultHousingState(): HousingState {
  return {
    ownedFurniture: [...STARTER_FURNITURE_IDS],
    placed: [
      { uid: 'starter-rug', furnitureId: 'hearth_rug', x: 455, y: 420 },
      { uid: 'starter-table', furnitureId: 'oak_table', x: 455, y: 420 },
      { uid: 'starter-lantern', furnitureId: 'lantern_stand', x: 310, y: 270 },
    ],
    seeds: { sunpetal: 3, ember_pepper: 2, moon_mint: 2 },
    harvests: {},
    plots: makeEmptyPlots(),
    activeBuff: null,
  };
}

export function getUnlockedTrophyFurniture(
  progress?: Pick<PersistentRpgState, 'act1Completed' | 'act2Completed'> & { act3Completed?: boolean },
): FurnitureId[] {
  const done = { 1: progress?.act1Completed, 2: progress?.act2Completed, 3: progress?.act3Completed };
  return FURNITURE_CATALOG.filter((f) => f.unlockAct && done[f.unlockAct]).map((f) => f.id);
}

/** Everything about a piece apart from what and where it is. */
export interface PlacedLook {
  dye?: DyeId;
  room?: FurnishedRoomId;
  flip?: boolean;
  turn?: number;
  /** A lamp that has been put out. */
  off?: boolean;
}

function makePiece(uid: string, furnitureId: FurnitureId, pos: Vec2, look: PlacedLook): PlacedFurniture {
  const { turn } = cleanTurn(furnitureId, look.turn);
  return {
    uid,
    furnitureId,
    ...fitInRoom(pos, furnitureId, look.room, turn),
    ...cleanDye(furnitureId, look.dye),
    ...(look.room && look.room !== 'main' ? { room: look.room } : {}),
    ...(look.flip ? { flip: true as const } : {}),
    ...(turn ? { turn } : {}),
    ...(look.off && FURNITURE_MAP[furnitureId].use?.kind === 'lamp' ? { off: true as const } : {}),
  };
}

function cleanDye(furnitureId: FurnitureId, raw: unknown): { dye?: DyeId } {
  return FURNITURE_MAP[furnitureId].dyePart && typeof raw === 'string' && Object.hasOwn(DYE_MAP, raw) ? { dye: raw as DyeId } : {};
}

function sanitizeDryWins(raw: unknown, owned: ReadonlySet<FurnitureId>): Partial<Record<FurnitureId, number>> {
  const out: Partial<Record<FurnitureId, number>> = {};
  if (!raw || typeof raw !== 'object') return out;
  const rec = raw as Record<string, unknown>;
  for (const { id } of FOUND_FURNITURE) {
    const v = rec[id];
    if (!owned.has(id) && typeof v === 'number' && Number.isFinite(v) && v >= 1) out[id] = Math.min(99, Math.floor(v));
  }
  return out;
}

/** The longest a meal can possibly last, against its plain time. */
const MAX_MEAL_MULT = Math.max(...COMFORT_LEVELS.map((l) => 1 + l.mealBonus)) * (1 + GOLDEN_MEAL_BONUS);

function cleanLunchbox(raw: unknown): PackedMeal[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((m): m is { id: GardenBuffId; golden?: unknown } => typeof m?.id === 'string' && Object.hasOwn(GARDEN_RECIPE_MAP, m.id))
    .slice(0, LUNCHBOX_SIZE)
    .map((m) => ({ id: m.id, ...(m.golden === true ? { golden: true as const } : {}) }));
}

export function sanitizeHousingState(
  raw: unknown,
  progress?: Pick<PersistentRpgState, 'act1Completed' | 'act2Completed'> & { act3Completed?: boolean },
): HousingState {
  const fallback = createDefaultHousingState();
  const trophies = getUnlockedTrophyFurniture(progress);
  if (!raw || typeof raw !== 'object') {
    return { ...fallback, ownedFurniture: [...new Set([...fallback.ownedFurniture, ...trophies])] };
  }
  const obj = raw as Record<string, unknown>;

  const ownedSet = new Set<FurnitureId>([...STARTER_FURNITURE_IDS, ...trophies]);
  if (Array.isArray(obj.ownedFurniture)) {
    for (const id of obj.ownedFurniture) {
      if (typeof id === 'string' && id in FURNITURE_MAP) ownedSet.add(id as FurnitureId);
    }
  }

  // Saves from before there were other rooms to build have only `loft: true`
  const rooms = ROOM_CATALOG.map((r) => r.id).filter((id) => (Array.isArray(obj.rooms) && obj.rooms.includes(id)) || (id === 'loft' && obj.loft === true));
  const placed: PlacedFurniture[] = [];
  const seenUids = new Set<string>();
  if (Array.isArray(obj.placed)) {
    for (const entry of obj.placed) {
      if (!entry || typeof entry !== 'object') continue;
      const rec = entry as Record<string, unknown>;
      if (typeof rec.furnitureId !== 'string' || !(rec.furnitureId in FURNITURE_MAP)) continue;
      const fid = rec.furnitureId as FurnitureId;
      if (!ownedSet.has(fid)) continue;
      const uid = typeof rec.uid === 'string' && rec.uid.trim() && !seenUids.has(rec.uid) ? rec.uid : `f-${placed.length}-${fid}`;
      seenUids.add(uid);
      const x = typeof rec.x === 'number' && Number.isFinite(rec.x) ? rec.x : 455;
      const y = typeof rec.y === 'number' && Number.isFinite(rec.y) ? rec.y : 420;
      const look: PlacedLook = { room: rooms.find((r) => r === rec.room), flip: rec.flip === true, off: rec.off === true, dye: cleanDye(fid, rec.dye).dye, ...cleanTurn(fid, rec.turn) };
      if (hasRoomFor(placed, fid, look.room ?? 'main')) placed.push(makePiece(uid, fid, { x, y }, look));
    }
  }

  const cleanCounts = (src: unknown): Partial<Record<SeedId, number>> => {
    const out: Partial<Record<SeedId, number>> = {};
    if (!src || typeof src !== 'object') return out;
    const rec = src as Record<string, unknown>;
    for (const seed of GARDEN_SEEDS) {
      const v = rec[seed.id];
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        out[seed.id] = Math.min(999, Math.floor(v));
      }
    }
    return out;
  };

  const plots = makeEmptyPlots();
  if (Array.isArray(obj.plots)) {
    for (const entry of obj.plots) {
      if (!entry || typeof entry !== 'object') continue;
      const rec = entry as Record<string, unknown>;
      const idx = typeof rec.index === 'number' ? Math.floor(rec.index) : -1;
      if (idx < 0 || idx >= plots.length) continue;
      const sid = typeof rec.seedId === 'string' && rec.seedId in SEED_MAP ? (rec.seedId as SeedId) : null;
      plots[idx] = {
        index: idx,
        seedId: sid,
        plantedAtMs: sid && typeof rec.plantedAtMs === 'number' && Number.isFinite(rec.plantedAtMs) ? rec.plantedAtMs : 0,
        bonusSec: sid && typeof rec.bonusSec === 'number' && Number.isFinite(rec.bonusSec) && rec.bonusSec > 0 ? rec.bonusSec : 0,
        watered: sid ? rec.watered === true : false,
        ...(sid && rec.giant === true ? { giant: true as const } : {}),
      };
    }
  }
  // Half a giant is no giant
  for (const plot of plots) {
    const beside = plots[plot.index ^ 1];
    if (plot.giant && !(beside.giant && beside.seedId === plot.seedId)) delete plot.giant;
  }

  let activeBuff: ActiveGardenBuff | null = null;
  if (obj.activeBuff && typeof obj.activeBuff === 'object') {
    const b = obj.activeBuff as Record<string, unknown>;
    if (
      typeof b.id === 'string' &&
      b.id in GARDEN_RECIPE_MAP &&
      typeof b.remainingSec === 'number' &&
      Number.isFinite(b.remainingSec) &&
      b.remainingSec > 0.5
    ) {
      const def = GARDEN_RECIPE_MAP[b.id as GardenBuffId];
      const longest = def.durationSec * MAX_MEAL_MULT;
      const totalSec = typeof b.totalSec === 'number' && b.totalSec >= def.durationSec ? Math.min(longest, b.totalSec) : def.durationSec;
      activeBuff = {
        id: def.id,
        remainingSec: Math.min(totalSec, b.remainingSec),
        totalSec,
      };
    }
  }

  const count = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
  const harvests = cleanCounts(obj.harvests);
  const orders = cleanOrders(obj.orders);
  const golden = cleanCounts(obj.golden);
  for (const { id } of GARDEN_SEEDS) {
    const n = Math.min(golden[id] ?? 0, harvests[id] ?? 0);
    if (n > 0) golden[id] = n;
    else delete golden[id];
  }

  return {
    ownedFurniture: [...ownedSet],
    placed,
    seeds: cleanCounts(obj.seeds),
    harvests,
    plots,
    activeBuff,
    dryWins: sanitizeDryWins(obj.dryWins, ownedSet),
    keepsakes: cleanKeepsakes(obj.keepsakes),
    rooms,
    golden,
    soilRank: count(obj.soilRank, SOIL_RANKS.length),
    lunchbox: cleanLunchbox(obj.lunchbox),
    visitor: cleanVisitor(obj.visitor),
    visitorKills: count(obj.visitorKills, KILLS_PER_VISIT),
    visits: count(obj.visits, 9999),
    gardenShown: obj.gardenShown === true,
    grown: cleanCounts(obj.grown),
    crossTries: count(obj.crossTries, 20),
    tools: GARDEN_TOOLS.map((t) => t.id).filter((id) => Array.isArray(obj.tools) && obj.tools.includes(id)),
    ...(typeof obj.pickedSeed === 'string' && Object.hasOwn(SEED_MAP, obj.pickedSeed) ? { pickedSeed: obj.pickedSeed as SeedId } : {}),
    ...(orders ? { orders } : {}),
    orderSeq: Math.max(count(obj.orderSeq, 1e9), ...(orders ?? []).map((o) => o.id)),
    nextOrderAtMs: count(obj.nextOrderAtMs, Number.MAX_SAFE_INTEGER),
    ordersDone: count(obj.ordersDone, 99999),
  };
}

// ===== Furniture Decoration =====

export function buyFurniture(
  housing: HousingState,
  furnitureId: FurnitureId,
  dust: number,
  progress?: Pick<PersistentRpgState, 'act1Completed' | 'act2Completed'> & { act3Completed?: boolean },
): { ok: boolean; housing: HousingState; dustSpent: number; message: string } {
  const def = FURNITURE_MAP[furnitureId];
  if (!def) return { ok: false, housing, dustSpent: 0, message: 'Unknown furniture piece.' };
  if (housing.ownedFurniture.includes(furnitureId)) {
    return { ok: false, housing, dustSpent: 0, message: `${def.name} is already owned.` };
  }
  if (def.find) {
    return { ok: false, housing, dustSpent: 0, message: `${def.find.who} has this one. Look in ${def.find.where}.` };
  }
  if (def.holiday || def.source) {
    return { ok: false, housing, dustSpent: 0, message: `${def.name} cannot be made. ${def.source ?? 'It comes in holiday gifts'}.` };
  }
  if (def.unlockAct === 1 && !progress?.act1Completed) {
    return { ok: false, housing, dustSpent: 0, message: 'Defeat Marcus De Rattlesnake in Act 1 to earn this trophy.' };
  }
  if (def.unlockAct === 2 && !progress?.act2Completed) {
    return { ok: false, housing, dustSpent: 0, message: 'Defeat the Bellkeeper Sentinel in Act 2 to earn this trophy.' };
  }
  if (def.unlockAct === 3 && !progress?.act3Completed) {
    return { ok: false, housing, dustSpent: 0, message: 'Defeat Old Barnacle King in Act 3 to earn this trophy.' };
  }
  if (dust < def.dustCost) {
    return { ok: false, housing, dustSpent: 0, message: `Need ${def.dustCost} Hearth Dust for ${def.name}.` };
  }
  return {
    ok: true,
    housing: { ...housing, ownedFurniture: [...housing.ownedFurniture, furnitureId] },
    dustSpent: def.dustCost,
    message: `🪑 Unlocked ${def.name}! Click anywhere in your cottage to place it.`,
  };
}

/** Without a place, a wall piece looks for a free stretch of wall. */
export function placeFurniture(
  housing: HousingState,
  furnitureId: FurnitureId,
  pos: Vec2 | null,
  look: PlacedLook & { uid?: string } = {},
): { ok: boolean; housing: HousingState; placed?: PlacedFurniture; message: string } {
  const def = FURNITURE_MAP[furnitureId];
  const room = look.room ?? 'main';
  if (!def || !housing.ownedFurniture.includes(furnitureId)) {
    return { ok: false, housing, message: 'You do not own this furniture yet.' };
  }
  if (!hasRoomFor(housing.placed, furnitureId, room)) {
    return { ok: false, housing, message: isOnWall(furnitureId) ? 'This wall is full. Take something down first.' : 'This room is full. Put something away first.' };
  }
  const uid = look.uid ?? `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const piece = makePiece(uid, furnitureId, pos ?? findWallSpot(housing.placed, furnitureId, room), look);
  return {
    ok: true,
    housing: { ...housing, placed: [...housing.placed, piece] },
    placed: piece,
    message: `🪑 Placed ${def.name} in your cottage!`,
  };
}

export function movePlacedFurniture(housing: HousingState, uid: string, pos: Vec2): HousingState {
  const target = housing.placed.find((p) => p.uid === uid);
  if (!target) return housing;
  const clamped = fitInRoom(pos, target.furnitureId, getRoomOf(target), target.turn);
  return {
    ...housing,
    placed: housing.placed.map((p) => (p.uid === uid ? { ...p, x: clamped.x, y: clamped.y } : p)),
  };
}

export function removePlacedFurniture(housing: HousingState, uid: string): HousingState {
  if (!housing.placed.some((p) => p.uid === uid)) return housing;
  return {
    ...housing,
    placed: housing.placed.filter((p) => p.uid !== uid),
  };
}

/** What deleting this one really costs the hero. Copies are free, so only the last one is a loss. */
export function getDeleteLoss(housing: HousingState, id: FurnitureId, uid: string | null): 'copy' | 'free' | 'gone' {
  if (housing.placed.some((p) => p.furnitureId === id && p.uid !== uid)) return 'copy';
  return STARTER_FURNITURE_IDS.includes(id) || FURNITURE_MAP[id].unlockAct ? 'free' : 'gone';
}

/** For good, and without any dust back. The last one has to be made or found again. */
export function deleteFurniture(housing: HousingState, id: FurnitureId, uid: string | null): HousingState {
  const rest = uid ? removePlacedFurniture(housing, uid) : housing;
  return getDeleteLoss(housing, id, uid) === 'gone' ? { ...rest, ownedFurniture: rest.ownedFurniture.filter((f) => f !== id) } : rest;
}

/** One step further round. Near an edge the piece moves in a little, so it still fits. */
export function turnFurniture(housing: HousingState, uid: string, way: 1 | -1 = 1): HousingState {
  const piece = housing.placed.find((p) => p.uid === uid);
  if (!piece || !canTurn(piece.furnitureId)) return housing;
  const turned = makePiece(uid, piece.furnitureId, piece, { ...piece, turn: getNextTurn(piece.furnitureId, piece.turn ?? 0, way) });
  return { ...housing, placed: housing.placed.map((p) => (p.uid === uid ? turned : p)) };
}

export function flipFurniture(housing: HousingState, uid: string): HousingState {
  return {
    ...housing,
    placed: housing.placed.map((p) => {
      if (p.uid !== uid) return p;
      const { flip, ...rest } = p;
      return flip ? rest : { ...rest, flip: true };
    }),
  };
}

export const hasRoom = (housing: HousingState, id: BuiltRoomId): boolean => housing.rooms?.includes(id) ?? false;

const ACT_BOSS = { 1: 'Marcus', 2: 'the Bellkeeper Sentinel', 3: 'the Old Barnacle King' } as const;

/** What is in the way of building a room, apart from its price. */
export function getRoomLock(
  id: BuiltRoomId,
  progress: { act1Completed: boolean; act2Completed: boolean; act3Completed?: boolean },
): string | null {
  const { act } = ROOM_MAP[id];
  const unlocked = act === 1 ? progress.act1Completed : act === 2 ? progress.act2Completed : Boolean(progress.act3Completed);
  return unlocked ? null : `Beat ${ACT_BOSS[act]} in Act ${act} first`;
}

/** Every door is boarded up until the hero has come far enough and paid the carpenter. */
export function buildRoom(
  housing: HousingState,
  id: BuiltRoomId,
  dust: number,
  progress: { act1Completed: boolean; act2Completed: boolean; act3Completed?: boolean },
): { ok: boolean; housing: HousingState; dustSpent: number; message: string } {
  const { name, icon, cost } = ROOM_MAP[id];
  const no = (message: string) => ({ ok: false, housing, dustSpent: 0, message });
  if (hasRoom(housing, id)) return no(`The ${name} is already yours.`);
  const lock = getRoomLock(id, progress);
  if (lock) return no(`${icon} ${lock}. The carpenter will not start before that.`);
  if (dust < cost) return no(`The carpenter wants ${cost} Hearth Dust for the ${name}.`);
  return { ok: true, housing: { ...housing, rooms: [...(housing.rooms ?? []), id] }, dustSpent: cost, message: `${icon} The ${name} is finished! The boards are off its door.` };
}

/** Colors one placed piece, or takes its dye off again. Dyes work as they do on gear: once found, free for good. */
export function dyeFurniture(housing: HousingState, uid: string, dye: DyeId | null, unlocked: readonly DyeId[]): HousingState {
  const target = housing.placed.find((p) => p.uid === uid);
  if (!target || !FURNITURE_MAP[target.furnitureId].dyePart || (dye && !unlocked.includes(dye))) return housing;
  const { dye: _old, ...plain } = target;
  return { ...housing, placed: housing.placed.map((p) => (p.uid === uid ? (dye ? { ...plain, dye } : plain) : p)) };
}

/** Clears one room, or the whole house. */
export function clearAllPlacedFurniture(housing: HousingState, room?: HomeRoomId): HousingState {
  return { ...housing, placed: room ? housing.placed.filter((p) => getRoomOf(p) !== room) : [] };
}

// ===== Rare Finds =====

/** The piece this foe carries, if it carries one. Works wherever the boss turns up, the Deep Kettle included. */
export function getCarriedFurniture(mob: Pick<MobEntity, 'id' | 'kind'>): FurnitureId | null {
  return FOUND_FURNITURE.find(({ find }) => (find.mobId ? find.mobId === mob.id : find.kind === mob.kind))?.id ?? null;
}

export function getFindChance(dryWins: number, tier: WorldTier): number {
  return Math.min(1, FIND_CHANCE + FIND_TIER_BONUS[tier] + FIND_CHANCE_PER_DRY_WIN * dryWins);
}

/** A beaten boss gives up its piece, or the next try gets likelier. Never the same one twice. */
export function rollFurnitureFind(
  housing: HousingState,
  mob: Pick<MobEntity, 'id' | 'kind'>,
  tier: WorldTier,
  rng: Rng,
): { housing: HousingState; found: FurnitureId | null } {
  const id = getCarriedFurniture(mob);
  if (!id || housing.ownedFurniture.includes(id)) return { housing, found: null };
  const { [id]: dry = 0, ...others } = housing.dryWins ?? {};
  if (rng() >= getFindChance(dry, tier)) return { housing: { ...housing, dryWins: { ...others, [id]: dry + 1 } }, found: null };
  return { housing: { ...housing, ownedFurniture: [...housing.ownedFurniture, id], dryWins: others }, found: id };
}

export function countFoundFurniture(housing: Pick<HousingState, 'ownedFurniture'>): number {
  return FOUND_FURNITURE.filter((f) => housing.ownedFurniture.includes(f.id)).length;
}

// ===== Garden Plots =====

export function getPlotProgress(plot: GardenPlotState, nowMs = Date.now()): {
  progress: number;
  remainingSec: number;
  ready: boolean;
} {
  if (!plot.seedId) return { progress: 0, remainingSec: 0, ready: false };
  const seed = SEED_MAP[plot.seedId];
  const elapsedSec = Math.max(0, (nowMs - plot.plantedAtMs) / 1000) + plot.bonusSec;
  const remainingSec = Math.max(0, seed.growSec - elapsedSec);
  const progress = Math.max(0, Math.min(1, elapsedSec / seed.growSec));
  return { progress, remainingSec, ready: remainingSec <= 0.01 };
}

export function buySeeds(
  housing: HousingState,
  seedId: SeedId,
  dust: number,
  quantity = 2,
): { ok: boolean; housing: HousingState; dustSpent: number; message: string } {
  const seed = SEED_MAP[seedId];
  if (!seed) return { ok: false, housing, dustSpent: 0, message: 'Unknown seed.' };
  if (isWildSeed(seedId)) return { ok: false, housing, dustSpent: 0, message: `${seed.name} are not for sale. ${seed.hint}.` };
  const totalCost = seed.dustCost * quantity;
  if (dust < totalCost) {
    return { ok: false, housing, dustSpent: 0, message: `Need ${totalCost} Dust for ${quantity}× ${seed.name}.` };
  }
  return {
    ok: true,
    housing: {
      ...housing,
      seeds: { ...housing.seeds, [seedId]: (housing.seeds[seedId] ?? 0) + quantity },
    },
    dustSpent: totalCost,
    message: `🌱 Bought ${quantity}× ${seed.name}!`,
  };
}

export function plantSeedInPlot(
  housing: HousingState,
  plotIndex: number,
  seedId: SeedId,
  nowMs = Date.now(),
  rng?: Rng,
): { ok: boolean; housing: HousingState; giant?: boolean; message: string } {
  const plot = housing.plots[plotIndex];
  const seed = SEED_MAP[seedId];
  if (!plot || !seed) return { ok: false, housing, message: 'Invalid garden plot.' };
  if (plot.seedId) return { ok: false, housing, message: 'That garden bed already has a crop growing.' };
  const held = housing.seeds[seedId] ?? 0;
  if (held <= 0) return { ok: false, housing, message: `No ${seed.name} left. ${isWildSeed(seedId) ? seed.hint : 'Buy more in the Garden tab'}.` };
  const nextSeeds = { ...housing.seeds, [seedId]: held - 1 };
  if (nextSeeds[seedId]! <= 0) delete nextSeeds[seedId];
  const watered = hasTool(housing, 'sprinkler');
  const planted: GardenPlotState = { index: plotIndex, seedId, plantedAtMs: nowMs, bonusSec: watered ? Math.ceil(seed.growSec * WATER_GROWTH_FRACTION) : 0, watered };
  // The bed beside it, in the same row
  const beside = housing.plots[plotIndex ^ 1];
  const giantChance = GIANT_CHANCE.base + GIANT_CHANCE.perSoilRank * (housing.soilRank ?? 0);
  const giant = beside?.seedId === seedId && !getPlotProgress(beside, nowMs).ready && rng !== undefined && rng() < giantChance;
  const nextPlots = housing.plots.map((p) => {
    // One plant, one clock: the new half catches up with the old one
    if (giant && (p.index === plotIndex || p === beside)) return { ...beside, index: p.index, giant: true as const };
    return p.index === plotIndex ? planted : p;
  });
  return {
    ok: true,
    housing: { ...housing, seeds: nextSeeds, plots: nextPlots, pickedSeed: seedId },
    giant,
    message: giant
      ? `✨ The two beds are growing together into a GIANT ${seed.icon} ${seed.cropName}!`
      : `🌱 Planted ${seed.cropName} in Bed ${plotIndex + 1}!`,
  };
}

/** Both halves of a giant, or just the one bed. */
const isSamePlant = (plot: GardenPlotState, index: number) => index === plot.index || (plot.giant === true && index === (plot.index ^ 1));

export function waterPlot(
  housing: HousingState,
  plotIndex: number,
  nowMs = Date.now(),
): { ok: boolean; housing: HousingState; message: string } {
  const plot = housing.plots[plotIndex];
  if (!plot || !plot.seedId) return { ok: false, housing, message: 'Nothing planted in this bed.' };
  if (plot.watered) return { ok: false, housing, message: 'Already watered!' };
  const state = getPlotProgress(plot, nowMs);
  if (state.ready) return { ok: false, housing, message: 'Already ripe — ready to harvest!' };
  const boost = Math.ceil(SEED_MAP[plot.seedId].growSec * WATER_GROWTH_FRACTION);
  const nextPlots = housing.plots.map((p) =>
    isSamePlant(plot, p.index) ? { ...p, watered: true, bonusSec: p.bonusSec + boost } : p,
  );
  return {
    ok: true,
    housing: { ...housing, plots: nextPlots },
    message: `💧 Watered ${SEED_MAP[plot.seedId].cropName} (ripe ${formatGrowTime(boost)} sooner)!`,
  };
}

export function harvestPlot(
  housing: HousingState,
  plotIndex: number,
  nowMs = Date.now(),
  rng?: Rng,
): { ok: boolean; housing: HousingState; cropName?: string; count?: number; golden?: boolean; crossed?: SeedId; replanted?: boolean; message: string } {
  const plot = housing.plots[plotIndex];
  if (!plot || !plot.seedId) return { ok: false, housing, message: 'Garden bed is empty.' };
  const prog = getPlotProgress(plot, nowMs);
  if (!prog.ready) {
    return { ok: false, housing, message: `${SEED_MAP[plot.seedId].cropName} needs ${formatGrowTime(prog.remainingSec)} more.` };
  }
  const seed = SEED_MAP[plot.seedId];
  const soilRank = housing.soilRank ?? 0;
  const perBed = seed.yieldCount + (soilRank >= SOIL_RANKS.length ? 1 : 0);
  const count = plot.giant ? perBed * 2 + GIANT_EXTRA_YIELD : perBed;
  const golden =
    rng !== undefined && rng() < GOLDEN_CHANCE.base + (plot.watered ? GOLDEN_CHANCE.watered : 0) + GOLDEN_CHANCE.perSoilRank * soilRank;
  const nextHarvests = { ...housing.harvests, [seed.id]: (housing.harvests[seed.id] ?? 0) + count };
  const nextPlots = housing.plots.map((p) =>
    isSamePlant(plot, p.index) ? { index: p.index, seedId: null, plantedAtMs: 0, bonusSec: 0, watered: false } : p,
  );
  const cross = rng ? getCrossFor(housing.plots, plotIndex) : null;
  const crossed = cross && rng!() < getCrossChance(housing.crossTries ?? 0) ? cross : undefined;
  let next: HousingState = {
    ...housing,
    harvests: nextHarvests,
    plots: nextPlots,
    grown: { ...housing.grown, [seed.id]: (housing.grown?.[seed.id] ?? 0) + (plot.giant ? 2 : 1) },
    ...(cross ? { crossTries: crossed ? 0 : (housing.crossTries ?? 0) + 1 } : {}),
    ...(golden ? { golden: { ...housing.golden, [seed.id]: (housing.golden?.[seed.id] ?? 0) + 1 } } : {}),
  };
  if (crossed) next = addSeeds(next, crossed, CROSS_SEEDS);
  let replanted = false;
  if (hasTool(housing, 'scarecrow')) {
    // His hands know this crop; the hero's choice for E stays as it was
    const { pickedSeed } = next;
    for (const i of plot.giant ? [plotIndex, plotIndex ^ 1] : [plotIndex]) {
      const again = plantSeedInPlot(next, i, seed.id, nowMs, rng);
      if (again.ok) next = { ...again.housing, pickedSeed };
      replanted ||= again.ok;
    }
  }
  return {
    ok: true,
    housing: next,
    crossed,
    replanted,
    cropName: seed.cropName,
    count,
    golden,
    message: `🧺 Harvested ${count}× ${seed.icon} ${seed.cropName}!${golden ? ' One of them is GOLDEN!' : ''}${crossed ? ` 🌱 And something new grew between the beds: ${CROSS_SEEDS} ${SEED_MAP[crossed].icon} ${SEED_MAP[crossed].name}!` : ''}`,
  };
}

export function harvestAllReadyPlots(
  housing: HousingState,
  nowMs = Date.now(),
  rng?: Rng,
): { housing: HousingState; harvestedCount: number; summary: string } {
  let current = housing;
  let totalPlots = 0;
  let goldenCount = 0;
  const crossed = new Set<SeedId>();
  const gained: Partial<Record<SeedId, number>> = {};
  for (const plot of housing.plots) {
    if (!plot.seedId || !getPlotProgress(plot, nowMs).ready) continue;
    const seedId = plot.seedId;
    const res = harvestPlot(current, plot.index, nowMs, rng);
    if (res.ok) {
      current = res.housing;
      totalPlots += 1;
      if (res.golden) goldenCount += 1;
      if (res.crossed) crossed.add(res.crossed);
      gained[seedId] = (gained[seedId] ?? 0) + (res.count ?? 0);
    }
  }
  const parts = (Object.entries(gained) as Array<[SeedId, number]>).map(
    ([id, n]) => `${n}× ${SEED_MAP[id].icon} ${SEED_MAP[id].cropName}`,
  );
  return {
    housing: current,
    harvestedCount: totalPlots,
    summary: parts.length > 0 ? `🧺 Harvested ${parts.join(', ')}!${goldenCount > 0 ? ` ✨ ${goldenCount} golden!` : ''}${[...crossed].map((id) => ` 🌱 New seeds: ${SEED_MAP[id].icon} ${SEED_MAP[id].name}!`).join('')}` : 'No garden crops are ready yet.',
  };
}

/** Called when any wild foe falls so adventuring actively ripens your cottage garden. */
export function advanceGardenOnKill(housing: HousingState, kills = 1): HousingState {
  if (!housing.plots.some((p) => p.seedId !== null)) return housing;
  const bonus = KILL_GROWTH_BONUS_SEC * Math.max(1, kills);
  return {
    ...housing,
    plots: housing.plots.map((p) => (p.seedId ? { ...p, bonusSec: p.bonusSec + bonus } : p)),
  };
}

export function countReadyGardenPlots(housing: HousingState, nowMs = Date.now()): number {
  return housing.plots.filter((p) => p.seedId && getPlotProgress(p, nowMs).ready).length;
}

/** What to say first when the game opens: whatever got ripe in the meantime. */
export function getWelcomeBack(housing: HousingState, nowMs: number): string | null {
  const ripe = housing.plots.filter((p) => p.seedId && getPlotProgress(p, nowMs).ready && !(p.giant && p.index % 2 === 1));
  if (ripe.length === 0) return null;
  const names = [...new Set(ripe.map((p) => `${SEED_MAP[p.seedId!].icon} ${SEED_MAP[p.seedId!].cropName}`))];
  return `🌾 Your garden kept growing: ${names.slice(0, 3).join(', ')}${names.length > 3 ? ' and more' : ''} ${ripe.length === 1 ? 'is' : 'are'} ripe!`;
}

export function buySoil(housing: HousingState, dust: number): { ok: boolean; housing: HousingState; dustSpent: number; message: string } {
  const rank = housing.soilRank ?? 0;
  const next = SOIL_RANKS[rank];
  if (!next) return { ok: false, housing, dustSpent: 0, message: 'The soil cannot get any better. It knows.' };
  if (dust < next.cost) return { ok: false, housing, dustSpent: 0, message: `Need ${next.cost} Hearth Dust for ${next.name}.` };
  return { ok: true, housing: { ...housing, soilRank: rank + 1 }, dustSpent: next.cost, message: `🪱 ${next.name} spread on all six beds!` };
}

// ===== Cooking Garden Buffs =====

export function canCookGardenRecipe(recipeId: GardenBuffId, housing: HousingState): boolean {
  const def = GARDEN_RECIPE_MAP[recipeId];
  if (!def) return false;
  return (Object.entries(def.recipe) as Array<[SeedId, number]>).every(
    ([seedId, need]) => (housing.harvests[seedId] ?? 0) >= need,
  );
}

/** Takes the ingredients out of the basket. A golden one goes in first: it is why the dish gets better. */
function useIngredients(recipeId: GardenBuffId, housing: HousingState): { housing: HousingState; meal: PackedMeal } | null {
  if (!canCookGardenRecipe(recipeId, housing)) return null;
  const harvests = { ...housing.harvests };
  const gold = { ...housing.golden };
  const needs = Object.entries(GARDEN_RECIPE_MAP[recipeId].recipe) as Array<[SeedId, number]>;
  const shiny = needs.find(([id]) => (gold[id] ?? 0) > 0)?.[0];
  if (shiny) gold[shiny] = (gold[shiny] ?? 0) - 1;
  for (const [id, need] of needs) {
    const left = (harvests[id] ?? 0) - need;
    if (left > 0) harvests[id] = left;
    else delete harvests[id];
    const goldLeft = Math.min(gold[id] ?? 0, Math.max(0, left));
    if (goldLeft > 0) gold[id] = goldLeft;
    else delete gold[id];
  }
  return { housing: { ...housing, harvests, golden: gold }, meal: { id: recipeId, ...(shiny ? { golden: true as const } : {}) } };
}

/** Plaques for named fish that were caught and do not hang in the house yet. */
export const getNewPlaques = (housing: Pick<HousingState, 'ownedFurniture'>, bestCm: CampState['bestCm']): FurnitureId[] =>
  (Object.entries(FISH_PLAQUES) as Array<[FishId, FurnitureId]>).filter(([fish, id]) => bestCm[fish] && !housing.ownedFurniture.includes(id)).map(([, id]) => id);

export function getMealSec(housing: Pick<HousingState, 'placed'>, meal: PackedMeal): number {
  return Math.round(GARDEN_RECIPE_MAP[meal.id].durationSec * getMealDurationMult(housing) * (meal.golden ? 1 + GOLDEN_MEAL_BONUS : 1));
}

function eat(housing: HousingState, meal: PackedMeal): HousingState {
  const totalSec = getMealSec(housing, meal);
  return { ...housing, activeBuff: { id: meal.id, remainingSec: totalSec, totalSec } };
}

export function cookGardenRecipe(
  recipeId: GardenBuffId,
  housing: HousingState,
): { ok: boolean; housing: HousingState; message: string } {
  const made = useIngredients(recipeId, housing);
  if (!made) return { ok: false, housing, message: 'Grow and harvest the required garden ingredients first!' };
  const def = GARDEN_RECIPE_MAP[recipeId];
  const minutes = Math.round(getMealSec(housing, made.meal) / 60);
  return {
    ok: true,
    housing: eat(made.housing, made.meal),
    message: `${def.icon} Cooked ${made.meal.golden ? 'a golden ' : ''}${def.name}! ${minutes} minutes of ${def.effectText.replace(/ \(.*\)$/, '')}.`,
  };
}

/** Cooked now, eaten on the road. */
export function packGardenRecipe(recipeId: GardenBuffId, housing: HousingState): { ok: boolean; housing: HousingState; message: string } {
  const box = housing.lunchbox ?? [];
  if (box.length >= LUNCHBOX_SIZE) return { ok: false, housing, message: `The lunchbox holds ${LUNCHBOX_SIZE} meals, and it is full.` };
  const made = useIngredients(recipeId, housing);
  if (!made) return { ok: false, housing, message: 'Grow and harvest the required garden ingredients first!' };
  return {
    ok: true,
    housing: { ...made.housing, lunchbox: [...box, made.meal] },
    message: `🍱 Packed ${GARDEN_RECIPE_MAP[recipeId].name}. Eat it anywhere with F.`,
  };
}

export function eatPackedMeal(housing: HousingState, index = 0): { ok: boolean; housing: HousingState; message: string } {
  const box = housing.lunchbox ?? [];
  const meal = box[index];
  if (!meal) return { ok: false, housing, message: '🍱 The lunchbox is empty. Cook something at home or at Hattie’s and pack it.' };
  const def = GARDEN_RECIPE_MAP[meal.id];
  // Supper for nothing would be a shame
  if (housing.activeBuff?.id === meal.id && housing.activeBuff.remainingSec > getMealSec(housing, meal) * 0.5) {
    return { ok: false, housing, message: `${def.icon} You are still full of ${def.name}. Save this one.` };
  }
  return { ok: true, housing: eat({ ...housing, lunchbox: box.filter((_, i) => i !== index) }, meal), message: `${def.icon} ${def.line}` };
}

export function tickGardenBuff(housing: HousingState, dt: number): HousingState {
  if (!housing.activeBuff) return housing;
  const remainingSec = housing.activeBuff.remainingSec - dt;
  if (remainingSec <= 0) return { ...housing, activeBuff: null };
  return { ...housing, activeBuff: { ...housing.activeBuff, remainingSec } };
}

/** Applies the active Garden-cooked buff on top of base stats & fish Run-Meal. */
export function applyGardenBuff(stats: HeroComputedStats, buff: ActiveGardenBuff | null): HeroComputedStats {
  if (!buff || buff.remainingSec <= 0) return stats;
  switch (buff.id) {
    case 'sunpetal_broth':
      return { ...stats, xpBonusPct: stats.xpBonusPct + 0.25 };
    case 'ember_chili':
      return { ...stats, power: Math.round(stats.power * 1.12), critChance: stats.critChance + 0.06 };
    case 'moon_tart':
      return { ...stats, haste: Math.min(0.65, stats.haste + 0.12), moveSpeedBonus: stats.moveSpeedBonus + 0.1 };
    case 'iron_pie':
      return { ...stats, maxHp: Math.round(stats.maxHp * 1.15), damageTakenMult: stats.damageTakenMult * 0.92 };
    case 'starberry_glaze':
      return { ...stats, magicFind: stats.magicFind + 0.35, critChance: stats.critChance + 0.05 };
    case 'hearth_feast':
      return {
        ...stats,
        xpBonusPct: stats.xpBonusPct + 0.2,
        power: Math.round(stats.power * 1.1),
        haste: Math.min(0.65, stats.haste + 0.1),
        magicFind: stats.magicFind + 0.25,
      };
    case 'tidecoast_chowder':
      return {
        ...stats,
        maxHp: Math.round(stats.maxHp * 1.15),
        damageTakenMult: stats.damageTakenMult * 0.9,
        moveSpeedBonus: stats.moveSpeedBonus + 0.12,
      };
    case 'amber_fig_tart':
      return {
        ...stats,
        power: Math.round(stats.power * 1.15),
        critChance: stats.critChance + 0.08,
      };
    case 'lighthouse_elixir':
      return {
        ...stats,
        xpBonusPct: stats.xpBonusPct + 0.25,
        power: Math.round(stats.power * 1.12),
        haste: Math.min(0.68, stats.haste + 0.14),
        magicFind: stats.magicFind + 0.35,
      };
    case 'harvest_stew':
      return { ...stats, power: Math.round(stats.power * 1.1), maxHp: Math.round(stats.maxHp * 1.1) };
    case 'moonlight_tea':
      return { ...stats, xpBonusPct: stats.xpBonusPct + 0.15, haste: Math.min(0.65, stats.haste + 0.1) };
    case 'melon_cooler':
      return { ...stats, magicFind: stats.magicFind + 0.2, moveSpeedBonus: stats.moveSpeedBonus + 0.1, damageTakenMult: stats.damageTakenMult * 0.94 };
    default:
      return stats;
  }
}

export const ALL_FURNITURE_COUNT = FURNITURE_CATALOG.length;

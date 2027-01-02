import {
  COTTAGE_FLOOR_BOUNDS,
  COTTAGE_HEIGHT,
  COTTAGE_WIDTH,
  FURNITURE_CATALOG,
  FURNITURE_MAP,
  GARDEN_PLOT_SPOTS,
  GARDEN_RECIPE_MAP,
  GARDEN_SEEDS,
  KILL_GROWTH_BONUS_SEC,
  MAX_PLACED_FURNITURE,
  SEED_MAP,
  STARTER_FURNITURE_IDS,
  WATER_GROWTH_FRACTION,
} from '../data/housing';
import { DRY_PIER_POS } from './act2World';
import type { InteriorAreaSpec } from './dungeons';
import type {
  ActiveGardenBuff,
  FurnitureId,
  GardenBuffId,
  GardenPlotState,
  HeroComputedStats,
  HousingState,
  PersistentRpgState,
  PlacedFurniture,
  SeedId,
  Vec2,
} from './types';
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
  spawnPos: { x: 255, y: 420 },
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

export function clampToCottageFloor(pos: Vec2, furnitureId: FurnitureId): Vec2 {
  const pad = Math.min(36, Math.max(16, (FURNITURE_MAP[furnitureId]?.radius ?? 24) * 0.65));
  return {
    x: Math.round(Math.max(COTTAGE_FLOOR_BOUNDS.xMin + pad, Math.min(COTTAGE_FLOOR_BOUNDS.xMax - pad, pos.x))),
    y: Math.round(Math.max(COTTAGE_FLOOR_BOUNDS.yMin + pad, Math.min(COTTAGE_FLOOR_BOUNDS.yMax - pad, pos.y))),
  };
}

export function getUnlockedTrophyFurniture(progress?: Pick<PersistentRpgState, 'act1Completed' | 'act2Completed'>): FurnitureId[] {
  const out: FurnitureId[] = [];
  if (progress?.act1Completed) out.push('marcus_trophy');
  if (progress?.act2Completed) out.push('bellkeeper_chime');
  return out;
}

export function sanitizeHousingState(
  raw: unknown,
  progress?: Pick<PersistentRpgState, 'act1Completed' | 'act2Completed'>,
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
      const clamped = clampToCottageFloor({ x, y }, fid);
      placed.push({ uid, furnitureId: fid, x: clamped.x, y: clamped.y });
      if (placed.length >= MAX_PLACED_FURNITURE) break;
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
      };
    }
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
      activeBuff = {
        id: def.id,
        remainingSec: Math.min(def.durationSec, b.remainingSec),
        totalSec: def.durationSec,
      };
    }
  }

  return {
    ownedFurniture: [...ownedSet],
    placed,
    seeds: cleanCounts(obj.seeds),
    harvests: cleanCounts(obj.harvests),
    plots,
    activeBuff,
  };
}

// ===== Furniture Decoration =====

export function buyFurniture(
  housing: HousingState,
  furnitureId: FurnitureId,
  dust: number,
  progress?: Pick<PersistentRpgState, 'act1Completed' | 'act2Completed'>,
): { ok: boolean; housing: HousingState; dustSpent: number; message: string } {
  const def = FURNITURE_MAP[furnitureId];
  if (!def) return { ok: false, housing, dustSpent: 0, message: 'Unknown furniture piece.' };
  if (housing.ownedFurniture.includes(furnitureId)) {
    return { ok: false, housing, dustSpent: 0, message: `${def.name} is already owned.` };
  }
  if (def.unlockAct === 1 && !progress?.act1Completed) {
    return { ok: false, housing, dustSpent: 0, message: 'Defeat Marcus De Rattlesnake in Act 1 to earn this trophy.' };
  }
  if (def.unlockAct === 2 && !progress?.act2Completed) {
    return { ok: false, housing, dustSpent: 0, message: 'Defeat the Bellkeeper Sentinel in Act 2 to earn this trophy.' };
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

export function placeFurniture(
  housing: HousingState,
  furnitureId: FurnitureId,
  pos: Vec2,
  uidOverride?: string,
): { ok: boolean; housing: HousingState; placed?: PlacedFurniture; message: string } {
  const def = FURNITURE_MAP[furnitureId];
  if (!def || !housing.ownedFurniture.includes(furnitureId)) {
    return { ok: false, housing, message: 'You do not own this furniture yet.' };
  }
  if (housing.placed.length >= MAX_PLACED_FURNITURE) {
    return { ok: false, housing, message: `Cottage is full (${MAX_PLACED_FURNITURE}/${MAX_PLACED_FURNITURE} pieces). Remove one first!` };
  }
  const clamped = clampToCottageFloor(pos, furnitureId);
  const uid = uidOverride ?? `f-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const piece: PlacedFurniture = { uid, furnitureId, x: clamped.x, y: clamped.y };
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
  const clamped = clampToCottageFloor(pos, target.furnitureId);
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

export function clearAllPlacedFurniture(housing: HousingState): HousingState {
  return { ...housing, placed: [] };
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
): { ok: boolean; housing: HousingState; message: string } {
  const plot = housing.plots[plotIndex];
  const seed = SEED_MAP[seedId];
  if (!plot || !seed) return { ok: false, housing, message: 'Invalid garden plot.' };
  if (plot.seedId) return { ok: false, housing, message: 'That garden bed already has a crop growing.' };
  const held = housing.seeds[seedId] ?? 0;
  if (held <= 0) return { ok: false, housing, message: `No ${seed.name} left — buy more in the Garden tab.` };
  const nextSeeds = { ...housing.seeds, [seedId]: held - 1 };
  if (nextSeeds[seedId]! <= 0) delete nextSeeds[seedId];
  const nextPlots = housing.plots.map((p) =>
    p.index === plotIndex ? { index: plotIndex, seedId, plantedAtMs: nowMs, bonusSec: 0, watered: false } : p,
  );
  return {
    ok: true,
    housing: { ...housing, seeds: nextSeeds, plots: nextPlots },
    message: `🌱 Planted ${seed.cropName} in Bed ${plotIndex + 1}!`,
  };
}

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
    p.index === plotIndex ? { ...p, watered: true, bonusSec: p.bonusSec + boost } : p,
  );
  return {
    ok: true,
    housing: { ...housing, plots: nextPlots },
    message: `💧 Watered ${SEED_MAP[plot.seedId].cropName} (-${boost}s grow time)!`,
  };
}

export function harvestPlot(
  housing: HousingState,
  plotIndex: number,
  nowMs = Date.now(),
): { ok: boolean; housing: HousingState; cropName?: string; count?: number; message: string } {
  const plot = housing.plots[plotIndex];
  if (!plot || !plot.seedId) return { ok: false, housing, message: 'Garden bed is empty.' };
  const prog = getPlotProgress(plot, nowMs);
  if (!prog.ready) {
    return { ok: false, housing, message: `${SEED_MAP[plot.seedId].cropName} needs ${Math.ceil(prog.remainingSec)}s more.` };
  }
  const seed = SEED_MAP[plot.seedId];
  const nextHarvests = {
    ...housing.harvests,
    [seed.id]: (housing.harvests[seed.id] ?? 0) + seed.yieldCount,
  };
  const nextPlots = housing.plots.map((p) =>
    p.index === plotIndex ? { index: plotIndex, seedId: null, plantedAtMs: 0, bonusSec: 0, watered: false } : p,
  );
  return {
    ok: true,
    housing: { ...housing, harvests: nextHarvests, plots: nextPlots },
    cropName: seed.cropName,
    count: seed.yieldCount,
    message: `🧺 Harvested ${seed.yieldCount}× ${seed.icon} ${seed.cropName}!`,
  };
}

export function harvestAllReadyPlots(
  housing: HousingState,
  nowMs = Date.now(),
): { housing: HousingState; harvestedCount: number; summary: string } {
  let current = housing;
  let totalPlots = 0;
  const gained: Partial<Record<SeedId, number>> = {};
  for (const plot of housing.plots) {
    if (!plot.seedId || !getPlotProgress(plot, nowMs).ready) continue;
    const seedId = plot.seedId;
    const res = harvestPlot(current, plot.index, nowMs);
    if (res.ok) {
      current = res.housing;
      totalPlots += 1;
      gained[seedId] = (gained[seedId] ?? 0) + (res.count ?? 0);
    }
  }
  const parts = (Object.entries(gained) as Array<[SeedId, number]>).map(
    ([id, n]) => `${n}× ${SEED_MAP[id].icon} ${SEED_MAP[id].cropName}`,
  );
  return {
    housing: current,
    harvestedCount: totalPlots,
    summary: parts.length > 0 ? `🧺 Harvested ${parts.join(', ')}!` : 'No garden crops are ready yet.',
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

// ===== Cooking Garden Buffs =====

export function canCookGardenRecipe(recipeId: GardenBuffId, housing: HousingState): boolean {
  const def = GARDEN_RECIPE_MAP[recipeId];
  if (!def) return false;
  return (Object.entries(def.recipe) as Array<[SeedId, number]>).every(
    ([seedId, need]) => (housing.harvests[seedId] ?? 0) >= need,
  );
}

export function cookGardenRecipe(
  recipeId: GardenBuffId,
  housing: HousingState,
): { ok: boolean; housing: HousingState; message: string } {
  const def = GARDEN_RECIPE_MAP[recipeId];
  if (!def || !canCookGardenRecipe(recipeId, housing)) {
    return { ok: false, housing, message: 'Grow and harvest the required garden ingredients first!' };
  }
  const nextHarvests = { ...housing.harvests };
  for (const [seedId, need] of Object.entries(def.recipe) as Array<[SeedId, number]>) {
    const left = (nextHarvests[seedId] ?? 0) - need;
    if (left <= 0) delete nextHarvests[seedId];
    else nextHarvests[seedId] = left;
  }
  return {
    ok: true,
    housing: {
      ...housing,
      harvests: nextHarvests,
      activeBuff: {
        id: def.id,
        remainingSec: def.durationSec,
        totalSec: def.durationSec,
      },
    },
    message: `${def.icon} Cooked ${def.name}! Active: ${def.effectText}`,
  };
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
    default:
      return stats;
  }
}

export const ALL_FURNITURE_COUNT = FURNITURE_CATALOG.length;

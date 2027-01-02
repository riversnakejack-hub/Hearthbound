import { ADMIRAL_ID } from './admiral';
import { HONEY_BADGER_ID } from './badger';
import type { DoorState } from './rooms';
import { MAX_LANTERN_GLOW_STACKS } from './stats';
import type {
  Act2RunProgress,
  Act3RunProgress,
  AreaId,
  ChestNode,
  GearItem,
  GroundLootEntity,
  HerbNode,
  MobEntity,
  RoadLantern,
  RunSnapshot,
  WorldTier,
} from './types';

/** Every area of every act. The Record makes leaving out a new area a type error, not lost progress. */
const AREA_ID_SET: Record<AreaId, true> = {
  overworld: true,
  mossy_burrow: true,
  thornback_hollow: true,
  mill_cellar: true,
  keepers_cellar: true,
  marcus_sanctum: true,
  act2_overworld: true,
  clockwork_cistern: true,
  mire_grotto: true,
  drowned_scriptorium: true,
  barnacle_vault: true,
  tangled_conservatory: true,
  sunken_belfry: true,
  rootway_deep: true,
  engine_deeps: true,
  sunken_stacks: true,
  deep_kettle: true,
  boss_rush: true,
  map_scroll: true,
  player_cottage: true,
  steeped_pasture: true,
  act3_overworld: true,
  seaglass_grotto: true,
  signal_tower: true,
  barnacle_drydock: true,
  great_lighthouse: true,
};
const AREA_IDS = Object.keys(AREA_ID_SET) as AreaId[];
const SLOTS: readonly string[] = ['weapon', 'helm', 'chest', 'boots', 'trinket'];
const RARITIES: readonly string[] = ['common', 'uncommon', 'rare', 'epic'];

interface RunArea {
  mobs: MobEntity[];
  herbs: HerbNode[];
  chests: ChestNode[];
  groundLootEntities: GroundLootEntity[];
  doors?: DoorState[];
}

type RunAreas = Record<AreaId, RunArea>;

export interface RunFlags {
  seed: number;
  heroLevel: number;
  worldTier: WorldTier;
  waystoneLit: boolean;
  shrineCleared: boolean;
  clearRewarded: boolean;
  act2?: Act2RunProgress;
  act3?: Act3RunProgress;
  doneEventIds?: string[];
  areaId?: AreaId;
  lanternGlow?: number;
}

export function captureRunSnapshot(
  areas: RunAreas,
  lanterns: readonly RoadLantern[],
  flags: RunFlags,
): RunSnapshot {
  const all = AREA_IDS.map((id) => areas[id]);
  return {
    version: 1,
    ...flags,
    litLanternIds: lanterns.filter((l) => l.lit).map((l) => l.id),
    slainMobIds: all.flatMap((a) => a.mobs.filter((m) => !m.alive).map((m) => m.id)),
    openedChestIds: all.flatMap((a) => a.chests.filter((c) => c.opened).map((c) => c.id)),
    gatheredHerbIds: all.flatMap((a) => a.herbs.filter((h) => !h.available).map((h) => h.id)),
    openedDoorIds: all.flatMap((a) => (a.doors ?? []).filter((d) => d.open).map((d) => d.id)),
    groundLoot: AREA_IDS.flatMap((areaId) =>
      areas[areaId].groundLootEntities.map(({ item, x, y }) => ({ areaId, item, x, y })),
    ),
  };
}

/** Replays a snapshot onto freshly built areas. Ids that no longer exist are ignored. */
export function applyRunSnapshot(areas: RunAreas, lanterns: readonly RoadLantern[], run: RunSnapshot): void {
  const slain = new Set(run.slainMobIds);
  // Runs saved before the gate ambush existed: nobody reaches Marcus without getting past her
  if (slain.has('marcus-de-rattlesnake')) slain.add(HONEY_BADGER_ID);
  if (slain.has('bellkeeper-sentinel')) slain.add(ADMIRAL_ID);
  const opened = new Set(run.openedChestIds);
  const gathered = new Set(run.gatheredHerbIds);
  const openDoors = new Set(run.openedDoorIds);
  const lit = new Set(run.litLanternIds);

  for (const id of AREA_IDS) {
    for (const mob of areas[id].mobs) {
      if (!slain.has(mob.id) || mob.isDummy) continue;
      mob.alive = false;
      mob.hp = 0;
      mob.dormant = false;
    }
    for (const chest of areas[id].chests) if (opened.has(chest.id)) chest.opened = true;
    for (const door of areas[id].doors ?? []) if (openDoors.has(door.id)) door.open = true;
    for (const herb of areas[id].herbs) if (gathered.has(herb.id)) herb.available = false;
  }
  for (const lantern of lanterns) if (lit.has(lantern.id)) lantern.lit = true;

  run.groundLoot.forEach(({ areaId, item, x, y }, i) => {
    areas[areaId].groundLootEntities.push({ id: `loot-restored-${i}`, item, x, y, age: 0 });
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

const isSeed = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const isLevel = (value: unknown): value is number => isSeed(value) && value >= 1;

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

function isGearItem(value: unknown): value is GearItem {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.icon === 'string' &&
    Number.isFinite(value.itemLevel) &&
    SLOTS.includes(value.slot as string) &&
    RARITIES.includes(value.rarity as string) &&
    isRecord(value.stats)
  );
}

/** Returns undefined (meaning: start a fresh run) unless the stored run is usable for this World Tier. */
export function sanitizeRunSnapshot(raw: unknown, worldTier: WorldTier): RunSnapshot | undefined {
  if (!isRecord(raw) || raw.version !== 1 || raw.worldTier !== worldTier) return undefined;
  const { seed, heroLevel } = raw;
  if (!isSeed(seed) || !isLevel(heroLevel)) return undefined;

  const groundLoot: RunSnapshot['groundLoot'] = [];
  for (const entry of Array.isArray(raw.groundLoot) ? raw.groundLoot : []) {
    if (!isRecord(entry) || !AREA_IDS.includes(entry.areaId as AreaId) || !isGearItem(entry.item)) continue;
    const { x, y } = entry;
    if (typeof x !== 'number' || !Number.isFinite(x) || typeof y !== 'number' || !Number.isFinite(y)) continue;
    groundLoot.push({ areaId: entry.areaId as AreaId, item: entry.item, x, y });
  }

  return {
    version: 1,
    seed,
    heroLevel: Math.floor(heroLevel),
    worldTier,
    waystoneLit: raw.waystoneLit === true,
    shrineCleared: raw.shrineCleared === true,
    clearRewarded: raw.clearRewarded === true,
    litLanternIds: stringList(raw.litLanternIds),
    slainMobIds: stringList(raw.slainMobIds),
    openedChestIds: stringList(raw.openedChestIds),
    gatheredHerbIds: stringList(raw.gatheredHerbIds),
    groundLoot,
    act2: isRecord(raw.act2)
      ? {
          waystoneLit: raw.act2.waystoneLit === true,
          shrineCleared: raw.act2.shrineCleared === true,
          clearRewarded: raw.act2.clearRewarded === true,
          openedFloodgateIds: stringList(raw.act2.openedFloodgateIds),
          ...(isSeed(raw.act2.seed) && isLevel(raw.act2.heroLevel)
            ? { seed: raw.act2.seed, heroLevel: Math.floor(raw.act2.heroLevel) }
            : {}),
        }
      : undefined,
    ...(isRecord(raw.act3) && isSeed(raw.act3.seed) && isLevel(raw.act3.heroLevel)
      ? {
          act3: {
            seed: raw.act3.seed,
            heroLevel: Math.floor(raw.act3.heroLevel),
            waystoneLit: raw.act3.waystoneLit === true,
            shrineCleared: raw.act3.shrineCleared === true,
            clearRewarded: raw.act3.clearRewarded === true,
          },
        }
      : {}),
    doneEventIds: stringList(raw.doneEventIds),
    openedDoorIds: stringList(raw.openedDoorIds),
    lanternGlow: isSeed(raw.lanternGlow) ? Math.min(MAX_LANTERN_GLOW_STACKS, Math.max(0, Math.floor(raw.lanternGlow))) : 0,
    ...(AREA_IDS.includes(raw.areaId as AreaId) ? { areaId: raw.areaId as AreaId } : {}),
  };
}

import { createFrontierChests, createFrontierHerbs, createFrontierMobs } from '../sim/act2Frontier';
import { createAdmiral } from '../sim/admiral';
import { ACT2_INTERIOR_AREAS } from '../sim/act2Dungeons';
import {
  ACT2_HEIGHT,
  ACT2_PORTALS,
  ACT2_WIDTH,
  createAct2Chests,
  createAct2Herbs,
  createAct2WorldMobs,
} from '../sim/act2World';
import { DEEP_KETTLE_SPEC } from '../sim/deepKettle';
import { BOSS_RUSH_SPEC } from '../sim/bossRush';
import { PLAYER_COTTAGE_SPEC } from '../sim/housing';
import { STEEPED_PASTURE_SPEC } from '../sim/jokeLevel';
import { scaleMobForWorldTier } from '../sim/difficulty';
import { INTERIOR_AREAS, OVERWORLD_PORTALS, type InteriorAreaSpec } from '../sim/dungeons';
import { createRng, type Rng } from '../sim/rng';
import type {
  ActId,
  AreaId,
  ChestNode,
  GroundLootEntity,
  HerbNode,
  MobEntity,
  PortalDef,
  SporeTrap,
  WildEvent,
  WorldTier,
} from '../sim/types';
import type { DoorState } from '../sim/rooms';
import { createDeepElite, SECOND_FLOORS } from '../sim/secondFloors';
import { createSouthlandChests, createSouthlandHerbs, createSouthlandMobs } from '../sim/southlands';
import { crownChampions, dealWilds } from '../sim/wilds';
import {
  createAct1Chests,
  createAct1Herbs,
  createAct1WorldMobs,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../sim/world';

export interface AreaRuntimeState {
  id: AreaId;
  mobs: MobEntity[];
  herbs: HerbNode[];
  chests: ChestNode[];
  groundLootEntities: GroundLootEntity[];
  portals: readonly PortalDef[];
  sporeTraps: readonly SporeTrap[];
  /** Second floors only. */
  doors?: DoorState[];
}

export type AreasMap = Record<AreaId, AreaRuntimeState>;

export const ALL_INTERIOR_SPECS: Record<Exclude<AreaId, 'overworld' | 'act2_overworld'>, InteriorAreaSpec> = {
  ...INTERIOR_AREAS,
  ...ACT2_INTERIOR_AREAS,
  ...SECOND_FLOORS,
  deep_kettle: DEEP_KETTLE_SPEC,
  boss_rush: BOSS_RUSH_SPEC,
  player_cottage: PLAYER_COTTAGE_SPEC,
  steeped_pasture: STEEPED_PASTURE_SPEC,
};

export function isAct2Area(areaId: AreaId): boolean {
  return (
    areaId === 'act2_overworld' ||
    areaId === 'clockwork_cistern' ||
    areaId === 'mire_grotto' ||
    areaId === 'drowned_scriptorium' ||
    areaId === 'barnacle_vault' ||
    areaId === 'tangled_conservatory' ||
    areaId === 'engine_deeps' ||
    areaId === 'sunken_stacks' ||
    areaId === 'sunken_belfry'
  );
}

export function isOverworldArea(areaId: AreaId): boolean {
  return areaId === 'overworld' || areaId === 'act2_overworld';
}

type Act1AreaId = 'overworld' | 'mossy_burrow' | 'thornback_hollow' | 'mill_cellar' | 'keepers_cellar' | 'rootway_deep' | 'marcus_sanctum' | 'deep_kettle' | 'boss_rush' | 'player_cottage' | 'steeped_pasture';

/** An act's areas and surprises, dealt from its own seed so that one act can start over without the other. */
export interface ActRun {
  areas: Partial<AreasMap>;
  events: WildEvent[];
}

export function createActRun(act: ActId, heroLevel: number, worldTier: WorldTier, seed: number): ActRun {
  const areas = createActAreaStates(act, heroLevel, worldTier, createRng(seed), createRng((seed ^ 0x71c5a93) >>> 0));
  const { mobs, events } = dealWilds(act, heroLevel, worldTier, seed);
  // A stream of its own, so the wilds never change which foes a saved run was built from
  const rng = createRng((seed ^ 0x2f6e2b1) >>> 0);
  for (const area of Object.values(areas)) {
    const open = isOverworldArea(area.id);
    if (area.id in SECOND_FLOORS) continue;
    if (open || rng() < 0.7) crownChampions(area.mobs, open ? 3 : 1, rng, worldTier);
  }
  for (const floor of Object.values(SECOND_FLOORS)) {
    if (floor.act === act) areas[floor.id]!.mobs.push(...createDeepElite(floor.id, heroLevel, worldTier, seed));
  }
  (act === 1 ? areas.overworld : areas.act2_overworld)!.mobs.push(...mobs);
  return { areas, events };
}

export function createAllAreaStates(heroLevel: number, worldTier: WorldTier, rng: Rng): AreasMap {
  return {
    ...createActAreaStates(1, heroLevel, worldTier, rng, createRng(1)),
    ...createActAreaStates(2, heroLevel, worldTier, rng, createRng(2)),
  } as AreasMap;
}

function createActAreaStates(act: ActId, heroLevel: number, worldTier: WorldTier, rng: Rng, deepRng: Rng): Partial<AreasMap> {
  const scaleList = (list: MobEntity[], stream = rng) => list.map((m) => scaleMobForWorldTier(m, heroLevel, worldTier, stream));
  // The second floors draw from a stream of their own, so they never change what an older run was built from
  const buildInterior = (spec: InteriorAreaSpec): AreaRuntimeState => ({
    id: spec.id,
    mobs: scaleList(spec.createMobs(), spec.id in SECOND_FLOORS ? deepRng : rng),
    herbs: spec.createHerbs(),
    chests: spec.createChests(),
    groundLootEntities: [],
    portals: spec.portals,
    sporeTraps: spec.sporeTraps,
    doors: spec.rooms?.doors.map((d) => ({ id: d.id, open: false })),
  });

  if (act === 1) {
    const oldAreas = {
      overworld: {
        id: 'overworld' as const,
        mobs: scaleList(createAct1WorldMobs()),
        herbs: [...createAct1Herbs(), ...createSouthlandHerbs()],
        chests: [...createAct1Chests(), ...createSouthlandChests()],
        groundLootEntities: [],
        portals: OVERWORLD_PORTALS,
        sporeTraps: [],
      },
      mossy_burrow: buildInterior(INTERIOR_AREAS.mossy_burrow),
      thornback_hollow: buildInterior(INTERIOR_AREAS.thornback_hollow),
      marcus_sanctum: buildInterior(INTERIOR_AREAS.marcus_sanctum),
    };
    // Dealt last from the shared stream, so runs saved before the south existed keep their other foes unchanged
    oldAreas.overworld.mobs.push(...scaleList(createSouthlandMobs()));
    return {
      ...oldAreas,
      mill_cellar: buildInterior(INTERIOR_AREAS.mill_cellar),
      keepers_cellar: buildInterior(INTERIOR_AREAS.keepers_cellar),
      rootway_deep: buildInterior(SECOND_FLOORS.rootway_deep),
      deep_kettle: buildInterior(DEEP_KETTLE_SPEC),
      boss_rush: buildInterior(BOSS_RUSH_SPEC),
      player_cottage: buildInterior(PLAYER_COTTAGE_SPEC),
      steeped_pasture: buildInterior(STEEPED_PASTURE_SPEC),
    } satisfies Pick<AreasMap, Act1AreaId>;
  }

  const oldAreas = {
    act2_overworld: {
      id: 'act2_overworld' as const,
      mobs: scaleList(createAct2WorldMobs()),
      herbs: [...createAct2Herbs(), ...createFrontierHerbs()],
      chests: [...createAct2Chests(), ...createFrontierChests()],
      groundLootEntities: [],
      portals: ACT2_PORTALS,
      sporeTraps: [],
    },
    clockwork_cistern: buildInterior(ACT2_INTERIOR_AREAS.clockwork_cistern),
    mire_grotto: buildInterior(ACT2_INTERIOR_AREAS.mire_grotto),
    drowned_scriptorium: buildInterior(ACT2_INTERIOR_AREAS.drowned_scriptorium),
    barnacle_vault: buildInterior(ACT2_INTERIOR_AREAS.barnacle_vault),
    sunken_belfry: buildInterior(ACT2_INTERIOR_AREAS.sunken_belfry),
  };
  // Dealt last, for the same reason as Act 1's south
  oldAreas.act2_overworld.mobs.push(...scaleList(createFrontierMobs()));
  const conservatory = buildInterior(ACT2_INTERIOR_AREAS.tangled_conservatory);
  oldAreas.act2_overworld.mobs.push(...scaleList([createAdmiral()]));
  return {
    ...oldAreas,
    tangled_conservatory: conservatory,
    engine_deeps: buildInterior(SECOND_FLOORS.engine_deeps),
    sunken_stacks: buildInterior(SECOND_FLOORS.sunken_stacks),
  } satisfies Omit<AreasMap, Act1AreaId>;
}

/** Returns Act 1 run mobs (preserved for backward compatibility with Act 1 tests & run snapshots). */
export function getAllRunMobs(areas: AreasMap): MobEntity[] {
  return [
    ...areas.overworld.mobs,
    ...areas.mossy_burrow.mobs,
    ...areas.thornback_hollow.mobs,
    ...areas.mill_cellar.mobs,
    ...areas.rootway_deep.mobs,
    ...areas.marcus_sanctum.mobs,
  ];
}

export function getActRunMobs(areas: AreasMap, act: ActId): MobEntity[] {
  if (act === 1) return getAllRunMobs(areas);
  return [
    ...areas.act2_overworld.mobs,
    ...areas.clockwork_cistern.mobs,
    ...areas.mire_grotto.mobs,
    ...areas.drowned_scriptorium.mobs,
    ...areas.barnacle_vault.mobs,
    ...areas.tangled_conservatory.mobs,
    ...areas.engine_deeps.mobs,
    ...areas.sunken_stacks.mobs,
    ...areas.sunken_belfry.mobs,
  ];
}

export function getAreaDimensions(areaId: AreaId): { width: number; height: number } {
  if (areaId === 'overworld') return { width: WORLD_WIDTH, height: WORLD_HEIGHT };
  if (areaId === 'act2_overworld') return { width: ACT2_WIDTH, height: ACT2_HEIGHT };
  const spec = ALL_INTERIOR_SPECS[areaId];
  return { width: spec.width, height: spec.height };
}

export function getAreaBannerInfo(areaId: AreaId): { title: string; subtitle: string } {
  if (areaId === 'overworld') {
    return { title: 'Act 1 · Misty Pinewood', subtitle: 'Outskirts, Bramblewood, Moonmoss & the Old Mill' };
  }
  if (areaId === 'act2_overworld') {
    return { title: 'Act 2 · Sunken Lantern Ruins', subtitle: 'Causeway, Amber Mire, Lily Market, Glass Gardens & Belfry' };
  }
  const spec = ALL_INTERIOR_SPECS[areaId];
  return { title: spec.name, subtitle: spec.subtitle };
}

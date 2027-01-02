import { buildScrollSpec, dealScrollFoes, type MapScroll } from '../sim/mapScrolls';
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
import { ACT3_INTERIOR_SPECS, type Act3InteriorId } from '../sim/act3Dungeons';
import {
  ACT3_HEIGHT,
  ACT3_PORTALS,
  ACT3_WIDTH,
  createAct3Chests,
  createAct3Herbs,
  createAct3WorldMobs,
} from '../sim/act3World';
import { ACT_HOMES } from '../sim/actHomes';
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

export type OutdoorAreaId = 'overworld' | 'act2_overworld' | 'act3_overworld';

export const ALL_INTERIOR_SPECS: Record<Exclude<AreaId, OutdoorAreaId>, InteriorAreaSpec> = {
  ...INTERIOR_AREAS,
  ...ACT2_INTERIOR_AREAS,
  ...SECOND_FLOORS,
  ...ACT3_INTERIOR_SPECS,
  deep_kettle: DEEP_KETTLE_SPEC,
  boss_rush: BOSS_RUSH_SPEC,
  // Redrawn by every scroll that is opened
  map_scroll: buildScrollSpec({ id: 1, dungeon: 'mossy_burrow', rules: [], reward: { kind: 'keepsakes' } }, 1),
  player_cottage: PLAYER_COTTAGE_SPEC,
  steeped_pasture: STEEPED_PASTURE_SPEC,
};

/** Lays the scroll's dungeon out. Whoever stood in the last one is gone. */
export function openScrollArea(areas: AreasMap, scroll: MapScroll, backTo: ActId, heroLevel: number, worldTier: WorldTier): InteriorAreaSpec {
  const spec = buildScrollSpec(scroll, backTo);
  ALL_INTERIOR_SPECS.map_scroll = spec;
  areas.map_scroll = {
    id: 'map_scroll',
    mobs: dealScrollFoes(scroll, heroLevel, worldTier),
    herbs: spec.createHerbs(),
    chests: spec.createChests(),
    groundLootEntities: [],
    portals: spec.portals,
    sporeTraps: spec.sporeTraps,
  };
  return spec;
}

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

export function isAct3Area(areaId: AreaId): boolean {
  return areaId === 'act3_overworld' || areaId in ACT3_INTERIOR_SPECS;
}

/** The act an area belongs to. The kettle, the cottage and the arena belong to whichever act the hero came from. */
export const getActOfArea = (areaId: AreaId): ActId => (isAct3Area(areaId) ? 3 : isAct2Area(areaId) ? 2 : 1);

export function isOverworldArea(areaId: AreaId): areaId is OutdoorAreaId {
  return areaId === 'overworld' || areaId === 'act2_overworld' || areaId === 'act3_overworld';
}

type Act3AreaId = 'act3_overworld' | Act3InteriorId;
type Act1AreaId = 'overworld' | 'mossy_burrow' | 'thornback_hollow' | 'mill_cellar' | 'keepers_cellar' | 'rootway_deep' | 'marcus_sanctum' | 'deep_kettle' | 'boss_rush' | 'map_scroll' | 'player_cottage' | 'steeped_pasture';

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
  areas[ACT_HOMES[act].area]!.mobs.push(...mobs);
  return { areas, events };
}

export function createAllAreaStates(heroLevel: number, worldTier: WorldTier, rng: Rng): AreasMap {
  return {
    ...createActAreaStates(1, heroLevel, worldTier, rng, createRng(1)),
    ...createActAreaStates(2, heroLevel, worldTier, rng, createRng(2)),
    ...createActAreaStates(3, heroLevel, worldTier, rng, createRng(3)),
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
      map_scroll: { id: 'map_scroll', mobs: [], herbs: [], chests: [], groundLootEntities: [], portals: [], sporeTraps: [] },
      player_cottage: buildInterior(PLAYER_COTTAGE_SPEC),
      steeped_pasture: buildInterior(STEEPED_PASTURE_SPEC),
    } satisfies Pick<AreasMap, Act1AreaId>;
  }

  if (act === 3) {
    return {
      act3_overworld: {
        id: 'act3_overworld' as const,
        mobs: scaleList(createAct3WorldMobs()),
        herbs: createAct3Herbs(),
        chests: createAct3Chests(),
        groundLootEntities: [],
        portals: ACT3_PORTALS,
        sporeTraps: [],
      },
      seaglass_grotto: buildInterior(ACT3_INTERIOR_SPECS.seaglass_grotto),
      signal_tower: buildInterior(ACT3_INTERIOR_SPECS.signal_tower),
      barnacle_drydock: buildInterior(ACT3_INTERIOR_SPECS.barnacle_drydock),
      great_lighthouse: buildInterior(ACT3_INTERIOR_SPECS.great_lighthouse),
    } satisfies Pick<AreasMap, Act3AreaId>;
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
  } satisfies Omit<AreasMap, Act1AreaId | Act3AreaId>;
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
  if (act === 3) {
    return [
      ...areas.act3_overworld.mobs,
      ...areas.seaglass_grotto.mobs,
      ...areas.signal_tower.mobs,
      ...areas.barnacle_drydock.mobs,
      ...areas.great_lighthouse.mobs,
    ];
  }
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
  if (areaId === 'act3_overworld') return { width: ACT3_WIDTH, height: ACT3_HEIGHT };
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
  if (areaId === 'act3_overworld') {
    return { title: 'Act 3 · Amber Tidecoast', subtitle: 'Harbor, Driftwood Piers, Tidepools, Shipwreck Reef & Causeway' };
  }
  const spec = ALL_INTERIOR_SPECS[areaId];
  return { title: spec.name, subtitle: spec.subtitle };
}

/** More or less health for everybody in these areas, in the same state as before. */
export function stretchHealth(areas: ReadonlyArray<{ mobs: MobEntity[] }>, mult: number): void {
  if (mult === 1) return;
  for (const { mobs } of areas) {
    for (const m of mobs) {
      if (m.isDummy) continue;
      m.maxHp = Math.max(1, Math.round(m.maxHp * mult));
      m.hp = m.alive ? Math.max(1, Math.round(m.hp * mult)) : m.hp;
    }
  }
}

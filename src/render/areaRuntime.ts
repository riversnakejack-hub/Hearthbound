import { ACT2_INTERIOR_AREAS } from '../sim/act2Dungeons';
import {
  ACT2_HEIGHT,
  ACT2_PORTALS,
  ACT2_WIDTH,
  createAct2Chests,
  createAct2Herbs,
  createAct2WorldMobs,
} from '../sim/act2World';
import { scaleMobForWorldTier } from '../sim/difficulty';
import { INTERIOR_AREAS, OVERWORLD_PORTALS, type InteriorAreaSpec } from '../sim/dungeons';
import type { Rng } from '../sim/rng';
import type {
  ActId,
  AreaId,
  ChestNode,
  GroundLootEntity,
  HerbNode,
  MobEntity,
  PortalDef,
  SporeTrap,
  WorldTier,
} from '../sim/types';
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
}

export type AreasMap = Record<AreaId, AreaRuntimeState>;

export const ALL_INTERIOR_SPECS: Record<Exclude<AreaId, 'overworld' | 'act2_overworld'>, InteriorAreaSpec> = {
  ...INTERIOR_AREAS,
  ...ACT2_INTERIOR_AREAS,
};

export function isAct2Area(areaId: AreaId): boolean {
  return (
    areaId === 'act2_overworld' ||
    areaId === 'clockwork_cistern' ||
    areaId === 'mire_grotto' ||
    areaId === 'drowned_scriptorium' ||
    areaId === 'barnacle_vault' ||
    areaId === 'sunken_belfry'
  );
}

export function isOverworldArea(areaId: AreaId): boolean {
  return areaId === 'overworld' || areaId === 'act2_overworld';
}

export function createAllAreaStates(heroLevel: number, worldTier: WorldTier, rng: Rng): AreasMap {
  const scaleList = (list: MobEntity[]) => list.map((m) => scaleMobForWorldTier(m, heroLevel, worldTier, rng));
  const buildInterior = (spec: InteriorAreaSpec): AreaRuntimeState => ({
    id: spec.id,
    mobs: scaleList(spec.createMobs()),
    herbs: spec.createHerbs(),
    chests: spec.createChests(),
    groundLootEntities: [],
    portals: spec.portals,
    sporeTraps: spec.sporeTraps,
  });

  return {
    overworld: {
      id: 'overworld',
      mobs: scaleList(createAct1WorldMobs()),
      herbs: createAct1Herbs(),
      chests: createAct1Chests(),
      groundLootEntities: [],
      portals: OVERWORLD_PORTALS,
      sporeTraps: [],
    },
    mossy_burrow: buildInterior(INTERIOR_AREAS.mossy_burrow),
    thornback_hollow: buildInterior(INTERIOR_AREAS.thornback_hollow),
    marcus_sanctum: buildInterior(INTERIOR_AREAS.marcus_sanctum),
    act2_overworld: {
      id: 'act2_overworld',
      mobs: scaleList(createAct2WorldMobs()),
      herbs: createAct2Herbs(),
      chests: createAct2Chests(),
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
}

/** Returns Act 1 run mobs (preserved for backward compatibility with Act 1 tests & run snapshots). */
export function getAllRunMobs(areas: AreasMap): MobEntity[] {
  return [
    ...areas.overworld.mobs,
    ...areas.mossy_burrow.mobs,
    ...areas.thornback_hollow.mobs,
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
    return { title: 'Act 1 · Misty Pinewood', subtitle: 'Campfire Sanctuary, Outskirts & Bramblewood' };
  }
  if (areaId === 'act2_overworld') {
    return { title: 'Act 2 · Sunken Lantern Ruins', subtitle: 'The Dry Pier, Drowned Causeway, Amber Mire & Belfry' };
  }
  const spec = ALL_INTERIOR_SPECS[areaId];
  return { title: spec.name, subtitle: spec.subtitle };
}

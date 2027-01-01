import { scaleMobForWorldTier } from '../sim/difficulty';
import { INTERIOR_AREAS, OVERWORLD_PORTALS } from '../sim/dungeons';
import type { Rng } from '../sim/rng';
import type {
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

export function createAllAreaStates(heroLevel: number, worldTier: WorldTier, rng: Rng): AreasMap {
  const scaleList = (list: MobEntity[]) => list.map((m) => scaleMobForWorldTier(m, heroLevel, worldTier, rng));

  const overworld: AreaRuntimeState = {
    id: 'overworld',
    mobs: scaleList(createAct1WorldMobs()),
    herbs: createAct1Herbs(),
    chests: createAct1Chests(),
    groundLootEntities: [],
    portals: OVERWORLD_PORTALS,
    sporeTraps: [],
  };

  const burrowSpec = INTERIOR_AREAS.mossy_burrow;
  const mossy_burrow: AreaRuntimeState = {
    id: 'mossy_burrow',
    mobs: scaleList(burrowSpec.createMobs()),
    herbs: burrowSpec.createHerbs(),
    chests: burrowSpec.createChests(),
    groundLootEntities: [],
    portals: burrowSpec.portals,
    sporeTraps: burrowSpec.sporeTraps,
  };

  const hollowSpec = INTERIOR_AREAS.thornback_hollow;
  const thornback_hollow: AreaRuntimeState = {
    id: 'thornback_hollow',
    mobs: scaleList(hollowSpec.createMobs()),
    herbs: hollowSpec.createHerbs(),
    chests: hollowSpec.createChests(),
    groundLootEntities: [],
    portals: hollowSpec.portals,
    sporeTraps: hollowSpec.sporeTraps,
  };

  const sanctumSpec = INTERIOR_AREAS.marcus_sanctum;
  const marcus_sanctum: AreaRuntimeState = {
    id: 'marcus_sanctum',
    mobs: scaleList(sanctumSpec.createMobs()),
    herbs: sanctumSpec.createHerbs(),
    chests: sanctumSpec.createChests(),
    groundLootEntities: [],
    portals: sanctumSpec.portals,
    sporeTraps: sanctumSpec.sporeTraps,
  };

  return {
    overworld,
    mossy_burrow,
    thornback_hollow,
    marcus_sanctum,
  };
}

export function getAllRunMobs(areas: AreasMap): MobEntity[] {
  return [
    ...areas.overworld.mobs,
    ...areas.mossy_burrow.mobs,
    ...areas.thornback_hollow.mobs,
    ...areas.marcus_sanctum.mobs,
  ];
}

export function getAreaDimensions(areaId: AreaId): { width: number; height: number } {
  if (areaId === 'overworld') return { width: WORLD_WIDTH, height: WORLD_HEIGHT };
  const spec = INTERIOR_AREAS[areaId];
  return { width: spec.width, height: spec.height };
}

export function getAreaBannerInfo(areaId: AreaId): { title: string; subtitle: string } {
  if (areaId === 'overworld') {
    return { title: 'Act 1 · Misty Pinewood', subtitle: 'Campfire Sanctuary, Outskirts & Bramblewood' };
  }
  const spec = INTERIOR_AREAS[areaId];
  return { title: spec.name, subtitle: spec.subtitle };
}

import { ACT2_ROWAN_POS, ACT2_SKIFF_POS, ACT2_STASH_POS, DRY_PIER_POS, ORIN_NPC_POS } from './act2World';
import {
  ACT3_COTTAGE_GATE_POS,
  ACT3_KETTLE_HATCH_POS,
  ACT3_ORIN_POS,
  ACT3_ROWAN_POS,
  ACT3_SKIFF_POS,
  ACT3_STASH_POS,
  HARBOR_POS,
} from './act3World';
import { KETTLE_HATCH_ACT1_POS, KETTLE_HATCH_ACT2_POS } from './deepKettle';
import { COTTAGE_GATE_ACT1_POS, COTTAGE_GATE_ACT2_POS } from './housing';
import type { ActId, AreaId, Vec2 } from './types';
import { CAMPFIRE_POS, ELDER_NPC_POS, STASH_POS } from './world';

/** Everything that differs between the acts' hubs. A new act is one more row. */
export interface ActHome {
  act: ActId;
  actName: string;
  area: AreaId;
  /** The hub's name in a sentence. */
  name: string;
  /** Where the hub's fire burns. */
  pos: Vec2;
  /** No foe follows the hero closer to the fire than this. */
  safeRadius: number;
  rowan: Vec2;
  stash: Vec2;
  orin: Vec2 | null;
  skiff: Vec2 | null;
  kettleHatch: Vec2;
  /** Where the Hearth Flask can be filled with something else. */
  flaskWell: Vec2;
  cottageGate: Vec2;
  vowShrine: Vec2;
  marketStall: Vec2;
  /** Lowest item level of gear from each source. */
  gearFrom: { chest: number; cursed: number; star: number; clear: number };
}

export const ACT_HOMES: Record<ActId, ActHome> = {
  1: {
    act: 1,
    actName: 'Misty Pinewood',
    area: 'overworld',
    name: 'Campfire Sanctuary',
    pos: CAMPFIRE_POS,
    safeRadius: 320,
    rowan: ELDER_NPC_POS,
    stash: STASH_POS,
    orin: null,
    skiff: null,
    kettleHatch: KETTLE_HATCH_ACT1_POS,
    flaskWell: { x: CAMPFIRE_POS.x + 125, y: CAMPFIRE_POS.y + 325 },
    cottageGate: COTTAGE_GATE_ACT1_POS,
    vowShrine: { x: CAMPFIRE_POS.x - 300, y: CAMPFIRE_POS.y + 150 },
    marketStall: { x: CAMPFIRE_POS.x + 342, y: CAMPFIRE_POS.y + 105 },
    gearFrom: { chest: 2, cursed: 5, star: 4, clear: 4 },
  },
  2: {
    act: 2,
    actName: 'Sunken Lantern Ruins',
    area: 'act2_overworld',
    name: 'The Dry Pier',
    pos: DRY_PIER_POS,
    safeRadius: 290,
    rowan: ACT2_ROWAN_POS,
    stash: ACT2_STASH_POS,
    orin: ORIN_NPC_POS,
    skiff: ACT2_SKIFF_POS,
    kettleHatch: KETTLE_HATCH_ACT2_POS,
    flaskWell: { x: DRY_PIER_POS.x - 4, y: DRY_PIER_POS.y - 172 },
    cottageGate: COTTAGE_GATE_ACT2_POS,
    vowShrine: { x: DRY_PIER_POS.x - 90, y: DRY_PIER_POS.y + 285 },
    marketStall: { x: DRY_PIER_POS.x + 240, y: DRY_PIER_POS.y - 195 },
    gearFrom: { chest: 12, cursed: 14, star: 13, clear: 18 },
  },
  3: {
    act: 3,
    actName: 'Amber Tidecoast',
    area: 'act3_overworld',
    name: 'Lanternkeep Harbor',
    pos: HARBOR_POS,
    safeRadius: 320,
    rowan: ACT3_ROWAN_POS,
    stash: ACT3_STASH_POS,
    orin: ACT3_ORIN_POS,
    skiff: ACT3_SKIFF_POS,
    kettleHatch: ACT3_KETTLE_HATCH_POS,
    flaskWell: { x: HARBOR_POS.x - 4, y: HARBOR_POS.y - 178 },
    cottageGate: ACT3_COTTAGE_GATE_POS,
    vowShrine: { x: HARBOR_POS.x + 105, y: HARBOR_POS.y - 300 },
    marketStall: { x: HARBOR_POS.x + 345, y: HARBOR_POS.y + 45 },
    gearFrom: { chest: 21, cursed: 23, star: 22, clear: 25 },
  },
};

/** The act whose hub lies in this area, for outdoor areas only. */
export function getOutdoorHome(area: AreaId): ActHome | null {
  return Object.values(ACT_HOMES).find((h) => h.area === area) ?? null;
}

import { ACT2_WAYSTONE_POS, DRY_PIER_POS } from './act2World';
import { FRONTIER_WAYSTONES } from './act2Frontier';
import { ACT3_WAYSTONE_POS, HARBOR_POS } from './act3World';
import type { ActId, TravelStop, Vec2 } from './types';
import { CAMPFIRE_POS, WAYSTONE_POS } from './world';

export interface WaystoneDef {
  id: string;
  act: ActId;
  name: string;
  levelLabel: string;
  pos: Vec2;
  /** The act's hub: always open. */
  home?: boolean;
  /** Lighting it is a step of the act's main quest, so it belongs to the run. Others stay lit for good. */
  quest?: boolean;
}

export const MOONMOSS_WAYSTONE_ID = 'moonmoss';
export const MILL_WAYSTONE_ID = 'old_mill';

export const WAYSTONES: readonly WaystoneDef[] = [
  { id: 'campfire', act: 1, name: 'Campfire Sanctuary', levelLabel: 'Safe Hub', pos: CAMPFIRE_POS, home: true },
  { id: 'outskirts', act: 1, name: 'Lantern Outskirts', levelLabel: 'Lv 1–3', pos: WAYSTONE_POS, quest: true },
  { id: MOONMOSS_WAYSTONE_ID, act: 1, name: 'Moonmoss Hollow', levelLabel: 'Lv 4–5', pos: { x: 760, y: 2600 } },
  { id: MILL_WAYSTONE_ID, act: 1, name: 'The Old Mill', levelLabel: 'Lv 5–6', pos: { x: 2290, y: 2745 } },
  { id: 'dry_pier', act: 2, name: 'The Dry Pier', levelLabel: 'Safe Hub', pos: DRY_PIER_POS, home: true },
  { id: 'causeway', act: 2, name: 'Drowned Causeway', levelLabel: 'Lv 11–13', pos: ACT2_WAYSTONE_POS, quest: true },
  ...FRONTIER_WAYSTONES,
  { id: 'lanternkeep_harbor', act: 3, name: 'Lanternkeep Harbor', levelLabel: 'Safe Hub', pos: HARBOR_POS, home: true },
  { id: 'driftwood_piers', act: 3, name: 'Driftwood Piers', levelLabel: 'Lv 21–24', pos: ACT3_WAYSTONE_POS, quest: true },
];

/** Waystones that stay lit across runs. */
export const LASTING_WAYSTONES: readonly WaystoneDef[] = WAYSTONES.filter((w) => !w.home && !w.quest);

export function lightWaystone(found: readonly string[], id: string): string[] {
  return found.includes(id) ? [...found] : [...found, id];
}

export function sanitizeWaystones(raw: unknown): string[] {
  return Array.isArray(raw) ? LASTING_WAYSTONES.filter((w) => raw.includes(w.id)).map((w) => w.id) : [];
}

export function getTravelStops(act: ActId, questWaystoneLit: boolean, found: readonly string[]): TravelStop[] {
  return WAYSTONES.filter((w) => w.act === act).map((w) => ({
    id: w.id,
    name: w.name,
    levelLabel: w.levelLabel,
    lit: w.home === true || (w.quest ? questWaystoneLit : found.includes(w.id)),
  }));
}

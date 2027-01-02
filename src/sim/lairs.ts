import { ACT_HOMES } from './actHomes';
import type { ActId, AreaId, MobEntity, MobKind, PortalDef, Vec2 } from './types';

export interface Lair extends Vec2 {
  /** The open country its way in is on, or where it walks about itself. */
  area: AreaId;
  act: ActId;
}

type Area = { mobs: ReadonlyArray<Pick<MobEntity, 'kind' | 'homeX' | 'homeY' | 'isSummon' | 'isWave' | 'eventId'>>; portals: readonly PortalDef[] };

const ACTS: readonly ActId[] = [1, 2, 3];

/** Where on an act's map a foe is to be found: its own spot outdoors, or the way in to the place it lives in, floors above included. */
export function findLair(areas: Partial<Record<AreaId, Area>>, kind: MobKind): Lair | null {
  for (const act of ACTS) {
    const outside = ACT_HOMES[act].area;
    const lives = (id: AreaId) => areas[id]?.mobs.find((m) => m.kind === kind && !m.isSummon && !m.isWave && !m.eventId);
    const here = lives(outside);
    if (here) return { area: outside, act, x: here.homeX, y: here.homeY };
    const seen = new Set<AreaId>([outside]);
    // Every door of the open country, and everything behind it
    for (const door of areas[outside]?.portals ?? []) {
      const open = [door.targetArea];
      for (let id = open.pop(); id; id = open.pop()) {
        if (seen.has(id)) continue;
        seen.add(id);
        if (lives(id)) return { area: outside, act, x: door.x, y: door.y };
        open.push(...(areas[id]?.portals ?? []).map((p) => p.targetArea));
      }
    }
  }
  return null;
}

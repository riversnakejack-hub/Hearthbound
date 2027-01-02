import type { ActId, Vec2 } from '../sim/types';

/** A parcel by the fire, one for every day. They wait for a hero who was away, and no day is ever asked about. */
export const MOST_PARCELS = 3;
export const PARCEL_SPOTS: Record<ActId, Vec2> = { 1: { x: 505, y: 1200 }, 2: { x: 590, y: 1490 }, 3: { x: 575, y: 1665 } };

export type ParcelKind = 'dust' | 'seeds' | 'bait' | 'key' | 'timber' | 'amber' | 'map';
export const PARCELS: ReadonlyArray<{ kind: ParcelKind; weight: number }> = [
  { kind: 'dust', weight: 4 },
  { kind: 'seeds', weight: 4 },
  { kind: 'bait', weight: 3 },
  { kind: 'key', weight: 3 },
  { kind: 'timber', weight: 3 },
  { kind: 'amber', weight: 2 },
  { kind: 'map', weight: 2 },
];

export const PARCEL_NOTES: readonly string[] = [
  '“No reason. Rowan.”',
  '“This was under the bench. It is yours now, or the bench’s.”',
  '“From Pip. It was supposed to be bigger, but I ate some.”',
  '“You looked tired yesterday. Or today. I don’t own a calendar.”',
  '“Found it, washed it, wrapped it. The washing was a mistake. Hattie.”',
  '“Return to sender.” The sender was you.',
  '“Happy Tuesday! If it is not Tuesday, save it.”',
  '“From all of us. Mostly from Orin. He wants you to know that.”',
  '“Do not shake.” It has clearly been shaken.',
  '“A gull gave me this. I didn’t ask.”',
];

/** Time away from the road stores up as rest: foes give half again as much XP until it is used up. */
export const REST = { perHour: 0.03, most: 0.6, bonus: 0.5 } as const;

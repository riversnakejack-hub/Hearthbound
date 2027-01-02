import { SIGHT_MAP, SIGHT_RANGE, SIGHTS, type Sight } from '../data/sights';
import type { ActId, Vec2 } from './types';

/** The sight the hero has just come upon for the first time, if any. */
export function findNewSight(seen: readonly string[] | undefined, act: ActId, at: Vec2): Sight | null {
  return SIGHTS.find((s) => s.act === act && !seen?.includes(s.id) && Math.hypot(s.at.x - at.x, s.at.y - at.y) < SIGHT_RANGE) ?? null;
}

export const hasSeenAll = (seen: readonly string[] | undefined, act: ActId): boolean => SIGHTS.every((s) => s.act !== act || seen?.includes(s.id));
export const countSights = (seen: readonly string[] | undefined, act?: ActId): number => SIGHTS.filter((s) => (act === undefined || s.act === act) && seen?.includes(s.id)).length;
export const cleanSights = (raw: unknown): string[] => (Array.isArray(raw) ? [...new Set(raw.filter((id): id is string => typeof id === 'string' && Object.hasOwn(SIGHT_MAP, id)))] : []);

/** Whether something tall put here would stand in front of a sight, or something small in the middle of it. */
export function spoilsSight(act: ActId, p: Vec2, spare = 30): boolean {
  return SIGHTS.some((s) => s.act === act && s.half > 0 && Math.abs(p.x - s.at.x) < s.half + spare && p.y > s.at.y - 150 - spare && p.y < s.at.y + 130);
}

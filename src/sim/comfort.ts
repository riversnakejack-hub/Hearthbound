import { FURNITURE_MAP } from '../data/housing';
import { COMFORT_LEVELS, HOME_SETS, type ComfortLevel, type HomeSet } from '../data/homeSets';
import type { HousingState } from './types';

type Placed = Pick<HousingState, 'placed'>;

const placedKinds = ({ placed }: Placed) => new Set(placed.map((p) => p.furnitureId));

/** Every different piece counts once. Ten of the same chair are still one chair. */
export function getComfort(housing: Placed): { points: number; level: ComfortLevel; next: ComfortLevel | null } {
  const points = placedKinds(housing).size;
  const at = COMFORT_LEVELS.findLastIndex((l) => points >= l.points);
  return { points, level: COMFORT_LEVELS[at], next: COMFORT_LEVELS[at + 1] ?? null };
}

/** A comfortable house makes a meal last longer, never hit harder. */
export const getMealDurationMult = (housing: Placed): number => 1 + getComfort(housing).level.mealBonus;

/** How much of a set is standing in the house right now. */
export function getSetProgress(housing: Placed, set: HomeSet): { have: number; need: number } {
  const kinds = placedKinds(housing);
  return { have: set.pieces.filter((id) => kinds.has(id)).length, need: set.pieces.length };
}

export const getHomeSet = (id: HomeSet['id']): HomeSet => HOME_SETS.find((s) => s.id === id) ?? HOME_SETS[0];

export const describeMissing = (housing: Placed, set: HomeSet): string[] => {
  const kinds = placedKinds(housing);
  return set.pieces.filter((id) => !kinds.has(id)).map((id) => FURNITURE_MAP[id].name);
};

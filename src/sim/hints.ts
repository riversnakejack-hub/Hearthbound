import { HINT_MAP, HINTS, type HintId } from '../data/hints';
import type { HintState, Vec2 } from './types';

/** New heroes start with hints on. Anyone who played before them gets a switch, not a lecture. */
export const createHintState = (on: boolean): HintState => ({ on, seen: [] });

export function sanitizeHints(raw: unknown): HintState {
  if (typeof raw !== 'object' || raw === null) return createHintState(false);
  const { on, seen } = raw as Partial<Record<keyof HintState, unknown>>;
  const known = Array.isArray(seen) ? seen.filter((id): id is HintId => typeof id === 'string' && id in HINT_MAP) : [];
  return { on: on === true, seen: [...new Set(known)] };
}

export interface HintSpot extends Vec2 {
  id: HintId;
}

export interface DueHint {
  id: HintId;
  /** What the hint is about, if it stands somewhere. */
  at?: Vec2;
}

/** The first hint in the list that is due and has not been shown. `spots` may be far away: range is checked here. */
export function pickHint(state: HintState, hero: Vec2, spots: readonly HintSpot[], moments: ReadonlySet<HintId>, inFight: boolean): DueHint | null {
  if (!state.on) return null;
  for (const hint of HINTS) {
    if (state.seen.includes(hint.id) || (inFight && !('urgent' in hint))) continue;
    if (moments.has(hint.id)) return { id: hint.id };
    if (!('range' in hint)) continue;
    let best: HintSpot | null = null;
    let bestDist: number = hint.range;
    for (const spot of spots) {
      const d = spot.id === hint.id ? Math.hypot(spot.x - hero.x, spot.y - hero.y) : Infinity;
      if (d < bestDist) [best, bestDist] = [spot, d];
    }
    if (best) return { id: hint.id, at: { x: best.x, y: best.y } };
  }
  return null;
}

export const markHintSeen = (state: HintState, id: HintId): HintState => (state.seen.includes(id) ? state : { ...state, seen: [...state.seen, id] });

/** Long enough to read at an easy pace. */
export const getHintSeconds = (id: HintId): number => Math.max(7, 3 + HINT_MAP[id].text.length / 14);

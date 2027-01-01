import type { FinaleBeatId, RoadLantern, Vec2 } from './types';
import { CAMPFIRE_POS } from './world';

export interface FinaleBeat {
  id: FinaleBeatId;
  /** Seconds before moving on by itself, or null to wait for the player. */
  durationSec: number | null;
}

/** Act 1 ending: Marcus falls, the lanterns wake, Rowan talks, and a bell tolls from Act 2. */
export const ACT1_FINALE_BEATS: readonly FinaleBeat[] = [
  { id: 'silenced', durationSec: 3.4 },
  { id: 'fade', durationSec: 0.8 },
  { id: 'lanterns', durationSec: 6.0 },
  { id: 'rowan_thanks', durationSec: null },
  { id: 'rowan_worry', durationSec: null },
  { id: 'bell', durationSec: 5.2 },
  { id: 'rowan_bell', durationSec: null },
  { id: 'card', durationSec: null },
];

export const BELL_TOLL_TIMES: readonly number[] = [0.3, 1.8, 3.3];
/** Ignores presses right after a line appears, so mashing a spell key cannot skip it unread. */
export const FINALE_MIN_READ_SEC = 0.45;
const LANTERN_PAN_START: Vec2 = { x: 2480, y: 1100 };

export interface FinaleState {
  beatIndex: number;
  elapsedSec: number;
}

export function startFinale(): FinaleState {
  return { beatIndex: 0, elapsedSec: 0 };
}

export function getFinaleBeat(state: FinaleState): FinaleBeat {
  return ACT1_FINALE_BEATS[state.beatIndex];
}

/** The player keeps control during the first beat; after that the scene owns input and the HUD. */
export function isFinaleLocked(state: FinaleState): boolean {
  return state.beatIndex > 0;
}

export function stepFinale(state: FinaleState, dt: number): FinaleState {
  const elapsedSec = state.elapsedSec + dt;
  const { durationSec } = getFinaleBeat(state);
  if (durationSec !== null && elapsedSec >= durationSec) return { beatIndex: state.beatIndex + 1, elapsedSec: 0 };
  return { ...state, elapsedSec };
}

/** Player pressed continue. Returns null once the final card is dismissed. */
export function continueFinale(state: FinaleState): FinaleState | null {
  if (getFinaleBeat(state).durationSec !== null || state.elapsedSec < FINALE_MIN_READ_SEC) return state;
  if (state.beatIndex >= ACT1_FINALE_BEATS.length - 1) return null;
  return { beatIndex: state.beatIndex + 1, elapsedSec: 0 };
}

/** Jumps to the closing card. Does nothing before the scene has taken over, or once already there. */
export function skipFinaleToCard(state: FinaleState): FinaleState {
  const last = ACT1_FINALE_BEATS.length - 1;
  if (!isFinaleLocked(state) || state.beatIndex === last) return state;
  return { beatIndex: last, elapsedSec: 0 };
}

export function countBellTolls(fromSec: number, toSec: number): number {
  return BELL_TOLL_TIMES.filter((t) => t > fromSec && t <= toSec).length;
}

function getLanternProgress(state: FinaleState): number {
  const beat = getFinaleBeat(state);
  if (beat.id !== 'lanterns') return state.beatIndex > ACT1_FINALE_BEATS.findIndex((b) => b.id === 'lanterns') ? 1 : 0;
  return Math.min(1, state.elapsedSec / ((beat.durationSec ?? 1) * 0.9));
}

/** Ids of road lanterns that should be burning by now, waking from Marcus's gate back toward camp. */
export function getFinaleLitLanterns(state: FinaleState, lanterns: readonly RoadLantern[]): string[] {
  const eastToWest = [...lanterns].sort((a, b) => b.x - a.x);
  return eastToWest.slice(0, Math.ceil(getLanternProgress(state) * eastToWest.length)).map((l) => l.id);
}

/** Camera focus while the lanterns wake; null when the camera should simply follow the hero. */
export function getFinaleCameraFocus(state: FinaleState): Vec2 | null {
  if (getFinaleBeat(state).id !== 'lanterns') return null;
  const t = getLanternProgress(state);
  const eased = t * t * (3 - 2 * t);
  return {
    x: LANTERN_PAN_START.x + (CAMPFIRE_POS.x - LANTERN_PAN_START.x) * eased,
    y: LANTERN_PAN_START.y + (CAMPFIRE_POS.y - LANTERN_PAN_START.y) * eased,
  };
}

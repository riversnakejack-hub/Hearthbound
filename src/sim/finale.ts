import { DRY_PIER_POS } from './act2World';
import { HARBOR_POS } from './act3World';
import type { ActId, AreaId, FinaleBeatId, RoadLantern, Vec2 } from './types';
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

/** Act 2 ending: the bell stops, the causeway lights up, and someone lights a lamp across the water. */
export const ACT2_FINALE_BEATS: readonly FinaleBeat[] = [
  { id: 'silenced', durationSec: 3.4 },
  { id: 'fade', durationSec: 0.8 },
  { id: 'lanterns', durationSec: 7.0 },
  { id: 'orin_quiet', durationSec: null },
  { id: 'rowan_clock', durationSec: null },
  { id: 'lighthouse', durationSec: 5.4 },
  { id: 'orin_light', durationSec: null },
  { id: 'card', durationSec: null },
];

/** Act 3 ending: the crown comes off, the harbor lights up, and the great lens turns again. */
export const ACT3_FINALE_BEATS: readonly FinaleBeat[] = ACT2_FINALE_BEATS;

interface ActFinale {
  beats: readonly FinaleBeat[];
  /** The road the camera follows while the lanterns wake, ending at camp. */
  road: readonly Vec2[];
}

const FINALES: Record<ActId, ActFinale> = {
  1: { beats: ACT1_FINALE_BEATS, road: [{ x: 2480, y: 1100 }, CAMPFIRE_POS] },
  2: {
    beats: ACT2_FINALE_BEATS,
    road: [
      { x: 3700, y: 1500 },
      { x: 2880, y: 1460 },
      { x: 2300, y: 920 },
      { x: 1500, y: 880 },
      DRY_PIER_POS,
    ],
  },
  3: {
    beats: ACT3_FINALE_BEATS,
    road: [{ x: 4060, y: 1650 }, { x: 3420, y: 1650 }, { x: 2360, y: 1280 }, { x: 1450, y: 960 }, HARBOR_POS],
  },
};

export const BELL_TOLL_TIMES: readonly number[] = [0.3, 1.8, 3.3];
/** When the lighthouse beam comes round, in seconds into its beat. */
export const LIGHT_SWEEP_TIMES: readonly number[] = [0.5, 3.0];
/** Ignores presses right after a line appears, so mashing a spell key cannot skip it unread. */
export const FINALE_MIN_READ_SEC = 0.45;

export interface FinaleState {
  act: ActId;
  beatIndex: number;
  elapsedSec: number;
  /** A later win: the story stays told, and only the closing card shows, wherever the hero stands. */
  again?: boolean;
}

/** Where each act really ends. The same bosses fight in the Boss Rush too, where the next one is already waiting. */
const FINALE_AREAS: Record<ActId, AreaId> = { 1: 'marcus_sanctum', 2: 'sunken_belfry', 3: 'great_lighthouse' };

export const isActEndedHere = (act: ActId, area: AreaId): boolean => FINALE_AREAS[act] === area;

export function startFinale(act: ActId, again = false): FinaleState {
  return { act, beatIndex: 0, elapsedSec: 0, again };
}

/** Keys still held from the fight must not pick an answer the moment the card shows. */
export function canChooseEnding(state: FinaleState): boolean {
  return getFinaleBeat(state).id === 'card' && state.elapsedSec >= FINALE_MIN_READ_SEC;
}

/** For a hero who beat the boss in an earlier sitting and never saw what came after. */
export function startFinaleLate(act: ActId): FinaleState {
  return { act, beatIndex: 0, elapsedSec: FINALES[act].beats[0].durationSec ?? 0 };
}

export function getFinaleBeat(state: FinaleState): FinaleBeat {
  return FINALES[state.act].beats[state.beatIndex];
}

/** The player keeps control during the first beat; after that the scene owns input and the HUD. */
export function isFinaleLocked(state: FinaleState): boolean {
  return state.beatIndex > 0;
}

export function stepFinale(state: FinaleState, dt: number): FinaleState {
  const elapsedSec = state.elapsedSec + dt;
  const { durationSec } = getFinaleBeat(state);
  if (durationSec !== null && elapsedSec >= durationSec) {
    const beatIndex = state.again ? FINALES[state.act].beats.length - 1 : state.beatIndex + 1;
    return { ...state, beatIndex, elapsedSec: 0 };
  }
  return { ...state, elapsedSec };
}

/** Player pressed continue. Returns null once the final card is dismissed. */
export function continueFinale(state: FinaleState): FinaleState | null {
  if (getFinaleBeat(state).durationSec !== null || state.elapsedSec < FINALE_MIN_READ_SEC) return state;
  if (state.beatIndex >= FINALES[state.act].beats.length - 1) return null;
  return { ...state, beatIndex: state.beatIndex + 1, elapsedSec: 0 };
}

/** Jumps to the closing card. Does nothing before the scene has taken over, or once already there. */
export function skipFinaleToCard(state: FinaleState): FinaleState {
  const last = FINALES[state.act].beats.length - 1;
  if (!isFinaleLocked(state) || state.beatIndex === last) return state;
  return { ...state, beatIndex: last, elapsedSec: 0 };
}

const countPassed = (times: readonly number[], fromSec: number, toSec: number) => times.filter((t) => t > fromSec && t <= toSec).length;

export function countBellTolls(fromSec: number, toSec: number): number {
  return countPassed(BELL_TOLL_TIMES, fromSec, toSec);
}

export function countLightSweeps(fromSec: number, toSec: number): number {
  return countPassed(LIGHT_SWEEP_TIMES, fromSec, toSec);
}

function getLanternProgress(state: FinaleState): number {
  const beat = getFinaleBeat(state);
  if (beat.id !== 'lanterns') return state.beatIndex > FINALES[state.act].beats.findIndex((b) => b.id === 'lanterns') ? 1 : 0;
  return Math.min(1, state.elapsedSec / ((beat.durationSec ?? 1) * 0.9));
}

/** Ids of road lanterns that should be burning by now, waking from the boss's gate back toward camp. */
export function getFinaleLitLanterns(state: FinaleState, lanterns: readonly RoadLantern[]): string[] {
  const eastToWest = [...lanterns].sort((a, b) => b.x - a.x);
  return eastToWest.slice(0, Math.ceil(getLanternProgress(state) * eastToWest.length)).map((l) => l.id);
}

/** The spot `share` of the way along a road, by distance. */
function walkAlong(road: readonly Vec2[], share: number): Vec2 {
  const legs = road.slice(1).map((to, i) => ({ from: road[i], to, length: Math.hypot(to.x - road[i].x, to.y - road[i].y) }));
  let left = share * legs.reduce((sum, l) => sum + l.length, 0);
  for (const { from, to, length } of legs) {
    if (left <= length) return { x: from.x + ((to.x - from.x) * left) / length, y: from.y + ((to.y - from.y) * left) / length };
    left -= length;
  }
  return road[road.length - 1];
}

/** Camera focus while the lanterns wake; null when the camera should simply follow the hero. */
export function getFinaleCameraFocus(state: FinaleState): Vec2 | null {
  if (getFinaleBeat(state).id !== 'lanterns') return null;
  const t = getLanternProgress(state);
  const eased = t * t * (3 - 2 * t);
  return walkAlong(FINALES[state.act].road, eased);
}

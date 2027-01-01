import { createRng, type Rng } from './rng';
import type { Vec2, WorldTier } from './types';

/**
 * ring: stepping on a plate flips it and both its neighbours; light them all.
 * echo: repeat the order the plates flash in.
 * riddle: a verse tells the order.
 */
export type PuzzleKind = 'ring' | 'echo' | 'riddle';

export interface PuzzleSpec {
  kind: PuzzleKind;
  title: string;
  hint: string;
  plates: readonly Vec2[];
  /** Riddles only: who sits at each plate. */
  names?: readonly string[];
  /** The door that opens once it is solved. */
  doorId: string;
  /** Where the verse or the hint hangs. */
  signAt: Vec2;
}

export interface PuzzleState {
  kind: PuzzleKind;
  lit: boolean[];
  /** Plates in the order they want to be pressed. Empty for a ring. */
  order: number[];
  /** How many of `order` are right so far. */
  step: number;
  solved: boolean;
}

export type PuzzlePress = 'step' | 'wrong' | 'solved' | 'nothing';

const ECHO_LENGTH: Record<WorldTier, number> = { cozy: 3, adventurer: 4, heroic: 5 };
/** Seconds each plate flashes while an echo shows its order, then a rest before it starts over. */
export const ECHO_FLASH_SEC = 0.55;
const ECHO_REST_SEC = 2.4;

const flipAround = (lit: readonly boolean[], i: number): boolean[] => {
  const n = lit.length;
  return lit.map((on, p) => (p === i || p === (i + 1) % n || p === (i + n - 1) % n ? !on : on));
};

function shuffledOrder(count: number, rng: Rng): number[] {
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

export function createPuzzle(spec: PuzzleSpec, tier: WorldTier, seed: number): PuzzleState {
  const rng = createRng(seed);
  const count = spec.plates.length;
  const base: PuzzleState = { kind: spec.kind, lit: spec.plates.map(() => false), order: [], step: 0, solved: false };
  if (spec.kind === 'ring') {
    // Undone from the finished ring, so there is always a way back: two or three different plates
    const presses = shuffledOrder(count, rng).slice(0, 2 + Math.floor(rng() * 2));
    return { ...base, lit: presses.reduce((lit, i) => flipAround(lit, i), spec.plates.map(() => true)) };
  }
  if (spec.kind === 'riddle') return { ...base, order: shuffledOrder(count, rng) };
  const order: number[] = [];
  while (order.length < ECHO_LENGTH[tier]) {
    const next = Math.floor(rng() * count) % count;
    if (next !== order[order.length - 1]) order.push(next);
  }
  return { ...base, order };
}

/** Somebody stepped on plate `i`. */
export function pressPlate(state: PuzzleState, i: number): { state: PuzzleState; press: PuzzlePress } {
  if (state.solved) return { state, press: 'nothing' };
  if (state.kind === 'ring') {
    const lit = flipAround(state.lit, i);
    const solved = lit.every(Boolean);
    return { state: { ...state, lit, solved }, press: solved ? 'solved' : 'step' };
  }
  if (state.order[state.step] !== i) {
    // A lamp that already reads stays lit: brushing past it is not a mistake
    if (state.kind === 'riddle' && state.lit[i]) return { state, press: 'nothing' };
    return { state: { ...state, step: 0, lit: state.lit.map(() => false) }, press: 'wrong' };
  }
  const step = state.step + 1;
  const solved = step === state.order.length;
  const lit = solved ? state.lit.map(() => true) : state.kind === 'riddle' ? state.lit.map((on, p) => on || p === i) : state.lit;
  return { state: { ...state, step, lit, solved }, press: solved ? 'solved' : 'step' };
}

/** Which plate an echo is flashing right now, if any. */
export function getEchoFlash(state: PuzzleState, clockSec: number): number | null {
  if (state.kind !== 'echo' || state.solved) return null;
  const at = clockSec % (state.order.length * ECHO_FLASH_SEC + ECHO_REST_SEC);
  const index = Math.floor(at / ECHO_FLASH_SEC);
  // A short gap between flashes, so the eye can count them
  return index < state.order.length && at % ECHO_FLASH_SEC < ECHO_FLASH_SEC * 0.72 ? state.order[index] : null;
}

/** The verse that gives the order away: who is first, who follows whom, and who is last. */
export function getRiddleLines(state: PuzzleState, names: readonly string[]): string[] {
  const [first, second, third, last] = state.order.map((i) => names[i]);
  return [
    `The ${last} falls asleep before the last page.`,
    `The ${second} always reads one page ahead of the ${third}.`,
    `Nobody opens a book until the ${first} has.`,
  ];
}

import { describe, expect, it } from 'vitest';
import { createPuzzle, ECHO_FLASH_SEC, getEchoFlash, getRiddleLines, pressPlate, type PuzzleSpec, type PuzzleState } from './puzzles';
import { SECOND_FLOORS } from './secondFloors';

const specOf = (kind: PuzzleSpec['kind']) => Object.values(SECOND_FLOORS).find((f) => f.puzzle?.kind === kind)!.puzzle!;
const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7919 + 3);

describe('floor puzzles', () => {
  it('ring: never starts solved, and can always be finished in three steps or fewer', () => {
    for (const seed of SEEDS) {
      const start = createPuzzle(specOf('ring'), 'cozy', seed);
      expect(start.lit.every(Boolean)).toBe(false);
      let open: PuzzleState[] = [start];
      let steps = 0;
      while (!open.some((s) => s.solved) && steps < 3) {
        open = open.flatMap((s) => s.lit.map((_, i) => pressPlate(s, i).state));
        steps++;
      }
      expect(open.some((s) => s.solved)).toBe(true);
    }
  });

  it('echo: longer on harder tiers, flashes its order, and starts over after a wrong plate', () => {
    const spec = specOf('echo');
    expect(['cozy', 'adventurer', 'heroic'].map((t) => createPuzzle(spec, t as 'cozy', 5).order.length)).toEqual([3, 4, 5]);
    for (const seed of SEEDS) {
      let state = createPuzzle(spec, 'heroic', seed);
      expect(state.order.every((p, i) => p !== state.order[i - 1])).toBe(true);
      expect(state.order.map((_, i) => getEchoFlash(state, i * ECHO_FLASH_SEC + 0.05))).toEqual(state.order);
      expect(getEchoFlash(state, state.order.length * ECHO_FLASH_SEC + 0.5)).toBeNull();
      state = pressPlate(state, state.order[0]).state;
      const wrong = spec.plates.findIndex((_, i) => i !== state.order[1]);
      expect(pressPlate(state, wrong)).toMatchObject({ press: 'wrong', state: { step: 0 } });
      for (const p of state.order.slice(1)) state = pressPlate(state, p).state;
      expect(state.solved).toBe(true);
    }
  });

  it('riddle: the verse fits exactly one order', () => {
    const spec = specOf('riddle');
    const names = spec.names!;
    const orders = [0, 1, 2, 3].flatMap((a) => [0, 1, 2, 3].flatMap((b) => [0, 1, 2, 3].flatMap((c) => [0, 1, 2, 3].map((d) => [a, b, c, d])))).filter((o) => new Set(o).size === 4);
    for (const seed of SEEDS) {
      let state = createPuzzle(spec, 'adventurer', seed);
      const verse = getRiddleLines(state, names);
      expect(orders.filter((order) => getRiddleLines({ ...state, order }, names).join() === verse.join())).toHaveLength(1);
      for (const p of state.order) state = pressPlate(state, p).state;
      expect(state.solved).toBe(true);
      expect(pressPlate(state, 0).press).toBe('nothing');
    }
  });
});

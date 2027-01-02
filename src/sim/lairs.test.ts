import { describe, expect, it } from 'vitest';
import { createAllAreaStates } from '../render/areaRuntime';
import { ACT_HOMES } from './actHomes';
import { BOSS_PAGES } from './collection';
import { findLair } from './lairs';
import { createRng } from './rng';

describe('the way to a boss', () => {
  const areas = createAllAreaStates(10, 'cozy', createRng(1));

  it('leads to every boss of the Codex that keeps to one place', () => {
    const lost = BOSS_PAGES.filter((p) => !findLair(areas, p.kind)).map((p) => p.kind);
    expect(lost).toEqual([]);
    for (const p of BOSS_PAGES) {
      const lair = findLair(areas, p.kind)!;
      expect(p.chapter.startsWith(`act${lair.act}_`), p.kind).toBe(true);
      expect(lair.area).toBe(ACT_HOMES[lair.act].area);
    }
  });
});

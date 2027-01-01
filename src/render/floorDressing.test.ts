import { describe, expect, it } from 'vitest';
import { ACT2_INTERIOR_AREAS } from '../sim/act2Dungeons';
import { INTERIOR_AREAS } from '../sim/dungeons';
import { createRng } from '../sim/rng';
import { planClutter } from './floorDressing';

describe('things lying about in dungeons', () => {
  it.each([...Object.values(INTERIOR_AREAS), ...Object.values(ACT2_INTERIOR_AREAS)].map((s) => [s.id, s] as const))('never cover a door, chest, herb or vent in %s', (_id, spec) => {
    const spots = planClutter(spec, 30, createRng(7));
    expect(spots.length).toBeGreaterThan(10);
    const things = [...spec.portals, ...spec.createChests(), ...spec.createHerbs(), ...spec.sporeTraps, ...spec.obstacles];
    for (const at of spots) {
      for (const t of things) expect(Math.hypot(t.x - at.x, t.y - at.y)).toBeGreaterThan(100);
      expect(at.x).toBeGreaterThan(120);
      expect(at.x).toBeLessThan(spec.width - 120);
    }
  });
});

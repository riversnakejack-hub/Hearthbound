import { describe, expect, it } from 'vitest';
import { createRng } from '../sim/rng';
import { getCalls, pickCall, STEPS, type Place } from './placeSounds';

describe('sounds of a place', () => {
  it('every outdoor place has a voice by day and by night, and home is left to its fire', () => {
    for (const act of [1, 2, 3] as const) for (const isNight of [false, true]) expect(getCalls({ act, isNight, isInside: false, isHome: false }).length).toBeGreaterThan(0);
    expect(getCalls({ act: 1, isNight: false, isInside: false, isHome: true })).toEqual([]);
  });

  it('calls stay short, soft and within hearing', () => {
    const rng = createRng(5);
    for (let i = 0; i < 400; i += 1) {
      const place: Place = { act: ((i % 3) + 1) as Place['act'], isNight: i % 2 === 0, isInside: i % 5 === 0, isHome: false };
      const notes = pickCall(place, rng);
      expect(notes.length).toBeGreaterThan(0);
      for (const n of notes) {
        expect(n.volume).toBeLessThanOrEqual(0.03);
        expect(n.at + n.sec).toBeLessThan(2);
        for (const f of [n.freq, n.endFreq]) expect(f > 60 && f < 6000).toBe(true);
      }
    }
  });

  it('a footstep is never louder than a soft thing falling', () => {
    for (const step of Object.values(STEPS)) expect(step.volume).toBeLessThan(0.05);
  });
});

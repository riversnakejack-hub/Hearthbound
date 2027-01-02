import { describe, expect, it } from 'vitest';
import { BITE, isInBite, startBite } from './bite';
import { capHit, getOffBalanceHealMult, getVolleyShare, isBigHit, isReeling, MAX_HIT_SHARE, softenWhileReeling } from './difficulty';
import type { WorldTier } from './types';

const TIERS: readonly WorldTier[] = ['cozy', 'adventurer', 'heroic'];
const boss = { x: 0, y: 0 };

describe('a boss bite', () => {
  it('leaves time to walk out, from wherever the hero stands', () => {
    for (const tier of TIERS) {
      for (const range of [78, 96, 120]) {
        for (let d = 46; d <= range; d += 8) {
          const hero = { x: d, y: 0 };
          const bite = startBite(boss, hero, range, tier);
          expect(isInBite(boss, bite, hero)).toBe(true);
          // Notices after 0.3 s, walks at 205 a second in whichever direction is best
          const walked = (bite.sec - 0.3) * 205;
          const ways = Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12);
          const gotOut = ways.some((a) => !isInBite(boss, bite, { x: hero.x + Math.cos(a) * walked, y: hero.y + Math.sin(a) * walked }));
          expect(gotOut, `${tier} ${range} from ${d}`).toBe(true);
        }
      }
    }
  });

  it('only bites what is in front of it', () => {
    const bite = startBite(boss, { x: 60, y: 0 }, 78, 'heroic');
    expect(isInBite(boss, bite, { x: -50, y: 0 })).toBe(false);
    expect(isInBite(boss, bite, { x: 10, y: 60 })).toBe(false);
    expect(isInBite(boss, bite, { x: -4, y: 0 })).toBe(true);
    expect(isInBite(boss, bite, { x: 78 + BITE.slack + 1, y: 0 })).toBe(false);
    // Also when the arc lies across the line where angles jump
    const left = startBite(boss, { x: -60, y: -1 }, 78, 'heroic');
    expect(isInBite(boss, left, { x: -60, y: 12 })).toBe(true);
  });

  it('never takes everything at once, on any tier', () => {
    for (const tier of TIERS) {
      expect(capHit(99_999, 500, tier)).toBe(Math.round(500 * MAX_HIT_SHARE[tier]));
      // A second mistake in a row may be the last, on Heroic only
      expect(MAX_HIT_SHARE[tier] * 2 >= 1.1).toBe(tier === 'heroic');
      expect(capHit(20, 500, tier)).toBe(20);
    }
  });

  it('counts a whole volley as one mistake', () => {
    expect([isBigHit(150, 500), isBigHit(40, 500)]).toEqual([true, false]);
    expect([isReeling(10, 10), isReeling(10, 10.4), isReeling(10, 11), isReeling(-Infinity, 0)]).toEqual([true, true, false, false]);
    // Five wheels in one moment on Heroic: hurt badly, still standing
    const wheels = capHit(9999, 500, 'heroic') + 4 * softenWhileReeling(9999, 500);
    expect(wheels).toBeLessThan(500);
  });

  it('comes quicker on harder tiers', () => {
    expect(BITE.windupSec.cozy).toBeGreaterThan(BITE.windupSec.adventurer);
    expect(BITE.windupSec.adventurer).toBeGreaterThan(BITE.windupSec.heroic);
  });
});

describe('getting hit on the harder tiers', () => {
  it('weakens own healing, up to a limit, and never on Cozy', () => {
    for (const hits of [0, 1, 5]) expect(getOffBalanceHealMult(hits, 'cozy')).toBe(1);
    expect(getOffBalanceHealMult(0, 'heroic')).toBe(1);
    expect(getOffBalanceHealMult(1, 'adventurer')).toBeCloseTo(0.7);
    expect(getOffBalanceHealMult(9, 'heroic')).toBeCloseTo(0.4);
  });

  it('counts two shots of a volley in full and lets the others graze', () => {
    const shares = Array.from({ length: 12 }, (_, i) => getVolleyShare(i));
    expect(shares.slice(0, 2)).toEqual([1, 1]);
    // Twelve at once are worth less than four
    expect(shares.reduce((a, b) => a + b, 0)).toBeLessThan(4);
  });
});

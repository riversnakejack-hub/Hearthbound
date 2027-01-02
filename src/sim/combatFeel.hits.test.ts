import { describe, expect, it } from 'vitest';
import { getSpellsForClass } from '../data/spells';
import { CRIT_MULTIPLIER, getSpellRankSpec, POWER_SHARE } from './combat';
import { getHitLevel, getHurtLevel, getUsualHit } from './combatFeel';
import type { ClassId, SpellRank } from './types';

const CLASSES: ClassId[] = ['hearth_warden', 'ember_pyromancer', 'ironbark_knight'];
const AT: Array<[SpellRank, number]> = [[1, 14], [2, 24], [3, 40], [4, 90], [5, 190]];

describe('how heavy a hit feels', () => {
  it('goes by the hero, so the first spell is a plain hit and its critical a strong one, from level 1 to 30', () => {
    for (const classId of CLASSES) {
      for (const [rank, power] of AT) {
        const usual = getUsualHit(getSpellsForClass(classId)[0], rank, power);
        expect(getHitLevel(usual, usual)).toBe(1);
        expect(getHitLevel(usual * CRIT_MULTIPLIER, usual)).toBe(2);
      }
    }
  });

  it('makes the slow fifth spell land harder than the quick first one', () => {
    for (const classId of CLASSES) {
      for (const [rank, power] of AT) {
        const spec = getSpellRankSpec(getSpellsForClass(classId)[4], rank);
        const big = (spec.minValue + spec.maxValue) / 2 + power * POWER_SHARE;
        const usual = getUsualHit(getSpellsForClass(classId)[0], rank, power);
        expect(getHitLevel(big, usual), `${classId} rank ${rank}`).toBe(2);
        expect(getHitLevel(big * CRIT_MULTIPLIER, usual)).toBe(3);
      }
    }
  });

  it('lets a hit on a shell or a small tick feel small', () => {
    expect(getHitLevel(30, 100)).toBe(0);
  });

  it('tells a nibble from a blow that costs a quarter of the health', () => {
    expect([3, 9, 18, 30].map((n) => getHurtLevel(n, 100))).toEqual([0, 1, 2, 3]);
  });
});

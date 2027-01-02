import { describe, expect, it } from 'vitest';
import { SPELL_MORPHS_BY_CLASS } from '../data/morphs';
import { canPickMorph, getActiveMorph, getLeechPerFoe, getNewMorphs, getWaitingMorphs } from './morphs';
import type { ClassId } from './types';

const CLASSES: readonly ClassId[] = ['hearth_warden', 'ember_pyromancer', 'ironbark_knight'];

describe('spell versions', () => {
  it('mend as much at level 30 as at level 5, seen as a share of the hero', () => {
    expect([300, 1000, 2000].map(getLeechPerFoe)).toEqual([7, 15, 30]);
  });

  it('open one at a time, at the same levels for every class', () => {
    for (const c of CLASSES) expect(SPELL_MORPHS_BY_CLASS[c].map((g) => g.unlockLevel)).toEqual([3, 5, 8, 25]);
  });

  it('announces each one exactly once on the way up', () => {
    for (const c of CLASSES) {
      const heard = Array.from({ length: 29 }, (_, i) => getNewMorphs(c, i + 1, i + 2)).flat();
      expect(heard.map((g) => g.slot)).toEqual(['slot2', 'slot3', 'slot5', 'slot6']);
      expect(getNewMorphs(c, 2, 8)).toHaveLength(3);
    }
  });

  it('keeps asking until something is picked', () => {
    expect(getWaitingMorphs('hearth_warden', 2, {})).toHaveLength(0);
    expect(getWaitingMorphs('hearth_warden', 5, {}).map((g) => g.slot)).toEqual(['slot2', 'slot3']);
    expect(getWaitingMorphs('hearth_warden', 8, { slot2: 'a', slot3: 'b', slot5: 'a' })).toHaveLength(0);
  });

  it('never takes away a version an older save already uses', () => {
    expect(getActiveMorph('ironbark_knight', 'slot5', 3, { slot5: 'b' })).toBe('b');
    expect(canPickMorph('ironbark_knight', 'slot5', 3, { slot5: 'b' })).toBe(true);
    expect(canPickMorph('ironbark_knight', 'slot5', 3, {})).toBe(false);
  });
});

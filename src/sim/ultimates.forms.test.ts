import { describe, expect, it } from 'vitest';
import { SPELL_MORPHS_BY_CLASS } from '../data/morphs';
import { getSpellsForClass } from '../data/spells';
import { getUltimateForm, type UltimateId } from './ultimates';
import type { ClassId } from './types';

const CLASSES: readonly ClassId[] = ['hearth_warden', 'ember_pyromancer', 'ironbark_knight'];

describe('the forms of an ultimate', () => {
  it('stays as it was for a hero who picked none', () => {
    expect(getUltimateForm('astral_hearthstorm', undefined)).toMatchObject({ extraSec: 0, healPct: 0, starSec: 0.8, meteors: 3 });
    expect(getUltimateForm('worldtree_titan', undefined)).toMatchObject({ healPct: 0.5, thornRadius: 230, thornMult: 1 });
  });

  it('gives every hero two forms that really differ', () => {
    for (const c of CLASSES) {
      const id = getSpellsForClass(c).find((s) => s.isUltimate)!.id as UltimateId;
      const plain = getUltimateForm(id, undefined);
      const options = SPELL_MORPHS_BY_CLASS[c].find((g) => g.slot === 'slot6')!.options.map((o) => getUltimateForm(id, o.choice));
      expect(options).toHaveLength(2);
      for (const o of options) expect(o).not.toEqual(plain);
      expect(options[0]).not.toEqual(options[1]);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { CLASSES } from '../data/classes';
import { SPELL_MORPHS_BY_CLASS } from '../data/morphs';
import { getSpellsForClass } from '../data/spells';
import { getTalentsForClass } from '../data/talents';
import { computeHeroStats } from './stats';
import { allocateTalentPoint } from './talents';
import type { EquipmentMap } from './types';
import { createAct1Chests, createAct1WorldMobs } from './world';

function emptyGear(): EquipmentMap {
  return { weapon: null, helm: null, chest: null, boots: null, trinket: null };
}

describe('Milestone 5B + Focused Act 1 Expansion', () => {
  it('enables all 3 classes with unique 5-spell kits, 10-node talent trees (incl. Act 2 capstones), and 3 morph pairs', () => {
    for (const id of ['hearth_warden', 'ember_pyromancer', 'ironbark_knight'] as const) {
      expect(CLASSES[id].playable).toBe(true);
      expect(getSpellsForClass(id)).toHaveLength(5);
      expect(getTalentsForClass(id)).toHaveLength(10);
      expect(SPELL_MORPHS_BY_CLASS[id]).toHaveLength(3);
    }
  });

  it('applies Ironbark Knight baseline & Bulwark talent damage mitigation properly', () => {
    let t = allocateTalentPoint('knight_hearty_plate', 8, {});
    t = allocateTalentPoint('knight_relic_hunter', 8, t);
    t = allocateTalentPoint('knight_unyielding_bulwark', 8, t);

    const stats = computeHeroStats(8, 'ironbark_knight', emptyGear(), t, 0);
    expect(stats.damageTakenMult).toBeLessThan(0.76);
    expect(stats.mendBonusPct).toBeCloseTo(0.35, 4);
  });

  it('includes the secret Hollow Lantern Stalker mini-boss and Cursed Causeway Chest in Act 1', () => {
    const mobs = createAct1WorldMobs();
    const stalker = mobs.find((m) => m.kind === 'hollow_stalker');
    expect(stalker).toBeDefined();
    expect(stalker?.tier).toBe('miniboss');

    const chests = createAct1Chests();
    expect(chests.some((c) => c.cursed)).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { getSpellsForClass } from '../data/spells';
import { rollSpellEffect } from './combat';
import { createRng } from './rng';
import { compareStats, getFormMult, getSpellNumbers, getTalentsOnSpell } from './spellFacts';
import { getFullStats } from './stats';
import { takeBackTalentPoint } from './talents';

const stats = { power: 100, maxHp: 1000, emberBonusPct: 0.24, mendBonusPct: 0.35 };
const pyro = getSpellsForClass('ember_pyromancer');

describe('what the tooltip promises', () => {
  it('is what the spell then rolls', () => {
    const rng = createRng(7);
    for (const spell of pyro.filter((s) => s.targetMode !== 'self' && !s.isUltimate)) {
      const { min, max } = getSpellNumbers(spell, 5, stats, 'b');
      for (let i = 0; i < 60; i++) {
        const { amount } = rollSpellEffect(spell, 5, stats.power, rng, 0, (1 + stats.emberBonusPct) * getFormMult(spell, 'b'));
        expect(amount).toBeGreaterThanOrEqual(min);
        expect(amount).toBeLessThanOrEqual(max);
      }
    }
  });

  it('counts the least a heal gives, and says nothing of a rank after the last', () => {
    const heal = pyro.find((s) => s.targetMode === 'self')!;
    expect(getSpellNumbers(heal, 1, { ...stats, power: 1 }, undefined).min).toBe(200);
    expect(getSpellNumbers(pyro[0], 5, stats, undefined).nextPct).toBe(0);
    expect(getSpellNumbers(pyro[0], 4, stats, undefined).nextPct).toBeGreaterThan(10);
  });

  it('finds the talents that change a spell', () => {
    expect(getTalentsOnSpell('Cinder Dart', { pyro_fan_flames: 1, pyro_ember_trail: 2, pyro_warm_draught: 1 })).toEqual(['Fan the Flames', 'Ember Trail']);
    expect(getTalentsOnSpell('Cinder Dart', { pyro_fan_flames: 0 })).toEqual([]);
  });
});

describe('a talent point taken back', () => {
  it('comes out one at a time, but never from under another talent', () => {
    const tree = { ember_kindling: 2, ember_searing_edge: 1 } as const;
    const once = takeBackTalentPoint('ember_kindling', 10, tree);
    expect(once.ember_kindling).toBe(1);
    expect(takeBackTalentPoint('ember_kindling', 10, once)).toBe(once);
    expect(takeBackTalentPoint('ember_searing_edge', 10, once)).toEqual({ ember_kindling: 1 });
    expect(takeBackTalentPoint('ember_hearthfire_fury', 10, once)).toBe(once);
  });
});

it('tells which stats are as high as they go', () => {
  const none = { critChance: 0.2, haste: 0.5, moveSpeedBonus: 0.1, passives: new Set<never>() };
  expect(getFullStats(none)).toEqual(['haste']);
  expect(getFullStats({ ...none, passives: new Set(['tideglass_haste'] as const), critChance: 0.75 })).toEqual(['critChance']);
});

it('tells what other stats would change, in spells and health', () => {
  const now = { power: 50, maxHp: 400, emberBonusPct: 0, mendBonusPct: 0, critChance: 0.2, haste: 0.1, moveSpeedBonus: 0, magicFind: 0.3 };
  const spells = getSpellsForClass('hearth_warden');
  expect(compareStats(spells, 2, () => undefined, now, now)).toEqual([]);
  const lines = compareStats(spells, 2, () => undefined, now, { ...now, power: 54, maxHp: 380 });
  expect(lines.map((l) => [l.label, l.isBetter])).toEqual([['Ember Strike', true], ['Warmth Mend', true], ['Health', false]]);
  expect(lines[2]).toMatchObject({ from: '400', to: '380' });
});

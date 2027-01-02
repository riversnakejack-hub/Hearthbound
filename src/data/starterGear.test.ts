import { expect, it } from 'vitest';
import { generateSmartLootItem } from '../sim/loot';
import { createRng } from '../sim/rng';
import { createFreshCharacterState } from '../sim/saveSlots';
import { evaluateItemUpgrade } from '../sim/stats';
import type { ClassId } from '../sim/types';
import { createStarterGear, fitStarterGear } from './items';

const HEROES: ClassId[] = ['hearth_warden', 'ember_pyromancer', 'ironbark_knight'];

it('dresses every new hero for their class, and leaves helm and trinket to be found', () => {
  for (const classId of HEROES) {
    const { equipped } = createFreshCharacterState(classId, 'cozy');
    expect(equipped).toEqual(createStarterGear(classId));
    expect([equipped.helm, equipped.trinket]).toEqual([null, null]);
  }
  expect(createStarterGear('ember_pyromancer').weapon!.name).toBe('Novice Ember Staff');
});

it('goes by the new class after a switch, and leaves found gear alone', () => {
  const worn = { ...createStarterGear('hearth_warden'), boots: null };
  expect(fitStarterGear(worn, 'ironbark_knight')).toEqual({ ...createStarterGear('ironbark_knight'), boots: null });
});

it('is beaten by whatever a level 1 foe drops, unless all it has is Magic Find', () => {
  const rng = createRng(8);
  for (const classId of HEROES) {
    for (const slot of ['weapon', 'chest', 'boots'] as const) {
      for (let i = 0; i < 300; i++) {
        const item = generateSmartLootItem({ itemLevel: 1, classId, tier: 'normal', magicFind: 0, rng, idSeed: `${i}`, forcedSlot: slot, actNumber: 1 });
        if (Object.keys(item.stats).every((s) => s === 'magicFind')) continue;
        const { verdict } = evaluateItemUpgrade(item, createStarterGear(classId)[slot], classId);
        expect(verdict, `${classId} ${slot} ${JSON.stringify(item.stats)}`).toBe('upgrade');
      }
    }
  }
});

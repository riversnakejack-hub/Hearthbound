import { expect, it } from 'vitest';
import { GAMBLE_SLOT_COSTS, getRelicCost, rollMysteryRelic } from './difficulty';
import { getSalvageDustValue } from './loot';
import { createRng } from './rng';
import type { GearSlot, WorldTier } from './types';

const SLOTS = Object.keys(GAMBLE_SLOT_COSTS) as GearSlot[];

it('starts at the old price and grows with the hero', () => {
  expect(SLOTS.map((s) => getRelicCost(s, 1))).toEqual(SLOTS.map((s) => GAMBLE_SLOT_COSTS[s]));
  expect(getRelicCost('boots', 30)).toBeGreaterThan(getRelicCost('boots', 15));
});

it('never lets a relic pay for itself: salvage gives back three quarters at most, at any level and on any tier', () => {
  const rng = createRng(9);
  for (const worldTier of ['cozy', 'adventurer', 'heroic'] as WorldTier[]) {
    for (const heroLevel of [1, 5, 10, 15, 20, 25, 30]) {
      for (const slot of SLOTS) {
        let back = 0;
        for (let i = 0; i < 400; i++) back += getSalvageDustValue(rollMysteryRelic({ slot, heroLevel, classId: 'ironbark_knight', magicFind: 0.6, worldTier, rng, idSeed: `r${i}` })) / 400;
        expect(back / getRelicCost(slot, heroLevel), `${slot} at ${heroLevel} on ${worldTier}`).toBeLessThan(0.75);
      }
    }
  }
});

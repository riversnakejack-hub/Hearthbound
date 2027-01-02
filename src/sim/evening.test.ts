import { describe, expect, it } from 'vitest';
import { VOW_SHELF } from '../data/vows';
import { BOSS_MEDALS, BOSS_PAGES } from './collection';
import { EVENING_PLANS, getEveningPlans } from './evening';
import { createDefaultSaveState } from './save';

const veteran = { ...createDefaultSaveState(), level: 30, act1Completed: true, act2Completed: true, act3Completed: true };

describe('plans for an evening', () => {
  it('waits until the last act is seen through', () => {
    expect(getEveningPlans({ ...veteran, act3Completed: false }, 5)).toEqual([]);
  });

  it('always has three, the same all day long, and everything comes round within a few days', () => {
    const seen = new Set<string>();
    for (let day = 0; day < 10; day++) {
      const plans = getEveningPlans(veteran, day);
      expect(plans).toHaveLength(EVENING_PLANS);
      expect(plans).toEqual(getEveningPlans(veteran, day));
      plans.forEach((p) => seen.add(p.icon));
    }
    expect(seen.size).toBeGreaterThanOrEqual(4);
  });

  it('never names what is done', () => {
    const bossBook = Object.fromEntries(BOSS_PAGES.map((p) => [p.kind, { sec: 60, tier: 'heroic' as const, medals: BOSS_MEDALS.map((m) => m.id) }]));
    const done = { ...veteran, codex: { ...veteran.codex, bossBook }, vows: { lit: {}, best: {}, shelf: VOW_SHELF.map((v) => v.id) }, giants: { beaten: 1, day: 7 }, deepKettle: { bestFloor: 12, totalFloorsCleared: 30 } };
    expect(getEveningPlans(done, 7).map((p) => p.name)).toEqual(['Floor 15 of the Deep Kettle']);
  });
});

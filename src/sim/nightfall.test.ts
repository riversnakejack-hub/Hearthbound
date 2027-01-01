import { describe, expect, it } from 'vitest';
import { DRY_PIER_POS } from './act2World';
import {
  canToggleNightfall,
  getNightfallAggroBonus,
  getNightfallDustReward,
  getNightfallMobDamageMult,
  getNightfallMobHpMult,
  getNightfallStatsDelta,
  isHeroInLanternLight,
  NIGHTFALL_MODIFIERS,
} from './nightfall';
import { CAMPFIRE_POS } from './world';

describe('Night Falls (Twilight/Night Mode)', () => {
  it('only allows toggling Nightfall safely inside Campfire Sanctuary or The Dry Pier', () => {
    expect(canToggleNightfall('overworld', CAMPFIRE_POS)).toBe(true);
    expect(canToggleNightfall('overworld', { x: 1800, y: 1100 })).toBe(false);
    expect(canToggleNightfall('act2_overworld', DRY_PIER_POS)).toBe(true);
    expect(canToggleNightfall('mossy_burrow', CAMPFIRE_POS)).toBe(false);
  });

  it('grants Lantern-Lit haste + Magic Find near lit road lanterns and sharpens aggro in the dark', () => {
    const lights = [{ x: 1000, y: 600, radius: NIGHTFALL_MODIFIERS.lanternLightRadius }];
    expect(isHeroInLanternLight({ x: 1080, y: 620 }, lights)).toBe(true);
    expect(isHeroInLanternLight({ x: 1400, y: 600 }, lights)).toBe(false);

    expect(getNightfallStatsDelta(false, true)).toEqual({ hasteBonus: 0, magicFindBonus: 0 });
    expect(getNightfallStatsDelta(true, true)).toEqual({
      hasteBonus: NIGHTFALL_MODIFIERS.lanternLitHasteBonus,
      magicFindBonus: NIGHTFALL_MODIFIERS.magicFindBonus,
    });
    expect(getNightfallStatsDelta(true, false)).toEqual({
      hasteBonus: 0,
      magicFindBonus: NIGHTFALL_MODIFIERS.magicFindBonus,
    });

    expect(getNightfallAggroBonus(true, true)).toBe(0);
    expect(getNightfallAggroBonus(true, false)).toBe(NIGHTFALL_MODIFIERS.aggroBonusRadius);
  });

  it('scales combat challenge and Dust rewards cleanly at Nightfall', () => {
    expect(getNightfallMobHpMult(false)).toBe(1);
    expect(getNightfallMobHpMult(true)).toBeGreaterThan(1);
    expect(getNightfallMobDamageMult(true)).toBeGreaterThan(1);
    expect(getNightfallDustReward(10, false)).toBe(10);
    expect(getNightfallDustReward(10, true)).toBe(12);
  });
});

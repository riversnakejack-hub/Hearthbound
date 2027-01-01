import { HERO_SLOW_MULT } from './encounters';
import { describe, expect, it } from 'vitest';
import {
  applyVenomStack,
  computeMarcusRattleSlamDamage,
  getMarcusRattleRadius,
  MARCUS_RATTLE_DURATION_SEC,
  stepVenomDebuff,
  VENOM_MAX_STACKS,
} from './boss';

describe('Marcus De Rattlesnake boss mechanics', () => {
  it('deals exactly 50% of hero Max HP on Rattle Enrage hit after 3s warning', () => {
    expect(MARCUS_RATTLE_DURATION_SEC).toBe(3.0);
    const radii = (['cozy', 'adventurer', 'heroic'] as const).map(getMarcusRattleRadius);
    expect(radii).toEqual([...radii].sort((x, y) => x - y));
    // Even hobbled, a hero standing on top of him can walk out with a second to spare
    expect(radii[2] / (225 * HERO_SLOW_MULT)).toBeLessThan(MARCUS_RATTLE_DURATION_SEC - 0.8);
    expect(computeMarcusRattleSlamDamage(200)).toBe(100);
    expect(computeMarcusRattleSlamDamage(170)).toBe(85);
  });

  it('caps Venom stacks fairly and ticks periodic DoT damage until expiry', () => {
    let debuff = applyVenomStack(null, 'Marcus De Rattlesnake');
    debuff = applyVenomStack(debuff, 'Marcus De Rattlesnake');
    debuff = applyVenomStack(debuff, 'Marcus De Rattlesnake');
    debuff = applyVenomStack(debuff, 'Marcus De Rattlesnake');
    expect(debuff.stacks).toBe(VENOM_MAX_STACKS);

    const step1 = stepVenomDebuff(debuff, 1.25, 200);
    expect(step1.tickDamage).toBeGreaterThan(0);
    expect(step1.tickDamage).toBeLessThan(30); // fair, survivable DoT tick
    expect(step1.next).not.toBeNull();

    const expired = stepVenomDebuff(step1.next, 10.0, 200);
    expect(expired.next).toBeNull();
  });
});

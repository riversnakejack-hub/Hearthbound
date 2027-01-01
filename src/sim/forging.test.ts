import { describe, expect, it } from 'vitest';
import { createStarterWeapon } from '../data/items';
import {
  applyHearthForge,
  canForgeItem,
  getEffectiveItemStats,
  getForgeCost,
  HEARTH_RUNES,
  MAX_FORGE_RANK,
  socketRuneOnItem,
} from './forging';
import { createRng } from './rng';
import { computeItemDpsScore } from './stats';
import type { GearItem } from './types';

describe('Hearth-Forging (+0->+5), Masterwork Crits & Hearth Runes', () => {
  it('guarantees +0->+5 forging upgrades and scales effective stats + DPS score cleanly', () => {
    let weapon: GearItem = { ...createStarterWeapon(), stats: { power: 20, critChance: 0.1 } };
    const baseScore = computeItemDpsScore(weapon, 'ember_pyromancer');

    expect(canForgeItem(weapon, 100, 10)).toBe(true);
    expect(canForgeItem(weapon, 5, 1)).toBe(false);

    const rng = createRng(9001);
    for (let i = 0; i < MAX_FORGE_RANK; i++) {
      const res = applyHearthForge(weapon, rng);
      weapon = res.item;
      expect(weapon.forgeRank).toBe(i + 1);
    }

    expect(canForgeItem(weapon, 9999, 999)).toBe(false);
    const eff = getEffectiveItemStats(weapon);
    expect(eff.power).toBeGreaterThanOrEqual(28); // 20 * 1.4 = 28+
    expect(computeItemDpsScore(weapon, 'ember_pyromancer')).toBeGreaterThan(baseScore * 1.35);
    expect(getForgeCost(0)).toEqual({ dust: 20, brass: 2 });
  });

  it('triggers 15% Masterwork Crit bonus stats over multiple forges without ever failing', () => {
    const rng = createRng(42);
    let crits = 0;
    for (let i = 0; i < 200; i++) {
      const res = applyHearthForge(createStarterWeapon(), rng);
      expect(res.item.forgeRank).toBe(1);
      if (res.masterworkTriggered) {
        crits++;
        expect(res.item.masterworkLabel).toContain('Masterwork:');
      }
    }
    expect(crits).toBeGreaterThan(10);
    expect(crits).toBeLessThan(60);
  });

  it('sockets Hearth Runes into weapon/chest/trinket and adds their stats', () => {
    expect(HEARTH_RUNES).toHaveLength(6);
    const weapon = createStarterWeapon();
    const runed = socketRuneOnItem(weapon, 'bellstrike');
    expect(runed.runeId).toBe('bellstrike');
    const eff = getEffectiveItemStats(runed);
    expect(eff.power).toBe((weapon.stats.power ?? 0) + 6);
  });
});

import { describe, expect, it } from 'vitest';
import {
  applyReforgeChoice,
  canReforgeItem,
  getReforgeCost,
  MAX_REFORGE_COST_TIER,
  REFORGE_STAT_POOL,
  rollReforgeCandidate,
} from './reforge';
import { createRng } from './rng';
import type { GearItem, StatKey } from './types';

function makeItem(overrides?: Partial<GearItem>): GearItem {
  return {
    id: 'item-test-1',
    name: 'Lantern-Forged Blade',
    slot: 'weapon',
    rarity: 'rare',
    itemLevel: 12,
    icon: '⚔️',
    stats: { power: 34, critChance: 0.085, haste: 0.06 },
    forgeRank: 2,
    runeId: 'bellstrike',
    ...overrides,
  };
}

describe("Orin's Mystic Stat Reforge", () => {
  it('exposes all canonical GearItem stat keys and gates eligibility to rare/epic items with stats', () => {
    expect(REFORGE_STAT_POOL).toEqual(['power', 'vitality', 'critChance', 'haste', 'moveSpeed', 'magicFind']);

    expect(canReforgeItem(makeItem({ rarity: 'common' }))).toBe(false);
    expect(canReforgeItem(makeItem({ rarity: 'uncommon' }))).toBe(false);
    expect(canReforgeItem(makeItem({ rarity: 'rare', stats: {} }))).toBe(false);
    expect(canReforgeItem(makeItem({ rarity: 'epic', stats: { power: 0 } }))).toBe(false);
    expect(canReforgeItem(null)).toBe(false);

    expect(canReforgeItem(makeItem({ rarity: 'rare' }))).toBe(true);
    expect(canReforgeItem(makeItem({ rarity: 'epic' }))).toBe(true);
  });

  it('scales dust and brass costs gently with prior reforges and caps cleanly', () => {
    const rare = makeItem({ rarity: 'rare' });
    const epic = makeItem({ rarity: 'epic' });

    expect(getReforgeCost(rare, 0)).toEqual({ dust: 20, brass: 2 });
    expect(getReforgeCost(rare, 1)).toEqual({ dust: 30, brass: 3 });
    expect(getReforgeCost(rare, 3)).toEqual({ dust: 50, brass: 5 });
    expect(getReforgeCost(rare, -5)).toEqual({ dust: 20, brass: 2 });
    expect(getReforgeCost(rare, Number.NaN)).toEqual({ dust: 20, brass: 2 });

    expect(getReforgeCost(epic, 0)).toEqual({ dust: 30, brass: 3 });
    expect(getReforgeCost(epic, 2)).toEqual({ dust: 50, brass: 5 });

    const cappedRare = getReforgeCost(rare, MAX_REFORGE_COST_TIER);
    expect(getReforgeCost(rare, MAX_REFORGE_COST_TIER + 50)).toEqual(cappedRare);
    expect(cappedRare).toEqual({ dust: 120, brass: 12 });
  });

  it('rolls valid, non-identical, non-NaN, non-colliding candidates across 200+ rolls', () => {
    const rng = createRng(20270101);
    const items: GearItem[] = [
      makeItem({ rarity: 'rare', itemLevel: 5, slot: 'boots', stats: { vitality: 12, moveSpeed: 0.05 } }),
      makeItem({ rarity: 'epic', itemLevel: 20, slot: 'weapon', stats: { power: 72, critChance: 0.14, haste: 0.14 } }),
      // Edge case: item already holds all 6 stats at high level near caps
      makeItem({
        rarity: 'epic',
        itemLevel: 25,
        slot: 'trinket',
        stats: { power: 60, vitality: 45, critChance: 0.14, haste: 0.14, moveSpeed: 0.15, magicFind: 0.2 },
      }),
    ];

    for (const item of items) {
      const existingKeys = Object.keys(item.stats) as StatKey[];
      for (let i = 0; i < 80; i++) {
        const targetKey = existingKeys[i % existingKeys.length];
        const otherKeys = new Set(existingKeys.filter((k) => k !== targetKey));
        const candidate = rollReforgeCandidate(item, targetKey, rng);

        expect(candidate.statKey).toBe(targetKey);
        expect(candidate.oldValue).toBe(item.stats[targetKey]);
        expect(REFORGE_STAT_POOL).toContain(candidate.newKey);
        expect(Number.isFinite(candidate.newValue)).toBe(true);
        expect(candidate.newValue).toBeGreaterThan(0);
        expect(otherKeys.has(candidate.newKey)).toBe(false);
        expect(candidate.newKey === candidate.statKey && candidate.newValue === candidate.oldValue).toBe(false);
      }
    }
  });

  it('is deterministic for identical RNG seeds', () => {
    const item = makeItem();
    const c1 = rollReforgeCandidate(item, 'haste', createRng(1337));
    const c2 = rollReforgeCandidate(item, 'haste', createRng(1337));
    expect(c1).toEqual(c2);
  });

  it('preserves item cleanly on Keep Old (zero bricking) and immutably replaces stat on Take New', () => {
    const original = makeItem({ stats: { power: 34, critChance: 0.085, haste: 0.06 } });
    const snapshot = structuredClone(original);
    const candidate = { statKey: 'haste' as StatKey, oldValue: 0.06, newKey: 'magicFind' as StatKey, newValue: 0.145 };

    // Keep Old: returns equivalent item with zero mutations
    const keptOld = applyReforgeChoice(original, candidate, false);
    expect(keptOld).toEqual(snapshot);
    expect(keptOld).not.toBe(original);
    expect(keptOld.stats).not.toBe(original.stats);
    expect(original).toEqual(snapshot);

    // Take New: removes old stat key, adds new stat key, preserves all other stats and metadata
    const tookNew = applyReforgeChoice(original, candidate, true);
    expect(original).toEqual(snapshot);
    expect(tookNew.stats.haste).toBeUndefined();
    expect(tookNew.stats.magicFind).toBe(0.145);
    expect(tookNew.stats.power).toBe(34);
    expect(tookNew.stats.critChance).toBe(0.085);
    expect(tookNew.forgeRank).toBe(2);
    expect(tookNew.runeId).toBe('bellstrike');

    // Same-key reroll updates value cleanly without losing the key
    const sameKeyCandidate = { statKey: 'power' as StatKey, oldValue: 34, newKey: 'power' as StatKey, newValue: 41 };
    const rerolledSame = applyReforgeChoice(original, sameKeyCandidate, true);
    expect(rerolledSame.stats.power).toBe(41);
    expect(rerolledSame.stats.critChance).toBe(0.085);
    expect(rerolledSame.stats.haste).toBe(0.06);

    // Defensive guard: rejects NaN or non-positive candidate values without corrupting the item
    const badCandidate = { statKey: 'haste' as StatKey, oldValue: 0.06, newKey: 'magicFind' as StatKey, newValue: Number.NaN };
    expect(applyReforgeChoice(original, badCandidate, true)).toEqual(snapshot);
  });
});

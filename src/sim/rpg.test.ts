import { describe, expect, it } from 'vitest';
import { createStarterWeapon } from '../data/items';
import { applyCampfireEnchant, generateSmartLootItem, getSalvageDustValue, rollItemRarity } from './loot';
import { createRng } from './rng';
import { compareItemStats, computeHeroStats, computeItemDpsScore, evaluateItemUpgrade } from './stats';
import { allocateTalentPoint, canAllocateTalent, getUnspentTalentPoints } from './talents';
import type { EquipmentMap } from './types';

function emptyGear(): EquipmentMap {
  return { weapon: null, helm: null, chest: null, boots: null, trinket: null };
}

describe('Hearthbound Smart-Loot, Stats & Talents', () => {
  it('keeps normal mob Epics very rare while boosting mini-boss Epic odds', () => {
    const rngNormal = createRng(1001);
    const rngBoss = createRng(1001);
    let normalEpics = 0;
    let bossEpics = 0;

    for (let i = 0; i < 1500; i++) {
      if (rollItemRarity('normal', 0, rngNormal) === 'epic') normalEpics++;
      if (rollItemRarity('miniboss', 0, rngBoss) === 'epic') bossEpics++;
    }

    expect(normalEpics).toBeLessThan(25);
    expect(bossEpics).toBeGreaterThan(normalEpics * 4);
  });

  it('generates Named Chase Epics on mini-boss epic drops', () => {
    const epic = generateSmartLootItem({
      itemLevel: 4,
      classId: 'hearth_warden',
      tier: 'miniboss',
      magicFind: 0,
      rng: createRng(77),
      idSeed: 'test-epic',
      forcedRarity: 'epic',
    });

    expect(epic.rarity).toBe('epic');
    expect(epic.passiveId).toBeDefined();
    expect(epic.passiveText).toBeTruthy();
  });

  it('computes WoW-style stat deltas accurately when comparing candidate gear', () => {
    const starter = createStarterWeapon();
    const upgrade = {
      ...starter,
      id: 'rare-blade',
      rarity: 'rare' as const,
      stats: { power: 12, vitality: 1, critChance: 0.06 },
    };

    const deltas = compareItemStats(upgrade, starter);
    const powerDelta = deltas.find((d) => d.key === 'power');
    const vitDelta = deltas.find((d) => d.key === 'vitality');
    const critDelta = deltas.find((d) => d.key === 'critChance');

    expect(powerDelta?.delta).toBe(8);
    expect(vitDelta?.delta).toBe(-1);
    expect(critDelta?.formatted).toBe('+6% Crit');
  });

  it('enforces talent tree prerequisites and reflects stats in computeHeroStats', () => {
    const hero = { level: 5, act1Completed: false, act2Completed: false };
    expect(canAllocateTalent('ember_searing_edge', hero, {})).toBe(false);
    const t1 = allocateTalentPoint('ember_kindling', hero, {});
    expect(canAllocateTalent('ember_searing_edge', hero, t1)).toBe(true);
    const t2 = allocateTalentPoint('ember_searing_edge', hero, t1);
    expect(getUnspentTalentPoints(hero, t2)).toBe(1);

    const baseStats = computeHeroStats(3, 'hearth_warden', emptyGear(), {}, 0);
    const talentedStats = computeHeroStats(3, 'hearth_warden', emptyGear(), t2, 4);
    expect(talentedStats.power).toBe(baseStats.power + 4);
    expect(talentedStats.critChance).toBeGreaterThan(baseStats.critChance);
    expect(talentedStats.magicFind).toBeCloseTo(0.2, 4);
  });

  it('salvages items into dust and enchants gear cleanly', () => {
    const starter = createStarterWeapon();
    expect(getSalvageDustValue(starter)).toBeGreaterThan(0);
    const enchanted = applyCampfireEnchant(starter, createRng(99));
    expect(enchanted.enchanted).toBe(true);
    expect(enchanted.enchantLabel).toContain('Hearth Enchant');
  });

  it('scores class-weighted DPS upgrades accurately across classes', () => {
    const starter = createStarterWeapon();
    const critHasteStaff = {
      ...starter,
      id: 'crit-haste-staff',
      rarity: 'rare' as const,
      stats: { power: 16, critChance: 0.08, haste: 0.06 },
    };
    const vitBruiserBlade = {
      ...starter,
      id: 'vit-blade',
      rarity: 'rare' as const,
      stats: { power: 12, vitality: 14, moveSpeed: 0.08 },
    };

    // Pyromancer weights Crit + Haste much higher than Knight
    expect(computeItemDpsScore(critHasteStaff, 'ember_pyromancer')).toBeGreaterThan(
      computeItemDpsScore(critHasteStaff, 'ironbark_knight'),
    );
    // Knight weights Vitality + MoveSpeed higher than Pyromancer
    expect(computeItemDpsScore(vitBruiserBlade, 'ironbark_knight')).toBeGreaterThan(
      computeItemDpsScore(vitBruiserBlade, 'ember_pyromancer'),
    );

    const up = evaluateItemUpgrade(critHasteStaff, starter, 'ember_pyromancer');
    expect(up.verdict).toBe('upgrade');
    expect(up.percentDelta).toBeGreaterThan(100);

    const down = evaluateItemUpgrade(starter, critHasteStaff, 'ember_pyromancer');
    expect(down.verdict).toBe('downgrade');
    expect(down.percentDelta).toBeLessThan(0);

    const emptySlot = evaluateItemUpgrade(starter, null, 'hearth_warden');
    expect(emptySlot.verdict).toBe('upgrade');
    expect(emptySlot.isEmptySlot).toBe(true);
    expect(emptySlot.percentDelta).toBe(100);
  });

  it('drops signature Helm & Boots Chase Epics for Old Grumblepaw and Honey Badger', () => {
    const bearEpic = generateSmartLootItem({
      itemLevel: 6,
      classId: 'ironbark_knight',
      tier: 'miniboss',
      bossKind: 'grumble_bear',
      magicFind: 0,
      rng: createRng(12),
      idSeed: 'bear-epic',
      forcedRarity: 'epic',
    });
    expect(bearEpic.slot).toBe('helm');
    expect(bearEpic.passiveId).toBe('grumble_crush');

    const badgerEpic = generateSmartLootItem({
      itemLevel: 6,
      classId: 'hearth_warden',
      tier: 'miniboss',
      bossKind: 'honey_badger',
      magicFind: 0,
      rng: createRng(12),
      idSeed: 'badger-epic',
      forcedRarity: 'epic',
    });
    expect(badgerEpic.slot).toBe('boots');
    expect(badgerEpic.passiveId).toBe('badger_erupt');
  });
});

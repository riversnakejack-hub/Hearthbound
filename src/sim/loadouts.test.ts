import { describe, expect, it } from 'vitest';
import {
  applyBuildLoadout,
  deleteBuildLoadout,
  isJunk,
  sanitizeBuildLoadouts,
  sanitizeLootFilterMode,
  saveBuildLoadout,
  shouldAutoSalvageDrop,
} from './loadouts';
import type { EquipmentMap, GearItem } from './types';

function mkItem(overrides: Partial<GearItem> & { id: string; slot: GearItem['slot'] }): GearItem {
  return {
    name: overrides.name ?? overrides.id,
    rarity: overrides.rarity ?? 'common',
    itemLevel: overrides.itemLevel ?? 10,
    icon: '/assets/icons/gear_weapon.png',
    stats: overrides.stats ?? { power: 5 },
    ...overrides,
  };
}

const STRONG_EQ: EquipmentMap = {
  weapon: mkItem({ id: 'eq-w', slot: 'weapon', rarity: 'rare', stats: { power: 40, critChance: 0.08 } }),
  helm: mkItem({ id: 'eq-h', slot: 'helm', rarity: 'rare', stats: { power: 18, vitality: 14 } }),
  chest: null,
  boots: null,
  trinket: null,
};

describe('Cozy Loot Filter & Build Loadouts (Phase 1C)', () => {
  it('auto-salvages only lower-rarity non-upgrade, non-collectible drops when slot is filled', () => {
    const weakCommon = mkItem({ id: 'w-c', slot: 'weapon', rarity: 'common', stats: { power: 4 } });
    const weakUncommon = mkItem({ id: 'w-u', slot: 'weapon', rarity: 'uncommon', stats: { power: 8 } });
    const strongUncommon = mkItem({ id: 'w-u-up', slot: 'weapon', rarity: 'uncommon', stats: { power: 90 } });
    const emptySlotCommon = mkItem({ id: 'c-c', slot: 'chest', rarity: 'common', stats: { vitality: 4 } });
    const setItem = mkItem({ id: 'r-set', slot: 'weapon', rarity: 'rare', setId: 'honey_thief', stats: { power: 2 } });
    const epicDrop = mkItem({ id: 'e-1', slot: 'weapon', rarity: 'epic', passiveId: 'bramble_echo', stats: { power: 2 } });

    expect(shouldAutoSalvageDrop(weakCommon, 'off', STRONG_EQ, 'hearth_warden')).toBe(false);
    expect(shouldAutoSalvageDrop(weakCommon, 'common', STRONG_EQ, 'hearth_warden')).toBe(true);
    expect(shouldAutoSalvageDrop(weakUncommon, 'common', STRONG_EQ, 'hearth_warden')).toBe(false);
    expect(shouldAutoSalvageDrop(weakUncommon, 'uncommon', STRONG_EQ, 'hearth_warden')).toBe(true);

    // Protects upgrades, empty slots, collectibles, and epics
    expect(shouldAutoSalvageDrop(strongUncommon, 'uncommon', STRONG_EQ, 'hearth_warden')).toBe(false);
    expect(shouldAutoSalvageDrop(emptySlotCommon, 'uncommon', STRONG_EQ, 'hearth_warden')).toBe(false);
    expect(shouldAutoSalvageDrop(setItem, 'uncommon', STRONG_EQ, 'hearth_warden')).toBe(false);
    expect(shouldAutoSalvageDrop(epicDrop, 'uncommon', STRONG_EQ, 'hearth_warden')).toBe(false);
    expect(sanitizeLootFilterMode('uncommon')).toBe('uncommon');
    expect(sanitizeLootFilterMode('bogus')).toBe('off');
  });

  it('never calls an upgrade junk, nor what fills an empty slot', () => {
    const isIt = (item: GearItem, locked: string[] = []) => isJunk(item, STRONG_EQ, 'ember_pyromancer', locked);
    expect(isIt(mkItem({ id: 'up', slot: 'weapon', stats: { power: 90 } }))).toBe(false);
    expect(isIt(mkItem({ id: 'first', slot: 'boots', stats: { power: 1 } }))).toBe(false);
    expect(isIt(mkItem({ id: 'rare', slot: 'weapon', rarity: 'rare', stats: { power: 1 } }))).toBe(false);
    expect(isIt(mkItem({ id: 'old', slot: 'weapon', stats: { power: 1 } }))).toBe(true);
    expect(isIt(mkItem({ id: 'old', slot: 'weapon', stats: { power: 1 } }), ['old'])).toBe(false);
  });

  it('saves, swaps, preserves item uniqueness, and deletes build loadouts cleanly', () => {
    const bossSword = mkItem({ id: 'boss-sword', slot: 'weapon', rarity: 'epic', stats: { power: 55 } });
    const farmSword = mkItem({ id: 'farm-sword', slot: 'weapon', rarity: 'rare', stats: { power: 40, moveSpeed: 0.1 } });
    const eqBoss: EquipmentMap = { ...STRONG_EQ, weapon: bossSword };

    const { loadouts, saved } = saveBuildLoadout([], 0, 'Heroic Boss', {
      classId: 'hearth_warden',
      equipped: eqBoss,
      talents: { ember_kindling: 3 },
      spellMorphs: { slot2: 'a' },
      transmog: { helm: 'tmog_teacosy_crown' },
    });
    expect(loadouts).toHaveLength(1);
    expect(saved.equippedIds.weapon).toBe('boss-sword');

    // Now hero switches to speed-farm gear + different morphs, then loads Heroic Boss back
    const res = applyBuildLoadout(saved, {
      classId: 'hearth_warden',
      equipped: { ...STRONG_EQ, weapon: farmSword },
      bag: [bossSword],
      talents: { briar_swift_roots: 3 },
      spellMorphs: { slot2: 'b' },
      transmog: {},
    });
    expect(res.ok).toBe(true);
    expect(res.swappedCount).toBe(1);
    expect(res.missingCount).toBe(0);
    expect(res.equipped.weapon?.id).toBe('boss-sword');
    expect(res.bag.map((i) => i.id)).toEqual(['farm-sword']);
    expect(res.talents).toEqual({ ember_kindling: 3 });
    expect(res.spellMorphs).toEqual({ slot2: 'a' });
    expect(res.transmog).toEqual({ helm: 'tmog_teacosy_crown' });

    // Rejects wrong class cleanly
    const wrongClass = applyBuildLoadout(saved, {
      classId: 'ember_pyromancer',
      equipped: eqBoss,
      bag: [],
      talents: {},
      spellMorphs: {},
      transmog: {},
    });
    expect(wrongClass.ok).toBe(false);

    // Sanitization & deletion
    expect(sanitizeBuildLoadouts([...loadouts, null, { bad: true }])).toHaveLength(1);
    expect(deleteBuildLoadout(loadouts, saved.id)).toEqual([]);
  });
});

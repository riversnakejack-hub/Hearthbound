import { describe, expect, it } from 'vitest';
import { createStarterWeapon } from '../data/items';
import {
  BAG_MAX_SLOTS,
  computeDpsMeterSnapshot,
  moveBagToStash,
  moveStashToBag,
  orderBag,
  salvageNonUpgrades,
  sortGearItems,
  STASH_MAX_SLOTS,
  toggleItemLock,
} from './inventory';
import type { EquipmentMap, GearItem } from './types';

function makeItem(id: string, slot: GearItem['slot'], rarity: GearItem['rarity'], power: number): GearItem {
  return {
    id,
    name: `Test ${id}`,
    slot,
    rarity,
    itemLevel: 5,
    icon: '/assets/icons/gear-weapon.png',
    stats: { power },
  };
}

describe('Inventory, Town Stash, Item Locks & DPS Meter', () => {
  it('supports 30-slot bag and 48-slot stash transfers with capacity checks', () => {
    expect(BAG_MAX_SLOTS).toBe(30);
    expect(STASH_MAX_SLOTS).toBe(48);

    const a = makeItem('a', 'weapon', 'rare', 15);
    const deposited = moveBagToStash([a], [], 'a', 48);
    expect(deposited.bag).toHaveLength(0);
    expect(deposited.stash).toHaveLength(1);
    expect(deposited.full).toBe(false);

    const withdrawn = moveStashToBag([], deposited.stash, 'a', 30);
    expect(withdrawn.bag).toHaveLength(1);
    expect(withdrawn.stash).toHaveLength(0);

    const blocked = moveBagToStash([a], [makeItem('x', 'helm', 'common', 2)], 'a', 1);
    expect(blocked.full).toBe(true);
    expect(blocked.moved).toBeNull();
  });

  it('protects locked items and upgrades during Salvage Downgrades', () => {
    const equippedWeapon = makeItem('eq', 'weapon', 'rare', 14);
    const equipped: EquipmentMap = {
      weapon: equippedWeapon,
      helm: makeItem('eq-h', 'helm', 'rare', 10),
      chest: null,
      boots: null,
      trinket: null,
    };

    const weakUnlocked = makeItem('weak', 'weapon', 'uncommon', 6);
    const weakLocked = makeItem('locked-epic', 'weapon', 'epic', 10);
    const realUpgrade = makeItem('strong', 'weapon', 'epic', 24);
    const emptySlotItem = makeItem('new-chest', 'chest', 'common', 4);

    const locks = toggleItemLock([], weakLocked.id);
    const res = salvageNonUpgrades([weakUnlocked, weakLocked, realUpgrade, emptySlotItem], equipped, 'ember_pyromancer', locks);

    expect(res.salvagedCount).toBe(1);
    expect(res.gainedDust).toBeGreaterThan(0);
    expect(res.kept.map((i) => i.id)).toEqual(['locked-epic', 'strong', 'new-chest']);
  });

  it('sorts gear cleanly by slot, rarity, and DPS score', () => {
    const sorted = sortGearItems(
      [
        makeItem('trinket-rare', 'trinket', 'rare', 10),
        makeItem('weap-common', 'weapon', 'common', 5),
        makeItem('weap-epic', 'weapon', 'epic', 22),
      ],
      'hearth_warden',
    );
    expect(sorted.map((i) => i.id)).toEqual(['weap-epic', 'weap-common', 'trinket-rare']);
  });

  it('computes rolling DPS, total damage, and peak hit and expires when idle', () => {
    const events = [
      { timestampMs: 1000, amount: 40 },
      { timestampMs: 2000, amount: 95 },
      { timestampMs: 3000, amount: 65 },
    ];
    const snap = computeDpsMeterSnapshot(events, 4000, 6000);
    expect(snap).not.toBeNull();
    expect(snap?.totalDamage).toBe(200);
    expect(snap?.peakHit).toBe(95);
    expect(snap?.dps).toBe(100); // 200 dmg over 2.0s

    const split = computeDpsMeterSnapshot([
      { timestampMs: 1000, amount: 30, spellId: 'ember_strike' },
      { timestampMs: 1500, amount: 60, spellId: 'hearthbolt' },
      { timestampMs: 2000, amount: 10 },
      { timestampMs: 2500, amount: 20, spellId: 'ember_strike' },
    ], 3000);
    expect(split?.bySpell).toEqual([
      { spellId: 'hearthbolt', damage: 60, pct: 50 },
      { spellId: 'ember_strike', damage: 50, pct: 42 },
      { spellId: null, damage: 10, pct: 8 },
    ]);

    const expired = computeDpsMeterSnapshot(events, 12000, 6000);
    expect(expired).toBeNull();

    // Ensure starter weapon stays valid
    expect(createStarterWeapon().slot).toBe('weapon');
  });

  it('shows the backpack in the order asked for and leaves the real one alone', () => {
    const bag = [makeItem('a', 'boots', 'common', 4), makeItem('b', 'weapon', 'rare', 2), makeItem('c', 'helm', 'epic', 9), makeItem('d', 'weapon', 'common', 7)];
    const gains: Record<string, number> = { a: 5, b: -10, c: 40, d: 12 };
    const ids = (order: Parameters<typeof orderBag>[1]) => orderBag(bag, order, (i) => gains[i.id]).map((i) => i.id).join('');
    expect(ids('found')).toBe('abcd');
    expect(ids('best')).toBe('cdab');
    expect(ids('slot')).toBe('dbca');
    expect(ids('rarity')).toBe('cbda');
    expect(bag.map((i) => i.id).join('')).toBe('abcd');
  });
});

import { describe, expect, it } from 'vitest';
import { GEAR_SETS, RUNE_PAIRS } from '../data/relics';
import { getSwapPowers } from './swapWords';
import type { EquipmentMap, GearItem, GearSlot } from './types';

const piece = (slot: GearSlot, over: Partial<GearItem> = {}): GearItem => ({ id: slot, name: `Plain ${slot}`, slot, rarity: 'rare', itemLevel: 10, requiredLevel: 1, stats: { power: 1 }, icon: '', ...over }) as GearItem;
const nothing: EquipmentMap = { weapon: null, helm: null, chest: null, boots: null, trinket: null };

describe('what a swap costs', () => {
  it('names the power of an epic that would come off', () => {
    const worn = { ...nothing, weapon: piece('weapon', { name: 'Old Bell', passiveId: 'bellkeeper_toll' }) };
    expect(getSwapPowers(piece('weapon'), worn, 'hearth_warden')).toEqual({ won: [], lost: ['the power of Old Bell'] });
    expect(getSwapPowers(piece('weapon', { name: 'New Bell', passiveId: 'bellkeeper_toll' }), worn, 'hearth_warden')).toEqual({ won: [], lost: [] });
  });

  it('notices a set bonus won and lost', () => {
    const set = GEAR_SETS[0];
    const [a, b] = Object.keys(set.pieces) as GearSlot[];
    const one = { ...nothing, [a]: piece(a, { setId: set.id }) };
    const second = piece(b, { setId: set.id });
    expect(getSwapPowers(second, one, 'hearth_warden').won).toEqual([`the 2-piece bonus of ${set.name}`]);
    expect(getSwapPowers(piece(b), { ...one, [b]: second }, 'hearth_warden').lost).toEqual([`the 2-piece bonus of ${set.name}`]);
  });

  it('warns about a rune, and about the pair it belonged to', () => {
    const [x, y] = RUNE_PAIRS[0].runes;
    const worn = { ...nothing, weapon: piece('weapon', { runeId: x }), chest: piece('chest', { runeId: y }) };
    const { lost } = getSwapPowers(piece('weapon'), worn, 'hearth_warden');
    expect(lost).toHaveLength(2);
    expect(lost[0]).toContain(RUNE_PAIRS[0].name);
  });
});

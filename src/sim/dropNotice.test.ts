import { describe, expect, it } from 'vitest';
import { CARD_HOLDS_MS, getDropWeight, getLiesSec, nextDropCard } from './dropNotice';
import type { GearItem, ItemRarity } from './types';

const piece = (rarity: ItemRarity, extra: Partial<GearItem> = {}): GearItem => ({ id: rarity, name: rarity, slot: 'boots', rarity, itemLevel: 5, icon: '', stats: {}, sourceLabel: '', ...extra });

describe('noticing a drop', () => {
  it('lets the better piece lie longer, and nothing so long that it is in the way', () => {
    const inOrder = [piece('common'), piece('uncommon'), piece('rare'), piece('rare', { setId: 'x' as GearItem['setId'] }), piece('epic')];
    const weights = inOrder.map(getDropWeight);
    expect(weights).toEqual([...weights].sort((a, b) => a - b));
    const secs = inOrder.map(getLiesSec);
    expect(secs).toEqual([...secs].sort((a, b) => a - b));
    expect(Math.max(...secs)).toBeLessThanOrEqual(2);
  });

  it('does not let a plain boot wipe away the card of an epic', () => {
    const epic = nextDropCard(null, piece('epic'), 0);
    expect(nextDropCard(epic, piece('common'), 500)).toBe(epic);
    expect(nextDropCard(epic, piece('epic', { id: 'other' }), 500).item.id).toBe('other');
    expect(nextDropCard(epic, piece('common'), CARD_HOLDS_MS).item.rarity).toBe('common');
    expect(nextDropCard(nextDropCard(null, piece('common'), 0), piece('rare'), 100).item.rarity).toBe('rare');
  });
});

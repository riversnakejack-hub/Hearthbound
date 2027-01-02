import { generateSmartLootItem } from './loot';
import { createRng } from './rng';
import type { ActId, ClassId, EquipmentMap, GearSlot } from './types';

const SLOTS: readonly GearSlot[] = ['weapon', 'helm', 'chest', 'boots', 'trinket'];

/** What a hero who picks up whatever drops is likely to wear at this level: rares, without sets, runes or forging. For dev tools and balance tests. */
export function makeEverydayGear(classId: ClassId, level: number, act: ActId, seed = 1): EquipmentMap {
  const rng = createRng(seed * 7919 + level);
  const gear: EquipmentMap = { weapon: null, helm: null, chest: null, boots: null, trinket: null };
  for (const slot of SLOTS) {
    const { setId: _set, spellPower: _power, ...plain } = generateSmartLootItem({
      itemLevel: level,
      classId,
      tier: 'normal',
      magicFind: 0,
      rng,
      idSeed: `everyday-${seed}-${slot}`,
      forcedSlot: slot,
      forcedRarity: 'rare',
      actNumber: act,
    });
    gear[slot] = plain;
  }
  return gear;
}

import { generateSmartLootItem } from './loot';
import { createRng } from './rng';
import { computeItemDpsScore } from './stats';
import type { ActId, ClassId, EquipmentMap, GearSlot } from './types';

const SLOTS: readonly GearSlot[] = ['weapon', 'helm', 'chest', 'boots', 'trinket'];

/** A hero finds more than one piece for each slot, and keeps the better one. */
const FINDS_PER_SLOT = 2;

/** What a hero is likely to wear at this level: rares, without sets, runes or forging. For dev tools and balance tests. */
export function makeEverydayGear(classId: ClassId, level: number, act: ActId, seed = 1, rares: readonly GearSlot[] = SLOTS): EquipmentMap {
  const rng = createRng(seed * 7919 + level);
  const gear: EquipmentMap = { weapon: null, helm: null, chest: null, boots: null, trinket: null };
  for (const slot of SLOTS) {
    const finds = Array.from({ length: FINDS_PER_SLOT }, (_, i) => {
      const { setId: _set, spellPower: _power, ...plain } = generateSmartLootItem({
      itemLevel: level,
      classId,
      tier: 'normal',
      magicFind: 0,
      rng,
      idSeed: `everyday-${seed}-${slot}-${i}`,
      forcedSlot: slot,
      forcedRarity: rares.includes(slot) ? 'rare' : 'uncommon',
      actNumber: act,
    });
      return plain;
    });
    gear[slot] = finds.reduce((best, item) => (computeItemDpsScore(item, classId) > computeItemDpsScore(best, classId) ? item : best));
  }
  return gear;
}

/** What the story has given a hero by this point the first time through: about three rares, the rest green. */
export const makeFirstRunGear = (classId: ClassId, itemLevel: number, act: ActId): EquipmentMap =>
  makeEverydayGear(classId, itemLevel, act, 1, act === 3 ? ['weapon', 'helm', 'chest', 'trinket'] : ['weapon', 'chest', 'trinket']);

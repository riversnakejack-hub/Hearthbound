import { SPELL_MORPHS_BY_CLASS, type SpellMorphGroup } from '../data/morphs';
import type { ClassId, SpellMorphChoice, SpellMorphSelections, SpellMorphSlot } from './types';

/** Opens at its level. A version picked before the milestones were spread out stays the hero's. */
export function isMorphUnlocked(group: Pick<SpellMorphGroup, 'slot' | 'unlockLevel'>, level: number, chosen: SpellMorphSelections): boolean {
  return level >= group.unlockLevel || chosen[group.slot] !== undefined;
}

const findGroup = (classId: ClassId, slot: SpellMorphSlot) => SPELL_MORPHS_BY_CLASS[classId].find((g) => g.slot === slot);

export function canPickMorph(classId: ClassId, slot: SpellMorphSlot, level: number, chosen: SpellMorphSelections): boolean {
  const group = findGroup(classId, slot);
  return group !== undefined && isMorphUnlocked(group, level, chosen);
}

/** The version of a spell that is in use, if any. */
export function getActiveMorph(classId: ClassId, slot: SpellMorphSlot, level: number, chosen: SpellMorphSelections): SpellMorphChoice | undefined {
  return canPickMorph(classId, slot, level, chosen) ? chosen[slot] : undefined;
}

/** What the mending forms give back for each foe hit. A flat number would mean nothing at level 20. */
export const getLeechPerFoe = (maxHp: number): number => Math.max(7, Math.round(maxHp * 0.015));

/** Spells that can have a version picked and do not have one yet. */
export function getWaitingMorphs(classId: ClassId, level: number, chosen: SpellMorphSelections): readonly SpellMorphGroup[] {
  return SPELL_MORPHS_BY_CLASS[classId].filter((g) => level >= g.unlockLevel && chosen[g.slot] === undefined);
}

/** The choices that opened on the way from one level to another. */
export function getNewMorphs(classId: ClassId, fromLevel: number, toLevel: number): readonly SpellMorphGroup[] {
  return SPELL_MORPHS_BY_CLASS[classId].filter((g) => g.unlockLevel > fromLevel && g.unlockLevel <= toLevel);
}

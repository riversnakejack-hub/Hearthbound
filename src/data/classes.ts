import type { ClassId, StatKey } from '../sim/types';

export interface ClassDefinition {
  id: ClassId;
  name: string;
  archetype: string;
  playable: boolean;
  blurb: string;
  baseHp: number;
  /** Health each level adds. The pyro's gear rarely brings any, so her levels bring more. */
  hpPerLevel: number;
  basePower: number;
  smartPrimaryStats: readonly StatKey[];
  smartSecondaryStats: readonly StatKey[];
}

export const CLASSES: Record<ClassId, ClassDefinition> = {
  hearth_warden: {
    id: 'hearth_warden',
    name: 'Hearth Warden',
    archetype: 'Cozy Spellblade',
    playable: true,
    blurb: 'Balances warm ember strikes, woodland briars that hit all around, and lantern healing.',
    baseHp: 140,
    hpPerLevel: 14,
    basePower: 10,
    smartPrimaryStats: ['power', 'vitality', 'critChance'],
    smartSecondaryStats: ['haste', 'magicFind', 'moveSpeed'],
  },
  ember_pyromancer: {
    id: 'ember_pyromancer',
    name: 'Ember Pyromancer',
    archetype: 'Ranged Hearth Mage',
    playable: true,
    blurb: 'All-ranged campfire mage with Cinder Dart, Kindle Ring, Soothe Flame cleanse, and Phoenix Mortar.',
    baseHp: 126,
    hpPerLevel: 23,
    basePower: 14,
    smartPrimaryStats: ['power', 'critChance', 'haste'],
    smartSecondaryStats: ['magicFind', 'vitality', 'moveSpeed'],
  },
  ironbark_knight: {
    id: 'ironbark_knight',
    name: 'Ironbark Knight',
    archetype: 'Sturdy Briar Bruiser',
    playable: true,
    blurb: 'Shield-bashing frontline protector with Thorn Whirlwind, Hearth Rally ward, and Bastion Slam.',
    baseHp: 176,
    hpPerLevel: 14,
    basePower: 12,
    smartPrimaryStats: ['vitality', 'power', 'critChance'],
    smartSecondaryStats: ['haste', 'moveSpeed', 'magicFind'],
  },
};

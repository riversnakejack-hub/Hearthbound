import type { ChasePassiveId, GearItem, GearSlot, ItemRarity, StatBlock } from '../sim/types';
import { ART_MANIFEST } from './art-manifest';

export const SLOT_ICONS: Record<GearSlot, string> = {
  weapon: ART_MANIFEST.icons.gear_weapon,
  helm: ART_MANIFEST.icons.gear_helm,
  chest: ART_MANIFEST.icons.gear_chest,
  boots: ART_MANIFEST.icons.gear_boots,
  trinket: ART_MANIFEST.icons.gear_trinket,
};

export const SLOT_LABELS: Record<GearSlot, string> = {
  weapon: 'Weapon',
  helm: 'Helm',
  chest: 'Chest',
  boots: 'Boots',
  trinket: 'Trinket',
};

export const RARITY_META: Record<ItemRarity, { label: string; color: string; hex: number }> = {
  common: { label: 'Common', color: '#dcd5c7', hex: 0xdcd5c7 },
  uncommon: { label: 'Uncommon', color: '#5be083', hex: 0x5be083 },
  rare: { label: 'Rare', color: '#5cb3ff', hex: 0x5cb3ff },
  epic: { label: 'Epic', color: '#c97dff', hex: 0xc97dff },
};

export const ITEM_PREFIXES: Record<ItemRarity, readonly string[]> = {
  common: ['Worn', 'Weathered', 'Pinewood', 'Campfire', 'Traveler’s'],
  uncommon: ['Moss-Woven', 'Hearthlit', 'Briar-Touched', 'Sturdy', 'Dewforged'],
  rare: ['Gilded', 'Lantern-Blessed', 'Runed', 'Elderwood', 'Ember-Tempered'],
  epic: ['Mythic', 'First-Hearth', 'Ancient', 'Star-Kindled'],
};

export const SLOT_BASE_NOUNS: Record<GearSlot, readonly string[]> = {
  weapon: ['Shortblade', 'Lantern Staff', 'Leaf-Edge', 'Hearthblade'],
  helm: ['Hood', 'Circlet', 'Warden Cowl', 'Moss Cap'],
  chest: ['Tunic', 'Mantle', 'Ranger Coat', 'Hearthvest'],
  boots: ['Striders', 'Trail Boots', 'Moss-Treads', 'Camp Boots'],
  trinket: ['Charm', 'Lantern Seal', 'Amber Idol', 'Briar Pendant'],
};

export interface ChaseEpicTemplate {
  key: string;
  name: string;
  slot: GearSlot;
  minLevel: number;
  stats: StatBlock;
  passiveId: ChasePassiveId;
  passiveText: string;
  sourceLabel: string;
}

export const ACT1_CHASE_EPICS: readonly ChaseEpicTemplate[] = [
  {
    key: 'bramblecrown_signet',
    name: 'Bramblecrown Signet',
    slot: 'trinket',
    minLevel: 4,
    stats: { power: 11, haste: 0.08, magicFind: 0.12 },
    passiveId: 'bramble_echo',
    passiveText: 'Unique: Briar Nova blooms a second echo pulse for 45% damage.',
    sourceLabel: 'Act 1 Chase Epic · Elder Bramble Slime',
  },
  {
    key: 'lantern_heart_blade',
    name: 'Lantern-Heart Shortblade',
    slot: 'weapon',
    minLevel: 4,
    stats: { power: 16, critChance: 0.08, vitality: 6 },
    passiveId: 'lantern_siphon',
    passiveText: 'Unique: Hearthbolt critical hits restore 10 warm health.',
    sourceLabel: 'Act 1 Chase Epic · Misty Pinewood',
  },
  {
    key: 'boarhide_hearthcloak',
    name: 'Boarhide Hearthcloak',
    slot: 'chest',
    minLevel: 4,
    stats: { vitality: 14, power: 8, moveSpeed: 0.08 },
    passiveId: 'boarhide_ward',
    passiveText: 'Unique: Taking boss damage grants a brief +15% warmth shield.',
    sourceLabel: 'Act 1 Chase Epic · Bramble Boars',
  },
  {
    key: 'marcus_golden_rattle',
    name: "Marcus's Golden Rattle",
    slot: 'trinket',
    minLevel: 7,
    stats: { power: 15, critChance: 0.1, magicFind: 0.15 },
    passiveId: 'rattle_shockwave',
    passiveText: 'Unique: Critical hits unleash a rattling shockwave for 35% bonus AoE damage.',
    sourceLabel: 'Act 1 Boss Chase Epic · Marcus De Rattlesnake',
  },
  {
    key: 'marcus_fangblade',
    name: "De Rattlesnake's Fangblade",
    slot: 'weapon',
    minLevel: 7,
    stats: { power: 21, haste: 0.08, critChance: 0.06 },
    passiveId: 'venom_fang',
    passiveText: 'Unique: Primary & Hearthbolt attacks poison foes for bonus venom damage over 4s.',
    sourceLabel: 'Act 1 Boss Chase Epic · Marcus De Rattlesnake',
  },
  {
    key: 'eclipse_lantern_band',
    name: 'Eclipse Lantern Band',
    slot: 'trinket',
    minLevel: 6,
    stats: { power: 13, moveSpeed: 0.1, critChance: 0.07 },
    passiveId: 'eclipse_decoy',
    passiveText: 'Unique: Space Dodge-Hop leaves an exploding ember decoy for heavy AoE damage.',
    sourceLabel: 'Secret Mini-Boss Chase Epic · Hollow Lantern Stalker',
  },
  {
    key: 'grumblepaw_helm',
    name: "Old Grumblepaw's Slumberhelm",
    slot: 'helm',
    minLevel: 5,
    stats: { power: 14, vitality: 12, critChance: 0.07 },
    passiveId: 'grumble_crush',
    passiveText: 'Unique: Deals +25% bonus damage to Dazed, Staggered, or Lantern-Marked foes.',
    sourceLabel: 'Act 1 Chase Epic · Old Grumblepaw',
  },
  {
    key: 'badger_burrow_boots',
    name: 'Badger-Claw Burrow Treads',
    slot: 'boots',
    minLevel: 6,
    stats: { power: 12, moveSpeed: 0.1, haste: 0.07 },
    passiveId: 'badger_erupt',
    passiveText: 'Unique: Space Dodge-Hop erupts in a dirt shockwave for AoE damage and extends hop.',
    sourceLabel: 'Act 1 Chase Epic · Honey Badger',
  },
];

export function createStarterWeapon(): GearItem {
  return {
    id: 'starter-hearth-blade',
    name: 'Apprentice Hearthblade',
    slot: 'weapon',
    rarity: 'common',
    itemLevel: 1,
    icon: SLOT_ICONS.weapon,
    stats: { power: 4, vitality: 2 },
    sourceLabel: 'Starter Camp Gear',
  };
}

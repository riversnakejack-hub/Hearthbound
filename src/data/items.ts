import type { ChasePassiveId, ClassId, EquipmentMap, GearItem, GearSlot, ItemRarity, StatBlock } from '../sim/types';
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
  /** Its passive is not built yet, so it does not drop and is not listed. */
  soon?: true;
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
    passiveText: 'Unique: Critical hits with spell 1 or 2 restore 2% of your health. At full health they throw a spark at another foe instead.',
    sourceLabel: 'Act 1 Chase Epic · Misty Pinewood',
  },
  {
    key: 'boarhide_hearthcloak',
    name: 'Boarhide Hearthcloak',
    slot: 'chest',
    minLevel: 4,
    stats: { vitality: 14, power: 8, moveSpeed: 0.08 },
    passiveId: 'boarhide_ward',
    passiveText: 'Unique: Take 10% less damage. After a hop, your next spell 1 or 2 is a charge: it strikes again for 60% and knocks small foes silly.',
    sourceLabel: 'Act 1 Chase Epic · Bramble Boars',
  },
  {
    key: 'marcus_golden_rattle',
    name: "Marcus's Golden Rattle",
    slot: 'trinket',
    minLevel: 7,
    stats: { power: 15, critChance: 0.1, magicFind: 0.15 },
    passiveId: 'rattle_shockwave',
    passiveText: 'Unique: Critical hits unleash a rattling shockwave for 35% extra damage to everyone close by.',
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
    passiveText: 'Unique: Space Dodge-Hop leaves an exploding ember decoy that hits hard all around.',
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
    passiveText: 'Unique: Space Dodge-Hop erupts in a dirt shockwave that hits all around, and extends hop.',
    sourceLabel: 'Act 1 Chase Epic · Honey Badger',
  },
  {
    key: 'crumb_baker_crown',
    name: "Crumb's Baker Crown",
    slot: 'helm',
    minLevel: 6,
    stats: { power: 15, vitality: 14, haste: 0.08 },
    passiveId: 'crumb_crown',
    passiveText: 'Unique: Drinking your Hearth Flask or casting a heal grants +15% Power and +18% Move Speed for 5s.',
    sourceLabel: 'Act 1 Boss Chase Epic · Baron von Crumb',
  },
];

export const ACT2_CHASE_EPICS: readonly ChaseEpicTemplate[] = [
  {
    key: 'chimebell_focus',
    name: 'Chimebell Focus',
    slot: 'weapon',
    minLevel: 14,
    stats: { power: 34, critChance: 0.1, haste: 0.09 },
    passiveId: 'chimebell_echo',
    passiveText: 'Unique: Every spell you cast takes 0.6 seconds off the others’ recharge.',
    sourceLabel: 'Act 2 Chase Epic · Sunken Lantern Ruins',
  },
  {
    key: 'sunken_stoneguard',
    name: 'Sunken Stoneguard',
    slot: 'chest',
    minLevel: 15,
    stats: { vitality: 28, power: 18, haste: 0.06 },
    passiveId: 'sunken_ward',
    passiveText: 'Unique: Every 9 seconds a skin of stone grows over you. It takes 60% of the next big hit and shatters, cutting foes around you.',
    sourceLabel: 'Act 2 Chase Epic · Bellkeeper Sentinel',
  },
  {
    key: 'clockwork_gear_helm',
    name: 'Clockwork Gear-Helm',
    slot: 'helm',
    minLevel: 14,
    stats: { power: 24, haste: 0.11, critChance: 0.08 },
    passiveId: 'clockwork_overdrive',
    passiveText: 'Unique: Critical hits start 4 seconds of Overdrive: 15% more damage and speed.',
    sourceLabel: 'Act 2 Chase Epic · Clockwork Mosskeeper',
  },
  {
    key: 'mirehopper_treads',
    name: 'Mirehopper Treads',
    slot: 'boots',
    minLevel: 16,
    stats: { power: 22, moveSpeed: 0.14, vitality: 14 },
    passiveId: 'mirehopper_leap',
    passiveText: 'Unique: Shallow water never slows you, and hopping splashes toxic bog on foes around you.',
    sourceLabel: 'Act 2 Chase Epic · Mire-Lantern Frog',
  },
  {
    key: 'veyra_mirror_lantern',
    name: "Veyra's Mirror Lantern",
    slot: 'trinket',
    minLevel: 18,
    stats: { power: 26, critChance: 0.11, magicFind: 0.18 },
    passiveId: 'veyra_mirror',
    passiveText: 'Unique: One hit in four is mirrored, striking the same foe again for 38% of the damage.',
    sourceLabel: 'Act 2 Chase Epic · Archivist Wraith Veyra',
  },
  {
    key: 'dredge_king_carapace',
    name: "Dredge-King's Carapace",
    slot: 'chest',
    minLevel: 19,
    stats: { vitality: 32, power: 24, magicFind: 0.16 },
    passiveId: 'dredge_shell',
    passiveText: 'Unique: Foes you beat burst into sea-glass, cutting everything around them.',
    sourceLabel: 'Act 2 Secret Vault Epic · Gilded Dredge-Crab',
  },
  {
    key: 'bellkeeper_clapper',
    name: "Bellkeeper's Clapper",
    slot: 'weapon',
    minLevel: 20,
    stats: { power: 44, critChance: 0.12, vitality: 18 },
    passiveId: 'bellkeeper_toll',
    passiveText: 'Unique: Critical hits toll like a bell, striking other foes around your target for 32% of the damage.',
    sourceLabel: 'Act 2 Boss Chase Epic · Bellkeeper Sentinel',
  },
  {
    key: 'tideglass_band',
    name: 'Tideglass Band',
    slot: 'trinket',
    minLevel: 18,
    stats: { power: 24, haste: 0.12, moveSpeed: 0.1 },
    passiveId: 'tideglass_haste',
    passiveText: 'Unique: Your Haste can go up to 62% instead of 50%, and spell 5 recharges 15% faster.',
    sourceLabel: 'Act 2 Chase Epic · Sunken Belfry',
  },
  {
    key: 'marrowby_vine_greaves',
    name: "Marrowby's Vine-Stalker Greaves",
    slot: 'boots',
    minLevel: 17,
    stats: { power: 24, moveSpeed: 0.12, critChance: 0.08 },
    passiveId: 'marrowby_roots',
    passiveText: 'Unique: Space Dodge-Hop lashes nearby foes with glowing vines for bonus nature damage.',
    sourceLabel: 'Act 2 Boss Chase Epic · Lord Marrowby',
  },
  {
    key: 'admiral_brass_tricorne',
    name: "Billowbeak's Brass Tricorne",
    slot: 'helm',
    minLevel: 19,
    stats: { power: 28, critChance: 0.1, moveSpeed: 0.1 },
    passiveId: 'admiral_tricorne',
    passiveText: 'Unique: Critical hits call a sea-breeze that shaves 0.4s off your Hop cooldown.',
    sourceLabel: 'Act 2 Boss Chase Epic · Admiral Billowbeak',
  },
];

export const ACT3_CHASE_EPICS: readonly ChaseEpicTemplate[] = [
  {
    key: 'tideglass_charm',
    name: 'Tideglass Charm',
    slot: 'trinket',
    minLevel: 22,
    stats: { power: 36, haste: 0.12, magicFind: 0.2 },
    passiveId: 'tideglass_surge',
    passiveText: 'Unique: Every fourth critical hit bursts into sea-glass: 60% of that hit to everything within 14 paces.',
    sourceLabel: 'Act 3 Chase Epic · Amber Tidecoast',
  },
  {
    key: 'harborlight_boots',
    name: 'Harborlight Boots',
    slot: 'boots',
    minLevel: 23,
    stats: { power: 32, moveSpeed: 0.15, haste: 0.1 },
    passiveId: 'harborlight_glide',
    passiveText: 'Unique: Water, goo and ink never slow you down, and a hop makes you 20% faster for 2.5s.',
    sourceLabel: 'Act 3 Chase Epic · Lanternkeep Harbor',
  },
  {
    key: 'clackclaw_reefbreaker',
    name: "Clackclaw's Reefbreaker",
    slot: 'weapon',
    minLevel: 24,
    stats: { power: 58, critChance: 0.13, vitality: 22 },
    passiveId: 'clackclaw_snare',
    passiveText: 'Unique: Three hits with spell 1 crack a foe open: it takes 25% more damage for 5s.',
    sourceLabel: 'Act 3 Boss Chase Epic · Captain Clackclaw',
  },
  {
    key: 'lighthouse_prism_mantle',
    name: "Beacon-Keeper's Prism Mantle",
    slot: 'chest',
    minLevel: 26,
    stats: { vitality: 44, power: 34, haste: 0.09 },
    passiveId: 'lighthouse_prism',
    passiveText: 'Unique: Take 10% less damage. Being hit sends a beam of light back, at most every 2s.',
    sourceLabel: 'Act 3 Boss Chase Epic · The Lighthouse Wisp',
  },
  {
    key: 'kraken_ink_greaves',
    name: 'Kraken-Ink Greaves',
    slot: 'boots',
    minLevel: 28,
    stats: { power: 40, critChance: 0.11, moveSpeed: 0.14 },
    passiveId: 'kraken_undertow',
    passiveText: 'Unique: Hopping through an attack bursts into ink around you and takes 4s off your Ultimate’s cooldown.',
    sourceLabel: 'Act 3 Boss Chase Epic · Tide-Glass Kraken',
  },
  {
    key: 'barnacle_king_crown',
    name: "Barnacle King's Lighthouse Crown",
    slot: 'helm',
    minLevel: 30,
    stats: { power: 48, vitality: 38, critChance: 0.12 },
    passiveId: 'barnacle_king_crown',
    passiveText: 'Unique: Your Ultimate plants a beacon for 14s. In its light you deal 20% more damage and spells recharge 25% faster.',
    sourceLabel: 'Act 3 Boss Chase Epic · Old Barnacle King',
  },
];

export const ALL_CHASE_EPICS: readonly ChaseEpicTemplate[] = [
  ...ACT1_CHASE_EPICS,
  ...ACT2_CHASE_EPICS,
  ...ACT3_CHASE_EPICS,
];

type StarterSlot = 'weapon' | 'chest' | 'boots';
const STARTER_NAMES: Record<ClassId, Record<StarterSlot, string>> = {
  hearth_warden: { weapon: 'Novice Hearthblade', chest: 'Novice Tunic', boots: 'Novice Boots' },
  ember_pyromancer: { weapon: 'Novice Ember Staff', chest: 'Novice Robe', boots: 'Novice Slippers' },
  ironbark_knight: { weapon: 'Novice Briar Mace', chest: 'Novice Jerkin', boots: 'Novice Stompers' },
};
const STARTER_IDS: Record<StarterSlot, string> = { weapon: 'starter-hearth-blade', chest: 'starter-chest', boots: 'starter-boots' };

export function createStarterWeapon(classId: ClassId = 'hearth_warden'): GearItem {
  return {
    id: STARTER_IDS.weapon,
    name: STARTER_NAMES[classId].weapon,
    slot: 'weapon',
    rarity: 'common',
    itemLevel: 1,
    icon: SLOT_ICONS.weapon,
    stats: { power: 4, vitality: 2 },
    sourceLabel: 'Starter Camp Gear',
  };
}

/**
 * What a new hero wears. Helm and trinket stay empty: filling a bare slot is the best part of the first finds. The rest is weaker
 * than what drops, so the first real find for it is a step up.
 */
export function createStarterGear(classId: ClassId = 'hearth_warden'): EquipmentMap {
  const plain = (slot: 'chest' | 'boots', vitality: number): GearItem => ({
    id: STARTER_IDS[slot],
    name: STARTER_NAMES[classId][slot],
    slot,
    rarity: 'common',
    itemLevel: 1,
    icon: SLOT_ICONS[slot],
    stats: { vitality },
    sourceLabel: 'Starter Camp Gear',
  });
  return { weapon: createStarterWeapon(classId), helm: null, chest: plain('chest', 1), boots: plain('boots', 1), trinket: null };
}

/** Starter gear goes by the class that wears it: a mage has no use for a novice's blade. Everything else stays as it is. */
export function fitStarterGear(equipped: EquipmentMap, classId: ClassId): EquipmentMap {
  const fit = (item: GearItem | null, slot: StarterSlot): GearItem | null => (item?.id === STARTER_IDS[slot] ? { ...item, name: STARTER_NAMES[classId][slot] } : item);
  return { ...equipped, weapon: fit(equipped.weapon, 'weapon'), chest: fit(equipped.chest, 'chest'), boots: fit(equipped.boots, 'boots') };
}

/** What an epic does, looked up by its passive so items found long ago read right too. */
export const PASSIVE_TEXTS = Object.fromEntries(ALL_CHASE_EPICS.map((e) => [e.passiveId, e.passiveText])) as Partial<Record<string, string>>;

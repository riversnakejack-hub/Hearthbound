import type { ClassId, SpellMorphChoice, SpellMorphSlot } from '../sim/types';

export interface SpellMorphOption {
  choice: SpellMorphChoice;
  name: string;
  description: string;
}

export interface SpellMorphGroup {
  slot: SpellMorphSlot;
  hotkey: '2' | '3' | '5' | '6';
  spellLabel: string;
  unlockLevel: number;
  options: readonly SpellMorphOption[];
}

export const SPELL_MORPHS_BY_CLASS: Record<ClassId, readonly SpellMorphGroup[]> = {
  hearth_warden: [
    {
      slot: 'slot2',
      hotkey: '2',
      spellLabel: 'Hearthbolt Morph',
      unlockLevel: 3,
      options: [
        { choice: 'a', name: 'Twin Sparks', description: 'Launches a 2nd trailing ember bolt for 42% bonus damage.' },
        { choice: 'b', name: 'Blazing Sear', description: '+22% Crit Chance and scorches the foe for 3s burn damage.' },
      ],
    },
    {
      slot: 'slot3',
      hotkey: '3',
      spellLabel: 'Briar Nova Morph',
      unlockLevel: 5,
      options: [
        { choice: 'a', name: 'Mending Meadow', description: 'Every foe hit by Briar Nova mends 1.5% of your health.' },
        { choice: 'b', name: 'Wild Overgrowth', description: 'Reaches 5 paces wider, and +18% Briar Nova damage.' },
      ],
    },
    {
      slot: 'slot5',
      hotkey: '5',
      spellLabel: 'Starlight Lance Morph',
      unlockLevel: 8,
      options: [
        { choice: 'a', name: 'Quickened Beam', description: '-22% Starlight Lance cooldown for rapid Lantern Marks.' },
        { choice: 'b', name: 'Prismatic Finale', description: '+30% Starlight Lance damage & wider piercing beam.' },
        { choice: 'c', name: 'Scattered Stars', description: 'Splits into a fan of three beams. Each foe takes 85% damage, but far fewer get away.' },
      ],
    },
    {
      slot: 'slot6',
      hotkey: '6',
      spellLabel: 'Astral Hearthstorm Form',
      unlockLevel: 25,
      options: [
        { choice: 'a', name: 'Tidecoast Cometfall', description: 'Stars fall half again as often, and each leaves a patch of embers where it lands.' },
        { choice: 'b', name: 'Harborlight Aegis', description: 'Lasts 3 seconds longer, and mends a quarter of your health as it begins.' },
      ],
    },
  ],
  ember_pyromancer: [
    {
      slot: 'slot2',
      hotkey: '2',
      spellLabel: 'Hearthbolt Morph',
      unlockLevel: 3,
      options: [
        { choice: 'a', name: 'Twin Embers', description: 'Fires a 2nd trailing fireball for 42% bonus damage.' },
        { choice: 'b', name: 'Blazing Sear', description: '+22% Crit Chance and ignites foes for 3s burn damage.' },
      ],
    },
    {
      slot: 'slot3',
      hotkey: '3',
      spellLabel: 'Kindle Ring Morph',
      unlockLevel: 5,
      options: [
        { choice: 'a', name: 'Cinder Leech', description: 'Every foe caught in Kindle Ring mends 1.5% of your health.' },
        { choice: 'b', name: 'Wildfire Ring', description: 'Burns 5 paces wider, and +18% Kindle Ring damage.' },
        { choice: 'c', name: 'Hearth Moat', description: 'Burns around you, needs no target, deals +10% damage and shoves ordinary foes back.' },
      ],
    },
    {
      slot: 'slot5',
      hotkey: '5',
      spellLabel: 'Phoenix Mortar Morph',
      unlockLevel: 8,
      options: [
        { choice: 'a', name: 'Rapid Barrage', description: '-22% Phoenix Mortar cooldown for frequent meteor storms.' },
        { choice: 'b', name: 'Supernova Patch', description: '+30% impact damage & larger Burning Hearth Patch.' },
      ],
    },
    {
      slot: 'slot6',
      hotkey: '6',
      spellLabel: 'Supernova Cataclysm Form',
      unlockLevel: 25,
      options: [
        { choice: 'a', name: 'Amber Sunflare', description: 'Five meteors come down instead of three, spread wider.' },
        { choice: 'b', name: 'Lighthouse Beacon', description: 'Lasts 3 seconds longer and comes back 20 seconds sooner.' },
      ],
    },
  ],
  ironbark_knight: [
    {
      slot: 'slot2',
      hotkey: '2',
      spellLabel: 'Shield Bash Morph',
      unlockLevel: 3,
      options: [
        { choice: 'a', name: 'Resounding Echo', description: 'Shield Bash splashes 50% damage to nearby foes.' },
        { choice: 'b', name: 'Crushing Stagger', description: '+22% Crit Chance & extends stagger to 2.6s.' },
      ],
    },
    {
      slot: 'slot3',
      hotkey: '3',
      spellLabel: 'Thorn Whirlwind Morph',
      unlockLevel: 5,
      options: [
        { choice: 'a', name: 'Siphoning Thorns', description: 'Every foe sliced by Thorn Whirlwind mends 1.5% of your health.' },
        { choice: 'b', name: 'Oak Tempest', description: 'Spins 5 paces wider, and +18% Thorn Whirlwind damage.' },
      ],
    },
    {
      slot: 'slot5',
      hotkey: '5',
      spellLabel: 'Bastion Slam Morph',
      unlockLevel: 8,
      options: [
        { choice: 'a', name: 'Relentless Slam', description: '-22% Bastion Slam cooldown.' },
        { choice: 'b', name: 'Seismic Finale', description: '+30% Bastion Slam damage, and the shockwave goes 5 paces further.' },
        { choice: 'c', name: 'The Long Crack', description: 'The ground splits in a straight line 39 paces toward your target for +35% damage, but not behind you.' },
      ],
    },
    {
      slot: 'slot6',
      hotkey: '6',
      spellLabel: 'Titan of the Worldtree Form',
      unlockLevel: 25,
      options: [
        { choice: 'a', name: 'Tidebreaker Colossus', description: 'The thorns around you hit 30% harder and reach 5 paces further.' },
        { choice: 'b', name: 'Anchor of the Grove', description: 'Lasts 4 seconds longer, and mends three quarters of your health instead of half.' },
      ],
    },
  ],
};

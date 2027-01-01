import type { ClassId, SpellMorphChoice, SpellMorphSlot } from '../sim/types';

export interface SpellMorphOption {
  choice: SpellMorphChoice;
  name: string;
  description: string;
}

export interface SpellMorphGroup {
  slot: SpellMorphSlot;
  hotkey: '2' | '3' | '5';
  spellLabel: string;
  unlockLevel: number;
  options: [SpellMorphOption, SpellMorphOption];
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
      unlockLevel: 3,
      options: [
        { choice: 'a', name: 'Mending Meadow', description: 'Restores 7 warm HP for each enemy hit by Briar Nova.' },
        { choice: 'b', name: 'Wild Overgrowth', description: '+45px radius and +18% Briar Nova damage.' },
      ],
    },
    {
      slot: 'slot5',
      hotkey: '5',
      spellLabel: 'Starlight Lance Morph',
      unlockLevel: 3,
      options: [
        { choice: 'a', name: 'Quickened Beam', description: '-22% Starlight Lance cooldown for rapid Lantern Marks.' },
        { choice: 'b', name: 'Prismatic Finale', description: '+30% Starlight Lance damage & wider piercing beam.' },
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
      unlockLevel: 3,
      options: [
        { choice: 'a', name: 'Cinder Leech', description: 'Heals 7 HP for every enemy caught in Kindle Ring.' },
        { choice: 'b', name: 'Wildfire Ring', description: '+45px blast radius and +18% Kindle Ring damage.' },
      ],
    },
    {
      slot: 'slot5',
      hotkey: '5',
      spellLabel: 'Phoenix Mortar Morph',
      unlockLevel: 3,
      options: [
        { choice: 'a', name: 'Rapid Barrage', description: '-22% Phoenix Mortar cooldown for frequent meteor storms.' },
        { choice: 'b', name: 'Supernova Patch', description: '+30% impact damage & larger Burning Hearth Patch.' },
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
      unlockLevel: 3,
      options: [
        { choice: 'a', name: 'Siphoning Thorns', description: 'Restores 7 HP for every enemy sliced by Thorn Whirlwind.' },
        { choice: 'b', name: 'Oak Tempest', description: '+45px spin radius and +18% Thorn Whirlwind damage.' },
      ],
    },
    {
      slot: 'slot5',
      hotkey: '5',
      spellLabel: 'Bastion Slam Morph',
      unlockLevel: 3,
      options: [
        { choice: 'a', name: 'Relentless Slam', description: '-22% Bastion Slam cooldown.' },
        { choice: 'b', name: 'Seismic Finale', description: '+30% Bastion Slam damage & +45px shockwave radius.' },
      ],
    },
  ],
};

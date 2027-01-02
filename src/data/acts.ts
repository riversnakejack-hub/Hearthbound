export interface ActDefinition {
  actNumber: 1 | 2 | 3 | 4 | 5;
  name: string;
  levelRange: string;
  unlocked: boolean;
  paletteAccent: string;
  description: string;
  mobs: readonly string[];
  miniBosses: readonly string[];
  actBoss: string;
  chaseEpics: readonly string[];
}

export const ACTS: readonly ActDefinition[] = [
  {
    actNumber: 1,
    name: 'Misty Pinewood',
    levelRange: 'Lv 1–10',
    unlocked: true,
    paletteAccent: '#63c782',
    description: 'Lantern-lit pine clearings where mossy slimes and thorny boars guard ancient hearthstones.',
    mobs: ['Mossy & Dewcap Slimes (Lv 1–3)', 'Lantern Wisps (Lv 2–4)', 'Bramble Boars (Lv 3–4)', 'Pine Vipers (Lv 5–6)'],
    miniBosses: [
      '★ Old Grumblepaw (Mossy Burrow)',
      '★ Elder Bramble Slime (Shard 1)',
      '★ Thornback Matriarch (Shard 2)',
      '★ Honey Badger (Serpent Gate)',
      '★ Hollow Lantern Stalker (Secret N. Pocket)',
    ],
    actBoss: '☠ Marcus De Rattlesnake (Lv 7 — 3 Phases & 3s Rattle)',
    chaseEpics: [
      "Marcus's Golden Rattle",
      "De Rattlesnake's Fangblade",
      "Old Grumblepaw's Slumberhelm",
      'Badger-Claw Burrow Treads',
      'Eclipse Lantern Band',
      'Bramblecrown Signet',
    ],
  },
  {
    actNumber: 2,
    name: 'Sunken Lantern Ruins',
    levelRange: 'Lv 11–20',
    unlocked: true,
    paletteAccent: '#68b4e8',
    description: 'Flooded stone courtyards, brass cisterns, and glowing amber mires echoing with the Bellkeeper’s toll.',
    mobs: ['Moss Golem', 'Ruin Sprite', 'Amber Bog Toad', 'Lantern Leech', 'Tide-Clock Automaton'],
    miniBosses: [
      '★ Clockwork Mosskeeper (Bell Seal 1)',
      '★ Mire-Lantern Frog (Bell Seal 2)',
      '★ Archivist Wraith Veyra (Bell Seal 3)',
      '★ Gilded Dredge-Crab (Secret Floodgate Vault)',
      '★ Admiral Billowbeak (Belfry Gate)',
    ],
    actBoss: '☠ Bellkeeper Sentinel (Lv 20 — 3-Phase Toll Waves & Chime Pylons)',
    chaseEpics: [
      "Bellkeeper's Clapper",
      'Chimebell Focus',
      'Sunken Stoneguard',
      'Clockwork Gear-Helm',
      'Mirehopper Treads',
      "Veyra's Mirror Lantern",
      "Dredge-King's Carapace",
      'Tideglass Band',
    ],
  },
  {
    actNumber: 3,
    name: 'Amber Tidecoast',
    levelRange: 'Lv 21–30',
    unlocked: true,
    paletteAccent: '#f2b857',
    description: 'Golden-hour coves, sea-glass caves, rising tides, and driftwood piers lit by the Great Amber Lighthouse.',
    mobs: ['Coral Hermit Crab', 'Tidepool Jelly', 'Driftwood Shade', 'Saltglass Gull', 'Kelp-Woven Automaton'],
    miniBosses: [
      '★ Captain Clackclaw (Lens 1 · Sea-Glass Grotto)',
      '★ The Lighthouse Wisp (Lens 2 · Signal Tower)',
      '★ Tide-Glass Kraken (Lens 3 · Barnacle Drydock)',
    ],
    actBoss: '☠ Old Barnacle King (Lv 30 — 3-Phase Reef Shield & Maelstrom)',
    chaseEpics: [
      'Tideglass Charm',
      'Harborlight Boots',
      "Clackclaw's Reefbreaker",
      "Barnacle King's Lighthouse Crown",
      "Beacon-Keeper's Prism Mantle",
      'Kraken-Ink Greaves',
    ],
  },
  {
    actNumber: 4,
    name: 'Autumn Hollow',
    levelRange: 'Lv 31–40',
    unlocked: false,
    paletteAccent: '#e87e4d',
    description: 'Crisp crimson orchards and harvest windmills watched over by ember-lit scarecrows.',
    mobs: ['Cinder Fox', 'Scarecrow Knight', 'Ember Moth'],
    miniBosses: ['★ Cidermill Warden', '★ Gilded Pumpkin Stag'],
    actBoss: 'Hollow Harvester',
    chaseEpics: ['Harvest Scytheblade', 'Cinderfox Mantle'],
  },
  {
    actNumber: 5,
    name: 'Starlight Summit',
    levelRange: 'Lv 41–50',
    unlocked: false,
    paletteAccent: '#c397ff',
    description: 'Quiet aurora-lit alpine pines and crystal hot springs beneath endless starfall.',
    mobs: ['Frostplume Owl', 'Astral Wisp', 'Crystal Hearth Golem'],
    miniBosses: ['★ Aurora Sentinel', '★ Starforged Bear'],
    actBoss: 'Arch-Lantern Stag',
    chaseEpics: ['Crown of the First Hearth', 'Starlight Lantern Core'],
  },
];

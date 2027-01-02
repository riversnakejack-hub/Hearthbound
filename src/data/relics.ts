import type { ActId, ClassId, GearSlot, RuneId, RunePairId, RuneSongId, SetId, SpellPowerId, StatBlock } from '../sim/types';

/** Names shown in place of "Rare". Rolls are those of a rare; what sets them apart is what they do. */
export const SET_LOOK = { label: 'Set', color: '#4fe3c1', hex: 0x4fe3c1 };
export const NAMED_LOOK = { label: 'Named Rare', color: '#ffb45c', hex: 0xffb45c };

export interface GearSetDef {
  id: SetId;
  act: ActId;
  name: string;
  icon: string;
  pieces: Partial<Record<GearSlot, string>>;
  twoStats: StatBlock;
  fourText: string;
}

export const GEAR_SETS: readonly GearSetDef[] = [
  {
    id: 'night_watch',
    act: 1,
    name: 'The Night Watch',
    icon: '🏮',
    pieces: { helm: 'Night Watch Hood', chest: 'Night Watch Greatcoat', boots: 'Night Watch Walking Boots', trinket: 'Night Watch Handbell' },
    twoStats: { haste: 0.06, moveSpeed: 0.05 },
    fourText: 'Every third time you cast spell 1, two lantern sparks fly at the nearest foes.',
  },
  {
    id: 'honey_thief',
    act: 1,
    name: 'The Honey Thief',
    icon: '🍯',
    pieces: { weapon: 'Oversized Honey Dipper', chest: 'Sticky Apron', boots: 'Tiptoe Slippers', trinket: 'Jar of Stolen Honey' },
    twoStats: { vitality: 12, power: 4 },
    fourText: 'Your Hearth Flask splashes honey: foes around you get stuck for a moment, and you keep healing for 5 seconds.',
  },
  {
    id: 'sunday_best',
    act: 2,
    name: 'The Clockmaker’s Sunday Best',
    icon: '⚙️',
    pieces: { weapon: 'Well-Wound Walking Cane', helm: 'Clockmaker’s Top Hat', boots: 'Ticking Brogues', trinket: 'Sunday Pocket Watch' },
    twoStats: { haste: 0.07, power: 10 },
    fourText: 'Spell 3 winds you up for 4 seconds: everything recharges half again as fast.',
  },
  {
    id: 'drowned_choir',
    act: 2,
    name: 'The Drowned Choir',
    icon: '🎶',
    pieces: { weapon: 'Conductor’s Driftwood', helm: 'Choirmaster’s Halo', chest: 'Waterlogged Cassock', trinket: 'Hymn in a Bottle' },
    twoStats: { critChance: 0.05, power: 10 },
    fourText: 'Every sixth critical hit, the choir sings: it strikes everything near you and heals you a little.',
  },
  {
    id: 'harbor_watch',
    act: 3,
    name: 'Harbor Watch',
    icon: '⚓',
    pieces: { weapon: 'Lanternkeep Belaying Pin', helm: 'Harbor Watch Sou’wester', chest: 'Salt-Weathered Oilskin', boots: 'Deck-Grip Sea Boots' },
    twoStats: { vitality: 22, power: 16 },
    fourText: 'Hopping raises a Sea-Glass Ward that cuts the next hit in half and splashes salt-foam back.',
  },
  {
    id: 'amber_tidecaller',
    act: 3,
    name: 'Amber Tidecaller',
    icon: '🌅',
    pieces: { weapon: 'Sun-Amber Prism Rod', helm: 'Tidecaller’s Lens Circlet', chest: 'Golden-Hour Mantle', trinket: 'Low-Tide Conch' },
    twoStats: { critChance: 0.07, haste: 0.08 },
    fourText: 'Every fifth spell calls a Sunlit Tide-Beam that scorches nearby foes and restores 6% health.',
  },
];

export interface NamedRareDef {
  id: SpellPowerId;
  act: ActId;
  classId: ClassId;
  slot: GearSlot;
  name: string;
  spell: string;
  text: string;
}

/** Each one changes how a single spell works, and only drops for the class that has it. */
export const NAMED_RARES: readonly NamedRareDef[] = [
  { id: 'warden_twice_told', act: 1, classId: 'hearth_warden', slot: 'weapon', name: 'Twice-Told Ember', spell: 'Ember Strike', text: 'Ember Strike also burns the two foes closest to your target.' },
  { id: 'warden_thorn_garden', act: 1, classId: 'hearth_warden', slot: 'boots', name: 'Gardener’s Grudge', spell: 'Briar Nova', text: 'Briar Nova leaves a thorn bed where you stood, pricking anything in it for 4 seconds.' },
  { id: 'warden_slow_kettle', act: 2, classId: 'hearth_warden', slot: 'chest', name: 'Kettle-Warmed Woolly', spell: 'Warmth Mend', text: 'Warmth Mend goes on healing you for 5 seconds after you cast it.' },
  { id: 'warden_long_goodbye', act: 2, classId: 'hearth_warden', slot: 'trinket', name: 'The Long Goodbye', spell: 'Starlight Lance', text: 'Starlight Lance comes back the same way, hitting everything on the line again.' },
  { id: 'pyro_matches', act: 1, classId: 'ember_pyromancer', slot: 'trinket', name: 'Pocketful of Matches', spell: 'Cinder Dart', text: 'Cinder Dart throws two little darts at other foes nearby.' },
  { id: 'pyro_singed_nightcap', act: 1, classId: 'ember_pyromancer', slot: 'helm', name: 'Singed Nightcap', spell: 'Kindle Ring', text: 'Kindle Ring goes on burning on the ground for 4 seconds.' },
  { id: 'pyro_egg_cosy', act: 2, classId: 'ember_pyromancer', slot: 'chest', name: 'Phoenix Egg Cosy', spell: 'Phoenix Mortar', text: 'Phoenix Mortar hatches: three smaller bursts go off around where it lands.' },
  { id: 'pyro_sensible_retreat', act: 2, classId: 'ember_pyromancer', slot: 'boots', name: 'Slippers of Sensible Retreat', spell: 'Soothe Flame', text: 'Soothe Flame readies your hop again and singes everything close to you.' },
  { id: 'knight_skillet', act: 1, classId: 'ironbark_knight', slot: 'weapon', name: 'Grandmother’s Skillet', spell: 'Shield Bash', text: 'Shield Bash rings on, bouncing to two more foes nearby.' },
  { id: 'knight_spinning_top', act: 1, classId: 'ironbark_knight', slot: 'trinket', name: 'Runaway Spinning Top', spell: 'Thorn Whirlwind', text: 'Thorn Whirlwind spins twice more around you, wherever you walk.' },
  { id: 'knight_welcome_mat', act: 2, classId: 'ironbark_knight', slot: 'boots', name: 'Welcome Mat of the Fallen Gate', spell: 'Bastion Slam', text: 'Bastion Slam sends out a second, wider shockwave.' },
  { id: 'knight_breadbasket', act: 2, classId: 'ironbark_knight', slot: 'chest', name: 'Breadbasket Breastplate', spell: 'Hearth Rally', text: 'Hearth Rally heals more for every foe standing close to you.' },
  { id: 'warden_last_lamp', act: 3, classId: 'hearth_warden', slot: 'helm', name: 'The Last Lamp Left On', spell: 'Hearthbolt', text: 'Hearthbolt hangs a lamp on its target. Two seconds later it bursts, burning every foe around.' },
  { id: 'warden_star_chart', act: 3, classId: 'hearth_warden', slot: 'boots', name: 'Star-Chart Sea Legs', spell: 'Starlight Lance', text: 'Starlight Lance takes 2 seconds off your Ultimate for every foe on its line, up to 8.' },
  { id: 'pyro_far_harbor', act: 3, classId: 'ember_pyromancer', slot: 'weapon', name: 'Letter to a Far Harbor', spell: 'Hearthbolt', text: 'Hearthbolt burns hotter the farther it flies: up to 70% more damage from far away.' },
  { id: 'pyro_hot_coals', act: 3, classId: 'ember_pyromancer', slot: 'trinket', name: 'A Pair of Hot Coals', spell: 'Kindle Ring', text: 'For 4 seconds after Kindle Ring, your footprints burn.' },
  { id: 'knight_ebb_cleaver', act: 3, classId: 'ironbark_knight', slot: 'weapon', name: 'Ebb-and-Flow Cleaver', spell: 'Oak Cleave', text: 'Every third Oak Cleave breaks like a wave: it strikes everything around you and heals you a little.' },
  { id: 'knight_dropped_anchor', act: 3, classId: 'ironbark_knight', slot: 'boots', name: 'Dropped-Anchor Greaves', spell: 'Shield Bash', text: 'For 2.5 seconds after Shield Bash, the next hit does half damage and is thrown back at whoever swung.' },
];

export interface RuneSongDef {
  id: RuneSongId;
  /** Weapon, chest, trinket. The order matters. */
  runes: readonly [RuneId, RuneId, RuneId];
  name: string;
  icon: string;
  text: string;
  /** All that is known before it has been heard once. */
  riddle: string;
}

/** Three runes in the right order wake something more. The riddle stands at Orin's bench until the song was heard. */
export const RUNE_SONGS: readonly RuneSongDef[] = [
  { id: 'lamplighters_round', runes: ['cinderheart', 'bellstrike', 'lantern_eye'], name: 'The Lamplighter’s Round', icon: '🏮', text: 'Every hop leaves a lantern behind that bursts a moment later.', riddle: '“Fire in the hand, a bell on the heart, and an eye that sees by night.”' },
  { id: 'hold_the_door', runes: ['amberfang', 'mossguard', 'tideglass'], name: 'Hold the Door', icon: '🚪', text: 'Hopping through an attack wards you for 3 seconds: 30% less damage.', riddle: '“Bite first, wear the moss, and let the tide hang at your neck.”' },
  { id: 'long_night', runes: ['bellstrike', 'cinderheart', 'mossguard'], name: 'The Long Night', icon: '🌙', text: 'Every foe you beat takes a second off all your spells and heals you a little.', riddle: '“Ring it, keep the fire close, and carry a piece of the wood for luck.”' },
  { id: 'high_water', runes: ['harbor_wind', 'saltglass', 'sun_amber'], name: 'High Water', icon: '🌊', text: 'Keep moving for 3 seconds and the tide rises: your next hit strikes again for 80%.', riddle: '“Wind before, salt between, and the sun goes down last.”' },
];

export interface RunePairDef {
  id: RunePairId;
  runes: readonly [RuneId, RuneId];
  name: string;
  icon: string;
  text: string;
  stats?: StatBlock;
}

/** Wear both runes, in any two pieces. Three sockets leave room for two pairs that share a rune. */
export const RUNE_PAIRS: readonly RunePairDef[] = [
  { id: 'tidal_chime', runes: ['bellstrike', 'tideglass'], name: 'Tidal Chime', icon: '🔔🌊', text: 'Hopping rings a bell that strikes everything around you.' },
  { id: 'still_water', runes: ['tideglass', 'mossguard'], name: 'Still Water', icon: '🌊🛡️', text: 'Your Hearth Flask heals half as much again.' },
  { id: 'hot_stones', runes: ['mossguard', 'cinderheart'], name: 'Hot Stones', icon: '🛡️🔥', text: 'When something hits you, it gets burned back.' },
  { id: 'kindling', runes: ['cinderheart', 'amberfang'], name: 'Kindling', icon: '🔥🟠', text: 'Your Cinderheart ember ring burns twice as long, so it hardly ever goes out.' },
  { id: 'hunters_eye', runes: ['amberfang', 'lantern_eye'], name: 'Hunter’s Eye', icon: '🟠🏮', text: 'You deal 8% more damage to elites and bosses.' },
  { id: 'lucky_chime', runes: ['lantern_eye', 'bellstrike'], name: 'Lucky Chime', icon: '🏮🔔', text: '+10% Magic Find. Every fourth critical hit rings, and all your spells are ready a second sooner.', stats: { magicFind: 0.1 } },
  { id: 'solar_prism', runes: ['sun_amber', 'saltglass'], name: 'Solar Prism', icon: '☀️💎', text: '+4% Crit Chance. A critical hit breaks like light: a third of it strikes one more foe nearby.', stats: { critChance: 0.04 } },
  { id: 'trade_winds', runes: ['harbor_wind', 'tideglass'], name: 'Trade Winds', icon: '🌬️🌊', text: '+8% Move Speed. A hop fills your sails: for 3 seconds your spells recharge a third faster.', stats: { moveSpeed: 0.08 } },
];

import type { ActId, BlessingId, EliteTrait, MobKind } from '../sim/types';

/** What sets an elite apart. `hint` is what the player needs to know to beat it. */
export const ELITE_TRAITS: Record<EliteTrait, { label: string; hint: string; color: number }> = {
  swift: { label: 'Swift', hint: 'runs faster', color: 0xa8f0ff },
  venomous: { label: 'Venomous', hint: 'its bite poisons', color: 0x89f062 },
  ember_ringed: { label: 'Ember-Ringed', hint: 'drops rings of fire: keep moving', color: 0xff8a3d },
  stoneskin: { label: 'Stoneskin', hint: 'shrugs off a third of all damage', color: 0xc9bda4 },
  frostbitten: { label: 'Frostbitten', hint: 'its hits slow you: hop to shake it off', color: 0x9fd8ff },
  stormkissed: { label: 'Stormkissed', hint: 'calls lightning: step out of the circles', color: 0xffe27a },
  lanternfed: { label: 'Lanternfed', hint: 'heals when it hurts you: dodge', color: 0xffa3c4 },
  warded: { label: 'Warded', hint: 'shielded while its friends stand: beat them first', color: 0x9cf7e6 },
  moonstep: { label: 'Moonstep', hint: 'blinks to your side', color: 0xc9a4ff },
};

/** Traits a champion pack can roll. Warded needs a leader to protect, so packs never get it. */
export const CHAMPION_TRAITS: readonly EliteTrait[] = [
  'swift',
  'venomous',
  'ember_ringed',
  'stoneskin',
  'frostbitten',
  'stormkissed',
  'lanternfed',
];

export interface NamedEliteSpec {
  id: string;
  name: string;
  kind: MobKind;
  act: ActId;
  /** Turns up only on ground of these levels. */
  levels: readonly [number, number];
  /** Always has this one; harder tiers add more at random. */
  signature: EliteTrait;
  helper: string;
  quip: string;
}

/** They run the second floors, so they are never dealt onto the open map. */
export const DEEP_ELITES: Record<'rootway_deep' | 'engine_deeps' | 'sunken_stacks', Omit<NamedEliteSpec, 'levels'>> = {
  rootway_deep: { id: 'mother_morel', name: 'Mother Morel', kind: 'spore_puffcap', act: 1, signature: 'lanternfed', helper: 'Morelling', quip: 'Has forty children and remembers none of their names' },
  engine_deeps: { id: 'foreman_ticktock', name: 'Foreman Ticktock', kind: 'tide_clock_automaton', act: 2, signature: 'stormkissed', helper: 'Night Shift', quip: 'Has not taken a break since the flood' },
  sunken_stacks: { id: 'sir_overdue', name: 'Sir Overdue', kind: 'diving_knight', act: 2, signature: 'moonstep', helper: 'Fine Collector', quip: 'His book was due back eleven years ago' },
};

export const NAMED_ELITES: readonly NamedEliteSpec[] = [
  // Act 1
  { id: 'puddlewick', name: 'Old Puddlewick', kind: 'moss_slime', act: 1, levels: [1, 3], signature: 'lanternfed', helper: 'Puddle Pup', quip: 'Has swallowed four boots and a lantern' },
  { id: 'gloop', name: 'Gloop the Unhurried', kind: 'moss_slime', act: 1, levels: [2, 5], signature: 'stoneskin', helper: 'Gloopling', quip: 'Will get to you. Eventually.' },
  { id: 'flickerwick', name: 'Flickerwick', kind: 'lantern_wisp', act: 1, levels: [1, 4], signature: 'moonstep', helper: 'Stray Flicker', quip: 'Never quite where you left it' },
  { id: 'duskwink', name: 'Duskwink', kind: 'lantern_wisp', act: 1, levels: [2, 5], signature: 'frostbitten', helper: 'Cold Ember', quip: 'The only lantern that makes a room colder' },
  { id: 'candlemourn', name: 'Candlemourn', kind: 'lantern_wisp', act: 1, levels: [3, 6], signature: 'stormkissed', helper: 'Weeping Wick', quip: 'Cries sparks when nobody is looking' },
  { id: 'mosshide', name: 'Mosshide the Unkind', kind: 'bramble_boar', act: 1, levels: [2, 6], signature: 'stoneskin', helper: 'Unkind Piglet', quip: 'Was asked nicely. Twice.' },
  { id: 'bruno', name: 'Bristleback Bruno', kind: 'bramble_boar', act: 1, levels: [3, 5], signature: 'warded', helper: 'Bruno’s Bodyguard', quip: 'Lets his friends do the talking' },
  { id: 'tilda', name: 'Thistle-Tusk Tilda', kind: 'bramble_boar', act: 1, levels: [4, 6], signature: 'ember_ringed', helper: 'Singed Sister', quip: 'Sat in a campfire once and liked it' },
  { id: 'silkfang', name: 'Silkfang', kind: 'pine_viper', act: 1, levels: [4, 6], signature: 'venomous', helper: 'Silk Hatchling', quip: 'Terribly polite until the biting starts' },
  { id: 'auntie_hiss', name: 'Auntie Hiss', kind: 'pine_viper', act: 1, levels: [4, 6], signature: 'swift', helper: 'Niece of Hiss', quip: 'Marcus still owes her money' },
  { id: 'madame_poof', name: 'Madame Poof', kind: 'spore_puffcap', act: 1, levels: [4, 6], signature: 'lanternfed', helper: 'Little Poof', quip: 'One sneeze from disaster' },
  { id: 'sir_prickles', name: 'Sir Prickles', kind: 'thistle_hedgehog', act: 1, levels: [4, 6], signature: 'stoneskin', helper: 'Loyal Squire', quip: 'Knighted himself. Twice.' },
  { id: 'professor_hoot', name: 'Professor Hoot', kind: 'dusk_owl', act: 1, levels: [4, 6], signature: 'moonstep', helper: 'Night Student', quip: 'Who? Him. That is who.' },
  { id: 'nibbles', name: 'Nibbles the Tax Mouse', kind: 'mill_mouse', act: 1, levels: [5, 6], signature: 'swift', helper: 'Junior Auditor', quip: 'Here about the crumbs you owe' },
  // Act 2
  { id: 'lichen', name: 'Grandfather Lichen', kind: 'moss_golem', act: 2, levels: [11, 15], signature: 'lanternfed', helper: 'Lichen Grandchild', quip: 'Older than the ruins, and just as grumpy' },
  { id: 'maud', name: 'Cobble-Queen Maud', kind: 'moss_golem', act: 2, levels: [13, 19], signature: 'warded', helper: 'Cobble Courtier', quip: 'Rules a kingdom of six paving stones' },
  { id: 'pell', name: 'Inkless Pell', kind: 'ruin_sprite', act: 2, levels: [11, 15], signature: 'moonstep', helper: 'Torn Page', quip: 'Looking for a pen. Has yours.' },
  { id: 'whisperquill', name: 'Whisperquill', kind: 'ruin_sprite', act: 2, levels: [14, 19], signature: 'stormkissed', helper: 'Loose Margin', quip: 'Writes its warnings in lightning' },
  { id: 'butterbelly', name: 'Butterbelly', kind: 'amber_bog_toad', act: 2, levels: [14, 17], signature: 'stoneskin', helper: 'Butter Tadpole', quip: 'Nobody has found the other side of him' },
  { id: 'ribbitstone', name: 'Lord Ribbitstone', kind: 'amber_bog_toad', act: 2, levels: [15, 19], signature: 'ember_ringed', helper: 'Mire Footman', quip: 'Demands a fanfare. Settles for croaking.' },
  { id: 'nessa', name: 'Slick Nessa', kind: 'lantern_leech', act: 2, levels: [11, 15], signature: 'venomous', helper: 'Slick Cousin', quip: 'She only wants a hug' },
  { id: 'lamplicker', name: 'The Lamplicker', kind: 'lantern_leech', act: 2, levels: [14, 19], signature: 'lanternfed', helper: 'Wick Nibbler', quip: 'Why the road lanterns keep going out' },
  { id: 'seven_late', name: 'Seven-Minutes-Late', kind: 'tide_clock_automaton', act: 2, levels: [12, 16], signature: 'frostbitten', helper: 'Spare Second', quip: 'Very sorry. Very, very sorry.' },
  { id: 'captain_tock', name: 'Captain Tock', kind: 'tide_clock_automaton', act: 2, levels: [15, 19], signature: 'stormkissed', helper: 'Deckhand Tick', quip: 'Has not noticed that the ship sank' },
  { id: 'auntie_steep', name: 'Auntie Steep', kind: 'snapping_teapot', act: 2, levels: [14, 17], signature: 'ember_ringed', helper: 'Chipped Cup', quip: 'You will have a cup, and you will enjoy it' },
  { id: 'vanity', name: 'Vanity Fairwing', kind: 'mirror_moth', act: 2, levels: [14, 19], signature: 'moonstep', helper: 'Flattering Reflection', quip: 'Has never lost a staring contest with herself' },
  { id: 'sir_gurgle', name: 'Sir Gurgle the Damp', kind: 'diving_knight', act: 2, levels: [15, 19], signature: 'frostbitten', helper: 'Soggy Squire', quip: 'Nobody has told him he may come up now' },
  { id: 'earl_grey', name: 'The Late Earl Grey', kind: 'snapping_teapot', act: 2, levels: [16, 19], signature: 'warded', helper: 'Saucer Guard', quip: 'Served cold for two hundred years' },
  // Act 3: Amber Tidecoast
  { id: 'coral_baron', name: 'Barnaby Pinch', kind: 'coral_hermit_crab', act: 3, levels: [21, 25], signature: 'stoneskin', helper: 'Coral Snipper', quip: 'Collects shiny boot buckles at low tide' },
  { id: 'amber_bell', name: 'Gleam-Bell Aurelia', kind: 'tidepool_jelly', act: 3, levels: [21, 26], signature: 'stormkissed', helper: 'Brine Spark', quip: 'Glows brighter than the harbor beacon' },
  { id: 'plank_captain', name: 'First Mate Splinter', kind: 'driftwood_shade', act: 3, levels: [23, 27], signature: 'moonstep', helper: 'Deck Phantom', quip: 'Still insists the tide is going out' },
  { id: 'gull_duchess', name: 'Duchess Squawk', kind: 'saltglass_gull', act: 3, levels: [24, 28], signature: 'swift', helper: 'Prism Gull', quip: 'Stole a golden fig right off Orin’s hat' },
  { id: 'kelp_warden', name: 'Brass-Kelp Sentinel', kind: 'kelp_automaton', act: 3, levels: [25, 29], signature: 'ember_ringed', helper: 'Tide Tender', quip: 'Refuses to let anyone track sand up the tower' },
];

export const BLESSINGS: Record<BlessingId, { name: string; text: string; icon: string; color: number; seconds: number }> = {
  ember: { name: 'Ember Blessing', text: '+20% Power', icon: '🔥', color: 0xff8a3d, seconds: 60 },
  gale: { name: 'Gale Blessing', text: '+20% Move Speed & +10% Haste', icon: '🍃', color: 0x85f2a6, seconds: 60 },
  fortune: { name: 'Fortune Blessing', text: '+60% Magic Find', icon: '🍀', color: 0xffe27a, seconds: 75 },
  insight: { name: 'Insight Blessing', text: '+30% XP', icon: '📖', color: 0x9b8cff, seconds: 75 },
  mending: { name: 'Mending Blessing', text: 'Full health, full flasks, no venom', icon: '💧', color: 0x6ff5dd, seconds: 0 },
};

/** Mini-bosses out for a walk. */
export const WANDERERS: ReadonlyArray<{
  id: string;
  name: string;
  kind: MobKind;
  act: ActId;
  hp: number;
  scale: number;
  trait: EliteTrait;
  quip: string;
}> = [
  { id: 'grandfather-tusk', name: 'Grandfather Tusk', kind: 'bramble_boar', act: 1, hp: 1700, scale: 0.66, trait: 'stormkissed', quip: 'Out for his evening stroll' },
  { id: 'mother-moss', name: 'Old Mother Moss', kind: 'moss_slime', act: 1, hp: 1500, scale: 0.64, trait: 'ember_ringed', quip: 'Taking herself for a wobble' },
  { id: 'grand-tocksman', name: 'The Grand Tocksman', kind: 'tide_clock_automaton', act: 2, hp: 6400, scale: 0.72, trait: 'stormkissed', quip: 'Making his rounds since the flood' },
  { id: 'mother-mire', name: 'Mother Mire', kind: 'amber_bog_toad', act: 2, hp: 6200, scale: 0.74, trait: 'moonstep', quip: 'Looking for her tadpoles' },
  { id: 'reef-emperor', name: 'Emperor Pinch-Claw', kind: 'coral_hermit_crab', act: 3, hp: 14500, scale: 0.76, trait: 'stormkissed', quip: 'Patrolling the low-tide sandbars with great dignity' },
  { id: 'beacon-drifter', name: 'Old Lantern-Drifter', kind: 'kelp_automaton', act: 3, hp: 15200, scale: 0.76, trait: 'ember_ringed', quip: 'Still polishing every sea-glass pebble on the shore' },
];

/** Who turns up in a surprise event, by act. */
export const EVENT_FOES: Record<ActId, { robbers: ReadonlyArray<[MobKind, string]>; burrowers: ReadonlyArray<[MobKind, string]> }> = {
  1: {
    robbers: [
      ['bramble_boar', 'Cart-Tipping Boar'],
      ['moss_slime', 'Sticky-Handed Slime'],
      ['bramble_boar', 'Cart-Tipping Boar'],
      ['moss_slime', 'Sticky-Handed Slime'],
    ],
    burrowers: [
      ['pine_viper', 'Buried Viper'],
      ['bramble_boar', 'Root-Dug Boar'],
      ['pine_viper', 'Buried Viper'],
    ],
  },
  2: {
    robbers: [
      ['lantern_leech', 'Cart-Chewing Leech'],
      ['amber_bog_toad', 'Toll-Taking Toad'],
      ['lantern_leech', 'Cart-Chewing Leech'],
      ['ruin_sprite', 'Light-Fingered Sprite'],
    ],
    burrowers: [
      ['lantern_leech', 'Silt Leech'],
      ['moss_golem', 'Buried Golem'],
      ['lantern_leech', 'Silt Leech'],
    ],
  },
  3: {
    robbers: [
      ['coral_hermit_crab', 'Cargo Pinch-Crab'],
      ['saltglass_gull', 'Snack-Thief Gull'],
      ['coral_hermit_crab', 'Cargo Pinch-Crab'],
      ['tidepool_jelly', 'Glow-Jelly'],
    ],
    burrowers: [
      ['coral_hermit_crab', 'Sand-Buried Crab'],
      ['driftwood_shade', 'Wreck Shade'],
      ['tidepool_jelly', 'Tidepool Jelly'],
    ],
  },
};

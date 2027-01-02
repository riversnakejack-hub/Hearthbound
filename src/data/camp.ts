import type { ActId, FishId, MealId, MobKind, ResidentId, Vec2 } from '../sim/types';

export interface ResidentDef {
  id: ResidentId;
  name: string;
  title: string;
  icon: string;
  /** Beating this one for the first time sets them free. Null for the board, which any named elite brings. */
  freedBy: MobKind | null;
  freedText: string;
  /** What to do to get them, for a camp that does not have them yet. */
  missing: string;
  prompt: string;
  home: Record<ActId, Vec2>;
  greetings: readonly string[];
}

export const RESIDENTS: readonly ResidentDef[] = [
  {
    id: 'cook',
    name: 'Hattie Crumb',
    title: 'Camp Cook',
    icon: '🍲',
    freedBy: 'elder_bramble_slime',
    freedText: 'Hattie Crumb climbs out of the slime. She is moving into camp, and she brought her pot',
    missing: 'Something large and green in the Mossy Burrow swallowed a cook',
    prompt: 'Cook a meal for this run',
    home: { 1: { x: 175, y: 1110 }, 2: { x: 470, y: 1715 }, 3: { x: 440, y: 1805 } },
    greetings: [
      '“Forty minutes inside that slime, and all I could think was: needs salt.”',
      '“Sit. Eat. The monsters will still be rude after supper.”',
      '“If it swims, I can make it taste like home.”',
    ],
  },
  {
    id: 'fisher',
    name: 'Barnaby Reed',
    title: 'Camp Fisher',
    icon: '🎣',
    freedBy: 'thornback_matriarch',
    freedText: 'Barnaby Reed untangles himself from the thorns. He is moving into camp, and he has a spare rod for you',
    missing: 'Somebody is stuck in the brambles of Thornback Hollow, whistling',
    prompt: 'Your catch, and where they bite',
    home: { 1: { x: 460, y: 1320 }, 2: { x: 165, y: 1625 }, 3: { x: 130, y: 1800 } },
    greetings: [
      '“Shh. …No, go on. I talk to them too.”',
      '“The trick is to want nothing. And then pull like mad.”',
      '“I came out here for the quiet. Then the thing with the thorns happened.”',
    ],
  },
  {
    id: 'peddler',
    name: 'Pemberton',
    title: 'Peddler, at last with a roof',
    icon: '🧺',
    freedBy: 'mouse_baron',
    freedText: 'With the Mouse Baron gone, Pemberton has his stall back and sets it up in camp',
    missing: 'Pemberton’s stall was carried off to a cellar under the Old Mill, by mice',
    prompt: 'Three good pieces every run',
    home: { 1: { x: 175, y: 915 }, 2: { x: 705, y: 1445 }, 3: { x: 695, y: 1420 } },
    greetings: [
      '“No mystery today, friend. What you see is what you get. Terrifying way to do business.”',
      '“The mice kept everything in alphabetical order. I hardly know where anything is now.”',
      '“Look with your eyes, buy with your Dust.”',
    ],
  },
  {
    id: 'board',
    name: 'The Hunt Board',
    title: 'Wanted, mostly alive',
    icon: '📌',
    freedBy: null,
    freedText: 'Rowan nails a board to a post. Word is out that you can handle the ones with names',
    missing: 'Beat any elite with a ★ name, and Rowan will put up a board',
    prompt: 'Pick a harder fight for a better reward',
    home: { 1: { x: 625, y: 875 }, 2: { x: 195, y: 1335 }, 3: { x: 205, y: 1320 } },
    greetings: ['Somebody has drawn moustaches on all of them.'],
  },
];

export const RESIDENT_MAP = Object.fromEntries(RESIDENTS.map((r) => [r.id, r])) as Record<ResidentId, ResidentDef>;

export interface FishDef {
  id: FishId;
  name: string;
  icon: string;
  act: ActId;
  /** How common it is next to the others about at the same time. */
  chance: number;
  /** Only then, for a fish that keeps hours. */
  when?: 'night' | 'low tide' | 'high tide';
  /** The one of its act that has a name. It comes by its own rule, see LEGENDS. */
  legend?: true;
  /** Its picture in assets/fishing. */
  art: string;
  cm: readonly [number, number];
  color: number;
  note: string;
}

export const FISH: readonly FishDef[] = [
  { id: 'puddle_minnow', name: 'Puddle Minnow', icon: '🐟', act: 1, chance: 0.5, cm: [4, 12], color: 0x9fd0d8, note: 'Travels in groups of one.', art: 'puddle_minnow' },
  { id: 'speckled_trout', name: 'Speckled Trout', icon: '🐠', act: 1, chance: 0.36, cm: [22, 58], color: 0xd99a5b, note: 'Has an opinion about your hat.', art: 'speckled_trout' },
  { id: 'moonback_carp', name: 'Moonback Carp', icon: '🌙', act: 1, chance: 0.14, cm: [45, 96], color: 0xf1e6b0, note: 'Glows, and knows it.', art: 'moonback_carp' },
  { id: 'pine_trout', name: 'Pine Trout', icon: '🌲', act: 1, chance: 0.18, cm: [30, 74], color: 0x6f8f5a, note: 'Smells of resin. Denies it.', art: 'pine_trout' },
  { id: 'old_whiskers', name: 'Old Whiskers', icon: '🐡', act: 1, chance: 0, cm: [120, 190], color: 0x5e6b47, note: 'Older than the mill. He let you win, and he wants you to know that.', legend: true, art: 'old_whiskers' },
  { id: 'lantern_perch', name: 'Lantern Perch', icon: '🏮', act: 2, chance: 0.5, cm: [14, 34], color: 0xffb454, note: 'Good to read by.', art: 'lantern_perch' },
  { id: 'clockwork_bream', name: 'Clockwork Bream', icon: '⚙️', act: 2, chance: 0.36, cm: [26, 60], color: 0xc9a25a, note: 'Bites at exactly quarter past.', art: 'clockwork_bream' },
  { id: 'glass_eel', name: 'Glass Eel', icon: '💠', act: 2, chance: 0.14, cm: [60, 140], color: 0xa8f0ea, note: 'You can see what it had for lunch.', art: 'glass_eel' },
  { id: 'lantern_carp', name: 'Lantern Carp', icon: '🎏', act: 2, chance: 0.24, cm: [40, 88], color: 0xf2a33c, note: 'Only comes up in the dark, to show off.', when: 'night', art: 'lantern_carp' },
  { id: 'the_drowned_bell', name: 'The Drowned Bell', icon: '🔔', act: 2, chance: 0, cm: [110, 170], color: 0x23606b, note: 'Swallowed a bell as a child. You can hear it change its mind.', legend: true, art: 'the_drowned_bell' },
  { id: 'sunny_sardine', name: 'Sunny Sardine', icon: '🐟', act: 3, chance: 0.42, cm: [8, 19], color: 0xffd56b, note: 'Has never had a bad day.', art: 'sunny_sardine' },
  { id: 'harbor_mackerel', name: 'Harbor Mackerel', icon: '🐠', act: 3, chance: 0.32, cm: [24, 56], color: 0x5f93a8, note: 'Knows every ship by its bottom.', art: 'harbor_mackerel' },
  { id: 'amber_snapper', name: 'Amber Snapper', icon: '🔶', act: 3, chance: 0.15, cm: [38, 84], color: 0xf0913c, note: 'Warm to the touch. Short-tempered.', when: 'high tide', art: 'amber_snapper' },
  { id: 'tide_ray', name: 'Tide Ray', icon: '🪁', act: 3, chance: 0.15, cm: [70, 150], color: 0x6fa3a0, note: 'Left behind when the water goes out. Not in a hurry.', when: 'low tide', art: 'tide_ray' },
  { id: 'lamp_angler', name: 'Lamp Angler', icon: '💡', act: 3, chance: 0.18, cm: [32, 78], color: 0x4a4f7c, note: 'It was fishing for you, too.', when: 'night', art: 'lamp_angler' },
  { id: 'captains_regret', name: 'The Captain’s Regret', icon: '🦈', act: 3, chance: 0, cm: [180, 290], color: 0x3b4a5e, note: 'Took his leg, his boat and his good pipe. It still has the pipe.', legend: true, art: 'captains_regret' },
];

export const FISH_MAP = Object.fromEntries(FISH.map((f) => [f.id, f])) as Record<FishId, FishDef>;

export interface FishingSpot extends Vec2 {
  id: string;
  act: ActId;
  name: string;
  /** Where the float lands. */
  water: Vec2;
}

export const FISHING_SPOTS: readonly FishingSpot[] = [
  { id: 'fish-1-creek', act: 1, name: 'Whispering Creek', x: 1946, y: 1060, water: { x: 2018, y: 1072 } },
  { id: 'fish-1-willow', act: 1, name: 'Willow Bend', x: 1963, y: 2180, water: { x: 2036, y: 2192 } },
  { id: 'fish-1-mill', act: 1, name: 'Mill Race', x: 2100, y: 2440, water: { x: 2028, y: 2452 } },
  { id: 'fish-2-causeway', act: 2, name: 'Causeway Shallows', x: 930, y: 1090, water: { x: 1030, y: 1100 } },
  { id: 'fish-2-lily', act: 2, name: 'Lily Market Steps', x: 805, y: 3585, water: { x: 900, y: 3590 } },
  { id: 'fish-2-aqueduct', act: 2, name: 'Under the Aqueduct', x: 3060, y: 1800, water: { x: 3060, y: 1715 } },
  { id: 'fish-3-harbor', act: 3, name: 'Lanternkeep Jetty', x: 150, y: 2010, water: { x: 55, y: 2015 } },
  { id: 'fish-3-cove', act: 3, name: 'Drydock Shallows', x: 2300, y: 3455, water: { x: 2300, y: 3550 } },
  { id: 'fish-3-seaglass', act: 3, name: 'Sea-Glass Basin', x: 2180, y: 950, water: { x: 2180, y: 1018 } },
];

export interface MealDef {
  id: MealId;
  name: string;
  icon: string;
  effect: string;
  recipe: Partial<Record<FishId, number>>;
  line: string;
}

/** One meal at a time, until the next New Run. Comfort more than power: about half of what one talent gives. */
export const MEALS: readonly MealDef[] = [
  { id: 'minnow_soup', name: 'Minnow Soup', icon: '🥣', effect: '+8% Move Speed', recipe: { puddle_minnow: 3 }, line: 'Light on the stomach, light on the feet.' },
  { id: 'trout_supper', name: 'Pan-Fried Trout', icon: '🍳', effect: '+8% Max Health', recipe: { speckled_trout: 2 }, line: 'Crisp on the outside. Reassuring on the inside.' },
  { id: 'moonback_pie', name: 'Moonback Pie', icon: '🥧', effect: '+10% XP and +20% Magic Find', recipe: { moonback_carp: 1, puddle_minnow: 1 }, line: 'Served after dark. Nobody needs a lamp.' },
  { id: 'perch_skewers', name: 'Perch Skewers', icon: '🍢', effect: '+5% Crit Chance', recipe: { lantern_perch: 3 }, line: 'Pointy food for pointy people.' },
  { id: 'bream_stew', name: 'Quarter-Past Stew', icon: '🍲', effect: '-6% damage taken', recipe: { clockwork_bream: 2 }, line: 'Ready when it chimes. Mind the springs.' },
  { id: 'eel_noodles', name: 'Glass Noodles', icon: '🍜', effect: 'Hearth Flasks heal 25% more', recipe: { glass_eel: 1, lantern_perch: 1 }, line: 'Yes, the noodles are the eel. Eat up.' },
  { id: 'sardine_toast', name: 'Sunny Sardines on Toast', icon: '🍞', effect: '+5% Haste', recipe: { sunny_sardine: 3 }, line: 'Breakfast. At any hour. That’s the point of it.' },
  { id: 'snapper_grill', name: 'Amber Snapper off the Fire', icon: '🔥', effect: '+5% Power', recipe: { amber_snapper: 1, harbor_mackerel: 1 }, line: 'It was angry before I added the pepper.' },
  { id: 'ray_chowder', name: 'Low-Tide Chowder', icon: '🥘', effect: '+10% Max Health and +4% Move Speed', recipe: { tide_ray: 1, harbor_mackerel: 1 }, line: 'Thick enough to stand a spoon in. Please take the spoon out.' },
];

/** What changes when a named elite goes up on the hunt board. Dust is per act, on top of a brass key. */
export const HUNT = { hp: 1.5, hit: 1.15, dust: { 1: 25, 2: 35, 3: 50 } } as const;

export const MEAL_MAP = Object.fromEntries(MEALS.map((m) => [m.id, m])) as Record<MealId, MealDef>;

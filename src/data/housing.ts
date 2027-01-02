import type { ActId, BuiltRoomId, FishId, FurnitureId, GardenBuffId, HolidayId, HomeCompanionId, HomeRoomId, MobKind, SeedId, Vec2 } from '../sim/types';

/** Who carries a rare piece. Named elites share their kind with ordinary foes, so they go by id. */
export interface FurnitureFind {
  act: ActId;
  who: string;
  where: string;
  kind?: MobKind;
  mobId?: string;
}

/** What the hero can do with a piece by pressing E next to it. */
export type FurnitureUse =
  /** `lift` is how far the seat is above the middle of the piece. */
  | { kind: 'sit'; lift: number; rocks?: true; line: string }
  /** Where its light comes from, above the middle, and how far it reaches once the room is dim. */
  | { kind: 'lamp'; y: number; reach: number }
  | { kind: 'shake'; lines: readonly string[] }
  /** Opens the story board. */
  | { kind: 'trips' };

export interface FurnitureDef {
  id: FurnitureId;
  name: string;
  icon: string;
  category: 'cozy' | 'craft' | 'trophy' | 'found' | 'holiday' | 'gift';
  dustCost: number;
  /** Optional milestone requirement; free once unlocked. */
  unlockAct?: 1 | 2 | 3;
  description: string;
  /** Visual footprint radius for clamping inside the cottage floor. */
  radius: number;
  /** Cannot be crafted: a boss has to give it up. */
  find?: FurnitureFind;
  /** Comes out of this holiday's gifts, and only there. */
  holiday?: HolidayId;
  /** How it comes into the house, for the ones that are neither made nor carried by a boss. */
  source?: string;
  /** Hangs on a wall. Half its width and half its height. */
  wall?: { w: number; h: number };
  /** The part that takes a dye. Pieces without one cannot be dyed. */
  dyePart?: string;
  /** Has a drawing from the side as well, this many pixels to each side of its middle. */
  side?: number;
  use?: FurnitureUse;
  /** Lies flat, so everything else stands on it. */
  flat?: boolean;
  /** Where somebody can settle on it: how far above the middle, and how much they like it there. */
  rest?: Partial<Record<HomeCompanionId, { lift: number; love: number }>>;
}

export interface SeedDef {
  id: SeedId;
  name: string;
  cropName: string;
  icon: string;
  dustCost: number;
  /** Seconds to mature passively (each wild kill also shaves 8s off!). */
  growSec: number;
  yieldCount: number;
  color: number;
  accent: number;
  hint: string;
}

export interface GardenRecipeDef {
  id: GardenBuffId;
  name: string;
  icon: string;
  durationSec: number;
  effectText: string;
  recipe: Partial<Record<SeedId, number>>;
  line: string;
}

export const FURNITURE_CATALOG: readonly FurnitureDef[] = [
  { id: 'hearth_rug', name: 'Woven Hearth Rug', icon: '🧶', category: 'cozy', dustCost: 0, description: 'Warm ember-striped floor rug.', radius: 44, dyePart: 'wool', flat: true, rest: { pip: { lift: 0, love: 2 } } },
  { id: 'oak_table', name: 'Oak Tea Table', icon: '🪑', category: 'cozy', dustCost: 0, description: 'Sturdy pinewood table for mugs and maps.', radius: 34, dyePart: 'tablecloth' },
  { id: 'lantern_stand', name: 'Warm Lantern Stand', icon: '🏮', category: 'cozy', dustCost: 0, description: 'Casts a soft golden glow across the cottage.', radius: 24, dyePart: 'lampshade', rest: { owl: { lift: 62, love: 2 } }, use: { kind: 'lamp', y: 44, reach: 190 } },
  { id: 'flower_vase', name: 'Wildflower Vase', icon: '💐', category: 'cozy', dustCost: 20, description: 'Fresh pinewood blooms in glazed clay.', radius: 20, dyePart: 'glaze' },
  { id: 'armchair', name: 'Plush Reading Chair', icon: '🛋️', category: 'cozy', dustCost: 25, description: 'Deep cushioned chair made for rainy nights.', radius: 30, side: 36, dyePart: 'cushions', rest: { pip: { lift: 12, love: 3 } }, use: { kind: 'sit', lift: 8, line: 'You sink in. The expedition can wait a page or two.' } },
  { id: 'cat_cushion', name: 'Pip’s Nap Cushion', icon: '🛏️', category: 'cozy', dustCost: 30, description: 'Velvet pillow where Pip loves to curl up.', radius: 26, dyePart: 'velvet', rest: { pip: { lift: 5, love: 7 } } },
  { id: 'potted_pine', name: 'Potted Bonsai Pine', icon: '🪴', category: 'cozy', dustCost: 30, description: 'Miniature Misty Pinewood evergreen.', radius: 24, dyePart: 'pot', rest: { owl: { lift: 60, love: 3 } } },
  { id: 'tea_kettle_set', name: 'Copper Tea Set', icon: '🫖', category: 'craft', dustCost: 35, description: 'Steaming kettle and two porcelain cups.', radius: 26, dyePart: 'enamel' },
  { id: 'bookshelf', name: 'Pinewood Bookshelf', icon: '📚', category: 'cozy', dustCost: 40, description: 'Tall shelf packed with field notes and tales.', radius: 34, side: 24, rest: { owl: { lift: 54, love: 5 } } },
  { id: 'alchemy_rack', name: 'Herb Drying Rack', icon: '🌿', category: 'craft', dustCost: 45, description: 'Bundles of sunpetal and moon-mint curing overhead.', radius: 30, side: 25 },
  { id: 'grand_banner', name: 'Lantern-Guard Banner', icon: '🚩', category: 'cozy', dustCost: 50, description: 'Woven tapestry bearing the Golden Lantern crest.', radius: 28, side: 19, dyePart: 'cloth' },
  { id: 'weapon_rack', name: 'Expedition Weapon Rack', icon: '⚔️', category: 'craft', dustCost: 55, description: 'Displays spare blades, staves, and bucklers.', radius: 34, side: 24 },
  { id: 'marcus_trophy', name: 'Marcus’s Rattle Display', icon: '🐍', category: 'trophy', dustCost: 0, unlockAct: 1, description: 'Trophy unlocked by silencing Marcus De Rattlesnake.', radius: 32 },
  { id: 'bellkeeper_chime', name: 'Sunken Chime Bell', icon: '🔔', category: 'trophy', dustCost: 0, unlockAct: 2, description: 'Trophy unlocked by silencing the Bellkeeper Sentinel.', radius: 32, side: 26 },
  {
    id: 'barnacle_king_trophy',
    name: 'Barnacle King’s Lighthouse Crown',
    icon: '🐚',
    category: 'trophy',
    dustCost: 0,
    unlockAct: 3,
    description: 'Trophy unlocked by defeating the Old Barnacle King atop the Great Amber Lighthouse.',
    radius: 34,
    side: 30,
    dyePart: 'plinth cloth',
    use: {
      kind: 'shake',
      lines: [
        'A warm tidecoast breeze hums through the barnacle flutes.',
        'The miniature amber lens spins once and casts golden speckles across the wall.',
        'You hear distant gulls applauding your footwork.',
      ],
    },
  },
  {
    id: 'lighthouse_lantern',
    name: 'Amber Lighthouse Lantern',
    icon: '🗼',
    category: 'cozy',
    dustCost: 55,
    description: 'Brass sea-glass pedestal lamp that casts golden-hour light across the room.',
    radius: 26,
    dyePart: 'brass shade',
    rest: { owl: { lift: 64, love: 4 } },
    use: { kind: 'lamp', y: 48, reach: 220 },
  },
  {
    id: 'coral_armchair',
    name: 'Tidecoast Coral Armchair',
    icon: '🪸',
    category: 'cozy',
    dustCost: 65,
    description: 'Sun-bleached driftwood chair draped in plush coastal velvet.',
    radius: 32,
    dyePart: 'cushions',
    rest: { pip: { lift: 12, love: 5 } },
    use: { kind: 'sit', lift: 9, line: 'Warm as sun-baked sand at golden hour.' },
  },
  {
    id: 'sovereign_kettle_trophy',
    name: 'Sovereign’s Tea-Cosy Trophy',
    icon: '🫖',
    category: 'gift',
    dustCost: 0,
    description: 'Awarded for surviving the Steeped Pasture. Whistles softly at four o’clock.',
    radius: 28,
    side: 24,
    dyePart: 'tea-cosy',
    source: 'Clear The Steeped Pasture (Strange Portal)',
    use: {
      kind: 'shake',
      lines: [
        'A dignified little whistle escapes the spout.',
        'It smells faintly of chamomile and misplaced royalty.',
        'A tiny biscuit falls out, then hops right back inside.',
      ],
    },
  },
  // Rare finds: one for every boss below the camp, the two at the gates, and the three who run the second floors
  { id: 'bear_rocker', name: 'Grumblepaw’s Rocking Chair', icon: '🐻', category: 'found', dustCost: 0, description: 'Built for one bear, or one hero and most of their friends.', radius: 40, side: 42, dyePart: 'blanket', rest: { pip: { lift: 16, love: 4 } }, find: { act: 1, who: 'Old Grumblepaw', where: 'The Mossy Burrow', kind: 'grumble_bear' }, use: { kind: 'sit', lift: 20, rocks: true, line: 'It creaks like a bear who has heard this story before.' } },
  { id: 'bottled_slimeling', name: 'Bottled Slimeling', icon: '🫙', category: 'found', dustCost: 0, description: 'The lid is off. It just likes it in there.', radius: 24, dyePart: 'slimeling', find: { act: 1, who: 'Elder Bramble Slime', where: 'The Mossy Burrow', kind: 'elder_bramble_slime' } },
  { id: 'bristle_rug', name: 'Matriarch’s Bristle Rug', icon: '🐗', category: 'found', dustCost: 0, description: 'Shed, not skinned. She wants that known.', radius: 46, dyePart: 'border', flat: true, rest: { pip: { lift: 0, love: 3 } }, find: { act: 1, who: 'Thornback Matriarch', where: 'Thornback Hollow', kind: 'thornback_matriarch' } },
  { id: 'cheese_table', name: 'The Baron’s Cheese Table', icon: '🧀', category: 'found', dustCost: 0, description: 'Aged eleven years. Still a table, mostly.', radius: 34, dyePart: 'wax rind', find: { act: 1, who: 'Baron von Crumb', where: 'The Miller’s Cellar', kind: 'mouse_baron' } },
  { id: 'honey_barrel', name: 'Badger’s Honey Barrel', icon: '🍯', category: 'found', dustCost: 0, description: 'She has counted the spoons.', radius: 28, dyePart: 'ribbon', find: { act: 1, who: 'The Honey Badger', where: 'The Serpent Gate', kind: 'honey_badger' } },
  { id: 'morel_lamp', name: 'Mother Morel’s Night Light', icon: '🍄', category: 'found', dustCost: 0, description: 'One of the forty children. This one wanted to see the world.', radius: 28, dyePart: 'glow', rest: { owl: { lift: 54, love: 2 } }, find: { act: 1, who: 'Mother Morel', where: 'The Rootway Below', mobId: 'wild-deep-mother_morel' }, use: { kind: 'lamp', y: 32, reach: 170 } },
  { id: 'mossy_clock', name: 'Mosskeeper’s Tall Clock', icon: '🕰️', category: 'found', dustCost: 0, description: 'Right twice a day, and proud of it.', radius: 28, side: 30, dyePart: 'moss', rest: { owl: { lift: 88, love: 6 } }, find: { act: 2, who: 'Clockwork Mosskeeper', where: 'The Clockwork Cistern', kind: 'clockwork_mosskeeper' } },
  { id: 'frog_tub', name: 'Lily Tub', icon: '🐸', category: 'found', dustCost: 0, description: 'Comes with a very small frog, who was here first.', radius: 34, dyePart: 'flowers', find: { act: 2, who: 'Mire-Lantern Frog', where: 'The Mire-Lantern Grotto', kind: 'mire_lantern_frog' } },
  { id: 'floating_lectern', name: 'Veyra’s Floating Book', icon: '📖', category: 'found', dustCost: 0, description: 'Turns its own pages. Sighs if you skip ahead.', radius: 28, side: 26, dyePart: 'cover', find: { act: 2, who: 'Archivist Veyra', where: 'The Drowned Scriptorium', kind: 'archivist_veyra' } },
  { id: 'pearl_shell', name: 'Dredge-King’s Pearl Shell', icon: '🦪', category: 'found', dustCost: 0, description: 'Lined with silk. Crabs know how to live.', radius: 36, side: 36, dyePart: 'silk', rest: { pip: { lift: 8, love: 5 } }, find: { act: 2, who: 'Dredge-King Crab', where: 'The Barnacle Vault', kind: 'gilded_dredge_crab' }, use: { kind: 'sit', lift: 4, line: 'You can hear the sea. It is asking for its chair back.' } },
  { id: 'pumpkin_pouffe', name: 'Prize Pumpkin Pouffe', icon: '🎃', category: 'found', dustCost: 0, description: 'First place, three years running. Now you sit on it.', radius: 32, dyePart: 'skin', rest: { pip: { lift: 26, love: 3 } }, find: { act: 2, who: 'Lord Marrowby', where: 'The Tangled Conservatory', kind: 'prize_pumpkin' }, use: { kind: 'sit', lift: 25, line: 'First place, and surprisingly soft.' } },
  { id: 'ship_bottle', name: 'The Admiral’s Bottled Ship', icon: '⛵', category: 'found', dustCost: 0, description: 'The only ship he never sank.', radius: 32, side: 35, dyePart: 'sails', find: { act: 2, who: 'Admiral Billowbeak', where: 'The Belfry Gate', kind: 'admiral_pelican' } },
  { id: 'punch_clock_box', name: 'Night Shift Music Box', icon: '🎼', category: 'found', dustCost: 0, description: 'Plays one tune. It means the break is over.', radius: 26, side: 29, dyePart: 'lacquer', find: { act: 2, who: 'Foreman Ticktock', where: 'The Engine Deeps', mobId: 'wild-deep-foreman_ticktock' } },
  { id: 'helmet_aquarium', name: 'Sir Overdue’s Fish Tank', icon: '🤿', category: 'found', dustCost: 0, description: 'The fish has the helmet now. The book is still missing.', radius: 28, side: 34, dyePart: 'fish', find: { act: 2, who: 'Sir Overdue', where: 'The Sunken Stacks', mobId: 'wild-deep-sir_overdue' } },
  // Something for upstairs, and something from the visitors
  { id: 'patchwork_bed', name: 'Patchwork Bed', icon: '🛌', category: 'cozy', dustCost: 60, description: 'Sewn from forty small squares and one large one.', radius: 42, side: 35, dyePart: 'quilt', rest: { pip: { lift: 24, love: 8 } }, use: { kind: 'sit', lift: 12, line: 'Just for a moment. Everybody says that.' } },
  { id: 'guest_book', name: 'Guest Book', icon: '📓', category: 'gift', dustCost: 0, description: 'Everybody signed it. Somebody signed it twice.', radius: 24, side: 27, dyePart: 'cover', source: 'Grant three visitors a wish' },
  // On the wall
  { id: 'wall_painting', name: 'Campfire Painting', icon: '🖼️', category: 'cozy', dustCost: 35, description: 'If you look long enough, it crackles.', radius: 48, wall: { w: 50, h: 38 } },
  { id: 'wall_window', name: 'Round Window', icon: '🪟', category: 'cozy', dustCost: 45, description: 'The view is better than the weather.', radius: 36, dyePart: 'curtains', wall: { w: 42, h: 37 } },
  { id: 'wall_shelf', name: 'Little Wall Shelf', icon: '🏺', category: 'craft', dustCost: 30, description: 'Two jars, one plant, no room for more.', radius: 36, dyePart: 'jars', wall: { w: 38, h: 26 } },
  { id: 'wall_lantern', name: 'Wall Lantern', icon: '🏮', category: 'craft', dustCost: 25, description: 'For reading, and for finding your other boot.', radius: 20, dyePart: 'glass', wall: { w: 20, h: 30 }, use: { kind: 'lamp', y: -6, reach: 170 } },
  { id: 'wall_clock', name: 'Cuckoo Clock', icon: '🕰️', category: 'craft', dustCost: 40, description: 'The cuckoo is on a break.', radius: 26, dyePart: 'roof', wall: { w: 27, h: 40 } },
  { id: 'wall_antlers', name: 'Antler Coat Hooks', icon: '🦌', category: 'craft', dustCost: 30, description: 'Shed every spring, and left on your doorstep.', radius: 36, dyePart: 'scarf', wall: { w: 38, h: 32 } },
  { id: 'serpent_crest', name: 'Serpent Crest', icon: '🛡️', category: 'trophy', dustCost: 0, unlockAct: 1, description: 'For ending the rattling in the pinewood.', radius: 30, dyePart: 'field', wall: { w: 30, h: 35 } },
  { id: 'bell_crest', name: 'Drowned Bell Crest', icon: '🛡️', category: 'trophy', dustCost: 0, unlockAct: 2, description: 'For letting the ruins sleep at last.', radius: 30, dyePart: 'field', wall: { w: 30, h: 35 } },
  { id: 'keepsake_string', name: 'Keepsake String', icon: '🎏', category: 'gift', dustCost: 0, description: 'One charm for every holiday you have spent here.', radius: 80, wall: { w: 84, h: 24 }, source: 'Open a gift on any holiday' },
  // Christmas
  { id: 'xmas_tree', name: 'Lantern-Top Tree', icon: '🎄', category: 'holiday', holiday: 'christmas', dustCost: 0, description: 'Pip wanted the star. The lantern won.', radius: 44, use: { kind: 'lamp', y: 80, reach: 220 } },
  { id: 'xmas_presents', name: 'Pile of Presents', icon: '🎁', category: 'holiday', holiday: 'christmas', dustCost: 0, description: 'They are for shaking, not for opening.', radius: 38, use: { kind: 'shake', lines: ['Something rattles. Something else says “shh”.', 'Socks. That is the sound of socks.', 'It purrs. You put it back very gently.', 'A bell rings inside. Or a spoon with big dreams.', 'This one has Pip’s teeth marks in the corner.', 'Completely silent. Those are the best ones.'] } },
  { id: 'xmas_snowglobe', name: 'Cottage Snow Globe', icon: '🔮', category: 'holiday', holiday: 'christmas', dustCost: 0, description: 'There is a smaller snow globe in the cottage inside.', radius: 28, use: { kind: 'shake', lines: ['A blizzard! Somewhere very small, somebody shuts a window.', 'For a second it snows in the real window too.', 'The tiny cottage inside has its lights on. They wave.'] } },
  { id: 'xmas_stocking', name: 'Pip’s Stocking', icon: '🧦', category: 'holiday', holiday: 'christmas', dustCost: 0, description: 'He has been checking it since October.', radius: 20, wall: { w: 20, h: 35 } },
  { id: 'xmas_lights', name: 'String of Lights', icon: '💡', category: 'holiday', holiday: 'christmas', dustCost: 0, description: 'If one goes out, they all take turns being sad.', radius: 90, wall: { w: 96, h: 22 }, use: { kind: 'lamp', y: 0, reach: 190 } },
  { id: 'xmas_garland', name: 'Pinewood Garland', icon: '🌿', category: 'holiday', holiday: 'christmas', dustCost: 0, description: 'Real pine. Real cones. One real beetle.', radius: 82, wall: { w: 86, h: 28 } },
  { id: 'xmas_wreath', name: 'Bell Wreath', icon: '🔔', category: 'holiday', holiday: 'christmas', dustCost: 0, description: 'Rings when somebody brings snow in.', radius: 34, wall: { w: 35, h: 37 } },
  // Easter
  { id: 'easter_basket', name: 'Egg Basket', icon: '🧺', category: 'holiday', holiday: 'easter', dustCost: 0, description: 'Never put all your eggs in it. Well. Too late.', radius: 34 },
  { id: 'easter_bunny', name: 'Sitting Bunny', icon: '🐰', category: 'holiday', holiday: 'easter', dustCost: 0, description: 'Made of felt. The blinking is probably a draft.', radius: 26, dyePart: 'ribbon' },
  { id: 'easter_egg_1', name: 'Honey-Wave Egg', icon: '🥚', category: 'holiday', holiday: 'easter', dustCost: 0, description: 'Painted with a steady paw.', radius: 18 },
  { id: 'easter_egg_2', name: 'Teapot-Dot Egg', icon: '🥚', category: 'holiday', holiday: 'easter', dustCost: 0, description: 'Forty dots. She counted.', radius: 18 },
  { id: 'easter_egg_3', name: 'Zigzag Egg', icon: '🥚', category: 'holiday', holiday: 'easter', dustCost: 0, description: 'Painted during the hiccups.', radius: 18 },
  { id: 'easter_egg_4', name: 'Meadow Egg', icon: '🥚', category: 'holiday', holiday: 'easter', dustCost: 0, description: 'Four flowers in a row, best behavior.', radius: 18 },
  { id: 'easter_egg_5', name: 'Midnight Egg', icon: '🥚', category: 'holiday', holiday: 'easter', dustCost: 0, description: 'The stars are in the right places. The owl checked.', radius: 18 },
  { id: 'easter_egg_6', name: 'Picnic Egg', icon: '🥚', category: 'holiday', holiday: 'easter', dustCost: 0, description: 'Matches the blanket.', radius: 18 },
  // Halloween
  { id: 'halloween_pumpkin', name: 'Grinning Pumpkin', icon: '🎃', category: 'holiday', holiday: 'halloween', dustCost: 0, description: 'It was smiling before it was carved.', radius: 32, use: { kind: 'lamp', y: 18, reach: 150 } },
  { id: 'halloween_ghost', name: 'Shy Little Ghost', icon: '👻', category: 'holiday', holiday: 'halloween', dustCost: 0, description: 'Scared of the dark, so it brought a candle.', radius: 26, dyePart: 'candle', use: { kind: 'lamp', y: 30, reach: 120 } },
  { id: 'halloween_cauldron', name: 'Treat Cauldron', icon: '🍬', category: 'holiday', holiday: 'halloween', dustCost: 0, description: 'Take one. We both know you took three.', radius: 32, dyePart: 'sweets' },
  { id: 'halloween_bats', name: 'Paper Bats', icon: '🦇', category: 'holiday', holiday: 'halloween', dustCost: 0, description: 'Cut from Rowan’s old newspapers.', radius: 80, dyePart: 'paper', wall: { w: 84, h: 24 } },
  { id: 'clackclaw_trophy', name: 'Clackclaw’s Second-Best Hat', icon: '🦀', category: 'found', dustCost: 0, description: 'He has a best one. He is wearing it.', radius: 34, side: 30, find: { act: 3, who: 'Captain Clackclaw', where: 'Sea-Glass Grotto', kind: 'captain_clackclaw' } },
  { id: 'wisp_trophy', name: 'Caged Glimmer', icon: '💠', category: 'found', dustCost: 0, description: 'The door is open. It likes the view from inside.', radius: 30, side: 28, find: { act: 3, who: 'The Lighthouse Wisp', where: 'Old Signal Tower', kind: 'lighthouse_wisp' }, use: { kind: 'lamp', y: 48, reach: 170 } },
  { id: 'kraken_trophy', name: 'Kraken Paperweight', icon: '🐙', category: 'found', dustCost: 0, description: 'It will not let go of the bell. Do not ask for the bell.', radius: 34, side: 30, find: { act: 3, who: 'The Tide-Glass Kraken', where: 'Barnacle Drydock', kind: 'tideglass_kraken' } },
  { id: 'seashell_rug', name: 'Seashell Rug', icon: '🐚', category: 'gift', dustCost: 0, description: 'Put an ear to it and you can hear the floor.', radius: 46, flat: true, rest: { pip: { lift: 0, love: 3 } }, source: 'Fill 3 garden orders' },
  { id: 'driftwood_bench', name: 'Driftwood Bench', icon: '🪵', category: 'gift', dustCost: 0, description: 'Went around the world once. Would like to sit down now, too.', radius: 42, source: 'Fill 6 garden orders', use: { kind: 'sit', lift: 12, line: 'The wood still rocks a little, like the sea.' } },
  { id: 'porthole_window', name: 'Porthole Window', icon: '⛵', category: 'gift', dustCost: 0, description: 'It is always evening out there.', radius: 40, wall: { w: 34, h: 34 }, source: 'Fill 10 garden orders' },
  { id: 'little_lighthouse', name: 'Little Lighthouse', icon: '🗼', category: 'gift', dustCost: 0, description: 'Keeps your chairs from running into the table.', radius: 26, source: 'Fill 15 garden orders', use: { kind: 'lamp', y: 62, reach: 210 } },
  { id: 'aquarium', name: 'Barnaby’s Big Tank', icon: '🐠', category: 'gift', dustCost: 0, description: 'One of every kind you have caught moves in. They voted on the gravel.', radius: 50, side: 34, source: 'Reach fishing skill 75' },
  { id: 'story_board', name: 'Story Board', icon: '🗺️', category: 'gift', dustCost: 0, description: 'A map, some string, and far too many pins. Somebody always wants to go somewhere.', radius: 42, side: 30, source: 'When somebody new moves into camp', use: { kind: 'trips' } },
  { id: 'camp_banner', name: 'Camp Banner', icon: '🎌', category: 'gift', dustCost: 0, description: 'Everybody sewed one corner. There are more than four corners.', radius: 34, dyePart: 'cloth', wall: { w: 30, h: 46 }, source: 'Be One of Us at camp' },
  { id: 'whiskers_plaque', name: 'Old Whiskers, in Oak', icon: '🐡', category: 'gift', dustCost: 0, description: 'Only his portrait. He is back in the pond, telling everybody.', radius: 40, wall: { w: 44, h: 32 }, source: 'Catch Old Whiskers' },
  { id: 'bell_fish_plaque', name: 'The Drowned Bell, in Oak', icon: '🔔', category: 'gift', dustCost: 0, description: 'Hangs very still. Rings when nobody is looking.', radius: 40, wall: { w: 44, h: 32 }, source: 'Catch The Drowned Bell' },
  { id: 'regret_plaque', name: 'The Captain’s Regret, in Oak', icon: '🦈', category: 'gift', dustCost: 0, description: 'The captain came by, looked at it for a while, and asked about his pipe.', radius: 40, wall: { w: 44, h: 32 }, source: 'Catch The Captain’s Regret' },
];

/** Every fish with a name hangs on the wall once it was caught. */
export const FISH_PLAQUES: Partial<Record<FishId, FurnitureId>> = {
  old_whiskers: 'whiskers_plaque',
  the_drowned_bell: 'bell_fish_plaque',
  captains_regret: 'regret_plaque',
};

/** The pieces only a boss can give. */
export const FOUND_FURNITURE: ReadonlyArray<FurnitureDef & { find: FurnitureFind }> = FURNITURE_CATALOG.filter(
  (f): f is FurnitureDef & { find: FurnitureFind } => f.find !== undefined,
);

export const FURNITURE_MAP = Object.fromEntries(FURNITURE_CATALOG.map((f) => [f.id, f])) as Record<FurnitureId, FurnitureDef>;
export const STARTER_FURNITURE_IDS: readonly FurnitureId[] = FURNITURE_CATALOG.filter((f) => f.dustCost === 0 && f.category === 'cozy').map((f) => f.id);

export const GARDEN_SEEDS: readonly SeedDef[] = [
  {
    id: 'sunpetal',
    name: 'Sunpetal Seeds',
    cropName: 'Sunpetal',
    icon: '🌻',
    dustCost: 5,
    growSec: 45,
    yieldCount: 2,
    color: 0xffd54f,
    accent: 0xfff3b0,
    hint: 'Grows fast · Used for +25% XP Gain Broth',
  },
  {
    id: 'ember_pepper',
    name: 'Ember Pepper Seeds',
    cropName: 'Ember Pepper',
    icon: '🌶️',
    dustCost: 8,
    growSec: 60,
    yieldCount: 2,
    color: 0xff5a3d,
    accent: 0xffb38a,
    hint: 'Spicy · Used for +12% Power & +6% Crit Chili',
  },
  {
    id: 'moon_mint',
    name: 'Moon-Mint Seeds',
    cropName: 'Moon-Mint',
    icon: '🌿',
    dustCost: 8,
    growSec: 60,
    yieldCount: 2,
    color: 0x5eead4,
    accent: 0xc2fff5,
    hint: 'Cool & brisk · Used for +12% Haste & +10% Speed Tart',
  },
  {
    id: 'iron_root',
    name: 'Ironbark Root Seeds',
    cropName: 'Ironbark Root',
    icon: '🥕',
    dustCost: 10,
    growSec: 75,
    yieldCount: 2,
    color: 0xd98648,
    accent: 0xf7cfa0,
    hint: 'Hearty · Used for +15% Max HP & -8% Damage Taken Pie',
  },
  {
    id: 'star_berry',
    name: 'Starlight Berry Seeds',
    cropName: 'Starlight Berry',
    icon: '🫐',
    dustCost: 14,
    growSec: 90,
    yieldCount: 2,
    color: 0x9b72ff,
    accent: 0xe2d4ff,
    hint: 'Sparkling · Used for +35% Magic Find & +5% Crit Glaze',
  },
  {
    id: 'golden_truffle',
    name: 'Hearth Truffle Spores',
    cropName: 'Hearth Truffle',
    icon: '🍄',
    dustCost: 20,
    growSec: 120,
    yieldCount: 1,
    color: 0xf5c85b,
    accent: 0xfff4cc,
    hint: 'Rare delicacy · Used for Grand Hearthbound Feast',
  },
  {
    id: 'sea_kelp',
    name: 'Sea-Kelp Fronds',
    cropName: 'Sea-Kelp',
    icon: '🌊',
    dustCost: 12,
    growSec: 70,
    yieldCount: 2,
    color: 0x2fa887,
    accent: 0x8ef5d2,
    hint: 'Coastal · Used for Tidecoast Chowder (+15% Max HP & +12% Move Speed)',
  },
  {
    id: 'sun_fig',
    name: 'Sun-Fig Cuttings',
    cropName: 'Sun-Fig',
    icon: '🥭',
    dustCost: 15,
    growSec: 85,
    yieldCount: 2,
    color: 0xf29f3d,
    accent: 0xffe29a,
    hint: 'Golden-hour fruit · Used for Amber Fig Tart (+15% Power & +8% Crit)',
  },
  {
    id: 'amber_lotus',
    name: 'Amber Lotus Bulbs',
    cropName: 'Amber Lotus',
    icon: '🪷',
    dustCost: 22,
    growSec: 110,
    yieldCount: 1,
    color: 0xf4c44e,
    accent: 0xfff6c7,
    hint: 'Act 3 rare bloom · Used for Lighthouse Elixir (+25% XP, +14% Haste & +35% Magic Find)',
  },
  // Not for sale: see `garden.ts` for where they come from. Slow on purpose, for the time away from the game
  { id: 'amber_corn', name: 'Amber Corn Kernels', cropName: 'Amber Corn', icon: '🌽', dustCost: 0, growSec: 1200, yieldCount: 3, color: 0xf2b53c, accent: 0xffe9a0, hint: 'Foes and bosses of the Pinewood carry some' },
  { id: 'lantern_gourd', name: 'Lantern Gourd Seeds', cropName: 'Lantern Gourd', icon: '🎃', dustCost: 0, growSec: 3600, yieldCount: 2, color: 0xe88a35, accent: 0xffd98a, hint: 'Foes and bosses of the Sunken Ruins carry some' },
  { id: 'night_lily', name: 'Night Lily Bulbs', cropName: 'Night Lily', icon: '🌷', dustCost: 0, growSec: 7200, yieldCount: 2, color: 0xa98be8, accent: 0xf0e6ff, hint: 'Carried by foes you beat at Nightfall' },
  { id: 'tide_kelp', name: 'Ribbon Kelp Spores', cropName: 'Ribbon Kelp', icon: '🌿', dustCost: 0, growSec: 1800, yieldCount: 3, color: 0x3fbf9f, accent: 0xb6ffe9, hint: 'Foes and bosses of the Tidecoast carry some' },
  { id: 'salt_melon', name: 'Salt Melon Pips', cropName: 'Salt Melon', icon: '🍈', dustCost: 0, growSec: 14400, yieldCount: 2, color: 0x8fcf8a, accent: 0xf3ffd9, hint: 'Foes and bosses of the Tidecoast carry some' },
];

export const SEED_MAP = Object.fromEntries(GARDEN_SEEDS.map((s) => [s.id, s])) as Record<SeedId, SeedDef>;

export const GARDEN_RECIPES: readonly GardenRecipeDef[] = [
  {
    id: 'sunpetal_broth',
    name: 'Sunpetal Study Broth',
    icon: '🍵',
    durationSec: 900,
    effectText: '+25% XP Gain (15m)',
    recipe: { sunpetal: 2 },
    line: 'Bright, golden broth that makes every lesson stick.',
  },
  {
    id: 'ember_chili',
    name: 'Blazing Pepper Chili',
    icon: '🍲',
    durationSec: 900,
    effectText: '+12% Power & +6% Crit (15m)',
    recipe: { ember_pepper: 2 },
    line: 'Hattie warns: eat near water, fight near foes.',
  },
  {
    id: 'moon_tart',
    name: 'Moon-Mint Tart',
    icon: '🥧',
    durationSec: 900,
    effectText: '+12% Haste & +10% Speed (15m)',
    recipe: { moon_mint: 2 },
    line: 'Crisp mint pastry that puts spring in every cast.',
  },
  {
    id: 'iron_pie',
    name: 'Ironroot Shepherd’s Pie',
    icon: '🥘',
    durationSec: 900,
    effectText: '+15% Max HP & -8% Damage Taken (15m)',
    recipe: { iron_root: 2 },
    line: 'Sticks to the ribs like oak bark.',
  },
  {
    id: 'starberry_glaze',
    name: 'Starberry Glaze',
    icon: '🍮',
    durationSec: 900,
    effectText: '+35% Magic Find & +5% Crit (15m)',
    recipe: { star_berry: 2 },
    line: 'Leaves a faint shimmer on your fingers—chests notice.',
  },
  {
    id: 'hearth_feast',
    name: 'Grand Hearthbound Feast',
    icon: '🍽️',
    durationSec: 1200,
    effectText: '+20% XP, +10% Power, +10% Haste & +25% Magic Find (20m)',
    recipe: { golden_truffle: 1, sunpetal: 1, ember_pepper: 1 },
    line: 'The pride of the cottage garden. Worth every muddy boot.',
  },
  {
    id: 'tidecoast_chowder',
    name: 'Tidecoast Kelp Chowder',
    icon: '🥣',
    durationSec: 960,
    effectText: '+15% Max HP, -10% Damage Taken & +12% Speed (16m)',
    recipe: { sea_kelp: 2 },
    line: 'Warm sea-breeze in a bowl—sailors swear by it.',
  },
  {
    id: 'amber_fig_tart',
    name: 'Amber Sun-Fig Tart',
    icon: '🧁',
    durationSec: 960,
    effectText: '+15% Power & +8% Crit Chance (16m)',
    recipe: { sun_fig: 2 },
    line: 'Caramelized in golden-hour warmth until the crust sings.',
  },
  {
    id: 'lighthouse_elixir',
    name: 'Lighthouse Prism Elixir',
    icon: '🧪',
    durationSec: 1200,
    effectText: '+25% XP, +12% Power, +14% Haste & +35% Magic Find (20m)',
    recipe: { amber_lotus: 1, sea_kelp: 1, sun_fig: 1 },
    line: 'Glows like the Great Amber Lighthouse at dusk.',
  },
  // From the slow crops: they last longer, they do not hit harder
  { id: 'harvest_stew', name: 'Long Road Stew', icon: '🫕', durationSec: 2400, effectText: '+10% Power & +10% Max HP (40m)', recipe: { lantern_gourd: 1, amber_corn: 2 }, line: 'There is a whole evening in this pot.' },
  { id: 'moonlight_tea', name: 'Night Lily Tea', icon: '🫖', durationSec: 2400, effectText: '+15% XP & +10% Haste (40m)', recipe: { night_lily: 1, moon_mint: 2 }, line: 'Smells like the hour when everyone else is asleep.' },
  { id: 'melon_cooler', name: 'Salt Melon Cooler', icon: '🍹', durationSec: 2400, effectText: '+20% Magic Find, +10% Speed & -6% Damage Taken (40m)', recipe: { salt_melon: 1, tide_kelp: 1 }, line: 'The little umbrella is load-bearing.' },
];

export const GARDEN_RECIPE_MAP = Object.fromEntries(GARDEN_RECIPES.map((r) => [r.id, r])) as Record<GardenBuffId, GardenRecipeDef>;

/** Cottage area geometry constants */
export const COTTAGE_WIDTH = 1740;
export const COTTAGE_HEIGHT = 900;
/** How far above the rooms the ground goes on. */
export const COTTAGE_VIEW_ABOVE = 170;
export const COTTAGE_EXIT_POS: Vec2 = { x: 190, y: 420 };
export const COTTAGE_WORKBENCH_POS: Vec2 = { x: 620, y: 175 };

export interface RoomBounds {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  /** The back wall: where things hang. */
  wall: { xMin: number; xMax: number; yMin: number; yMax: number };
}

/** Saved furniture keeps its numbers, so a room may only ever grow. */
export const HOME_ROOMS: Record<HomeRoomId, RoomBounds> = {
  main: { xMin: 200, xMax: 1040, yMin: 220, yMax: 700, wall: { xMin: 204, xMax: 932, yMin: 84, yMax: 214 } },
  loft: { xMin: 280, xMax: 960, yMin: 220, yMax: 600, wall: { xMin: 284, xMax: 956, yMin: 84, yMax: 214 } },
  // The walls of these stop short of the corner, where the door back is
  sunroom: { xMin: 240, xMax: 1000, yMin: 220, yMax: 620, wall: { xMin: 244, xMax: 888, yMin: 84, yMax: 214 } },
  cellar: { xMin: 320, xMax: 940, yMin: 220, yMax: 580, wall: { xMin: 324, xMax: 828, yMin: 84, yMax: 214 } },
  hall: { xMin: 200, xMax: 1440, yMin: 220, yMax: 720, wall: { xMin: 204, xMax: 1328, yMin: 84, yMax: 214 } },
  // No furniture in the rain, so the wall is only there for the numbers
  garden: { xMin: 200, xMax: 1040, yMin: 130, yMax: 700, wall: { xMin: 204, xMax: 1036, yMin: 84, yMax: 126 } },
  balcony: { xMin: 220, xMax: 1240, yMin: 220, yMax: 650, wall: { xMin: 224, xMax: 1128, yMin: 84, yMax: 214 } },
};

/** The way out to the garden, in the right-hand wall. */
export const GARDEN_DOOR = { x: 1052, yMin: 368, yMax: 472 } as const;
/** The cottage as it stands in the garden: the middle of its foot, how big it is drawn, and its front door. */
export const GARDEN_HOUSE = { x: 300, y: 338, size: 262, doorX: 255, right: 430 } as const;
/** Where somebody stands who has just gone through the door, either way. */
export const GARDEN_STEPS = { out: { x: 262, y: 408 }, back: { x: 984, y: 420 } } as const;

export interface RoomDef {
  id: BuiltRoomId;
  name: string;
  icon: string;
  cost: number;
  /** The act that has to be beaten first. */
  act: ActId;
  blurb: string;
  /** Its door in the main room, and where somebody coming back stands. */
  door: Vec2;
  returnAt: Vec2;
  /** The way back from inside, and where somebody coming in stands. */
  exit: Vec2;
  enterAt: Vec2;
}

/** In the order of their price. All doors are in the main room, where no saved piece can stand in front of them on the wall. */
export const ROOM_CATALOG: readonly RoomDef[] = [
  { id: 'loft', name: 'Loft', icon: '🪜', cost: 120, act: 1, blurb: 'A snug second floor under the roof', door: { x: 986, y: 262 }, returnAt: { x: 912, y: 308 }, exit: { x: 896, y: 548 }, enterAt: { x: 822, y: 538 } },
  { id: 'sunroom', name: 'Sunroom', icon: '🌤️', cost: 160, act: 1, blurb: 'Warm tiles and tall windows', door: { x: 340, y: 690 }, returnAt: { x: 340, y: 640 }, exit: { x: 946, y: 262 }, enterAt: { x: 872, y: 308 } },
  { id: 'cellar', name: 'Root Cellar', icon: '🛢️', cost: 200, act: 1, blurb: 'Cool stone, lantern light and a smell of apples', door: { x: 900, y: 690 }, returnAt: { x: 900, y: 640 }, exit: { x: 886, y: 262 }, enterAt: { x: 812, y: 308 } },
  { id: 'hall', name: 'Great Hall', icon: '🏰', cost: 400, act: 2, blurb: 'The biggest room there is, with a wall fit for every trophy', door: { x: 620, y: 690 }, returnAt: { x: 620, y: 640 }, exit: { x: 1386, y: 262 }, enterAt: { x: 1312, y: 308 } },
  { id: 'balcony', name: 'Coastal Sun-Balcony', icon: '🌅', cost: 500, act: 3, blurb: 'A golden-hour deck that looks out over the Amber Tidecoast', door: { x: 1040, y: 562 }, returnAt: { x: 966, y: 562 }, exit: { x: 1186, y: 262 }, enterAt: { x: 1112, y: 308 } },
];

export const ROOM_MAP = Object.fromEntries(ROOM_CATALOG.map((r) => [r.id, r])) as Record<BuiltRoomId, RoomDef>;

/** Six sunlit soil beds, in pairs. Saves know them by number, so they can be moved. */
export const GARDEN_PLOT_SPOTS: ReadonlyArray<{ index: number; x: number; y: number }> = [
  { index: 0, x: 500, y: 270 },
  { index: 1, x: 660, y: 270 },
  { index: 2, x: 500, y: 425 },
  { index: 3, x: 660, y: 425 },
  { index: 4, x: 500, y: 580 },
  { index: 5, x: 660, y: 580 },
];

/** For each room. */
export const MAX_PLACED_FLOOR = 40;
export const MAX_PLACED_WALL = 16;
export const KILL_GROWTH_BONUS_SEC = 8;
export const WATER_GROWTH_FRACTION = 0.25;

/** A golden crop makes the next dish last longer. Water and good soil make it likelier. */
export const GOLDEN_CHANCE = { base: 0.1, watered: 0.15, perSoilRank: 0.06 } as const;
export const GOLDEN_MEAL_BONUS = 0.5;
/** Two beds side by side with the same crop may grow together into one giant. */
export const GIANT_CHANCE = { base: 0.25, perSoilRank: 0.08 } as const;
export const GIANT_EXTRA_YIELD = 3;
export const SOIL_RANKS: ReadonlyArray<{ name: string; cost: number; text: string }> = [
  { name: 'Turned Soil', cost: 40, text: 'Golden and giant crops turn up more often' },
  { name: 'Mill Compost', cost: 80, text: 'Even more often. The mice helped' },
  { name: 'Moonmoss Loam', cost: 140, text: 'Often, and every bed gives one crop more' },
];
export const LUNCHBOX_SIZE = 3;

/** How often a boss gives up its piece: a first chance, and a bit more for every win that came up empty. */
export const FIND_CHANCE = 0.12;
export const FIND_CHANCE_PER_DRY_WIN = 0.08;
export const FIND_TIER_BONUS = { cozy: 0, adventurer: 0.03, heroic: 0.06 } as const;

// ===== Company at home =====

export interface HomeCompanionDef {
  id: HomeCompanionId;
  name: string;
  icon: string;
  /** How to get them to move in. */
  missing: string;
  /** What they like, for the panel. */
  likes: string;
  speed: number;
  awake: readonly string[];
  asleep: readonly string[];
}

export const HOME_COMPANIONS: readonly HomeCompanionDef[] = [
  {
    id: 'pip',
    name: 'Pip',
    icon: '🦊',
    missing: 'Walk Pip home in Rowan’s quest “Somebody Small”',
    likes: 'Loves his nap cushion, and anything soft',
    speed: 92,
    awake: ['“You’re home! I kept the fire company.”', '“I chased my tail today. It’s fine, it got away.”', '“Is it supper? It feels like supper.”', '“I had that exact spot first. But we can share.”'],
    asleep: ['Pip’s ear twitches. He is chasing something slow.', 'Pip mumbles “five more naps”.', 'A very small snore.'],
  },
  {
    id: 'owl',
    name: 'Lantern Owl',
    icon: '🦉',
    missing: 'Hang up the Lantern Owl camp upgrade (B)',
    likes: 'Likes to sit high: clocks, shelves and little trees',
    speed: 150,
    awake: ['The owl bows. You bow back. It seems to matter.', '“Hoo.” A fair question.', 'The owl offers you a button it found.'],
    asleep: ['One eye opens, judges you, and closes.', 'The owl is asleep standing up, like a professional.'],
  },
];

export const HOME_COMPANION_MAP = Object.fromEntries(HOME_COMPANIONS.map((c) => [c.id, c])) as Record<HomeCompanionId, HomeCompanionDef>;

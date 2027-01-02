import type { ActId, FishId, MobKind, SeedId, SouvenirId, TripFolkId, TripId, TripSkill } from '../sim/types';

// ===== Who can go =====

export interface TripFolk {
  id: TripFolkId;
  name: string;
  icon: string;
  /** Comes home with more from trips that ask for this. */
  skill: TripSkill;
  /** How they set off. */
  off: string;
}

export const SKILLS: Record<TripSkill, { name: string; icon: string }> = {
  forage: { name: 'Finding Food', icon: '🍄' },
  water: { name: 'Wet Feet', icon: '💧' },
  trade: { name: 'Haggling', icon: '⚖️' },
  climb: { name: 'High Places', icon: '🧗' },
  night: { name: 'The Dark', icon: '🌙' },
  brave: { name: 'Nerve', icon: '🦁' },
};

/** The three from camp go as soon as they live there, the people from the road once they are friends. */
export const TRIP_FOLK: readonly TripFolk[] = [
  { id: 'cook', name: 'Hattie', icon: '🍲', skill: 'forage', off: '“If I’m not back by supper, there’s soup. There’s always soup.”' },
  { id: 'fisher', name: 'Barnaby', icon: '🎣', skill: 'water', off: '“Shh. I’m already gone.”' },
  { id: 'peddler', name: 'Pemberton', icon: '🧺', skill: 'trade', off: '“I leave with an empty basket and a plan. I return with neither.”' },
  { id: 'kite', name: 'Burr', icon: '🪁', skill: 'climb', off: '“The kite’s coming too. It insists.”' },
  { id: 'egg', name: 'Mrs. Plume', icon: '🥚', skill: 'brave', off: '“Somebody hold the egg.”' },
  { id: 'riddle', name: 'Old Nettle', icon: '🫖', skill: 'night', off: '“I know a shortcut. It’s lying, of course.”' },
  { id: 'fireflies', name: 'Wick', icon: '🫙', skill: 'night', off: '“I brought my own light! …They’re asleep.”' },
  { id: 'bird', name: 'Button', icon: '🐦', skill: 'climb', off: 'Button salutes with a wing and flies into a tree.' },
  { id: 'pinecones', name: 'Tumble', icon: '🌰', skill: 'brave', off: '“I’ve been practicing walking.”' },
  { id: 'quarrel', name: 'The Two Toads', icon: '🐸', skill: 'water', off: '“I’ll lead.” “No, I’LL lead.”' },
];

// ===== Where to =====

export type TripLength = 'short' | 'medium' | 'long';
/** A longer trip pays less for every hour, and brings home nicer things. */
export const TRIP_MINUTES: Record<TripLength, number> = { short: 20, medium: 120, long: 480 };
export const TRIP_DUST: Record<TripLength, readonly [number, number]> = { short: [8, 14], medium: [22, 34], long: [45, 70] };

export interface TripDef {
  id: TripId;
  name: string;
  icon: string;
  act: ActId;
  length: TripLength;
  skill: TripSkill;
  /** Somebody had to clear the way first. */
  after?: { kind: MobKind; who: string };
  seeds?: SeedId;
  fish?: FishId;
  timber?: number;
  amber?: number;
  bait?: boolean;
  /** Share of trips that also bring a brass key. */
  key?: number;
  /** Told by whoever went, when it all went to plan and when it did not. */
  good: string;
  odd: string;
}

export const TRIPS: readonly TripDef[] = [
  { id: 'mushroom_round', name: 'The Mushroom Round', icon: '🍄', act: 1, length: 'short', skill: 'forage', seeds: 'sunpetal', good: '{who} filled the basket, then the hat, then both boots.', odd: '{who} ate the first one “to be safe” and spent the trip explaining clouds to a tree.' },
  { id: 'creek_stones', name: 'Stepping Stones', icon: '🪨', act: 1, length: 'short', skill: 'water', fish: 'puddle_minnow', good: '{who} crossed the creek eleven times, just to be sure.', odd: 'The third stone was a turtle. {who} is now a friend of the turtle.' },
  { id: 'owl_post', name: 'Letters for the Owls', icon: '🦉', act: 1, length: 'medium', skill: 'night', seeds: 'moon_mint', timber: 1, good: '{who} delivered every letter. The owls wrote back: “Who?”', odd: 'The owls graded {who}’s handwriting. It was not a good grade.' },
  { id: 'fallen_pines', name: 'After the Storm', icon: '🪵', act: 1, length: 'medium', skill: 'brave', timber: 3, good: '{who} brought home the good wood, and a squirrel that came with it.', odd: '{who} sat on every log to test it. That took most of the time.' },
  { id: 'marcus_attic', name: 'What Marcus Left Behind', icon: '🐍', act: 1, length: 'long', skill: 'brave', after: { kind: 'marcus_rattlesnake', who: 'Marcus' }, key: 0.4, timber: 2, good: '{who} found four spare rattles and a diary that is mostly about shoes.', odd: 'Something rattled. It was {who}’s own teeth.' },
  { id: 'baron_cellar', name: 'The Baron’s Second Cellar', icon: '🧀', act: 1, length: 'long', skill: 'trade', after: { kind: 'mouse_baron', who: 'the Mouse Baron' }, key: 0.4, seeds: 'sunpetal', good: '{who} bought the whole cellar for a button. The mice think they won.', odd: '{who} came back with a receipt for forty cheeses and no cheeses.' },
  { id: 'roof_tiles', name: 'Up on the Aqueduct', icon: '🏛️', act: 2, length: 'short', skill: 'climb', amber: 1, good: '{who} could see the camp from up there, and waved. Nobody waved back.', odd: '{who} got up easily. Getting down took a while, and a rope, and two frogs.' },
  { id: 'lily_market', name: 'The Lily Market', icon: '🪷', act: 2, length: 'short', skill: 'trade', bait: true, good: '{who} was told “last price” nine times, and it was true once.', odd: 'The frogs only take flies. {who} had to borrow some.' },
  { id: 'lamp_rounds', name: 'Lamp Rounds', icon: '🏮', act: 2, length: 'medium', skill: 'night', seeds: 'lantern_gourd', good: '{who} lit thirty lamps, and blew out one that was asking for it.', odd: '{who} lit thirty lamps. Twenty-nine were lamps.' },
  { id: 'clock_parts', name: 'Spare Parts', icon: '⚙️', act: 2, length: 'medium', skill: 'brave', amber: 2, good: '{who} found a gear that fits nothing at all. Orin nearly cried.', odd: '{who} came home ticking. It stops after supper.' },
  { id: 'library_fines', name: 'Overdue', icon: '📚', act: 2, length: 'long', skill: 'night', after: { kind: 'archivist_veyra', who: 'Veyra' }, key: 0.4, amber: 2, good: '{who} returned a book that was 300 years late. They let it slide.', odd: '{who} sneezed in the reading room. They are still shushing.' },
  { id: 'bell_dive', name: 'Under the Belfry', icon: '🔔', act: 2, length: 'long', skill: 'water', after: { kind: 'bellkeeper_sentinel', who: 'the Bellkeeper' }, fish: 'glass_eel', amber: 2, good: '{who} dove for an hour and found the clapper. And an eel. Mostly the eel.', odd: 'The bell rang once while {who} was inside it. {who} says “WHAT?” a lot now.' },
  { id: 'beachcombing', name: 'Beachcombing', icon: '🐚', act: 3, length: 'short', skill: 'forage', timber: 2, good: '{who} walked the whole beach and only argued with two gulls.', odd: 'A crab has {who}’s hat. They agreed on shared custody.' },
  { id: 'night_boat', name: 'Out with the Night Boat', icon: '⛵', act: 3, length: 'medium', skill: 'water', fish: 'harbor_mackerel', bait: true, good: '{who} caught supper for twenty. They were nineteen, so {who} had two.', odd: '{who} was seasick in the harbor. Before the boat left.' },
  { id: 'cliff_nests', name: 'The Gull Cliffs', icon: '🪺', act: 3, length: 'medium', skill: 'climb', seeds: 'salt_melon', timber: 2, good: '{who} brought back three feathers and the respect of a gull.', odd: 'The gulls sat on {who} for an hour. It was quite warm.' },
  { id: 'dredge_wreck', name: 'The Captain’s Locker', icon: '⚓', act: 3, length: 'long', skill: 'brave', after: { kind: 'captain_clackclaw', who: 'Captain Clackclaw' }, key: 0.4, amber: 3, good: '{who} picked the lock with a fish bone. There was a better fish bone inside.', odd: '{who} opened the locker. Somebody was in it, and was very polite about it.' },
  { id: 'lighthouse_stairs', name: 'One Thousand Stairs', icon: '🗼', act: 3, length: 'long', skill: 'climb', after: { kind: 'old_barnacle_king', who: 'the Barnacle King' }, seeds: 'tide_kelp', amber: 3, good: '{who} counted one thousand and one, and is writing a letter about it.', odd: '{who} got to the top and remembered the lunch was at the bottom.' },
];
export const TRIP_MAP = Object.fromEntries(TRIPS.map((t) => [t.id, t])) as Record<TripId, TripDef>;

// ===== What only they bring home =====

export interface Souvenir {
  id: SouvenirId;
  name: string;
  icon: string;
  act: ActId;
  note: string;
}

export const SOUVENIRS: readonly Souvenir[] = [
  { id: 'left_sock', name: 'A Single Left Sock', icon: '🧦', act: 1, note: 'Somewhere a foot is waiting.' },
  { id: 'very_flat_stone', name: 'A Very Flat Stone', icon: '🪨', act: 1, note: 'Would skip nine times. Nobody dares throw it.' },
  { id: 'rattle_rattle', name: 'A Baby’s Rattle Rattle', icon: '🐍', act: 1, note: 'It is a rattle that looks like a rattle.' },
  { id: 'owl_reply', name: 'A Letter That Says “Who?”', icon: '✉️', act: 1, note: 'Signed by eleven owls.' },
  { id: 'frog_coin', name: 'A Coin with a Frog on Both Sides', icon: '🪙', act: 2, note: 'Good for settling arguments between frogs.' },
  { id: 'late_ticket', name: 'The Oldest Library Card', icon: '🎫', act: 2, note: 'Name: smudged. Fine: enormous.' },
  { id: 'gear_of_nothing', name: 'The Gear That Fits Nothing', icon: '⚙️', act: 2, note: 'Orin visits it sometimes.' },
  { id: 'tiny_umbrella', name: 'A Very Tiny Umbrella', icon: '⛱️', act: 2, note: 'Keeps one raindrop off, if you pick the raindrop.' },
  { id: 'gull_medal', name: 'A Medal from a Gull', icon: '🎖️', act: 3, note: 'For services to chips.' },
  { id: 'ship_in_cork', name: 'A Ship in a Cork', icon: '🍾', act: 3, note: 'They got it the wrong way round.' },
  { id: 'kings_spoon', name: 'The King’s Second Spoon', icon: '🥄', act: 3, note: 'He asks about it in his sleep.' },
  { id: 'warm_shell', name: 'A Shell That Hums', icon: '🐚', act: 3, note: 'Only one tune. It is a good one.' },
];
export const SOUVENIR_MAP = Object.fromEntries(SOUVENIRS.map((s) => [s.id, s])) as Record<SouvenirId, Souvenir>;
/** How often a trip of each length finds one that is still missing. */
export const SOUVENIR_CHANCE: Record<TripLength, number> = { short: 0.06, medium: 0.2, long: 0.5 };

/** Trips that can be under way at once, by how many have come home. */
export const TRIP_SLOTS: ReadonlyArray<{ from: number; slots: number }> = [
  { from: 0, slots: 2 },
  { from: 8, slots: 3 },
  { from: 25, slots: 4 },
];

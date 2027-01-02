import type { ActId, Vec2 } from '../sim/types';

export interface Sight {
  id: string;
  act: ActId;
  name: string;
  /** What is written on the back of the postcard. */
  line: string;
  at: Vec2;
  /** Half of its width, kept clear of trees and clutter. 0: it was there before, and needs nothing drawn. */
  half: number;
}

/** Places worth a detour. The first visit puts a postcard in the collection. Ids never change, because saves hold them. */
export const SIGHTS: readonly Sight[] = [
  { id: 'stump_house', act: 1, name: 'The Smallest House', line: 'Somebody lives in there. They would like you to knock more quietly.', at: { x: 2960, y: 430 }, half: 90 },
  { id: 'giant_footprint', act: 1, name: 'The Duck Pond', line: 'It has five toes. Nobody at camp wants to talk about it.', at: { x: 330, y: 2160 }, half: 130 },
  { id: 'oak_swing', act: 1, name: 'The Oldest Swing', line: 'It swings a little even when there is no wind. It is just happy.', at: { x: 2930, y: 2150 }, half: 120 },
  { id: 'mill_wheel', act: 1, name: 'The Old Mill Wheel', line: 'It has ground flour for a hundred years. The mice ate most of it.', at: { x: 2098, y: 2575 }, half: 0 },
  { id: 'scarecrow', act: 1, name: 'Mr. Straw', line: 'The crows bring him hats. He has never scared anybody.', at: { x: 2735, y: 2810 }, half: 0 },
  { id: 'serpent_ring', act: 1, name: 'The Serpent’s Ring', line: 'Eight little stones, all still warm. He curls up here when he cannot sleep.', at: { x: 3000, y: 1120 }, half: 0 },

  { id: 'lantern_lady', act: 2, name: 'The Lady with the Lamp', line: 'The water took the whole town. She is still holding the light up for it.', at: { x: 4250, y: 2420 }, half: 90 },
  { id: 'stranded_ferry', act: 2, name: 'The Ferry in the Trees', line: 'It ran late once, and then the river left.', at: { x: 360, y: 3080 }, half: 150 },
  { id: 'sunken_clock', act: 2, name: 'Half Past Half', line: 'Only the upper hours are left. Locals say that is enough time for anybody.', at: { x: 4230, y: 3560 }, half: 130 },
  { id: 'bell_shrine', act: 2, name: 'The Bell That Hums', line: 'Put an ear to it and you hear supper being called, a long time ago.', at: { x: 2180, y: 740 }, half: 0 },
  { id: 'lily_market', act: 2, name: 'Market on the Water', line: 'Open on every full moon. Prices are in flies.', at: { x: 1180, y: 3420 }, half: 0 },
  { id: 'glass_fountain', act: 2, name: 'The Clockwork Fountain', line: 'It waters the gardens by itself. Nobody ever told it to stop.', at: { x: 2800, y: 3400 }, half: 0 },

  { id: 'whale_bones', act: 3, name: 'Old Humphrey', line: 'He swam in to hear the harbor band and liked it so much that he stayed.', at: { x: 1000, y: 3130 }, half: 220 },
  { id: 'sand_castle', act: 3, name: 'Castle Low-Tide', line: 'Population: one crab. He takes his duties very seriously.', at: { x: 1400, y: 1620 }, half: 130 },
  { id: 'beach_huts', act: 3, name: 'The Three Huts', line: 'Red, yellow and blue have not spoken since the towel incident.', at: { x: 640, y: 2640 }, half: 165 },
  { id: 'ship_in_a_bottle', act: 3, name: 'The Ship in the Bottle', line: 'The sailors are fine. They just cannot agree on who forgot the corkscrew.', at: { x: 3060, y: 3180 }, half: 190 },
  { id: 'picnic', act: 3, name: 'Somebody’s Picnic', line: 'The tea is still warm. You look around. Nobody. You have a biscuit.', at: { x: 2420, y: 1900 }, half: 110 },
  { id: 'beached_boat', act: 3, name: 'The Upside-Down Boat', line: 'The gull says it is hers. You are not going to argue with the gull.', at: { x: 560, y: 800 }, half: 130 },
  { id: 'giant_shell', act: 3, name: 'The Hill Shell', line: 'Hold your ear to it and you hear the sea. Hold it longer and it asks what you want.', at: { x: 4200, y: 2860 }, half: 110 },
  { id: 'kite', act: 3, name: 'The Patient Kite', line: 'Tied up by a child who had to go home for supper, some summers ago.', at: { x: 2960, y: 760 }, half: 90 },
  { id: 'standing_stones', act: 3, name: 'The Four Who Wait', line: 'There were five. The fifth got bored.', at: { x: 4180, y: 820 }, half: 140 },
];
export const SIGHT_MAP = Object.fromEntries(SIGHTS.map((s) => [s.id, s])) as Record<string, Sight>;

/** How close counts as having been there. */
export const SIGHT_RANGE = 190;
export const SIGHT_GIFT = { dust: 12, xpShare: 0.03 };
/** For every act whose sights are all seen. */
export const SIGHTS_ALL_GIFT = { keepsakes: 2, dust: 60 };

import type { ActId, FurnitureId, SeedId, VisitorId } from '../sim/types';

/** Two different crops in beds that touch can leave seeds of something slower and rarer. */
export interface CrossDef {
  from: readonly [SeedId, SeedId];
  gives: SeedId;
}

export const CROSSES: readonly CrossDef[] = [
  { from: ['sunpetal', 'golden_truffle'], gives: 'amber_corn' },
  { from: ['ember_pepper', 'iron_root'], gives: 'lantern_gourd' },
  { from: ['moon_mint', 'star_berry'], gives: 'night_lily' },
  { from: ['sea_kelp', 'moon_mint'], gives: 'tide_kelp' },
  { from: ['sea_kelp', 'sun_fig'], gives: 'salt_melon' },
];

/** Every harvest beside the right neighbour that leaves nothing makes the next one likelier. */
export const CROSS_CHANCE = { base: 0.25, perTry: 0.15 } as const;
export const CROSS_SEEDS = 2;

/** Seeds that only turn up on the road, by act. Night Lilies come from foes beaten at Nightfall. */
export const WILD_SEEDS: Record<ActId, readonly SeedId[]> = {
  1: ['amber_corn'],
  2: ['lantern_gourd'],
  3: ['tide_kelp', 'salt_melon'],
};
export const NIGHT_SEED: SeedId = 'night_lily';
export const SEED_DROP_CHANCE = { normal: 0.012, elite: 0.12, miniboss: 0.3, actboss: 0.6 } as const;

export type GardenToolId = 'sprinkler' | 'scarecrow';

export const GARDEN_TOOLS: ReadonlyArray<{ id: GardenToolId; name: string; icon: string; cost: number; text: string }> = [
  { id: 'sprinkler', name: 'Brass Sprinkler', icon: '💦', cost: 120, text: 'Waters every bed by itself, the moment you plant' },
  { id: 'scarecrow', name: 'Mr. Patches', icon: '🧑‍🌾', cost: 160, text: 'Puts the same seed back after a harvest, as long as your pouch has one' },
];

/** The board in the garden. Orders wait as long as they have to; only the next one takes a while to arrive. */
export const ORDER_SLOTS = 3;
export const NEXT_ORDER_SEC = 1800;

export const ORDER_LINES: Record<VisitorId, readonly string[]> = {
  hattie: ['“Soup of the day is Empty Pot. Help.”', '“I promised forty pies. I own two apples.”'],
  barnaby: ['“The fish asked for a side dish.”', '“Lunch. For me. The boat can watch.”'],
  pemberton: ['“A client wants it fresh. I said I grew it myself.”', '“Name your price. Then let me name a smaller one.”'],
  rowan: ['“The kettle is lonely without something to stir.”', '“For the fire tonight. Stories go better with food.”'],
  orin: ['“I need to know if this can power a clock.”', '“It is for science. Science is hungry.”'],
  wren: ['“Provisions! I plan to get lost again tomorrow.”', '“My last map tasted awful. I need real food.”'],
};

/** What camp folk carry over as thanks, once so many orders are filled. */
export const ORDER_GIFTS: ReadonlyArray<{ at: number; piece: FurnitureId }> = [
  { at: 3, piece: 'seashell_rug' },
  { at: 6, piece: 'driftwood_bench' },
  { at: 10, piece: 'porthole_window' },
  { at: 15, piece: 'little_lighthouse' },
];

/** Where things stand in the garden. */
export const SPRINKLER_POS = { x: 580, y: 360 } as const;
export const SCARECROW_POS = { x: 900, y: 610 } as const;
export const ORDERS_BOARD_POS = { x: 900, y: 360 } as const;

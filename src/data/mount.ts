import type { ActId, SeedId, Vec2 } from '../sim/types';

export const SNAIL_NAME = 'Mossback';
export const SNAIL_FEEDINGS_REQUIRED = 3;
export const SNAIL_ROAD_SPEED_BONUS = 0.45;
export const SNAIL_OFFROAD_SPEED_BONUS = 0.25;
export const SNAIL_DISMOUNT_COOLDOWN_SEC = 4.0;
export const SNAIL_CAST_DISMOUNT_COOLDOWN_SEC = 1.2;
export const SNAIL_DUST_TREAT_COST = 12;
export const SNAIL_ROAD_THRESHOLD_PX = 75;
export const SNAIL_DEFAULT_SHELL_TINT = 0x7bc27e;

/** Preferred consumption order when feeding garden harvests (common crops before rare truffles). */
export const SNAIL_CROP_FEED_ORDER: readonly SeedId[] = [
  'sunpetal',
  'ember_pepper',
  'moon_mint',
  'iron_root',
  'star_berry',
  'sea_kelp',
  'sun_fig',
  'golden_truffle',
  'amber_lotus',
];

/**
 * Clean camp perches for Mossback the riding snail:
 * - Act 1: East side of Campfire Sanctuary near the trail fork, clear of Rowan, Stash, Hunt Board, Dummy, and Cottage Gate.
 * - Act 2: East side of The Dry Pier near the causeway approach, clear of Pemberton, Stash, Dummy, and Cottage Gate.
 */
export const SNAIL_CAMP_POS: Record<ActId, Vec2> = {
  1: { x: 635, y: 1055 },
  2: { x: 780, y: 1525 },
  3: { x: 785, y: 1585 },
};

export const SNAIL_FEED_LINES = {
  stages: [
    'Mossback pokes both eyestalks out, nibbles politely, and leaves a tiny heart of dew on your boot. (1/3)',
    'The giant garden snail hums like a warm kettle and lets you pat its mossy shell! Almost friends. (2/3)',
    'Mossback does a triumphant slow wiggle and bows its spiral shell—you have a Snail to Ride! Press [Z] on the road. (3/3)',
  ] as readonly [string, string, string],
  idle: [
    'Mossback blinks slowly and points an eyestalk toward the open road.',
    'A soft, rhythmic crunching sound—Mossback is ready whenever you want a cozy ride.',
    'Mossback’s shell gleams with pine dew. “Fastest snail in Misty Pinewood,” Rowan swears.',
  ] as readonly string[],
} as const;

export interface OverworldRoadCurve {
  from: Vec2;
  bend: Vec2;
  to: Vec2;
}

/**
 * Pure headless mirror of the Act 1 dirt trails (Sanctuary -> Outskirts/Bramblewood -> Creek Bridges ->
 * Causeway -> Den, plus the southern loop through Moonmoss Hollow & the Old Mill).
 */
export const ACT1_ROAD_CURVES: readonly OverworldRoadCurve[] = [
  { from: { x: 420, y: 1100 }, bend: { x: 760, y: 820 }, to: { x: 1140, y: 620 } },
  { from: { x: 1140, y: 620 }, bend: { x: 1620, y: 740 }, to: { x: 2050, y: 800 } },
  { from: { x: 2050, y: 800 }, bend: { x: 2220, y: 920 }, to: { x: 2330, y: 1100 } },
  { from: { x: 420, y: 1100 }, bend: { x: 780, y: 1390 }, to: { x: 1460, y: 1600 } },
  { from: { x: 1460, y: 1600 }, bend: { x: 1820, y: 1520 }, to: { x: 2050, y: 1400 } },
  { from: { x: 2050, y: 1400 }, bend: { x: 2220, y: 1280 }, to: { x: 2330, y: 1100 } },
  { from: { x: 2330, y: 1100 }, bend: { x: 2650, y: 1100 }, to: { x: 2960, y: 1100 } },
  // Southlands loop (Moonmoss Hollow -> Old Mill -> North Road)
  { from: { x: 1460, y: 1600 }, bend: { x: 1370, y: 1980 }, to: { x: 1180, y: 2180 } },
  { from: { x: 1180, y: 2180 }, bend: { x: 1020, y: 2380 }, to: { x: 785, y: 2690 } },
  { from: { x: 785, y: 2690 }, bend: { x: 980, y: 2920 }, to: { x: 1480, y: 2840 } },
  { from: { x: 1480, y: 2840 }, bend: { x: 1760, y: 2810 }, to: { x: 2040, y: 2790 } },
  { from: { x: 2040, y: 2790 }, bend: { x: 2250, y: 2800 }, to: { x: 2490, y: 2740 } },
  { from: { x: 2425, y: 2752 }, bend: { x: 2425, y: 2700 }, to: { x: 2425, y: 2668 } },
  { from: { x: 2490, y: 2740 }, bend: { x: 2470, y: 2500 }, to: { x: 2400, y: 2300 } },
  { from: { x: 2400, y: 2300 }, bend: { x: 2340, y: 2050 }, to: { x: 2350, y: 1850 } },
  { from: { x: 2350, y: 1850 }, bend: { x: 2360, y: 1500 }, to: { x: 2330, y: 1100 } },
];

/**
 * Pure headless mirror of the Act 2 marble causeways (Dry Pier -> Drowned Causeway/Cloister/Amber Mire ->
 * Sunken Aqueduct -> Belfry Approach, plus Barnacle Vault spur & southern frontier roads).
 */
export const ACT2_ROAD_CURVES: readonly OverworldRoadCurve[] = [
  { from: { x: 460, y: 1500 }, bend: { x: 920, y: 1180 }, to: { x: 1350, y: 880 } },
  { from: { x: 1350, y: 880 }, bend: { x: 1820, y: 790 }, to: { x: 2240, y: 760 } },
  { from: { x: 2240, y: 760 }, bend: { x: 2760, y: 1080 }, to: { x: 3100, y: 1500 } },
  { from: { x: 460, y: 1500 }, bend: { x: 980, y: 1900 }, to: { x: 1850, y: 2180 } },
  { from: { x: 1850, y: 2180 }, bend: { x: 2520, y: 2020 }, to: { x: 3100, y: 1500 } },
  { from: { x: 3100, y: 1500 }, bend: { x: 3600, y: 1500 }, to: { x: 4160, y: 1500 } },
  { from: { x: 1850, y: 2180 }, bend: { x: 2320, y: 2280 }, to: { x: 2740, y: 2290 } },
  // Frontier roads (Amber Mire -> Lily Market -> Glass Gardens -> Aqueduct)
  { from: { x: 1640, y: 2420 }, bend: { x: 1540, y: 2950 }, to: { x: 1180, y: 3400 } },
  { from: { x: 1180, y: 3400 }, bend: { x: 1980, y: 3520 }, to: { x: 2690, y: 3410 } },
  { from: { x: 2800, y: 3310 }, bend: { x: 3020, y: 2700 }, to: { x: 3100, y: 1960 } },
  { from: { x: 2870, y: 3430 }, bend: { x: 3000, y: 3480 }, to: { x: 3180, y: 3420 } },
];

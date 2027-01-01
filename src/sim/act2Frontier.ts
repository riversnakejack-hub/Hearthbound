import type { Act2ZoneClearing, ShallowWaterPool } from './act2World';
import type { ChestNode, CollisionCircle, HerbNode, MobEntity, PortalDef, RoadLantern, Vec2 } from './types';
import type { WaystoneDef } from './waystones';

/**
 * The south of the Sunken Lantern Ruins: the Lily Market and the Glass Gardens, on a road that leaves the Amber Mire
 * and comes back up to the Aqueduct. Everything stays west of the Belfry wall.
 */
export const FRONTIER_HEIGHT = 4200;

export const FRONTIER_CLEARINGS: readonly Act2ZoneClearing[] = [
  { id: 'lily_market', name: 'The Lily Market', levelLabel: 'Zone 2F · Lv 14–16', x: 1180, y: 3420, radius: 460, groundTint: 0x1f4a4a },
  { id: 'glass_gardens', name: 'The Glass Gardens', levelLabel: 'Zone 2G · Lv 17–19', x: 2800, y: 3400, radius: 470, groundTint: 0x2b4a3a },
];

export const FRONTIER_POOLS: readonly ShallowWaterPool[] = [
  { id: 'pool-lily-west', x: 980, y: 3580, rx: 150, ry: 85 },
  { id: 'pool-lily-east', x: 1390, y: 3290, rx: 145, ry: 85 },
  { id: 'pool-gardens', x: 2740, y: 3590, rx: 140, ry: 72 },
];

/** What an obstacle is drawn as. */
export type FrontierObstacleLook = 'stall' | 'column' | 'greenhouse' | 'fountain';

export const FRONTIER_OBSTACLES: ReadonlyArray<CollisionCircle & { look: FrontierObstacleLook }> = [
  // The Lily Market's stalls
  { x: 1030, y: 3250, radius: 46, look: 'stall' },
  { x: 1340, y: 3590, radius: 46, look: 'stall' },
  { x: 720, y: 3440, radius: 44, look: 'stall' },
  // Fallen columns along the roads
  { x: 1680, y: 2950, radius: 50, look: 'column' },
  { x: 1900, y: 3620, radius: 50, look: 'column' },
  { x: 2250, y: 3200, radius: 48, look: 'column' },
  { x: 2890, y: 2720, radius: 48, look: 'column' },
  { x: 3180, y: 2360, radius: 46, look: 'column' },
  // The Glass Gardens' broken greenhouses
  { x: 2580, y: 3240, radius: 56, look: 'greenhouse' },
  { x: 3010, y: 3220, radius: 56, look: 'greenhouse' },
  { x: 2990, y: 3600, radius: 52, look: 'greenhouse' },
  { x: 2800, y: 3400, radius: 50, look: 'fountain' },
];

export interface RoadCurve {
  from: Vec2;
  bend: Vec2;
  to: Vec2;
  width: number;
}

/** From the Amber Mire down to the market, across to the gardens, and back up to the Aqueduct. */
export const FRONTIER_ROADS: readonly RoadCurve[] = [
  { from: { x: 1640, y: 2420 }, bend: { x: 1540, y: 2950 }, to: { x: 1180, y: 3400 }, width: 62 },
  { from: { x: 1180, y: 3400 }, bend: { x: 1980, y: 3520 }, to: { x: 2690, y: 3410 }, width: 62 },
  { from: { x: 2800, y: 3310 }, bend: { x: 3020, y: 2700 }, to: { x: 3100, y: 1960 }, width: 62 },
  { from: { x: 2870, y: 3430 }, bend: { x: 3000, y: 3480 }, to: { x: 3180, y: 3420 }, width: 50 },
];

export const FRONTIER_PORTAL: PortalDef = {
  id: 'portal-to-conservatory',
  label: 'The Tangled Conservatory',
  subtitle: 'Dungeon 2-4 · Lv 17–19 · The Prize Pumpkin',
  x: 3190,
  y: 3390,
  targetArea: 'tangled_conservatory',
  targetX: 210,
  targetY: 560,
  color: 0xb7e86a,
};
/** Where leaving the Conservatory puts the hero. */
export const CONSERVATORY_EXIT: Vec2 = { x: 3190, y: 3480 };

export const FRONTIER_WAYSTONES: readonly WaystoneDef[] = [
  { id: 'lily_market', act: 2, name: 'The Lily Market', levelLabel: 'Lv 14–16', pos: { x: 1180, y: 3330 } },
  { id: 'glass_gardens', act: 2, name: 'The Glass Gardens', levelLabel: 'Lv 17–19', pos: { x: 2690, y: 3340 } },
];

/** Add to WILD_SPOTS[2]. */
export const FRONTIER_WILD_SPOTS: readonly Vec2[] = [
  { x: 560, y: 2920 },
  { x: 470, y: 3250 },
  { x: 440, y: 3640 },
  { x: 700, y: 3960 },
  { x: 1700, y: 3300 },
  { x: 1620, y: 3900 },
  { x: 2010, y: 2980 },
  { x: 2130, y: 3880 },
  { x: 2440, y: 2920 },
  { x: 2420, y: 3930 },
  { x: 3400, y: 2700 },
  { x: 3480, y: 3120 },
  { x: 3440, y: 3760 },
  { x: 3120, y: 3980 },
];

/** Shared by the two zones and the Conservatory. */
export function makeFrontierMob(
  id: string,
  kind: MobEntity['kind'],
  tier: MobEntity['tier'],
  name: string,
  level: number,
  x: number,
  y: number,
  hp: number,
  scale: number,
  extras?: Partial<MobEntity>,
): MobEntity {
  return {
    id,
    kind,
    tier,
    name,
    level,
    nativeLevel: level,
    isElite: tier !== 'normal',
    x,
    y,
    homeX: x,
    homeY: y,
    hp,
    maxHp: hp,
    alive: true,
    respawnTimer: 0,
    hitFlash: 0,
    knockVx: 0,
    knockVy: 0,
    wanderPhase: (x * 0.013 + y * 0.017) % (Math.PI * 2),
    scale,
    attackCooldown: 1.7,
    specialCooldown: tier === 'miniboss' ? 3.4 : 5.4,
    aggroTimer: 0,
    ...extras,
  };
}

const TEAPOT = 'snapping_teapot';
const MOTH = 'mirror_moth';
const KNIGHT = 'diving_knight';

export function createFrontierMobs(): MobEntity[] {
  return [
    // === The road down from the Amber Mire (Lv 14–15) ===
    makeFrontierMob('a2-road-toad-1', 'amber_bog_toad', 'normal', 'Roadside Toad', 15, 1500, 2840, 372, 0.48),
    makeFrontierMob('a2-road-teapot-1', TEAPOT, 'normal', 'Runaway Teapot', 14, 1575, 2775, 350, 0.43),
    makeFrontierMob('a2-road-leech-1', 'lantern_leech', 'normal', 'Ditch Leech', 14, 1590, 2860, 246, 0.42),

    // === Zone 2F: The Lily Market (Lv 14–16) ===
    // The north gate
    makeFrontierMob('a2-lily-teapot-1', TEAPOT, 'normal', 'Snapping Teapot', 14, 1130, 3080, 352, 0.43),
    makeFrontierMob('a2-lily-teapot-2', TEAPOT, 'normal', 'Snapping Teapot', 14, 1215, 3115, 352, 0.43),
    makeFrontierMob('a2-lily-moth-1', MOTH, 'normal', 'Mirror Moth', 15, 1175, 3020, 272, 0.43),
    // Around the western stalls
    makeFrontierMob('a2-lily-moth-2', MOTH, 'normal', 'Mirror Moth', 15, 800, 3290, 272, 0.43),
    makeFrontierMob('a2-lily-moth-3', MOTH, 'normal', 'Mirror Moth', 15, 870, 3350, 272, 0.43),
    makeFrontierMob('a2-lily-teapot-3', TEAPOT, 'normal', 'Chipped Teapot', 15, 800, 3370, 368, 0.44),
    // The fishmonger's end
    makeFrontierMob('a2-lily-knight-1', KNIGHT, 'normal', 'Diving-Bell Knight', 15, 1500, 3460, 392, 0.47),
    makeFrontierMob('a2-lily-teapot-4', TEAPOT, 'normal', 'Snapping Teapot', 16, 1570, 3530, 385, 0.44),
    makeFrontierMob('a2-lily-leech-1', 'lantern_leech', 'normal', 'Fishmonger’s Leech', 16, 1485, 3545, 276, 0.42),
    // The sunken steps in the south
    makeFrontierMob('a2-lily-knight-2', KNIGHT, 'normal', 'Diving-Bell Knight', 16, 1150, 3745, 412, 0.48),
    makeFrontierMob('a2-lily-toad-1', 'amber_bog_toad', 'normal', 'Lily-Pad Toad', 16, 1070, 3790, 395, 0.49),
    makeFrontierMob('a2-lily-toad-2', 'amber_bog_toad', 'normal', 'Lily-Pad Toad', 16, 1225, 3800, 395, 0.49),

    // === The road between them (Lv 16–17) ===
    makeFrontierMob('a2-road-knight-1', KNIGHT, 'normal', 'Toll-Bell Knight', 17, 2080, 3430, 436, 0.48),
    makeFrontierMob('a2-road-moth-1', MOTH, 'normal', 'Looking-Glass Moth', 16, 2150, 3370, 292, 0.44),
    makeFrontierMob('a2-road-moth-2', MOTH, 'normal', 'Looking-Glass Moth', 16, 2165, 3490, 292, 0.44),

    // === Zone 2G: The Glass Gardens (Lv 17–19) ===
    // The west gate
    makeFrontierMob('a2-glass-teapot-1', TEAPOT, 'normal', 'Overgrown Teapot', 17, 2440, 3480, 412, 0.45),
    makeFrontierMob('a2-glass-teapot-2', TEAPOT, 'normal', 'Overgrown Teapot', 17, 2510, 3540, 412, 0.45),
    makeFrontierMob('a2-glass-moth-1', MOTH, 'normal', 'Glasshouse Moth', 17, 2525, 3450, 312, 0.44),
    // The north beds
    makeFrontierMob('a2-glass-moth-2', MOTH, 'normal', 'Glasshouse Moth', 17, 2760, 3070, 312, 0.44),
    makeFrontierMob('a2-glass-moth-3', MOTH, 'normal', 'Glasshouse Moth', 18, 2850, 3050, 332, 0.45),
    makeFrontierMob('a2-glass-knight-1', KNIGHT, 'normal', 'Garden Diver', 18, 2805, 3140, 462, 0.49),
    // Guarding the Conservatory
    makeFrontierMob('a2-glass-knight-2', KNIGHT, 'normal', 'Garden Diver', 18, 3180, 3130, 462, 0.49),
    makeFrontierMob('a2-glass-knight-3', KNIGHT, 'normal', 'Garden Diver', 18, 3240, 3200, 462, 0.49),
    // The compost corner
    makeFrontierMob('a2-glass-teapot-3', TEAPOT, 'normal', 'Overgrown Teapot', 18, 2780, 3745, 436, 0.45),
    makeFrontierMob('a2-glass-golem-1', 'moss_golem', 'normal', 'Compost Golem', 19, 2870, 3785, 495, 0.52),
    makeFrontierMob('a2-glass-moth-4', MOTH, 'normal', 'Glasshouse Moth', 18, 2700, 3790, 332, 0.45),

    // === The road up to the Aqueduct (Lv 18–19) ===
    makeFrontierMob('a2-north-knight-1', KNIGHT, 'normal', 'Old Tide Knight', 19, 3040, 2530, 492, 0.5),
    makeFrontierMob('a2-north-moth-1', MOTH, 'normal', 'Looking-Glass Moth', 18, 3110, 2590, 335, 0.45),
    makeFrontierMob('a2-north-sprite-1', 'ruin_sprite', 'normal', 'Aqueduct Sprite', 18, 3030, 2620, 355, 0.45),
  ];
}

export function createFrontierHerbs(): HerbNode[] {
  return [
    { id: 'a2-herb-7', x: 910, y: 3180, available: true, respawnTimer: 0 },
    { id: 'a2-herb-8', x: 1260, y: 3690, available: true, respawnTimer: 0 },
    { id: 'a2-herb-9', x: 1820, y: 3440, available: true, respawnTimer: 0 },
    { id: 'a2-herb-10', x: 2640, y: 3160, available: true, respawnTimer: 0 },
    { id: 'a2-herb-11', x: 3080, y: 3700, available: true, respawnTimer: 0 },
    { id: 'a2-herb-12', x: 2990, y: 2880, available: true, respawnTimer: 0 },
  ];
}

export function createFrontierChests(): ChestNode[] {
  return [
    { id: 'a2-chest-market', x: 800, y: 3650, opened: false, respawnTimer: 0 },
    { id: 'a2-chest-gardens', x: 3120, y: 3560, opened: false, respawnTimer: 0, cursed: true },
    // Behind everything, for whoever checks the corners
    { id: 'a2-chest-forgotten', x: 1880, y: 4080, opened: false, respawnTimer: 0, kind: 'brass' },
  ];
}

export function createFrontierLanterns(): RoadLantern[] {
  return [
    { id: 'a2-lan-13', x: 1530, y: 2600, lit: false },
    { id: 'a2-lan-14', x: 1410, y: 2960, lit: false },
    { id: 'a2-lan-15', x: 1290, y: 3170, lit: false },
    { id: 'a2-lan-16', x: 1660, y: 3540, lit: false },
    { id: 'a2-lan-17', x: 1960, y: 3390, lit: false },
    { id: 'a2-lan-18', x: 2330, y: 3510, lit: false },
    { id: 'a2-lan-19', x: 2920, y: 3340, lit: false },
    { id: 'a2-lan-20', x: 2870, y: 2950, lit: false },
    { id: 'a2-lan-21', x: 3080, y: 2690, lit: false },
    { id: 'a2-lan-22', x: 3030, y: 2250, lit: false },
  ];
}

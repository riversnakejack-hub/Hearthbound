import type { FurnitureId, GardenBuffId, SeedId, Vec2 } from '../sim/types';

export interface FurnitureDef {
  id: FurnitureId;
  name: string;
  icon: string;
  category: 'cozy' | 'craft' | 'trophy';
  dustCost: number;
  /** Optional milestone requirement; free once unlocked. */
  unlockAct?: 1 | 2;
  description: string;
  /** Visual footprint radius for clamping inside the cottage floor. */
  radius: number;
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
  { id: 'hearth_rug', name: 'Woven Hearth Rug', icon: '🧶', category: 'cozy', dustCost: 0, description: 'Warm ember-striped floor rug.', radius: 44 },
  { id: 'oak_table', name: 'Oak Tea Table', icon: '🪑', category: 'cozy', dustCost: 0, description: 'Sturdy pinewood table for mugs and maps.', radius: 34 },
  { id: 'lantern_stand', name: 'Warm Lantern Stand', icon: '🏮', category: 'cozy', dustCost: 0, description: 'Casts a soft golden glow across the cottage.', radius: 24 },
  { id: 'flower_vase', name: 'Wildflower Vase', icon: '💐', category: 'cozy', dustCost: 20, description: 'Fresh pinewood blooms in glazed clay.', radius: 20 },
  { id: 'armchair', name: 'Plush Reading Chair', icon: '🛋️', category: 'cozy', dustCost: 25, description: 'Deep cushioned chair made for rainy nights.', radius: 30 },
  { id: 'cat_cushion', name: 'Pip’s Nap Cushion', icon: '🛏️', category: 'cozy', dustCost: 30, description: 'Velvet pillow where Pip loves to curl up.', radius: 26 },
  { id: 'potted_pine', name: 'Potted Bonsai Pine', icon: '🪴', category: 'cozy', dustCost: 30, description: 'Miniature Misty Pinewood evergreen.', radius: 24 },
  { id: 'tea_kettle_set', name: 'Copper Tea Set', icon: '🫖', category: 'craft', dustCost: 35, description: 'Steaming kettle and two porcelain cups.', radius: 26 },
  { id: 'bookshelf', name: 'Pinewood Bookshelf', icon: '📚', category: 'cozy', dustCost: 40, description: 'Tall shelf packed with field notes and tales.', radius: 34 },
  { id: 'alchemy_rack', name: 'Herb Drying Rack', icon: '🌿', category: 'craft', dustCost: 45, description: 'Bundles of sunpetal and moon-mint curing overhead.', radius: 30 },
  { id: 'grand_banner', name: 'Lantern-Guard Banner', icon: '🚩', category: 'cozy', dustCost: 50, description: 'Woven tapestry bearing the Golden Lantern crest.', radius: 28 },
  { id: 'weapon_rack', name: 'Expedition Weapon Rack', icon: '⚔️', category: 'craft', dustCost: 55, description: 'Displays spare blades, staves, and bucklers.', radius: 34 },
  { id: 'marcus_trophy', name: 'Marcus’s Rattle Display', icon: '🐍', category: 'trophy', dustCost: 0, unlockAct: 1, description: 'Trophy unlocked by silencing Marcus De Rattlesnake.', radius: 32 },
  { id: 'bellkeeper_chime', name: 'Sunken Chime Bell', icon: '🔔', category: 'trophy', dustCost: 0, unlockAct: 2, description: 'Trophy unlocked by silencing the Bellkeeper Sentinel.', radius: 32 },
];

export const FURNITURE_MAP = Object.fromEntries(FURNITURE_CATALOG.map((f) => [f.id, f])) as Record<FurnitureId, FurnitureDef>;
export const STARTER_FURNITURE_IDS: readonly FurnitureId[] = FURNITURE_CATALOG.filter((f) => f.dustCost === 0 && !f.unlockAct).map((f) => f.id);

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
    hint: 'Hearty · Used for +15% Max HP & -8% Dmg Taken Pie',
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
    effectText: '+15% Max HP & -8% Dmg Taken (15m)',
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
    effectText: '+20% XP, +10% Power, +10% Haste & +25% MF (20m)',
    recipe: { golden_truffle: 1, sunpetal: 1, ember_pepper: 1 },
    line: 'The pride of the cottage garden. Worth every muddy boot.',
  },
];

export const GARDEN_RECIPE_MAP = Object.fromEntries(GARDEN_RECIPES.map((r) => [r.id, r])) as Record<GardenBuffId, GardenRecipeDef>;

/** Cottage area geometry constants */
export const COTTAGE_WIDTH = 1420;
export const COTTAGE_HEIGHT = 840;
export const COTTAGE_EXIT_POS: Vec2 = { x: 130, y: 420 };
export const COTTAGE_WORKBENCH_POS: Vec2 = { x: 450, y: 175 };

/** Interior cottage floor bounds where furniture can be placed freely. */
export const COTTAGE_FLOOR_BOUNDS = {
  xMin: 200,
  xMax: 720,
  yMin: 220,
  yMax: 650,
} as const;

/** Six sunlit soil beds arranged in a tidy 2×3 courtyard garden on the east side. */
export const GARDEN_PLOT_SPOTS: ReadonlyArray<{ index: number; x: number; y: number }> = [
  { index: 0, x: 875, y: 265 },
  { index: 1, x: 1035, y: 265 },
  { index: 2, x: 875, y: 420 },
  { index: 3, x: 1035, y: 420 },
  { index: 4, x: 875, y: 575 },
  { index: 5, x: 1035, y: 575 },
];

export const MAX_PLACED_FURNITURE = 24;
export const KILL_GROWTH_BONUS_SEC = 8;
export const WATER_GROWTH_FRACTION = 0.25;

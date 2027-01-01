import { HONEY_BADGER_ID } from './badger';
import { getEncounterHp } from './encounters';
import type { BridgeRect, ChestNode, CollisionCircle, HerbNode, MobEntity, RoadLantern, TeaId, Vec2 } from './types';

export const WORLD_WIDTH = 3400;
export const WORLD_HEIGHT = 3200;

export interface ClearingZone {
  id: string;
  name: string;
  levelLabel: string;
  x: number;
  y: number;
  radius: number;
  groundTint: number;
}

export const CAMPFIRE_POS: Vec2 = { x: 420, y: 1100 };
export const ELDER_NPC_POS: Vec2 = { x: 345, y: 1035 };
export const STASH_POS: Vec2 = { x: 505, y: 1030 };
export const DUMMY_POS: Vec2 = { x: 560, y: 1185 };
export const WAYSTONE_POS: Vec2 = { x: 1120, y: 580 };
export const BRAZIER_SHRINE_POS: Vec2 = { x: 1580, y: 1620 };
export const SERPENT_GATE_X = 2565;
export const SERPENT_GATE_Y = 1100;

// Whispering Creek flows vertically across the middle-east of Misty Pinewood
export const CREEK_CENTER_X = 2050;
export const CREEK_HALF_WIDTH = 44;

export const ACT1_BRIDGES: readonly BridgeRect[] = [
  // Northern wooden bridge (Outskirts -> Serpent's Causeway)
  { xMin: 1975, xMax: 2125, yMin: 730, yMax: 870 },
  // Southern mossy stone bridge (Bramblewood -> Serpent's Causeway)
  { xMin: 1975, xMax: 2125, yMin: 1330, yMax: 1470 },
  // Mill bridge (Moonmoss Hollow -> Old Mill)
  { xMin: 1965, xMax: 2115, yMin: 2720, yMax: 2860 },
];

export const ACT1_CLEARINGS: readonly ClearingZone[] = [
  {
    id: 'campfire_hub',
    name: 'Campfire Sanctuary',
    levelLabel: 'Safe Hub',
    x: 420,
    y: 1100,
    radius: 280,
    groundTint: 0x2d4a36,
  },
  {
    id: 'lantern_outskirts',
    name: 'Lantern Outskirts',
    levelLabel: 'Zone 1A · Lv 1–3',
    x: 1140,
    y: 620,
    radius: 420,
    groundTint: 0x264433,
  },
  {
    id: 'bramblewood',
    name: 'Whispering Bramblewood',
    levelLabel: 'Zone 1B · Lv 3–5',
    x: 1460,
    y: 1600,
    radius: 450,
    groundTint: 0x29412d,
  },
  {
    id: 'serpent_causeway',
    name: "Serpent's Causeway",
    levelLabel: 'Zone 1C · Lv 5–6',
    x: 2330,
    y: 1100,
    radius: 310,
    groundTint: 0x2e3f2d,
  },
  {
    id: 'rattlesnake_den',
    name: "Marcus's Rattlesnake Den",
    levelLabel: 'Act 1 Boss · Lv 7',
    x: 2960,
    y: 1100,
    radius: 340,
    groundTint: 0x353b2b,
  },
  {
    id: 'moonmoss_hollow',
    name: 'Moonmoss Hollow',
    levelLabel: 'Zone 1D · Lv 4–5',
    x: 760,
    y: 2710,
    radius: 420,
    groundTint: 0x1d3f45,
  },
  {
    id: 'old_mill',
    name: 'The Old Mill',
    levelLabel: 'Zone 1E · Lv 5–6',
    x: 2490,
    y: 2740,
    radius: 395,
    groundTint: 0x45432a,
  },
];

// Solid mossy boulders & ancient pine trunks shaping real exploration corridors
export const ACT1_OBSTACLES: readonly CollisionCircle[] = [
  // Dividing pine ridge between Outskirts (north) and Bramblewood (south)
  { x: 910, y: 1120, radius: 52 },
  { x: 1035, y: 1135, radius: 58 },
  { x: 1175, y: 1110, radius: 54 },
  { x: 1320, y: 1125, radius: 56 },
  { x: 1460, y: 1095, radius: 50 },
  // Western sanctuary flank boulders
  { x: 640, y: 840, radius: 44 },
  { x: 640, y: 1355, radius: 46 },
  // Outskirts cover boulders
  { x: 1380, y: 450, radius: 42 },
  { x: 920, y: 390, radius: 44 },
  // Bramblewood boulders
  { x: 1180, y: 1790, radius: 48 },
  { x: 1740, y: 1810, radius: 48 },
  // Stone pillar walls framing the Sealed Serpent Gate (forcing passage through the gate!)
  { x: 2565, y: 800, radius: 68 },
  { x: 2565, y: 925, radius: 68 },
  { x: 2565, y: 1275, radius: 68 },
  { x: 2565, y: 1400, radius: 68 },
  { x: 2565, y: 1525, radius: 68 },
  { x: 2565, y: 675, radius: 68 },
  // Moonmoss Hollow: stalks of the tall glowing caps
  { x: 540, y: 2520, radius: 40 },
  { x: 960, y: 2740, radius: 42 },
  { x: 690, y: 2990, radius: 44 },
  { x: 410, y: 2640, radius: 38 },
  // Boulders along the trail down from Bramblewood and the road to the mill
  { x: 1310, y: 2250, radius: 50 },
  { x: 880, y: 2210, radius: 52 },
  { x: 1380, y: 2960, radius: 46 },
  { x: 1780, y: 2660, radius: 48 },
  // The mill itself, and what its miller left lying about
  { x: 2190, y: 2570, radius: 62 },
  { x: 2290, y: 2570, radius: 62 },
  { x: 2560, y: 2570, radius: 38 },
  { x: 2460, y: 3020, radius: 38 },
  // The north road
  { x: 2520, y: 2040, radius: 50 },
  { x: 2170, y: 2400, radius: 44 },
  { x: 2500, y: 1700, radius: 46 },
];

export interface CampfireTeaDefinition {
  id: TeaId;
  name: string;
  icon: string;
  weather: 'fireflies' | 'rain' | 'embers' | 'starlight';
  effectSummary: string;
  magicFindBonus: number;
  hasteBonus: number;
  powerBonus: number;
  xpBonusPct: number;
}

export const CAMPFIRE_TEAS: Record<TeaId, CampfireTeaDefinition> = {
  pine_classic: {
    id: 'pine_classic',
    name: 'Pine Needle Tea',
    icon: '🍵',
    weather: 'fireflies',
    effectSummary: 'Calm fireflies · Balanced Act 1 vibes',
    magicFindBonus: 0,
    hasteBonus: 0,
    powerBonus: 0,
    xpBonusPct: 0,
  },
  misty_mint: {
    id: 'misty_mint',
    name: 'Misty Mint Rain',
    icon: '🌧️',
    weather: 'rain',
    effectSummary: 'Cozy rainfall · +18% Magic Find',
    magicFindBonus: 0.18,
    hasteBonus: 0,
    powerBonus: 0,
    xpBonusPct: 0.05,
  },
  spiced_cider: {
    id: 'spiced_cider',
    name: 'Spiced Ember Cider',
    icon: '🔥',
    weather: 'embers',
    effectSummary: 'Floating embers · +10% Haste & +5 Power',
    magicFindBonus: 0.05,
    hasteBonus: 0.1,
    powerBonus: 5,
    xpBonusPct: 0,
  },
  starlight_chamomile: {
    id: 'starlight_chamomile',
    name: 'Starlight Chamomile',
    icon: '✨',
    weather: 'starlight',
    effectSummary: 'Starlight motes · +25% XP & summons Astral Wisp',
    magicFindBonus: 0.1,
    hasteBonus: 0,
    powerBonus: 0,
    xpBonusPct: 0.25,
  },
};

export function getSubZoneName(pos: Vec2): string {
  let closest = ACT1_CLEARINGS[0];
  let bestDist = Infinity;
  for (const z of ACT1_CLEARINGS) {
    const d = Math.hypot(pos.x - z.x, pos.y - z.y);
    if (d <= z.radius + 45) return `${z.name} (${z.levelLabel})`;
    if (d < bestDist) {
      bestDist = d;
      closest = z;
    }
  }
  return bestDist < 520 ? `${closest.name} Trail` : 'Misty Pinewood Path';
}

export function mobBase(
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
  const scaledHp = kind === 'target_dummy' ? hp : getEncounterHp(tier, level, hp);
  return {
    id,
    kind,
    tier,
    name,
    level,
    isElite: tier !== 'normal',
    x,
    y,
    homeX: x,
    homeY: y,
    hp: scaledHp,
    maxHp: scaledHp,
    alive: true,
    respawnTimer: 0,
    hitFlash: 0,
    knockVx: 0,
    knockVy: 0,
    wanderPhase: (x * 0.013 + y * 0.017) % (Math.PI * 2),
    scale,
    attackCooldown: 1.7,
    specialCooldown: tier === 'actboss' ? 4.8 : tier === 'miniboss' ? 3.5 : 6.2,
    aggroTimer: 0,
    ...extras,
  };
}

/** ~23 pack-grouped Act 1 foes across 3 escalating zones + 2 Mini-Bosses + Marcus De Rattlesnake */
export function createAct1WorldMobs(): MobEntity[] {
  return [
    // Campfire Sanctuary Training Dummy (never dies, excluded from run clear count)
    mobBase('campfire-target-dummy', 'target_dummy', 'normal', 'Campfire Training Dummy', 1, DUMMY_POS.x, DUMMY_POS.y, 999999, 0.5, {
      isDummy: true,
      affix: 'DPS Test Dummy · Never Dies',
    }),
    // === ZONE 1A: LANTERN OUTSKIRTS (Lv 1–3) — 3 Cozy Packs ===
    // Pack 1 (Entrance Slimes)
    mobBase('out-slime-1', 'moss_slime', 'normal', 'Mossy Lantern Slime', 1, 860, 740, 78, 0.38),
    mobBase('out-slime-2', 'moss_slime', 'normal', 'Mossy Lantern Slime', 1, 935, 785, 78, 0.37),
    mobBase('out-slime-3', 'moss_slime', 'normal', 'Dewcap Slime', 2, 910, 680, 96, 0.4),

    // Pack 2 (Northern Waystone Guardians)
    mobBase('out-wisp-1', 'lantern_wisp', 'normal', 'Lantern Wisp', 2, 1185, 515, 108, 0.39),
    mobBase('out-slime-4', 'moss_slime', 'normal', 'Dewcap Slime', 2, 1245, 595, 100, 0.4),
    mobBase('out-wisp-2', 'lantern_wisp', 'normal', 'Lantern Wisp', 3, 1265, 470, 118, 0.4),

    // Pack 3 (North Bridge Approach)
    mobBase('out-slime-5', 'moss_slime', 'normal', 'Dewcap Slime', 3, 1650, 725, 115, 0.41),
    mobBase('out-wisp-3', 'lantern_wisp', 'normal', 'Lantern Wisp', 3, 1730, 780, 122, 0.41),
    mobBase('out-boar-scout', 'bramble_boar', 'normal', 'Young Bramble Boar', 3, 1690, 845, 132, 0.42),

    // Secret Starlight Chamomile Tea Mini-Boss
    mobBase('astral-wisp-tea', 'lantern_wisp', 'miniboss', 'Astral Chamomile Wisp', 5, 1060, 345, 1100, 0.49, {
      affix: 'Starlight Tea Secret',
      teaOnly: 'starlight_chamomile',
    }),

    // Secret Northern Moonlit Pocket Mini-Boss: ★ Hollow Lantern Stalker
    mobBase('hollow-lantern-stalker', 'hollow_stalker', 'miniboss', 'Hollow Lantern Stalker', 6, 1620, 295, 2000, 0.56, {
      affix: 'Triple Volley · Secret Boss',
      specialCooldown: 3.8,
    }),

    // === ZONE 1B: WHISPERING BRAMBLEWOOD (Lv 3–5) — Boar Packs + Hollow Portal ===
    // Pack 4 (West Bramblewood Boars)
    mobBase('bram-boar-1', 'bramble_boar', 'normal', 'Bramble Boar', 3, 980, 1480, 140, 0.43),
    mobBase('bram-boar-2', 'bramble_boar', 'normal', 'Bramble Boar', 4, 1055, 1550, 155, 0.44),
    mobBase('bram-slime-1', 'moss_slime', 'normal', 'Bramble Slime', 4, 960, 1585, 130, 0.42),

    // Pack 5 (South Trail Pack)
    mobBase('bram-boar-3', 'bramble_boar', 'normal', 'Tuskroot Boar', 4, 1380, 1740, 165, 0.45),
    mobBase('bram-boar-4', 'bramble_boar', 'normal', 'Tuskroot Boar', 5, 1495, 1815, 175, 0.46),
    mobBase('bram-wisp-1', 'lantern_wisp', 'normal', 'Hollow Wisp', 4, 1590, 1775, 145, 0.41),

    // === ZONE 1C: SERPENT'S CAUSEWAY (Lv 5–6) — Venomous Pine Vipers ===
    // Pack 6 (North Bridge Vipers)
    mobBase('vip-1', 'pine_viper', 'normal', 'Pine Viper', 5, 2245, 920, 155, 0.42),
    mobBase('vip-2', 'pine_viper', 'normal', 'Pine Viper', 5, 2325, 975, 155, 0.42),
    mobBase('vip-wisp', 'lantern_wisp', 'normal', 'Venomlight Wisp', 6, 2395, 910, 168, 0.42),

    // Pack 7 (South Gate Vipers)
    mobBase('vip-3', 'pine_viper', 'normal', 'Mossfang Viper', 6, 2260, 1255, 175, 0.44),
    mobBase('vip-4', 'pine_viper', 'normal', 'Mossfang Viper', 6, 2365, 1210, 175, 0.44),
    // Asleep under the Serpent Gate until someone who has earned passage touches it
    mobBase(HONEY_BADGER_ID, 'honey_badger', 'miniboss', 'Honey Badger', 7, SERPENT_GATE_X - 210, SERPENT_GATE_Y, 1700, 0.56, {
      affix: 'Doesn’t Care · Gate Guardian',
      specialCooldown: 3.2,
      dormant: true,
    }),
    mobBase('vip-5', 'pine_viper', 'normal', 'Elder Pine Viper', 6, 2445, 1110, 195, 0.46),
  ];
}

export function createAct1Herbs(): HerbNode[] {
  return [
    { id: 'herb-1', x: 750, y: 880, available: true, respawnTimer: 0 },
    { id: 'herb-2', x: 1310, y: 690, available: true, respawnTimer: 0 },
    { id: 'herb-3', x: 860, y: 1390, available: true, respawnTimer: 0 },
    { id: 'herb-4', x: 1465, y: 1690, available: true, respawnTimer: 0 },
    { id: 'herb-5', x: 2205, y: 1095, available: true, respawnTimer: 0 },
    { id: 'herb-6', x: 2740, y: 945, available: true, respawnTimer: 0 },
    { id: 'herb-7', x: 2740, y: 1255, available: true, respawnTimer: 0 },
  ];
}

export function createAct1Chests(): ChestNode[] {
  return [
    { id: 'chest-outskirts', x: 1425, y: 365, opened: false, respawnTimer: 0 },
    { id: 'chest-bramble', x: 1665, y: 1920, opened: false, respawnTimer: 0 },
    { id: 'chest-causeway', x: 2445, y: 840, opened: false, respawnTimer: 0, cursed: true },
  ];
}

/** Quick, weak ankle-biters who surface with their mother. */
export function createBadgerKits(level: number): [MobEntity, MobEntity] {
  const ts = Date.now();
  const kit = (n: number, name: string) =>
    mobBase(`badger-kit-${n}-${ts}`, 'honey_badger_kit', 'normal', name, level, SERPENT_GATE_X - 30, SERPENT_GATE_Y, 130, 0.4, {
      isSummon: true,
    });
  return [kit(1, 'Badger Cub'), kit(2, 'Smaller Badger Cub')];
}

export function createCursedChestAmbushMobs(x: number, y: number): MobEntity[] {
  const ts = Date.now();
  return [
    mobBase(`cursed-viper-1-${ts}`, 'pine_viper', 'normal', 'Cursed Fang Viper', 6, x - 92, y + 36, 170, 0.44, {
      isSummon: true, aggroTimer: 12,
    }),
    mobBase(`cursed-viper-2-${ts}`, 'pine_viper', 'normal', 'Cursed Fang Viper', 6, x + 92, y + 36, 170, 0.44, {
      isSummon: true, aggroTimer: 12,
    }),
  ];
}

export function createAct1RoadLanterns(): RoadLantern[] {
  return [
    { id: 'lan-1', x: 645, y: 995, lit: true },
    { id: 'lan-2', x: 825, y: 825, lit: false },
    { id: 'lan-3', x: 1030, y: 640, lit: false },
    { id: 'lan-4', x: 1480, y: 745, lit: false },
    { id: 'lan-5', x: 1935, y: 795, lit: false },
    { id: 'lan-6', x: 650, y: 1235, lit: false },
    { id: 'lan-7', x: 880, y: 1430, lit: false },
    { id: 'lan-8', x: 1380, y: 1550, lit: false },
    { id: 'lan-9', x: 1935, y: 1395, lit: false },
    { id: 'lan-10', x: 2175, y: 1095, lit: false },
    { id: 'lan-11', x: 2495, y: 1015, lit: false },
    { id: 'lan-12', x: 2495, y: 1185, lit: false },
  ];
}

export function createShrineWaveMobs(wave: 1 | 2): MobEntity[] {
  const bx = BRAZIER_SHRINE_POS.x;
  const by = BRAZIER_SHRINE_POS.y;
  if (wave === 1) {
    return [
      mobBase(`shrine-w1-1-${Date.now()}`, 'moss_slime', 'normal', 'Shrine Moss Slime', 4, bx - 140, by - 75, 115, 0.4, { isSummon: true, aggroTimer: 12 }),
      mobBase(`shrine-w1-2-${Date.now()}`, 'lantern_wisp', 'normal', 'Shrine Ember Wisp', 4, bx + 145, by - 65, 125, 0.41, { isSummon: true, aggroTimer: 12 }),
      mobBase(`shrine-w1-3-${Date.now()}`, 'moss_slime', 'normal', 'Shrine Dewcap', 4, bx, by + 135, 115, 0.4, { isSummon: true, aggroTimer: 12 }),
    ];
  }
  return [
    mobBase(`shrine-w2-1-${Date.now()}`, 'bramble_boar', 'normal', 'Shrine Bramble Boar', 5, bx - 150, by + 40, 155, 0.44, { isSummon: true, aggroTimer: 12 }),
    mobBase(`shrine-w2-2-${Date.now()}`, 'bramble_boar', 'normal', 'Shrine Bramble Boar', 5, bx + 150, by + 40, 155, 0.44, { isSummon: true, aggroTimer: 12 }),
    mobBase(`shrine-w2-3-${Date.now()}`, 'pine_viper', 'normal', 'Shrine Pine Viper', 5, bx, by - 140, 150, 0.43, { isSummon: true, aggroTimer: 12 }),
  ];
}

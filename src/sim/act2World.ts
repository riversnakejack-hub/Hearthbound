import {
  FRONTIER_CLEARINGS,
  FRONTIER_HEIGHT,
  FRONTIER_OBSTACLES,
  FRONTIER_POOLS,
  FRONTIER_PORTAL,
} from './act2Frontier';
import type {
  ChestNode,
  CollisionCircle,
  HerbNode,
  MobEntity,
  PortalDef,
  RoadLantern,
  Vec2,
} from './types';

export const ACT2_WIDTH = 4600;
export const ACT2_HEIGHT = FRONTIER_HEIGHT;

export const DRY_PIER_POS: Vec2 = { x: 460, y: 1500 };
export const ACT2_SKIFF_POS: Vec2 = { x: 205, y: 1500 };
export const ORIN_NPC_POS: Vec2 = { x: 350, y: 1355 };
export const ACT2_ROWAN_POS: Vec2 = { x: 565, y: 1355 };
export const ACT2_STASH_POS: Vec2 = { x: 645, y: 1585 };
export const ACT2_DUMMY_POS: Vec2 = { x: 740, y: 1695 };
export const ACT2_WAYSTONE_POS: Vec2 = { x: 1340, y: 840 };
export const BELL_SHRINE_POS: Vec2 = { x: 2180, y: 740 };
export const BELFRY_GATE_X = 3680;
export const BELFRY_GATE_Y = 1500;
/** The ruined wall runs the full height of the map, broken only by the gate. */
export const BELFRY_GATE_HALF_OPENING = 200;

export interface Act2ZoneClearing {
  id: string;
  name: string;
  levelLabel: string;
  x: number;
  y: number;
  radius: number;
  groundTint: number;
}

export const ACT2_CLEARINGS: readonly Act2ZoneClearing[] = [
  { id: 'dry_pier', name: 'The Dry Pier', levelLabel: 'Act 2 Safe Hub', x: 460, y: 1500, radius: 390, groundTint: 0x2a3b42 },
  { id: 'drowned_causeway', name: 'Drowned Causeway', levelLabel: 'Zone 2A · Lv 11–13', x: 1350, y: 880, radius: 470, groundTint: 0x213d44 },
  { id: 'moss_cloister', name: 'Moss-Choked Cloister', levelLabel: 'Zone 2B · Lv 13–15', x: 2240, y: 760, radius: 480, groundTint: 0x23423c },
  { id: 'amber_mire', name: 'The Amber Mire', levelLabel: 'Zone 2C · Lv 15–17', x: 1850, y: 2180, radius: 520, groundTint: 0x274033 },
  { id: 'sunken_aqueduct', name: 'Sunken Aqueduct', levelLabel: 'Zone 2D · Lv 17–19', x: 3100, y: 1500, radius: 500, groundTint: 0x1f3644 },
  { id: 'belfry_approach', name: 'Belfry Approach', levelLabel: 'Zone 2E · Lv 19–20', x: 4080, y: 1500, radius: 420, groundTint: 0x2d353e },
  ...FRONTIER_CLEARINGS,
];

export interface FloodgateWheelDef {
  id: 'floodgate-north' | 'floodgate-south';
  label: string;
  x: number;
  y: number;
}

export const ACT2_FLOODGATES: readonly FloodgateWheelDef[] = [
  { id: 'floodgate-north', label: 'North Cistern Floodgate', x: 2490, y: 980 },
  { id: 'floodgate-south', label: 'South Mire Floodgate', x: 2260, y: 2290 },
];

export interface ShallowWaterPool {
  id: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  drainedBy?: FloodgateWheelDef['id'];
}

export const ACT2_WATER_POOLS: readonly ShallowWaterPool[] = [
  { id: 'pool-causeway', x: 1120, y: 1090, rx: 165, ry: 95 },
  { id: 'pool-cloister', x: 2040, y: 960, rx: 180, ry: 105, drainedBy: 'floodgate-north' },
  { id: 'pool-mire-w', x: 1660, y: 2060, rx: 195, ry: 115 },
  { id: 'pool-mire-e', x: 2150, y: 2140, rx: 185, ry: 110, drainedBy: 'floodgate-south' },
  { id: 'pool-aqueduct', x: 3060, y: 1670, rx: 205, ry: 105 },
  ...FRONTIER_POOLS,
];

export interface TidalSurgeLane {
  id: string;
  xMin: number;
  xMax: number;
  yCenter: number;
  halfHeight: number;
  cycleSec: number;
  phaseOffset: number;
  damage: number;
}

export const ACT2_TIDAL_LANES: readonly TidalSurgeLane[] = [
  { id: 'surge-north', xMin: 2780, xMax: 3420, yCenter: 1320, halfHeight: 58, cycleSec: 5.5, phaseOffset: 0, damage: 34 },
  { id: 'surge-south', xMin: 2780, xMax: 3420, yCenter: 1680, halfHeight: 58, cycleSec: 5.5, phaseOffset: 2.75, damage: 34 },
];

export const ACT2_OBSTACLES: readonly CollisionCircle[] = [
  // Ruin pillars along Causeway & Cloister
  { x: 1040, y: 780, radius: 54 },
  { x: 1580, y: 990, radius: 58 },
  { x: 2060, y: 610, radius: 56 },
  { x: 2480, y: 680, radius: 56 },
  // Mire stone arches
  { x: 1480, y: 1940, radius: 60 },
  { x: 1950, y: 2420, radius: 64 },
  // Aqueduct shelter pillars (duck behind during Tidal Surges!)
  { x: 2940, y: 1495, radius: 52 },
  { x: 3260, y: 1495, radius: 52 },
  // Belfry Gate flanking wall pillars
  { x: BELFRY_GATE_X, y: 1240, radius: 74 },
  { x: BELFRY_GATE_X, y: 1760, radius: 74 },
  ...FRONTIER_OBSTACLES,
];

export const ACT2_PORTALS: readonly PortalDef[] = [
  {
    id: 'portal-to-cistern',
    label: 'The Clockwork Cistern',
    subtitle: 'Dungeon 2-1 · Lv 12–14 · Bell Seal 1',
    x: 1560,
    y: 590,
    targetArea: 'clockwork_cistern',
    targetX: 210,
    targetY: 540,
    color: 0xf2b857,
  },
  {
    id: 'portal-to-grotto',
    label: 'Mire-Lantern Grotto',
    subtitle: 'Dungeon 2-2 · Lv 14–16 · Bell Seal 2',
    x: 1860,
    y: 2560,
    targetArea: 'mire_grotto',
    targetX: 210,
    targetY: 540,
    color: 0x6ef096,
  },
  {
    id: 'portal-to-scriptorium',
    label: 'The Drowned Scriptorium',
    subtitle: 'Dungeon 2-3 · Lv 16–18 · Bell Seal 3',
    x: 2580,
    y: 580,
    targetArea: 'drowned_scriptorium',
    targetX: 210,
    targetY: 540,
    color: 0x9b8cff,
  },
  {
    id: 'portal-to-vault',
    label: 'The Barnacle Vault (Secret)',
    subtitle: 'Secret Dungeon · Lv 18–20 · Drain Both Floodgates',
    x: 2740,
    y: 2290,
    targetArea: 'barnacle_vault',
    targetX: 210,
    targetY: 540,
    color: 0xffd56b,
  },
  {
    id: 'portal-to-belfry',
    label: 'The Sunken Belfry',
    subtitle: 'Act 2 Final Boss Sanctum · Lv 20',
    x: 4220,
    y: 1500,
    targetArea: 'sunken_belfry',
    targetX: 210,
    targetY: 520,
    color: 0x6ff5dd,
    requiresGateUnsealed: true,
  },
  FRONTIER_PORTAL,
];

export function isInShallowWater(pos: Vec2, openedFloodgates: ReadonlySet<string>): boolean {
  for (const pool of ACT2_WATER_POOLS) {
    if (pool.drainedBy && openedFloodgates.has(pool.drainedBy)) continue;
    const dx = (pos.x - pool.x) / pool.rx;
    const dy = (pos.y - pool.y) / pool.ry;
    if (dx * dx + dy * dy <= 1) return true;
  }
  return false;
}

export function getAct2SubZoneName(pos: Vec2): string {
  let closest = ACT2_CLEARINGS[0];
  let best = Infinity;
  for (const z of ACT2_CLEARINGS) {
    const d = Math.hypot(pos.x - z.x, pos.y - z.y);
    if (d < best) {
      best = d;
      closest = z;
    }
  }
  return closest.name;
}

export function resolveAct2WorldPosition(
  desired: Vec2,
  previous: Vec2,
  belfryGateUnsealed: boolean,
): { x: number; y: number; blockedByGate: boolean } {
  const margin = 80;
  const heroRadius = 18;
  let x = Math.max(margin, Math.min(ACT2_WIDTH - margin, desired.x));
  let y = Math.max(margin, Math.min(ACT2_HEIGHT - margin, desired.y));
  let blockedByGate = false;

  const atGate = Math.abs(y - BELFRY_GATE_Y) < BELFRY_GATE_HALF_OPENING;
  const west = BELFRY_GATE_X - heroRadius;
  const east = BELFRY_GATE_X + heroRadius;
  if (previous.x <= west && x > west && !(atGate && belfryGateUnsealed)) {
    x = west;
    blockedByGate = atGate;
  } else if (previous.x >= east && x < east && !atGate) {
    x = east;
  }

  for (const obs of ACT2_OBSTACLES) {
    const dx = x - obs.x;
    const dy = y - obs.y;
    const dist = Math.hypot(dx, dy);
    const minDist = obs.radius + heroRadius;
    if (dist < minDist) {
      if (dist < 0.001) x = obs.x + minDist;
      else {
        const push = (minDist - dist) / dist;
        x += dx * push;
        y += dy * push;
      }
    }
  }
  return { x, y, blockedByGate };
}

export function makeAct2Mob(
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
    specialCooldown: tier === 'actboss' ? 4.4 : tier === 'miniboss' ? 3.5 : 5.4,
    aggroTimer: 0,
    ...extras,
  };
}

export function createAct2WorldMobs(): MobEntity[] {
  return [
    makeAct2Mob('act2-target-dummy', 'target_dummy', 'normal', 'Pier Training Dummy', 11, ACT2_DUMMY_POS.x, ACT2_DUMMY_POS.y, 999999, 0.5, {
      isDummy: true,
      affix: 'DPS Test Dummy · Never Dies',
    }),
    // === Zone 2A: Drowned Causeway (Lv 11–13) ===
    makeAct2Mob('a2-golem-1', 'moss_golem', 'normal', 'Moss Golem', 11, 1080, 960, 290, 0.48),
    makeAct2Mob('a2-sprite-1', 'ruin_sprite', 'normal', 'Ruin Sprite', 11, 1165, 910, 240, 0.44),
    makeAct2Mob('a2-leech-1', 'lantern_leech', 'normal', 'Lantern Leech', 11, 1150, 1030, 210, 0.42),
    makeAct2Mob('a2-golem-2', 'moss_golem', 'normal', 'Sunken Golem', 12, 1420, 740, 320, 0.5),
    makeAct2Mob('a2-sprite-2', 'ruin_sprite', 'normal', 'Ruin Sprite', 12, 1495, 795, 255, 0.44),
    makeAct2Mob('a2-clock-1', 'tide_clock_automaton', 'normal', 'Tide-Clock Sentinel', 13, 1520, 680, 340, 0.46),

    // === Zone 2B: Moss-Choked Cloister (Lv 13–15) ===
    makeAct2Mob('a2-clock-2', 'tide_clock_automaton', 'normal', 'Cloister Automaton', 13, 1980, 780, 355, 0.47),
    makeAct2Mob('a2-sprite-3', 'ruin_sprite', 'normal', 'Archivist Sprite', 14, 2060, 715, 275, 0.44),
    makeAct2Mob('a2-golem-3', 'moss_golem', 'normal', 'Cloister Golem', 14, 2320, 860, 375, 0.5),
    makeAct2Mob('a2-leech-2', 'lantern_leech', 'normal', 'Lantern Leech', 14, 2390, 920, 245, 0.42),
    makeAct2Mob('a2-clock-3', 'tide_clock_automaton', 'normal', 'Floodgate Guard', 15, 2460, 930, 390, 0.48),

    // === Zone 2C: The Amber Mire (Lv 15–17) ===
    makeAct2Mob('a2-toad-1', 'amber_bog_toad', 'normal', 'Amber Bog Toad', 15, 1460, 2120, 370, 0.48),
    makeAct2Mob('a2-leech-3', 'lantern_leech', 'normal', 'Bog Leech', 15, 1545, 2175, 260, 0.42),
    makeAct2Mob('a2-toad-2', 'amber_bog_toad', 'normal', 'Amber Bog Toad', 16, 1790, 2240, 395, 0.49),
    makeAct2Mob('a2-sprite-4', 'ruin_sprite', 'normal', 'Mire Wisp-Sprite', 16, 1890, 2150, 310, 0.44),
    makeAct2Mob('a2-leech-4', 'lantern_leech', 'normal', 'Marsh Swarmer', 16, 2060, 2260, 275, 0.42),
    makeAct2Mob('a2-toad-3', 'amber_bog_toad', 'normal', 'Elder Bog Toad', 17, 2210, 2230, 425, 0.5),

    // === Zone 2D: Sunken Aqueduct (Lv 17–19) ===
    makeAct2Mob('a2-clock-4', 'tide_clock_automaton', 'normal', 'Aqueduct Warden', 17, 2860, 1410, 435, 0.48),
    makeAct2Mob('a2-golem-4', 'moss_golem', 'normal', 'Tide-Carved Golem', 18, 2940, 1580, 465, 0.52),
    makeAct2Mob('a2-sprite-5', 'ruin_sprite', 'normal', 'Belfry Sprite', 18, 3120, 1380, 355, 0.45),
    makeAct2Mob('a2-clock-5', 'tide_clock_automaton', 'normal', 'Aqueduct Warden', 18, 3240, 1610, 465, 0.48),
    makeAct2Mob('a2-golem-5', 'moss_golem', 'normal', 'Belfry Pillar Golem', 19, 3440, 1500, 500, 0.52),
    makeAct2Mob('a2-sprite-6', 'ruin_sprite', 'normal', 'Bell-Chime Sprite', 19, 3520, 1445, 380, 0.46),

    // === Zone 2E: Belfry Approach (Lv 19–20) ===
    makeAct2Mob('a2-clock-6', 'tide_clock_automaton', 'normal', 'Sanctum Bellguard', 19, 3880, 1420, 515, 0.5),
    makeAct2Mob('a2-clock-7', 'tide_clock_automaton', 'normal', 'Sanctum Bellguard', 19, 3880, 1580, 515, 0.5),
    makeAct2Mob('a2-sprite-7', 'ruin_sprite', 'normal', 'High Belfry Sprite', 20, 4040, 1500, 420, 0.47),
  ];
}

export function createAct2BellShrineWave(wave: 1 | 2): MobEntity[] {
  const ts = Date.now();
  if (wave === 1) {
    return [
      makeAct2Mob(`bell-shrine-w1-1-${ts}`, 'lantern_leech', 'normal', 'Chime-Drawn Leech', 14, BELL_SHRINE_POS.x - 110, BELL_SHRINE_POS.y - 60, 235, 0.42, { isWave: true, aggroTimer: 18 }),
      makeAct2Mob(`bell-shrine-w1-2-${ts}`, 'ruin_sprite', 'normal', 'Cloister Sprite', 14, BELL_SHRINE_POS.x + 115, BELL_SHRINE_POS.y - 50, 270, 0.44, { isWave: true, aggroTimer: 18 }),
      makeAct2Mob(`bell-shrine-w1-3-${ts}`, 'moss_golem', 'normal', 'Risen Moss Golem', 14, BELL_SHRINE_POS.x, BELL_SHRINE_POS.y + 110, 350, 0.48, { isWave: true, aggroTimer: 18 }),
    ];
  }
  return [
    makeAct2Mob(`bell-shrine-w2-1-${ts}`, 'tide_clock_automaton', 'normal', 'Bronze Chime-Guard', 15, BELL_SHRINE_POS.x - 115, BELL_SHRINE_POS.y + 65, 390, 0.48, { isWave: true, aggroTimer: 20 }),
    makeAct2Mob(`bell-shrine-w2-2-${ts}`, 'amber_bog_toad', 'normal', 'Resonant Mire Toad', 15, BELL_SHRINE_POS.x + 115, BELL_SHRINE_POS.y + 65, 380, 0.48, { isWave: true, aggroTimer: 20 }),
    makeAct2Mob(`bell-shrine-w2-3-${ts}`, 'ruin_sprite', 'miniboss', '★ Echo-Bell Cantor', 16, BELL_SHRINE_POS.x, BELL_SHRINE_POS.y - 115, 620, 0.56, {
      affix: '3-Bell Shrine Champion',
      isWave: true,
      aggroTimer: 22,
    }),
  ];
}

export function createAct2RoadLanterns(): RoadLantern[] {
  return [
    { id: 'a2-lan-1', x: 650, y: 1410, lit: true },
    { id: 'a2-lan-2', x: 960, y: 1180, lit: false },
    { id: 'a2-lan-3', x: 1260, y: 920, lit: false },
    { id: 'a2-lan-4', x: 1780, y: 820, lit: false },
    { id: 'a2-lan-5', x: 2240, y: 840, lit: false },
    { id: 'a2-lan-6', x: 960, y: 1810, lit: false },
    { id: 'a2-lan-7', x: 1440, y: 2060, lit: false },
    { id: 'a2-lan-8', x: 1960, y: 2180, lit: false },
    { id: 'a2-lan-9', x: 2560, y: 1860, lit: false },
    { id: 'a2-lan-10', x: 2880, y: 1500, lit: false },
    { id: 'a2-lan-11', x: 3320, y: 1500, lit: false },
    { id: 'a2-lan-12', x: 3860, y: 1500, lit: false },
  ];
}

export function createAct2Herbs(): HerbNode[] {
  return [
    { id: 'a2-herb-1', x: 980, y: 1020, available: true, respawnTimer: 0 },
    { id: 'a2-herb-2', x: 1720, y: 740, available: true, respawnTimer: 0 },
    { id: 'a2-herb-3', x: 2440, y: 810, available: true, respawnTimer: 0 },
    { id: 'a2-herb-4', x: 1620, y: 2280, available: true, respawnTimer: 0 },
    { id: 'a2-herb-5', x: 2340, y: 2120, available: true, respawnTimer: 0 },
    { id: 'a2-herb-6', x: 3120, y: 1510, available: true, respawnTimer: 0 },
  ];
}

export function createAct2Chests(): ChestNode[] {
  return [
    { id: 'a2-chest-causeway', x: 1210, y: 690, opened: false, respawnTimer: 0 },
    { id: 'a2-chest-cloister', x: 2380, y: 620, opened: false, respawnTimer: 0 },
    { id: 'a2-chest-mire-cursed', x: 1680, y: 2390, opened: false, respawnTimer: 0, cursed: true },
    { id: 'a2-chest-aqueduct', x: 3340, y: 1290, opened: false, respawnTimer: 0 },
    { id: 'a2-chest-belfry-cursed', x: 3980, y: 1680, opened: false, respawnTimer: 0, cursed: true },
  ];
}

import type { OverworldRoadCurve } from '../data/mount';
import { toDryLand } from './act3Shore';
import type {
  AreaId,
  ChestNode,
  CollisionCircle,
  HerbNode,
  MobEntity,
  MobKind,
  PortalDef,
  RoadLantern,
  Vec2,
} from './types';

export const ACT3_WIDTH = 4800;
export const ACT3_HEIGHT = 4000;

// Lanternkeep Harbor Safe Hub & Act 3 Key Positions (all hub props >= 156px apart)
export const HARBOR_POS: Vec2 = { x: 460, y: 1650 };
export const ACT3_SKIFF_POS: Vec2 = { x: 185, y: 1650 };
export const ACT3_ORIN_POS: Vec2 = { x: 340, y: 1495 };
export const ACT3_ROWAN_POS: Vec2 = { x: 565, y: 1495 };
export const ACT3_STASH_POS: Vec2 = { x: 660, y: 1715 };
export const ACT3_DUMMY_POS: Vec2 = { x: 760, y: 1835 };
export const ACT3_SNAIL_POS: Vec2 = { x: 785, y: 1585 };
export const ACT3_COTTAGE_GATE_POS: Vec2 = { x: 590, y: 1895 };
export const ACT3_KETTLE_HATCH_POS: Vec2 = { x: 265, y: 1875 };

export const ACT3_WAYSTONE_POS: Vec2 = { x: 1420, y: 920 };
export const FOGHORN_SHRINE_POS: Vec2 = { x: 2420, y: 2680 };
export const LIGHTHOUSE_GATE_X = 3840;
export const LIGHTHOUSE_GATE_Y = 1650;
/** Sea-wall barrier runs the full height of the coast, broken only by the Lighthouse Gate. */
export const LIGHTHOUSE_GATE_HALF_OPENING = 200;

export type Act3MobKind =
  | 'coral_hermit_crab'
  | 'tidepool_jelly'
  | 'driftwood_shade'
  | 'saltglass_gull'
  | 'kelp_automaton'
  | 'captain_clackclaw'
  | 'lighthouse_wisp'
  | 'tideglass_kraken'
  | 'old_barnacle_king'
  | 'harbor_buoy';

export interface Act3ZoneClearing {
  id: string;
  name: string;
  levelLabel: string;
  x: number;
  y: number;
  radius: number;
  groundTint: number;
}

export const ACT3_CLEARINGS: readonly Act3ZoneClearing[] = [
  {
    id: 'lanternkeep_harbor',
    name: 'Lanternkeep Harbor',
    levelLabel: 'Act 3 Safe Hub',
    x: 460,
    y: 1650,
    radius: 410,
    groundTint: 0x453b2e,
  },
  {
    id: 'driftwood_piers',
    name: 'Sunlit Driftwood Piers',
    levelLabel: 'Zone 3A · Lv 21–23',
    x: 1450,
    y: 960,
    radius: 500,
    groundTint: 0x4a402f,
  },
  {
    id: 'seaglass_tidepools',
    name: 'Sea-Glass Tidepools',
    levelLabel: 'Zone 3B · Lv 23–25',
    x: 2360,
    y: 1280,
    radius: 520,
    groundTint: 0x2e4a49,
  },
  {
    id: 'shipwreck_reef',
    name: 'Shipwreck Reef',
    levelLabel: 'Zone 3C · Lv 25–27',
    x: 2280,
    y: 2620,
    radius: 560,
    groundTint: 0x3e3a30,
  },
  {
    id: 'lighthouse_causeway',
    name: 'Lighthouse Causeway',
    levelLabel: 'Zone 3D · Lv 28–30',
    x: 3420,
    y: 1650,
    radius: 480,
    groundTint: 0x444237,
  },
];

// ===== Rising & Falling Tides (Pure 60s Sinusoidal Cycle) =====
export const TIDE_CYCLE_SEC = 60;
export const TIDE_LOW_THRESHOLD = 0.32;
export const TIDE_HIGH_THRESHOLD = 0.72;

// Analytic transition times within [0, TIDE_CYCLE_SEC) for level(t) = 0.5 - 0.5 * cos(2π t / TIDE_CYCLE_SEC)
const TIDE_LOW_END_SEC = (Math.acos(1 - 2 * TIDE_LOW_THRESHOLD) / (Math.PI * 2)) * TIDE_CYCLE_SEC;
const TIDE_HIGH_START_SEC = (Math.acos(1 - 2 * TIDE_HIGH_THRESHOLD) / (Math.PI * 2)) * TIDE_CYCLE_SEC;
const TIDE_HIGH_END_SEC = TIDE_CYCLE_SEC - TIDE_HIGH_START_SEC;
const TIDE_LOW_START_SEC = TIDE_CYCLE_SEC - TIDE_LOW_END_SEC;

export interface TideState {
  phase: 'low' | 'rising' | 'high' | 'falling';
  level: number;
  isLowTide: boolean;
  isHighTide: boolean;
  label: string;
  secondsToChange: number;
}

/**
 * Pure deterministic tide calculator over a smooth 60-second sinusoidal cycle.
 * Low tide (level <= 0.32) exposes sandbars, cove chests, and drift bottles.
 * High tide (level >= 0.72) floods coastal tide pools with a shallow surge.
 */
export function getTideState(elapsedSec: number): TideState {
  const safeSec = Number.isFinite(elapsedSec) ? elapsedSec : 0;
  const t = ((safeSec % TIDE_CYCLE_SEC) + TIDE_CYCLE_SEC) % TIDE_CYCLE_SEC;
  const theta = (t / TIDE_CYCLE_SEC) * Math.PI * 2;
  const level = Math.max(0, Math.min(1, 0.5 - 0.5 * Math.cos(theta)));
  const isLowTide = level <= TIDE_LOW_THRESHOLD;
  const isHighTide = level >= TIDE_HIGH_THRESHOLD;

  if (isLowTide) {
    const secondsToChange = t <= TIDE_LOW_END_SEC ? TIDE_LOW_END_SEC - t : TIDE_CYCLE_SEC - t + TIDE_LOW_END_SEC;
    return {
      phase: 'low',
      level,
      isLowTide: true,
      isHighTide: false,
      label: 'Low Tide · Sandbars Exposed',
      secondsToChange: Math.max(0, secondsToChange),
    };
  }

  if (isHighTide) {
    return {
      phase: 'high',
      level,
      isLowTide: false,
      isHighTide: true,
      label: 'High Tide · Coves Flooded',
      secondsToChange: Math.max(0, TIDE_HIGH_END_SEC - t),
    };
  }

  if (t < TIDE_CYCLE_SEC * 0.5) {
    return {
      phase: 'rising',
      level,
      isLowTide: false,
      isHighTide: false,
      label: 'Rising Tide',
      secondsToChange: Math.max(0, TIDE_HIGH_START_SEC - t),
    };
  }

  return {
    phase: 'falling',
    level,
    isLowTide: false,
    isHighTide: false,
    label: 'Falling Tide',
    secondsToChange: Math.max(0, TIDE_LOW_START_SEC - t),
  };
}

/** Seconds until the next low tide, or 0 during one. */
export function getSecToLowTide({ phase, secondsToChange }: TideState): number {
  if (phase === 'low') return 0;
  if (phase === 'falling') return secondsToChange;
  const fall = TIDE_LOW_START_SEC - TIDE_HIGH_END_SEC;
  return secondsToChange + fall + (phase === 'rising' ? TIDE_HIGH_END_SEC - TIDE_HIGH_START_SEC : 0);
}

// ===== Coastal Tide Pools (5 Coves: Safe at Low Tide, Surge-Slowed at High Tide) =====
export interface CoastalTidePool {
  id: string;
  name: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export const ACT3_TIDE_POOLS: readonly CoastalTidePool[] = [
  { id: 'tidepool-pier-cove', name: 'Driftwood Sandbar Cove', x: 1290, y: 1220, rx: 175, ry: 105 },
  { id: 'tidepool-seaglass-north', name: 'North Sea-Glass Basin', x: 2180, y: 1085, rx: 205, ry: 115 },
  { id: 'tidepool-seaglass-south', name: 'South Sea-Glass Shallows', x: 2585, y: 1475, rx: 190, ry: 110 },
  { id: 'tidepool-reef-cove', name: 'Shipwreck Sandbar', x: 2040, y: 2770, rx: 220, ry: 120 },
  { id: 'tidepool-causeway-shoal', name: 'Causeway Arch Shoal', x: 3250, y: 1900, rx: 185, ry: 105 },
];

export function isInHighTidePool(pos: Vec2, tideState: TideState): boolean {
  if (!tideState.isHighTide) return false;
  for (const pool of ACT3_TIDE_POOLS) {
    const dx = (pos.x - pool.x) / pool.rx;
    const dy = (pos.y - pool.y) / pool.ry;
    if (dx * dx + dy * dy <= 1) return true;
  }
  return false;
}

// ===== Shimmering Coastal Gust Lanes (+20% Mossback Glide -> +65% on roads, +12% on foot) =====
export const COASTAL_GUST_MOUNT_BONUS = 0.2;
export const COASTAL_GUST_FOOT_BONUS = 0.12;

export interface CoastalGustLane {
  id: string;
  name: string;
  from: Vec2;
  to: Vec2;
  halfWidth: number;
}

export const ACT3_GUST_LANES: readonly CoastalGustLane[] = [
  {
    id: 'gust-pier-wind',
    name: 'Sunlit Pier Tailwind',
    from: { x: 840, y: 1380 },
    to: { x: 1960, y: 1060 },
    halfWidth: 85,
  },
  {
    id: 'gust-reef-breeze',
    name: 'Shipwreck Cliff Breeze',
    from: { x: 1040, y: 2140 },
    to: { x: 2110, y: 2510 },
    halfWidth: 85,
  },
  {
    id: 'gust-lighthouse-draft',
    name: 'Causeway Beacon Draft',
    from: { x: 2760, y: 1650 },
    to: { x: 3690, y: 1650 },
    halfWidth: 85,
  },
];

function distPointToSegmentSq(p: Vec2, a: Vec2, b: Vec2): number {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const lenSq = abx * abx + aby * aby;
  if (lenSq <= 1e-6) {
    const dx = p.x - a.x;
    const dy = p.y - a.y;
    return dx * dx + dy * dy;
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / lenSq));
  const cx = a.x + abx * t;
  const cy = a.y + aby * t;
  const dx = p.x - cx;
  const dy = p.y - cy;
  return dx * dx + dy * dy;
}

export function isInCoastalGustLane(pos: Vec2): boolean {
  for (const lane of ACT3_GUST_LANES) {
    if (distPointToSegmentSq(pos, lane.from, lane.to) <= lane.halfWidth * lane.halfWidth) {
      return true;
    }
  }
  return false;
}

// ===== Low-Tide Drift Bottles (4 Charming Coastal Letters) =====
export interface DriftBottleDef {
  id: string;
  x: number;
  y: number;
  title: string;
  loreText: string;
}

export const ACT3_DRIFT_BOTTLES: readonly DriftBottleDef[] = [
  {
    id: 'bottle-saltwick-postcard',
    x: 1295,
    y: 1225,
    title: 'Postcard from Saltwick Bakery',
    loreText:
      '“To whoever fishes this off the pier: our cinnamon sea-buns survived the gale, though a gull stole the baker’s hat. Keep the Great Lighthouse burning—our flour boats miss its warm golden sweep!”',
  },
  {
    id: 'bottle-maren-ledger',
    x: 2275,
    y: 1120,
    title: 'Keeper Maren’s Lens Note',
    loreText:
      '“Three prism lenses keep the harbor beacon steady: one polished by sea-glass, one tuned in the Signal Tower, one crated in the Drydock. Should the Old Barnacle King ever wake, shatter his harbor buoys first!”',
  },
  {
    id: 'bottle-oakhull-tea',
    x: 2130,
    y: 2810,
    title: 'Captain Oakhull’s Galley Recipe',
    loreText:
      '“Steep three sprigs of sun-fennel with a pinch of amber salt and never sail past Shipwreck Reef on an empty stomach. Even the hermit crabs settle down once the kettle starts whistling.”',
  },
  {
    id: 'bottle-paper-boat',
    x: 3255,
    y: 1905,
    title: 'A Child’s Wax-Sealed Drawing',
    loreText:
      '“Dear Giant Snail across the sea, I drew you wearing a brass captain’s cap. Please ride fast along the golden cliffs and bring back a shiny green piece of sea-glass! — Pip’s cousin Tilly.”',
  },
];

// ===== Golden Cliffside Roads (Mirrors Act 3 Roads for Mossback Snail Mount Detection) =====
export const ACT3_ROAD_CURVES: readonly OverworldRoadCurve[] = [
  // Harbor -> Sunlit Driftwood Piers -> Sea-Glass Tidepools
  { from: { x: 460, y: 1650 }, bend: { x: 960, y: 1280 }, to: { x: 1450, y: 960 } },
  { from: { x: 1450, y: 960 }, bend: { x: 1930, y: 1060 }, to: { x: 2360, y: 1280 } },
  // Sea-Glass Tidepools -> Lighthouse Causeway -> Great Lighthouse
  { from: { x: 2360, y: 1280 }, bend: { x: 2880, y: 1520 }, to: { x: 3420, y: 1650 } },
  { from: { x: 3420, y: 1650 }, bend: { x: 3890, y: 1650 }, to: { x: 4360, y: 1650 } },
  // Harbor -> Shipwreck Reef -> Lighthouse Causeway
  { from: { x: 460, y: 1650 }, bend: { x: 1120, y: 2240 }, to: { x: 2280, y: 2620 } },
  { from: { x: 2280, y: 2620 }, bend: { x: 2940, y: 2250 }, to: { x: 3420, y: 1650 } },
  // Spurs to Grotto, Signal Tower, and Barnacle Drydock
  { from: { x: 1450, y: 960 }, bend: { x: 1540, y: 780 }, to: { x: 1620, y: 630 } },
  { from: { x: 2360, y: 1280 }, bend: { x: 2540, y: 1100 }, to: { x: 2660, y: 940 } },
  { from: { x: 2280, y: 2620 }, bend: { x: 2450, y: 2810 }, to: { x: 2560, y: 2980 } },
];

export const ACT3_OBSTACLES: readonly CollisionCircle[] = [
  // Sunlit Driftwood Piers sea stacks & timber pilings
  { x: 1140, y: 840, radius: 54 },
  { x: 1680, y: 1090, radius: 56 },
  { x: 1320, y: 680, radius: 50 },
  // Sea-Glass Tidepools basalt outcrops
  { x: 2040, y: 1380, radius: 58 },
  { x: 2470, y: 1040, radius: 52 },
  { x: 2790, y: 1320, radius: 56 },
  // Shipwreck Reef ribs & coral spires
  { x: 1680, y: 2460, radius: 62 },
  { x: 2140, y: 2410, radius: 56 },
  { x: 2660, y: 2580, radius: 60 },
  { x: 1920, y: 2990, radius: 58 },
  // Lighthouse Causeway limestone arches
  { x: 3120, y: 1460, radius: 54 },
  { x: 3120, y: 1840, radius: 54 },
  { x: 3560, y: 1440, radius: 52 },
  // Lighthouse Gate flanking sea-wall buttresses
  { x: LIGHTHOUSE_GATE_X, y: 1380, radius: 74 },
  { x: LIGHTHOUSE_GATE_X, y: 1920, radius: 74 },
];

export const ACT3_PORTALS: readonly PortalDef[] = [
  {
    id: 'portal-to-grotto',
    label: 'The Sea-Glass Grotto',
    subtitle: 'Dungeon 3-1 · Lv 22–24 · Lighthouse Lens 1',
    x: 1620,
    y: 630,
    targetArea: 'seaglass_grotto' as AreaId,
    targetX: 210,
    targetY: 560,
    color: 0x5ce6d0,
  },
  {
    id: 'portal-to-signal',
    label: 'Old Signal Tower',
    subtitle: 'Dungeon 3-2 · Lv 24–26 · Lighthouse Lens 2',
    x: 2660,
    y: 940,
    targetArea: 'signal_tower' as AreaId,
    targetX: 210,
    targetY: 560,
    color: 0xffd166,
  },
  {
    id: 'portal-to-drydock',
    label: 'Barnacle Drydock',
    subtitle: 'Dungeon 3-3 · Lv 26–28 · Lighthouse Lens 3',
    x: 2560,
    y: 2980,
    targetArea: 'barnacle_drydock' as AreaId,
    targetX: 210,
    targetY: 560,
    color: 0x82b8ff,
  },
  {
    id: 'portal-to-lighthouse',
    label: 'The Great Lighthouse',
    subtitle: 'Act 3 Final Boss Sanctum · Lv 30',
    x: 4360,
    y: 1650,
    targetArea: 'great_lighthouse' as AreaId,
    targetX: 220,
    targetY: 560,
    color: 0xffb347,
    requiresGateUnsealed: true,
  },
];

export const ACT3_LOW_TIDE_CHEST_IDS: ReadonlySet<string> = new Set([
  'a3-chest-lowtide-seaglass',
  'a3-chest-lowtide-reef',
]);

export function getAct3SubZoneName(pos: Vec2): string {
  let closest = ACT3_CLEARINGS[0];
  let best = Infinity;
  for (const z of ACT3_CLEARINGS) {
    const d = Math.hypot(pos.x - z.x, pos.y - z.y);
    if (d < best) {
      best = d;
      closest = z;
    }
  }
  return closest.name;
}

export function resolveAct3WorldPosition(
  desired: Vec2,
  prev: Vec2,
  gateUnsealed: boolean,
  /** Foes never follow over the bar. */
  sandbarDry = false,
): { x: number; y: number; blockedByGate: boolean } {
  const margin = 80;
  const heroRadius = 18;
  let x = Math.max(margin, Math.min(ACT3_WIDTH - margin, desired.x));
  let y = Math.max(margin, Math.min(ACT3_HEIGHT - margin, desired.y));
  let blockedByGate = false;

  const atGate = Math.abs(y - LIGHTHOUSE_GATE_Y) < LIGHTHOUSE_GATE_HALF_OPENING;
  const west = LIGHTHOUSE_GATE_X - heroRadius;
  const east = LIGHTHOUSE_GATE_X + heroRadius;
  if (prev.x <= west && x > west && !(atGate && gateUnsealed)) {
    x = west;
    blockedByGate = atGate;
  } else if (prev.x >= east && x < east && !atGate) {
    x = east;
  }

  for (const obs of ACT3_OBSTACLES) {
    const dx = x - obs.x;
    const dy = y - obs.y;
    const dist = Math.hypot(dx, dy);
    const minDist = obs.radius + heroRadius;
    if (dist < minDist) {
      if (dist < 0.001) {
        x = obs.x + minDist;
      } else {
        const push = (minDist - dist) / dist;
        x += dx * push;
        y += dy * push;
      }
    }
  }
  const dry = toDryLand({ x, y }, sandbarDry);
  return { x: dry.x, y: dry.y, blockedByGate };
}

export function makeAct3Mob(
  id: string,
  kind: Act3MobKind | MobKind,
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
    kind: kind as MobKind,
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
    specialCooldown: tier === 'actboss' ? 4.2 : tier === 'miniboss' ? 3.4 : 5.4,
    aggroTimer: 0,
    ...extras,
  };
}

export function createAct3WorldMobs(): MobEntity[] {
  return [
    makeAct3Mob('act3-target-dummy', 'target_dummy', 'normal', 'Harbor Training Dummy', 21, ACT3_DUMMY_POS.x, ACT3_DUMMY_POS.y, 999999, 0.5, {
      isDummy: true,
      affix: 'DPS Test Dummy · Never Dies',
    }),

    // === Zone 3A: Sunlit Driftwood Piers (Lv 21–23 · 12 mobs) ===
    makeAct3Mob('a3-crab-1', 'coral_hermit_crab', 'normal', 'Coral Hermit Crab', 21, 1020, 1180, 560, 0.48),
    makeAct3Mob('a3-gull-1', 'saltglass_gull', 'normal', 'Salt-Glass Gull', 21, 1110, 1110, 485, 0.44),
    makeAct3Mob('a3-jelly-1', 'tidepool_jelly', 'normal', 'Sunlit Tide-Jelly', 21, 1185, 1265, 510, 0.45),
    makeAct3Mob('a3-crab-2', 'coral_hermit_crab', 'normal', 'Pier Shell-Pincher', 21, 1280, 990, 575, 0.48),
    makeAct3Mob('a3-shade-1', 'driftwood_shade', 'normal', 'Driftwood Shade', 22, 1370, 1060, 595, 0.47),
    makeAct3Mob('a3-gull-2', 'saltglass_gull', 'normal', 'Salt-Glass Gull', 22, 1465, 810, 515, 0.44),
    makeAct3Mob('a3-crab-3', 'coral_hermit_crab', 'normal', 'Coral Hermit Crab', 22, 1540, 885, 600, 0.49),
    makeAct3Mob('a3-jelly-2', 'tidepool_jelly', 'normal', 'Tidepool Jelly', 22, 1410, 1215, 540, 0.45),
    makeAct3Mob('a3-shade-2', 'driftwood_shade', 'normal', 'Timber-Wraith', 22, 1575, 735, 610, 0.47),
    makeAct3Mob('a3-gull-3', 'saltglass_gull', 'normal', 'Pier Swooper', 23, 1745, 920, 545, 0.45),
    makeAct3Mob('a3-kelp-1', 'kelp_automaton', 'normal', 'Kelp-Bound Sentinel', 23, 1810, 990, 665, 0.5),
    makeAct3Mob('a3-crab-4', 'coral_hermit_crab', 'normal', 'Barnacle Crab', 23, 1765, 1165, 635, 0.49),

    // === Zone 3B: Sea-Glass Tidepools (Lv 23–25 · 12 mobs) ===
    makeAct3Mob('a3-jelly-3', 'tidepool_jelly', 'normal', 'Prism Tide-Jelly', 23, 2060, 1140, 575, 0.46),
    makeAct3Mob('a3-gull-4', 'saltglass_gull', 'normal', 'Sea-Glass Gull', 23, 2145, 1220, 550, 0.44),
    makeAct3Mob('a3-crab-5', 'coral_hermit_crab', 'normal', 'Glass-Shell Crab', 24, 2265, 1135, 660, 0.49),
    makeAct3Mob('a3-jelly-4', 'tidepool_jelly', 'normal', 'Prism Tide-Jelly', 24, 2320, 1385, 605, 0.46),
    makeAct3Mob('a3-shade-3', 'driftwood_shade', 'normal', 'Sea-Mist Shade', 24, 2445, 1245, 650, 0.47),
    makeAct3Mob('a3-kelp-2', 'kelp_automaton', 'normal', 'Tidepool Automaton', 24, 2530, 1150, 700, 0.5),
    makeAct3Mob('a3-gull-5', 'saltglass_gull', 'normal', 'Signal-Cliff Gull', 24, 2605, 1020, 580, 0.45),
    makeAct3Mob('a3-crab-6', 'coral_hermit_crab', 'normal', 'Amber-Coral Crab', 25, 2515, 1495, 695, 0.5),
    makeAct3Mob('a3-jelly-5', 'tidepool_jelly', 'normal', 'Luminous Jelly', 25, 2640, 1410, 635, 0.46),
    makeAct3Mob('a3-shade-4', 'driftwood_shade', 'normal', 'Brine-Wisp Shade', 25, 2720, 1140, 680, 0.48),
    makeAct3Mob('a3-kelp-3', 'kelp_automaton', 'normal', 'Signal-Road Automaton', 25, 2810, 1495, 735, 0.51),
    makeAct3Mob('a3-gull-6', 'saltglass_gull', 'normal', 'Salt-Glass Gull', 25, 2405, 1595, 610, 0.45),

    // === Zone 3C: Shipwreck Reef (Lv 25–27 · 13 mobs) ===
    makeAct3Mob('a3-crab-7', 'coral_hermit_crab', 'normal', 'Hull-Shell Crab', 25, 1220, 2190, 695, 0.5),
    makeAct3Mob('a3-shade-5', 'driftwood_shade', 'normal', 'Wreckage Shade', 25, 1345, 2295, 685, 0.48),
    makeAct3Mob('a3-gull-7', 'saltglass_gull', 'normal', 'Reef Scavenger Gull', 25, 1560, 2365, 610, 0.45),
    makeAct3Mob('a3-kelp-4', 'kelp_automaton', 'normal', 'Hull-Plated Automaton', 26, 1840, 2510, 765, 0.51),
    makeAct3Mob('a3-jelly-6', 'tidepool_jelly', 'normal', 'Reef-Sting Jelly', 26, 1955, 2665, 665, 0.46),
    makeAct3Mob('a3-shade-6', 'driftwood_shade', 'normal', 'Masthead Shade', 26, 2110, 2560, 715, 0.48),
    makeAct3Mob('a3-crab-8', 'coral_hermit_crab', 'normal', 'Anchor-Claw Crab', 26, 2235, 2765, 735, 0.5),
    makeAct3Mob('a3-kelp-5', 'kelp_automaton', 'normal', 'Reef Dredger', 26, 2365, 2525, 775, 0.51),
    makeAct3Mob('a3-gull-8', 'saltglass_gull', 'normal', 'Storm-Glass Gull', 27, 2520, 2690, 665, 0.46),
    makeAct3Mob('a3-shade-7', 'driftwood_shade', 'normal', 'Drydock Shade', 27, 2480, 2855, 750, 0.49),
    makeAct3Mob('a3-crab-9', 'coral_hermit_crab', 'normal', 'Drydock Hermit', 27, 2665, 2845, 770, 0.51),
    makeAct3Mob('a3-jelly-7', 'tidepool_jelly', 'normal', 'Deep-Reef Jelly', 27, 2790, 2435, 700, 0.47),
    makeAct3Mob('a3-kelp-6', 'kelp_automaton', 'normal', 'Tide-Forged Automaton', 27, 2935, 2175, 815, 0.52),

    // === Zone 3D: Lighthouse Causeway & Approach (Lv 28–29 · 11 mobs; 8 west of gate + 3 east) ===
    makeAct3Mob('a3-kelp-7', 'kelp_automaton', 'normal', 'Causeway Warden', 28, 3040, 1650, 845, 0.52),
    makeAct3Mob('a3-gull-9', 'saltglass_gull', 'normal', 'Beacon-Cliff Gull', 28, 3170, 1560, 700, 0.46),
    makeAct3Mob('a3-shade-8', 'driftwood_shade', 'normal', 'Lantern-Salt Shade', 28, 3260, 1735, 790, 0.49),
    makeAct3Mob('a3-crab-10', 'coral_hermit_crab', 'normal', 'Causeway Shellguard', 28, 3380, 1545, 815, 0.51),
    makeAct3Mob('a3-jelly-8', 'tidepool_jelly', 'normal', 'Sun-Beacon Jelly', 28, 3440, 1785, 735, 0.47),
    makeAct3Mob('a3-kelp-8', 'kelp_automaton', 'normal', 'Lighthouse Automaton', 29, 3580, 1650, 890, 0.53),
    makeAct3Mob('a3-shade-9', 'driftwood_shade', 'normal', 'Cliffside Shade', 29, 3695, 1545, 830, 0.49),
    makeAct3Mob('a3-crab-11', 'coral_hermit_crab', 'normal', 'Gate-Watcher Crab', 29, 3695, 1755, 860, 0.52),
    // East of Lighthouse Gate (Final Sanctum Approach)
    makeAct3Mob('a3-kelp-9', 'kelp_automaton', 'normal', 'Grand Beacon Guard', 29, 4040, 1570, 905, 0.53),
    makeAct3Mob('a3-kelp-10', 'kelp_automaton', 'normal', 'Grand Beacon Guard', 29, 4040, 1730, 905, 0.53),
    makeAct3Mob('a3-shade-10', 'driftwood_shade', 'normal', 'High-Lantern Shade', 29, 4185, 1650, 845, 0.5),
  ];
}

export function createAct3Herbs(): HerbNode[] {
  return [
    { id: 'a3-herb-1', x: 1080, y: 1010, available: true, respawnTimer: 0 },
    { id: 'a3-herb-2', x: 1560, y: 1120, available: true, respawnTimer: 0 },
    { id: 'a3-herb-3', x: 2040, y: 980, available: true, respawnTimer: 0 },
    { id: 'a3-herb-4', x: 2490, y: 1380, available: true, respawnTimer: 0 },
    { id: 'a3-herb-5', x: 2820, y: 1120, available: true, respawnTimer: 0 },
    { id: 'a3-herb-6', x: 1480, y: 2380, available: true, respawnTimer: 0 },
    { id: 'a3-herb-7', x: 2180, y: 2890, available: true, respawnTimer: 0 },
    { id: 'a3-herb-8', x: 2740, y: 2420, available: true, respawnTimer: 0 },
    { id: 'a3-herb-9', x: 3180, y: 1710, available: true, respawnTimer: 0 },
    { id: 'a3-herb-10', x: 3610, y: 1540, available: true, respawnTimer: 0 },
  ];
}

export function createAct3Chests(): ChestNode[] {
  return [
    { id: 'a3-chest-piers', x: 1325, y: 785, opened: false, respawnTimer: 0 },
    { id: 'a3-chest-grotto-ledge', x: 1840, y: 720, opened: false, respawnTimer: 0 },
    // On Gull Rock, across the sandbar
    { id: 'a3-chest-gull-rock', x: 2050, y: 190, opened: false, respawnTimer: 0, kind: 'brass' },
    // Low-tide cove chests (sandbar coves exposed when tideState.isLowTide is true)
    { id: 'a3-chest-lowtide-seaglass', x: 2170, y: 1080, opened: false, respawnTimer: 0, kind: 'brass' },
    { id: 'a3-chest-lowtide-reef', x: 2030, y: 2760, opened: false, respawnTimer: 0, kind: 'royal' },
    { id: 'a3-chest-signal-bluff', x: 2840, y: 980, opened: false, respawnTimer: 0, cursed: true },
    { id: 'a3-chest-shipwreck-hull', x: 1740, y: 2690, opened: false, respawnTimer: 0 },
    { id: 'a3-chest-causeway', x: 3440, y: 1410, opened: false, respawnTimer: 0, cursed: true },
    { id: 'a3-chest-lighthouse-terrace', x: 4160, y: 1825, opened: false, respawnTimer: 0, kind: 'brass' },
  ];
}

export function createAct3RoadLanterns(): RoadLantern[] {
  return [
    { id: 'a3-beacon-1', x: 690, y: 1545, lit: true },
    { id: 'a3-beacon-2', x: 1030, y: 1275, lit: false },
    { id: 'a3-beacon-3', x: 1390, y: 995, lit: false },
    { id: 'a3-beacon-4', x: 1890, y: 1045, lit: false },
    { id: 'a3-beacon-5', x: 2350, y: 1265, lit: false },
    { id: 'a3-beacon-6', x: 960, y: 2050, lit: false },
    { id: 'a3-beacon-7', x: 1520, y: 2360, lit: false },
    { id: 'a3-beacon-8', x: 2190, y: 2610, lit: false },
    { id: 'a3-beacon-9', x: 2810, y: 2290, lit: false },
    { id: 'a3-beacon-10', x: 2940, y: 1650, lit: false },
    { id: 'a3-beacon-11', x: 3460, y: 1650, lit: false },
    { id: 'a3-beacon-12', x: 4060, y: 1650, lit: false },
  ];
}

export function createAct3FoghornWave(wave: 1 | 2, seq = 1): MobEntity[] {
  if (wave === 1) {
    return [
      makeAct3Mob(
        `foghorn-w1-1-${seq}`,
        'tidepool_jelly',
        'normal',
        'Fog-Drawn Jelly',
        25,
        FOGHORN_SHRINE_POS.x - 120,
        FOGHORN_SHRINE_POS.y - 65,
        620,
        0.46,
        { isWave: true, aggroTimer: 18 },
      ),
      makeAct3Mob(
        `foghorn-w1-2-${seq}`,
        'saltglass_gull',
        'normal',
        'Shrine Storm-Gull',
        25,
        FOGHORN_SHRINE_POS.x + 125,
        FOGHORN_SHRINE_POS.y - 55,
        590,
        0.45,
        { isWave: true, aggroTimer: 18 },
      ),
      makeAct3Mob(
        `foghorn-w1-3-${seq}`,
        'coral_hermit_crab',
        'normal',
        'Reef-Shell Bruiser',
        26,
        FOGHORN_SHRINE_POS.x,
        FOGHORN_SHRINE_POS.y + 115,
        740,
        0.5,
        { isWave: true, aggroTimer: 18 },
      ),
    ];
  }

  return [
    makeAct3Mob(
      `foghorn-w2-1-${seq}`,
      'driftwood_shade',
      'normal',
      'Foghorn Gale-Shade',
      26,
      FOGHORN_SHRINE_POS.x - 125,
      FOGHORN_SHRINE_POS.y + 70,
      725,
      0.49,
      { isWave: true, aggroTimer: 20 },
    ),
    makeAct3Mob(
      `foghorn-w2-2-${seq}`,
      'kelp_automaton',
      'normal',
      'Brass Fog-Walker',
      26,
      FOGHORN_SHRINE_POS.x + 125,
      FOGHORN_SHRINE_POS.y + 70,
      785,
      0.51,
      { isWave: true, aggroTimer: 20 },
    ),
    makeAct3Mob(
      `foghorn-w2-3-${seq}`,
      'kelp_automaton',
      'miniboss',
      '★ Foghorn Sea-Warden',
      27,
      FOGHORN_SHRINE_POS.x,
      FOGHORN_SHRINE_POS.y - 120,
      1420,
      0.6,
      {
        affix: 'Foghorn Shrine Champion',
        isWave: true,
        aggroTimer: 22,
      },
    ),
  ];
}

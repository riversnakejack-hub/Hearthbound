import type { Rng } from './rng';
import type { ActId, MobEntity, Vec2 } from './types';

export const FALLING_STAR_CONFIG = {
  /** Average seconds between falling star events in an overworld expedition. */
  intervalSec: 165,
  /** Seconds before an unclaimed falling star fades out. */
  durationSec: 45,
  /** Distance (px) within which the hero or rival mob claims the fallen star. */
  claimRadius: 56,
  /** Rival sprint speed (px/s) while racing toward the crater. */
  eliteSpeed: 135,
  /** Duration (s) of the Starlight Blessing awarded when the hero claims the star. */
  starlightBuffSec: 30,
  /** Bonus Power share granted by Starlight Blessing. */
  starlightPowerBonusPct: 0.15,
  /** Bonus Haste granted by Starlight Blessing. */
  starlightHasteBonus: 0.12,
  /** HP multiplier when a rival mob claims the star and becomes Star-Crowned. */
  starCrownedHpMult: 1.4,
  /** Damage multiplier when a rival mob becomes Star-Crowned. */
  starCrownedDmgMult: 1.2,
  /** Preferred minimum distance (px) from the hero so claiming is an exciting sprint. */
  preferredMinDist: 450,
  /** Preferred maximum distance (px) from the hero so the crater is reachable in time. */
  preferredMaxDist: 1500,
} as const;

/**
 * Open-ground Act 1 landing spots: clear of all boulders/trees, Whispering Creek,
 * Campfire Sanctuary, and strictly west of the Sealed Serpent Gate.
 */
export const ACT1_STAR_SPOTS: readonly Vec2[] = [
  { x: 960, y: 600 },   // Lantern Outskirts West
  { x: 1320, y: 690 },  // Lantern Outskirts East
  { x: 1680, y: 540 },  // North Pinewood Trail
  { x: 1740, y: 980 },  // North Bridge Approach
  { x: 1080, y: 1460 }, // West Bramblewood
  { x: 1460, y: 1500 }, // Central Bramblewood
  { x: 1800, y: 1540 }, // East Bramblewood
  { x: 2290, y: 960 },  // Serpent's Causeway North
  { x: 2300, y: 1240 }, // Serpent's Causeway South
  { x: 760, y: 2680 },  // Moonmoss Hollow Center
  { x: 1520, y: 2480 }, // Southlands Trail
  { x: 2350, y: 2800 }, // The Old Mill Clearing
];

/**
 * Open-ground Act 2 landing spots: clear of all ruin pillars/obstacles, shallow water pools,
 * The Dry Pier safe hub, and strictly west of the Sealed Belfry Gate.
 */
export const ACT2_STAR_SPOTS: readonly Vec2[] = [
  { x: 1280, y: 740 },  // Drowned Causeway North
  { x: 1740, y: 820 },  // Causeway-Cloister Road
  { x: 2290, y: 760 },  // Moss-Choked Cloister
  { x: 1120, y: 1720 }, // South Pier Trail
  { x: 1850, y: 1580 }, // Central Ruin Plateau
  { x: 1700, y: 2340 }, // Amber Mire South
  { x: 2460, y: 1860 }, // Mire-Aqueduct Ridge
  { x: 2820, y: 1220 }, // Sunken Aqueduct North
  { x: 3420, y: 1480 }, // East Aqueduct Approach
  { x: 1180, y: 3120 }, // The Lily Market North
  { x: 2050, y: 3420 }, // Market-Gardens Road
  { x: 2800, y: 3100 }, // The Glass Gardens North
];

/** Open-ground Act 3 landing spots, west of the Lighthouse Gate and on the near side of the sea. */
export const ACT3_STAR_SPOTS: readonly Vec2[] = [
  { x: 1180, y: 1010 }, // Driftwood Piers West
  { x: 1640, y: 960 },  // Driftwood Piers East
  { x: 2270, y: 950 }, // Tidepools North
  { x: 2640, y: 1260 }, // Tidepools East
  { x: 1500, y: 1720 }, // The Dunes
  { x: 2250, y: 1950 }, // The Dunes East
  { x: 1400, y: 2480 }, // Reef Road
  { x: 2480, y: 2420 }, // Shipwreck Reef
  { x: 3000, y: 2480 }, // South Dunes
  { x: 3300, y: 1260 }, // Causeway North
  { x: 3540, y: 1860 }, // Causeway South
  { x: 820, y: 2420 },  // Kelp Beach
];

const STAR_SPOTS: Record<ActId, readonly Vec2[]> = { 1: ACT1_STAR_SPOTS, 2: ACT2_STAR_SPOTS, 3: ACT3_STAR_SPOTS };

export type FallingStarOutcome = 'active' | 'hero_won' | 'elite_won' | 'expired';

export interface FallingStarEvent {
  id: string;
  act: ActId;
  x: number;
  y: number;
  rivalMobId: string | null;
  elapsedSec: number;
  durationSec: number;
  status: FallingStarOutcome;
}

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function isEligibleRivalMob(mob: MobEntity): boolean {
  if (!mob.alive || mob.hp <= 0) return false;
  if (mob.isDummy || mob.dormant || mob.scattered) return false;
  if (mob.tier === 'miniboss' || mob.tier === 'actboss') return false;
  return true;
}

function isEliteOrChampion(mob: MobEntity): boolean {
  return (
    mob.isElite ||
    mob.wildRank === 'champion' ||
    Boolean(mob.heroicAffix) ||
    (Array.isArray(mob.traits) && mob.traits.length > 0)
  );
}

/**
 * Picks a falling star landing spot for the given act, preferring spots 450–1500px from the hero
 * so the race is an exciting, reachable sprint.
 */
export function pickFallingStarSpot(act: ActId, heroPos: Vec2, rng: Rng): Vec2 {
  const spots = STAR_SPOTS[act];
  const { preferredMinDist, preferredMaxDist } = FALLING_STAR_CONFIG;

  const preferred = spots.filter((s) => {
    const d = dist(heroPos, s);
    return d >= preferredMinDist && d <= preferredMaxDist;
  });

  if (preferred.length > 0) {
    const chosen = preferred[Math.floor(rng() * preferred.length) % preferred.length];
    return { x: chosen.x, y: chosen.y };
  }

  // Fallback: avoid spawning right on top of the hero if any farther spot exists
  const nonOverlapping = spots.filter((s) => dist(heroPos, s) > FALLING_STAR_CONFIG.claimRadius * 2);
  const pool = nonOverlapping.length > 0 ? nonOverlapping : spots;
  const chosen = pool[Math.floor(rng() * pool.length) % pool.length];
  return { x: chosen.x, y: chosen.y };
}

/**
 * Spawns a Falling Star race event in the overworld, assigning the nearest living non-dummy,
 * non-boss, non-dormant elite/champion (or nearest eligible living mob if none) as the rival racer.
 * Returns null if no eligible living mobs exist on the map.
 */
export function createFallingStarEvent(
  act: ActId,
  heroPos: Vec2,
  mobs: readonly MobEntity[],
  rng: Rng,
): FallingStarEvent | null {
  const eligible = mobs.filter(isEligibleRivalMob);
  if (eligible.length === 0) return null;

  const spot = pickFallingStarSpot(act, heroPos, rng);
  const elites = eligible.filter(isEliteOrChampion);
  const candidatePool = elites.length > 0 ? elites : eligible;

  let nearest = candidatePool[0];
  let bestDist = dist(nearest, spot);
  for (let i = 1; i < candidatePool.length; i++) {
    const d = dist(candidatePool[i], spot);
    if (d < bestDist) {
      bestDist = d;
      nearest = candidatePool[i];
    }
  }

  const tag = Math.floor(rng() * 1_000_000);
  return {
    id: `star-act${act}-${spot.x}-${spot.y}-${tag}`,
    act,
    x: spot.x,
    y: spot.y,
    rivalMobId: nearest.id,
    elapsedSec: 0,
    durationSec: FALLING_STAR_CONFIG.durationSec,
    status: 'active',
  };
}

/**
 * Pure step update for an active Falling Star event.
 * Checks hero arrival (wins ties), rival arrival (if alive & active), and timer expiration.
 */
export function stepFallingStar(
  event: FallingStarEvent,
  heroPos: Vec2,
  rivalMob: MobEntity | undefined,
  dt: number,
): { next: FallingStarEvent; outcome: FallingStarOutcome } {
  if (event.status !== 'active') {
    return { next: event, outcome: event.status };
  }

  const safeDt = Number.isFinite(dt) && dt > 0 ? dt : 0;
  const elapsedSec = event.elapsedSec + safeDt;
  const crater: Vec2 = { x: event.x, y: event.y };

  if (dist(heroPos, crater) <= FALLING_STAR_CONFIG.claimRadius) {
    const next: FallingStarEvent = { ...event, elapsedSec, status: 'hero_won' };
    return { next, outcome: 'hero_won' };
  }

  if (
    rivalMob &&
    rivalMob.alive &&
    rivalMob.hp > 0 &&
    !rivalMob.dormant &&
    !rivalMob.scattered &&
    dist(rivalMob, crater) <= FALLING_STAR_CONFIG.claimRadius
  ) {
    const next: FallingStarEvent = { ...event, elapsedSec, status: 'elite_won' };
    return { next, outcome: 'elite_won' };
  }

  if (elapsedSec >= event.durationSec) {
    const next: FallingStarEvent = { ...event, elapsedSec, status: 'expired' };
    return { next, outcome: 'expired' };
  }

  const next: FallingStarEvent = { ...event, elapsedSec, status: 'active' };
  return { next, outcome: 'active' };
}

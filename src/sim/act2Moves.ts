import { planRush, type RushBounds, type RushSpec } from './bear';
import type { ChargeSpec } from './encounters';
import type { CollisionCircle, MobCharge, Vec2, WorldTier } from './types';

/** The second move of each Act 2 mini-boss. Every one can be dodged, so none of them cares how good the hero's gear is. */

/** A patch of ground about to be struck, timed from the start of the move. */
export interface GroundSpot {
  x: number;
  y: number;
  radius: number;
  /** When its warning shows. */
  appearsAtSec: number;
  landsAtSec: number;
}

// ===== Gilded Dredge-Crab: Tidal Scuttle =====
const SCUTTLE_WINDUP_SEC: Record<WorldTier, number> = { cozy: 1.05, adventurer: 0.8, heroic: 0.62 };

export function getScuttleSpec(tier: WorldTier): RushSpec {
  return {
    windupSec: SCUTTLE_WINDUP_SEC[tier],
    speed: 780,
    overshoot: 190,
    maxLength: 560,
    bodyRadius: 30,
    damage: 80,
    label: 'Tidal Scuttle',
  };
}

/** Runs sideways straight through the hero. A pillar in the way flips him onto his back. */
export function planScuttle(
  from: Vec2,
  hero: Vec2,
  tier: WorldTier,
  pillars: readonly CollisionCircle[],
  bounds: RushBounds,
): MobCharge {
  return planRush(from, hero, getScuttleSpec(tier), pillars, bounds);
}

// ===== Archivist Wraith Veyra: Spilled Ink =====
export const INK_DAMAGE = 54;
const INK = { radius: 62, spacing: 92, blots: 6, startDist: 64 };
const INK_PACE: Record<WorldTier, { warnSec: number; stepSec: number; trails: readonly number[] }> = {
  cozy: { warnSec: 1.1, stepSec: 0.14, trails: [0] },
  adventurer: { warnSec: 0.9, stepSec: 0.11, trails: [0] },
  // The side trails close the easy way out: hop, or slip between them
  heroic: { warnSec: 0.75, stepSec: 0.09, trails: [-0.6, 0, 0.6] },
};

/** Ink runs out from her feet through the hero and past them, blot after blot. */
export function planInkTrails(from: Vec2, hero: Vec2, tier: WorldTier): GroundSpot[] {
  const pace = INK_PACE[tier];
  const aim = Math.atan2(hero.y - from.y, hero.x - from.x);
  return pace.trails.flatMap((offset) =>
    Array.from({ length: INK.blots }, (_, i) => {
      const dist = INK.startDist + i * INK.spacing;
      return {
        x: from.x + Math.cos(aim + offset) * dist,
        y: from.y + Math.sin(aim + offset) * dist,
        radius: INK.radius,
        appearsAtSec: 0,
        landsAtSec: pace.warnSec + i * pace.stepSec,
      };
    }),
  );
}

// ===== Archivist Wraith Veyra: Flying Pages =====
export const PAGE_SPEED = 290;
/** They come three at a time and every two seconds, so each one only stings. */
export const PAGE_BITE = 0.5;
/** Every this many casts, pages fly out all around her in place of the fan. */
const PAGE_RING_EVERY = 3;
const PAGES: Record<WorldTier, { lead: number; ring: number }> = {
  cozy: { lead: 0, ring: 0 },
  // She aims part of the way to where the hero is heading, so walking in a circle is no longer enough
  adventurer: { lead: 0.75, ring: 12 },
  heroic: { lead: 1, ring: 16 },
};

/** The way each page of one cast flies. `cast` counts from 1. */
export function planPages(from: Vec2, hero: Vec2, heroVelocity: Vec2, tier: WorldTier, cast: number): number[] {
  const { lead, ring } = PAGES[tier];
  const flightSec = (Math.hypot(hero.x - from.x, hero.y - from.y) / PAGE_SPEED) * lead;
  const aim = Math.atan2(hero.y + heroVelocity.y * flightSec - from.y, hero.x + heroVelocity.x * flightSec - from.x);
  if (ring > 0 && cast % PAGE_RING_EVERY === 0) return Array.from({ length: ring }, (_, i) => aim + ((i + 0.5) / ring) * Math.PI * 2);
  return [aim - 0.24, aim, aim + 0.24];
}

// ===== Clockwork Mosskeeper: Cogwheel Burst =====
export const COG = { innerRadius: 150, teeth: 8, toothDist: 240, toothRadius: 92 };
const COG_PACE: Record<WorldTier, { innerSec: number; outerSec: number }> = {
  cozy: { innerSec: 1.3, outerSec: 1.3 },
  adventurer: { innerSec: 1.1, outerSec: 1.1 },
  heroic: { innerSec: 0.95, outerSec: 0.9 },
};

/** Steam blows out around him, then the cog's teeth strike the ground outside it. Step out, then back in. */
export function planCogBurst(center: Vec2, tier: WorldTier): GroundSpot[] {
  const { innerSec, outerSec } = COG_PACE[tier];
  const inner = { x: center.x, y: center.y, radius: COG.innerRadius, appearsAtSec: 0, landsAtSec: innerSec };
  const teeth = Array.from({ length: COG.teeth }, (_, i) => {
    const ang = (i / COG.teeth) * Math.PI * 2;
    return {
      x: center.x + Math.cos(ang) * COG.toothDist,
      y: center.y + Math.sin(ang) * COG.toothDist,
      radius: COG.toothRadius,
      appearsAtSec: innerSec,
      landsAtSec: innerSec + outerSec,
    };
  });
  return [inner, ...teeth];
}

// ===== Mire-Lantern Frog: Belly Flop =====
const FLOP_PACE: Record<WorldTier, { windupSec: number; airSec: number }> = {
  cozy: { windupSec: 0.6, airSec: 0.65 },
  adventurer: { windupSec: 0.5, airSec: 0.55 },
  heroic: { windupSec: 0.4, airSec: 0.48 },
};

/** Leaps at where the hero is heading. Harder tiers chain more flops, so keep changing direction. */
export function getFrogFlop(tier: WorldTier): ChargeSpec {
  const { windupSec, airSec } = FLOP_PACE[tier];
  return {
    range: 420,
    windupSec,
    dashSec: airSec,
    slowSec: 0.8,
    radius: 98,
    damage: 72,
    cooldownSec: 0,
    label: 'Belly Flop',
    color: 0x6ef096,
    leap: true,
  };
}

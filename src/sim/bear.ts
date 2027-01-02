import type { CollisionCircle, MobCharge, Vec2, WorldTier } from './types';

export const BEAR_ID = 'burrow-bear';
/** Tiptoeing past at this distance is fine. Any closer and he is up. */
export const BEAR_WAKE_RADIUS = 165;
export const BEAR_MOVE_COOLDOWN_SEC = 3.8;
/** A bear seeing stars cannot protect himself. */
export const BEAR_DAZED_DAMAGE_MULT = 1.5;

export const BEAR_RUSH = { speed: 820, halfWidth: 56, overshoot: 260, maxLength: 660, damage: 40, bodyRadius: 30 };
export const BEAR_SLAM = { windupSec: 0.95, radius: 104, damage: 36, waveDamage: 24, waveMaxRadius: 430, waveGapSec: 1.25 };

interface BearTierPace {
  rushWindupSec: number;
  dazedSec: number;
  waveSpeed: number;
  waves: number;
}

const PACE: Record<WorldTier, BearTierPace> = {
  cozy: { rushWindupSec: 1.15, dazedSec: 3.4, waveSpeed: 210, waves: 1 },
  adventurer: { rushWindupSec: 0.85, dazedSec: 2.8, waveSpeed: 270, waves: 2 },
  heroic: { rushWindupSec: 0.62, dazedSec: 2.3, waveSpeed: 330, waves: 3 },
};

export function getBearPace(tier: WorldTier): BearTierPace {
  return PACE[tier];
}

export interface RushBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface RushSpec {
  windupSec: number;
  speed: number;
  /** How far past the hero the lane runs. */
  overshoot: number;
  maxLength: number;
  bodyRadius: number;
  damage: number;
  label: string;
}

/**
 * Picks his lane: straight through the hero and a little beyond. He is not a thinker, so a stone pillar in
 * the way ends the rush early and leaves him dazed.
 */
export function planBearRush(
  from: Vec2,
  hero: Vec2,
  tier: WorldTier,
  pillars: readonly CollisionCircle[],
  bounds: RushBounds,
): MobCharge {
  return planRush(from, hero, { ...BEAR_RUSH, windupSec: PACE[tier].rushWindupSec, label: 'Grumblepaw Charge' }, pillars, bounds);
}

/** A lane straight through the hero and a little beyond, cut short by walls and by pillars. */
export function planRush(
  from: Vec2,
  hero: Vec2,
  spec: RushSpec,
  pillars: readonly CollisionCircle[],
  bounds: RushBounds,
): MobCharge {
  const dx = hero.x - from.x;
  const dy = hero.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  const length = Math.min(spec.maxLength, dist + spec.overshoot);
  const at = (d: number): Vec2 => ({ x: from.x + (dx / dist) * d, y: from.y + (dy / dist) * d });

  let travelled = 0;
  let crashes = false;
  for (let d = 6; d <= length; d += 6) {
    const p = at(d);
    if (p.x < bounds.minX || p.x > bounds.maxX || p.y < bounds.minY || p.y > bounds.maxY) break;
    const closing = (c: CollisionCircle) => (c.x - from.x) * dx + (c.y - from.y) * dy > 0;
    if (pillars.some((c) => closing(c) && Math.hypot(p.x - c.x, p.y - c.y) < c.radius + spec.bodyRadius)) {
      crashes = true;
      break;
    }
    travelled = d;
  }
  return {
    from: { ...from },
    to: at(travelled),
    elapsedSec: 0,
    windupSec: spec.windupSec,
    dashSec: Math.max(0.12, travelled / spec.speed),
    rush: { crashes, struck: false, damage: spec.damage, label: spec.label },
  };
}

/** He bowls over anyone he touches while actually running, once per rush. */
export function isInRushPath(charge: MobCharge, bear: Vec2, hero: Vec2): boolean {
  if (!charge.rush || charge.rush.struck || charge.elapsedSec < charge.windupSec) return false;
  return Math.hypot(hero.x - bear.x, hero.y - bear.y) <= BEAR_RUSH.halfWidth;
}

export interface Shockwave {
  mobId: string;
  x: number;
  y: number;
  /** Seconds until the ring leaves the ground. */
  delaySec: number;
  radius: number;
  speed: number;
  damage: number;
  label: string;
  spent: boolean;
}

/** One ring per stomp, spaced so a hop is always ready again in time for the next. */
export function createSlamWaves(mobId: string, at: Vec2, tier: WorldTier, damage: number): Shockwave[] {
  const pace = PACE[tier];
  return Array.from({ length: pace.waves }, (_, i) => ({
    mobId,
    x: at.x,
    y: at.y,
    delaySec: BEAR_SLAM.windupSec + i * BEAR_SLAM.waveGapSec,
    radius: BEAR_SLAM.radius,
    speed: pace.waveSpeed,
    damage,
    label: 'Grumblepaw Shockwave',
    spent: false,
  }));
}

/** Rolls a ring outward. `touchesHero` is true on the step where its edge sweeps over the hero. */
/** A ring this close counts as hopped. A hop away from it is faster than the ring, which would otherwise catch the hero on landing. */
const HOP_CLEARS_PX = 75;

export function isHoppingOver(wave: Shockwave, hero: Vec2, hopSec: number): boolean {
  if (wave.spent || wave.delaySec > 0 || hopSec <= 0.05) return false;
  const ahead = Math.hypot(hero.x - wave.x, hero.y - wave.y) - wave.radius;
  return ahead > 0 && ahead <= HOP_CLEARS_PX;
}

export function stepShockwave(
  wave: Shockwave,
  hero: Vec2,
  dt: number,
): { wave: Shockwave; touchesHero: boolean; done: boolean } {
  if (wave.delaySec > 0) return { wave: { ...wave, delaySec: wave.delaySec - dt }, touchesHero: false, done: false };
  const radius = wave.radius + wave.speed * dt;
  const dist = Math.hypot(hero.x - wave.x, hero.y - wave.y);
  const touchesHero = !wave.spent && dist > wave.radius && dist <= radius;
  return {
    wave: { ...wave, radius, spent: wave.spent || touchesHero },
    touchesHero,
    done: radius >= BEAR_SLAM.waveMaxRadius,
  };
}

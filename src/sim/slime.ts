import type { ChargeSpec } from './encounters';
import type { MobEntity, Vec2, WorldTier } from './types';

/** He bursts apart at each of these fractions of his health, however hard the hit that got him there. */
export const SLIME_SPLIT_FLOORS = [0.66, 0.33] as const;
export const SLIMELING_THROW_RADIUS = 250;
export const SLIMELING_ABSORB_RADIUS = 34;
/** Dazed this long if not one slimeling makes it home. */
export const SLIME_WOBBLE_SEC = 2.6;
/** Share of the height he keeps after each split, and while he is only a quivering core. */
const SHRINK_PER_SPLIT = 0.11;
const CORE_SIZE = 0.5;

interface SlimePace {
  bounces: number;
  bounceSec: number;
  /** Rest between bounce chains. */
  restSec: number;
  gooSec: number;
  slimelings: number;
  crawlSpeed: number;
  healPct: number;
}

const PACE: Record<WorldTier, SlimePace> = {
  cozy: { bounces: 1, bounceSec: 1.3, restSec: 4.4, gooSec: 5, slimelings: 3, crawlSpeed: 45, healPct: 0.04 },
  adventurer: { bounces: 2, bounceSec: 1.18, restSec: 3.2, gooSec: 6.5, slimelings: 4, crawlSpeed: 52, healPct: 0.05 },
  heroic: { bounces: 3, bounceSec: 1.08, restSec: 3.2, gooSec: 8, slimelings: 5, crawlSpeed: 60, healPct: 0.06 },
};

export function getSlimePace(tier: WorldTier): SlimePace {
  return PACE[tier];
}

/** Big Bounce: lands where the hero is heading, and does not correct in mid-air. */
export function getSlimeBounce(tier: WorldTier): ChargeSpec {
  return {
    range: 430,
    windupSec: 0.35,
    dashSec: PACE[tier].bounceSec - 0.35,
    slowSec: 0,
    radius: 86,
    damage: 34,
    cooldownSec: PACE[tier].restSec,
    label: 'Elder Slime Big Bounce',
    color: 0x6fe0b0,
    leap: true,
  };
}

/** Damages him, stopping at the next split so no burst can skip one. */
export function applySlimeHit(hp: number, maxHp: number, splits: number, amount: number): { hp: number; splits: boolean } {
  const floor = splits < SLIME_SPLIT_FLOORS.length ? Math.round(maxHp * SLIME_SPLIT_FLOORS[splits]) : 0;
  const next = Math.max(floor, hp - amount);
  return { hp: next, splits: floor > 0 && next <= floor };
}

export function getSlimeSize(mob: Pick<MobEntity, 'splits' | 'scattered'>): number {
  return mob.scattered ? CORE_SIZE : 1 - SHRINK_PER_SPLIT * (mob.splits ?? 0);
}

/** Evenly spaced landing spots for the pieces. */
export function getSlimelingSpots(core: Vec2, count: number, spin: number): Vec2[] {
  return Array.from({ length: count }, (_, i) => {
    const a = spin + (i / count) * Math.PI * 2;
    return { x: core.x + Math.cos(a) * SLIMELING_THROW_RADIUS, y: core.y + Math.sin(a) * SLIMELING_THROW_RADIUS };
  });
}

/** Oozes one step toward the core. `home` once it is close enough to be absorbed. */
export function crawlHome(slimeling: Vec2, core: Vec2, speed: number, dt: number): { position: Vec2; home: boolean } {
  const dx = core.x - slimeling.x;
  const dy = core.y - slimeling.y;
  const dist = Math.hypot(dx, dy);
  const step = Math.min(dist, speed * dt);
  return {
    position: dist > 0 ? { x: slimeling.x + (dx / dist) * step, y: slimeling.y + (dy / dist) * step } : { ...slimeling },
    home: dist - step <= SLIMELING_ABSORB_RADIUS,
  };
}

export function absorbSlimeling(hp: number, maxHp: number, tier: WorldTier): number {
  return Math.min(maxHp, hp + Math.round(maxHp * PACE[tier].healPct));
}

export interface GooPuddle {
  x: number;
  y: number;
  radius: number;
  ageSec: number;
  lifeSec: number;
  damage: number;
}

export const GOO_RADIUS = 74;
export const GOO_DAMAGE = 5;
export const GOO_TICK_SEC = 0.8;
const MAX_PUDDLES = 9;

/** Newest puddles win, so a long fight never floods the whole floor. */
export function addPuddle(puddles: readonly GooPuddle[], at: Vec2, tier: WorldTier, damage: number): GooPuddle[] {
  const next = { x: at.x, y: at.y, radius: GOO_RADIUS, ageSec: 0, lifeSec: PACE[tier].gooSec, damage };
  return [...puddles, next].slice(-MAX_PUDDLES);
}

export function stepPuddles(puddles: readonly GooPuddle[], dt: number): GooPuddle[] {
  return puddles.map((p) => ({ ...p, ageSec: p.ageSec + dt })).filter((p) => p.ageSec < p.lifeSec);
}

/** Puddles are drawn squashed, so the sticky area is too. */
export function findPuddleUnder(puddles: readonly GooPuddle[], hero: Vec2): GooPuddle | undefined {
  return puddles.find((p) => Math.hypot(hero.x - p.x, (hero.y - p.y) / GOO_SQUASH) <= p.radius);
}

export const GOO_SQUASH = 0.62;

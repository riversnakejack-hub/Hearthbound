import type { GroundSpot } from './act2Moves';
import type { RushBounds } from './bear';
import type { CollisionCircle, Vec2, WorldTier } from './types';

/** Baron von Crumb, self-appointed Mouse King of the mill cellar. Rolls cheese, throws flour, calls the guards. */
export const BARON_ID = 'baron-von-crumb';
export const BARON_MOVE_COOLDOWN_SEC = 3.8;
export const BARON_RANGE = 560;
export const CHEESE_DAMAGE = 42;
export const FLOUR_DAMAGE = 34;
export const FLOUR_SLOW_SEC = 1.3;

interface BaronPace {
  /** Angles of the wheels, away from a straight line at the hero. */
  wheels: readonly number[];
  warnSec: number;
  wheelSpeed: number;
  flourBombs: number;
  flourWarnSec: number;
  guards: number;
}

const PACE: Record<WorldTier, BaronPace> = {
  cozy: { wheels: [0], warnSec: 1.1, wheelSpeed: 430, flourBombs: 3, flourWarnSec: 1.3, guards: 2 },
  adventurer: { wheels: [-0.3, 0.3, 0], warnSec: 0.95, wheelSpeed: 500, flourBombs: 4, flourWarnSec: 1.1, guards: 2 },
  heroic: { wheels: [-0.5, -0.24, 0, 0.24, 0.5], warnSec: 0.8, wheelSpeed: 570, flourBombs: 6, flourWarnSec: 0.95, guards: 3 },
};

export function getBaronPace(tier: WorldTier): BaronPace {
  return PACE[tier];
}

export const CHEESE_RADIUS = 34;

export interface CheeseWheel {
  mobId: string;
  from: Vec2;
  dir: Vec2;
  /** How far it rolls before a wall or a pillar stops it. */
  length: number;
  travelled: number;
  delaySec: number;
  warnSec: number;
  speed: number;
  damage: number;
  spent: boolean;
}

export function planCheeseWheels(
  mobId: string,
  from: Vec2,
  hero: Vec2,
  tier: WorldTier,
  damage: number,
  pillars: readonly CollisionCircle[],
  bounds: RushBounds,
): CheeseWheel[] {
  const pace = PACE[tier];
  const aim = Math.atan2(hero.y - from.y, hero.x - from.x);
  return pace.wheels.map((offset) => {
    const dir = { x: Math.cos(aim + offset), y: Math.sin(aim + offset) };
    let length = 0;
    for (let d = 10; d <= 2000; d += 10) {
      const p = { x: from.x + dir.x * d, y: from.y + dir.y * d };
      if (p.x < bounds.minX || p.x > bounds.maxX || p.y < bounds.minY || p.y > bounds.maxY) break;
      if (pillars.some((c) => Math.hypot(p.x - c.x, p.y - c.y) < c.radius + CHEESE_RADIUS * 0.5)) break;
      length = d;
    }
    return { mobId, from: { ...from }, dir, length, travelled: 0, delaySec: pace.warnSec, warnSec: pace.warnSec, speed: pace.wheelSpeed, damage, spent: false };
  });
}

export function getWheelPosition(wheel: CheeseWheel): Vec2 {
  return { x: wheel.from.x + wheel.dir.x * wheel.travelled, y: wheel.from.y + wheel.dir.y * wheel.travelled };
}

const WHEEL_REACH = CHEESE_RADIUS + 16;

/** `touchesHero` is true once, on the step where the wheel first runs into the hero. */
export function stepCheeseWheel(wheel: CheeseWheel, hero: Vec2, dt: number): { wheel: CheeseWheel; touchesHero: boolean; done: boolean } {
  if (wheel.delaySec > 0) return { wheel: { ...wheel, delaySec: wheel.delaySec - dt }, touchesHero: false, done: false };
  const travelled = Math.min(wheel.length, wheel.travelled + wheel.speed * dt);
  // Checked along the whole step, so a slow frame cannot carry it past the hero
  const along = (hero.x - wheel.from.x) * wheel.dir.x + (hero.y - wheel.from.y) * wheel.dir.y;
  const nearest = Math.max(wheel.travelled, Math.min(travelled, along));
  const gap = Math.hypot(hero.x - wheel.from.x - wheel.dir.x * nearest, hero.y - wheel.from.y - wheel.dir.y * nearest);
  const touchesHero = !wheel.spent && gap <= WHEEL_REACH;
  return { wheel: { ...wheel, travelled, spent: wheel.spent || touchesHero }, touchesHero, done: travelled >= wheel.length };
}

/** One bag at the hero's feet, the rest around them. The gaps between them are safe. */
export function planFlourBombs(hero: Vec2, tier: WorldTier, turn: number): GroundSpot[] {
  const pace = PACE[tier];
  return Array.from({ length: pace.flourBombs }, (_, i) => {
    const a = turn + (i * Math.PI * 2) / (pace.flourBombs - 1);
    const reach = i === 0 ? 0 : 168;
    return {
      x: hero.x + Math.cos(a) * reach,
      y: hero.y + Math.sin(a) * reach,
      radius: 78,
      appearsAtSec: i * 0.1,
      landsAtSec: pace.flourWarnSec + i * 0.1,
    };
  });
}

const GUARD_CALLS = [2 / 3, 1 / 3];

/** How many times he should have called his guards by this health. */
export function countGuardCalls(hp: number, maxHp: number): number {
  return GUARD_CALLS.filter((share) => hp > 0 && hp <= maxHp * share).length;
}

import type { GroundSpot } from './act2Moves';
import { BELFRY_GATE_X, BELFRY_GATE_Y, makeAct2Mob } from './act2World';
import type { MobEntity, Vec2, WorldTier } from './types';

/** Admiral Billowbeak, a pelican who took command of the Belfry Gate. He flies, he bombs, he inhales visitors. */
export const ADMIRAL_ID = 'admiral-billowbeak';
export const ADMIRAL_RANGE = 660;
export const ADMIRAL_MOVE_COOLDOWN_SEC = 3.6;
export const ADMIRAL_DAMAGE = { melee: 46, barrel: 54, snap: 70 } as const;

interface AdmiralPace {
  /** Bombing runs in a row, each aimed afresh. */
  runs: number;
  warnSec: number;
  flySec: number;
  gulpSec: number;
  /** How hard the gulp pulls, in px per second. Always slower than a walking hero. */
  pullSpeed: number;
  /** Hiccups after a gulp that caught nobody. */
  hiccupSec: number;
}

const PACE: Record<WorldTier, AdmiralPace> = {
  cozy: { runs: 1, warnSec: 1.2, flySec: 0.85, gulpSec: 2.5, pullSpeed: 55, hiccupSec: 3.2 },
  adventurer: { runs: 2, warnSec: 0.95, flySec: 0.7, gulpSec: 2.2, pullSpeed: 90, hiccupSec: 2.4 },
  heroic: { runs: 3, warnSec: 0.78, flySec: 0.6, gulpSec: 1.9, pullSpeed: 120, hiccupSec: 1.9 },
};

export function getAdmiralPace(tier: WorldTier): AdmiralPace {
  return PACE[tier];
}

/** He never leaves the near side of the gate, where the hero could not follow. */
export function keepOnDeck(p: Vec2): Vec2 {
  return {
    x: Math.max(BELFRY_GATE_X - 1180, Math.min(BELFRY_GATE_X - 95, p.x)),
    y: Math.max(BELFRY_GATE_Y - 420, Math.min(BELFRY_GATE_Y + 420, p.y)),
  };
}

const BARREL_RADIUS = 64;
const BARREL_SPACING = 94;
const OVERSHOOT = 210;

export interface BombRun {
  spots: GroundSpot[];
  landing: Vec2;
}

/** A straight line of barrels from him, over the hero, and a little beyond. One step sideways clears it. */
export function planBombRun(from: Vec2, hero: Vec2, tier: WorldTier): BombRun {
  const { warnSec, flySec } = PACE[tier];
  const gap = Math.max(1, Math.hypot(hero.x - from.x, hero.y - from.y));
  const dir = { x: (hero.x - from.x) / gap, y: (hero.y - from.y) / gap };
  const length = Math.max(380, gap + OVERSHOOT);
  const count = Math.floor(length / BARREL_SPACING);
  const spots: GroundSpot[] = [];
  for (let i = 1; i <= count; i++) {
    const along = i * BARREL_SPACING;
    const at = { x: from.x + dir.x * along, y: from.y + dir.y * along };
    if (at.x > BELFRY_GATE_X - 20) break;
    spots.push({ ...at, radius: BARREL_RADIUS, appearsAtSec: 0, landsAtSec: warnSec + (along / length) * flySec + 0.12 });
  }
  return { spots, landing: keepOnDeck({ x: from.x + dir.x * length, y: from.y + dir.y * length }) };
}

export const GULP_SNAP_RADIUS = 158;
export const GULP_PULL_RANGE = 620;
/** An open beak is a soft target. */
export const GULP_TAKEN_MULT = 1.35;

/** How far the gulp drags the hero this frame. Nobody is pulled while in the air, or past his feet. */
export function getGulpPull(admiral: Vec2, hero: Vec2, hopping: boolean, tier: WorldTier, dt: number): Vec2 {
  const dx = admiral.x - hero.x;
  const dy = admiral.y - hero.y;
  const dist = Math.hypot(dx, dy);
  if (hopping || dist < 60 || dist > GULP_PULL_RANGE) return { x: 0, y: 0 };
  const step = Math.min(dist - 60, PACE[tier].pullSpeed * dt);
  return { x: (dx / dist) * step, y: (dy / dist) * step };
}

/** His deckhands arrive with him, and once more at half health. */
export function shouldCallDeckhands(hp: number, maxHp: number, calls: number): boolean {
  return calls === 0 && hp > 0 && hp <= maxHp * 0.5;
}

/** Asleep on top of the gate until someone tries it. */
export function createAdmiral(): MobEntity {
  return makeAct2Mob(ADMIRAL_ID, 'admiral_pelican', 'miniboss', 'Admiral Billowbeak', 19, BELFRY_GATE_X, BELFRY_GATE_Y, 10500, 0.66, {
    affix: 'Gate Ambush · Bombing Runs · The Big Gulp',
    dormant: true,
  });
}

export function createDeckhands(at: Vec2, level: number): [MobEntity, MobEntity] {
  const ts = Date.now();
  const gull = (n: number, name: string, dy: number) => {
    const spot = keepOnDeck({ x: at.x - 40, y: at.y + dy });
    return makeAct2Mob(`deck-gull-${n}-${ts}`, 'deck_gull', 'normal', name, level, spot.x, spot.y, 250, 0.36, { isSummon: true, aggroTimer: 14 });
  };
  return [gull(1, 'First Mate', -110), gull(2, 'Slightly Worse Mate', 110)];
}

/** He lands between the hero and the way home. */
export function getBoardingSpot(hero: Vec2): Vec2 {
  return keepOnDeck({ x: hero.x - 210, y: hero.y });
}

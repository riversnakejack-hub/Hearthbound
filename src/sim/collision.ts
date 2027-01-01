import type { BridgeRect, CollisionCircle, Vec2 } from './types';
import {
  ACT1_BRIDGES,
  ACT1_OBSTACLES,
  CREEK_CENTER_X,
  CREEK_HALF_WIDTH,
  SERPENT_GATE_X,
  SERPENT_GATE_Y,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './world';

const WORLD_MARGIN = 72;
const HERO_RADIUS = 18;

export function isOnBridge(x: number, y: number, bridges: readonly BridgeRect[] = ACT1_BRIDGES): boolean {
  for (const b of bridges) {
    if (x >= b.xMin && x <= b.xMax && y >= b.yMin && y <= b.yMax) {
      return true;
    }
  }
  return false;
}

export function isInCreekWater(x: number, y: number): boolean {
  if (isOnBridge(x, y)) return false;
  // Gentle sine curve for Whispering Creek flowing N -> S
  const curveOffset = Math.sin(y * 0.0045) * 28;
  const centerX = CREEK_CENTER_X + curveOffset;
  return Math.abs(x - centerX) < CREEK_HALF_WIDTH + HERO_RADIUS * 0.5;
}

/**
 * Resolves smooth walking movement against world edges, boulders/trees, Whispering Creek (bridges passable),
 * and the Sealed Serpent Gate (impassable until both Bramblewood Mini-Bosses are defeated).
 */
export function resolveWorldPosition(
  desired: Vec2,
  previous: Vec2,
  gateUnsealed: boolean,
  obstacles: readonly CollisionCircle[] = ACT1_OBSTACLES,
): { x: number; y: number; blockedByGate: boolean } {
  let x = Math.max(WORLD_MARGIN, Math.min(WORLD_WIDTH - WORLD_MARGIN, desired.x));
  let y = Math.max(WORLD_MARGIN, Math.min(WORLD_HEIGHT - WORLD_MARGIN, desired.y));
  let blockedByGate = false;

  // Block crossing Whispering Creek except across bridges (allows smooth sliding along bank)
  if (isInCreekWater(x, y)) {
    if (!isInCreekWater(previous.x, y)) {
      x = previous.x;
    } else if (!isInCreekWater(x, previous.y)) {
      y = previous.y;
    } else {
      x = previous.x;
      y = previous.y;
    }
  }

  // Sealed Serpent Gate physically blocks entry into Marcus's Den until unsealed
  if (!gateUnsealed && Math.abs(y - SERPENT_GATE_Y) < 175 && previous.x <= SERPENT_GATE_X - 24 && x > SERPENT_GATE_X - 24) {
    x = SERPENT_GATE_X - 24;
    blockedByGate = true;
  }

  // Smooth push-out against solid boulders and pine barriers
  for (const obs of obstacles) {
    const dx = x - obs.x;
    const dy = y - obs.y;
    const dist = Math.hypot(dx, dy);
    const minDist = obs.radius + HERO_RADIUS;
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

  return { x, y, blockedByGate };
}

import type { Container, Graphics } from 'pixi.js';
import type { Vec2 } from '../sim/types';

const FLEE_DURATION_SEC = 1.6;
const FLEE_SPEED = 250;

export interface FleeingMob {
  container: Container;
  shadow: Graphics;
  vx: number;
  vy: number;
  age: number;
}

/** Turns a mob's visuals into a harmless runaway that scurries from `threat` and fades out. */
export function createFleeingMob(
  visuals: { container: Container; shadow: Graphics; nameplate: readonly Container[] },
  threat: Vec2,
): FleeingMob {
  const { container, shadow } = visuals;
  for (const part of visuals.nameplate) part.visible = false;
  container.eventMode = 'none';
  const dx = container.x - threat.x;
  const dy = container.y - threat.y;
  const len = Math.hypot(dx, dy) || 1;
  return { container, shadow, vx: (dx / len) * FLEE_SPEED, vy: (dy / len) * FLEE_SPEED, age: 0 };
}

export function stepFleeingMobs(fleeing: FleeingMob[], dt: number): void {
  for (let i = fleeing.length - 1; i >= 0; i--) {
    const f = fleeing[i];
    f.age += dt;
    if (f.age >= FLEE_DURATION_SEC) {
      f.container.destroy({ children: true });
      f.shadow.destroy();
      fleeing.splice(i, 1);
      continue;
    }
    const alpha = 1 - Math.max(0, f.age / FLEE_DURATION_SEC - 0.4) / 0.6;
    f.container.x += f.vx * dt;
    f.container.y += f.vy * dt;
    f.container.rotation = Math.sin(f.age * 24) * 0.14;
    f.container.zIndex = f.container.y;
    f.container.alpha = alpha;
    f.shadow.x = f.container.x;
    f.shadow.y = f.container.y + 4;
    f.shadow.alpha = alpha;
  }
}

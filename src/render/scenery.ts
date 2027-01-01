import { Graphics } from 'pixi.js';
import { createRng } from '../sim/rng';
import type { CollisionCircle, Vec2 } from '../sim/types';
import { shade } from './floorDressing';

/** Shapes and measures that both acts' scenery uses. */

const INK = 0x1a1a18;
const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

export interface RoadCurve {
  from: Vec2;
  bend: Vec2;
  to: Vec2;
  width: number;
}

/** Points along a road, `every` pixels apart or a little closer, with the way the road runs there. */
export function walkRoad(road: RoadCurve, every: number): (Vec2 & { angle: number })[] {
  const at = (t: number): Vec2 => ({
    x: (1 - t) ** 2 * road.from.x + 2 * (1 - t) * t * road.bend.x + t ** 2 * road.to.x,
    y: (1 - t) ** 2 * road.from.y + 2 * (1 - t) * t * road.bend.y + t ** 2 * road.to.y,
  });
  const steps = 400;
  const points: (Vec2 & { angle: number })[] = [];
  let walked = every;
  let last = at(0);
  for (let i = 1; i <= steps; i++) {
    const next = at(i / steps);
    walked += gap(last, next);
    if (walked >= every) {
      walked = 0;
      points.push({ ...next, angle: Math.atan2(next.y - last.y, next.x - last.x) });
    }
    last = next;
  }
  return points;
}

/** Squared blocks piled up, with moss on the top course. */
export function createMasonry(obs: CollisionCircle, stone = 0x5f7378, moss = 0x3f8265): Graphics {
  const r = obs.radius;
  const g = new Graphics();
  const rng = createRng(Math.round(obs.x + obs.y));
  g.ellipse(0, 14, r * 1.04, r * 0.46).fill({ color: 0x071012, alpha: 0.55 });
  const wide = r * 0.78;
  const top = -r * 1.34;
  const foot = r * 0.26;
  g.roundRect(-wide, top, wide * 2, foot - top, 9).fill({ color: shade(stone, 0.55) }).stroke({ color: INK, width: 5 });
  const courses = 4;
  const high = (foot - top) / courses;
  for (let c = 0; c < courses; c++) {
    const split = c % 2 === 0 ? [0, 0.56, 1] : [0, 0.34, 0.74, 1];
    for (let b = 1; b < split.length; b++) {
      const x0 = -wide + split[b - 1] * wide * 2;
      const x1 = -wide + split[b] * wide * 2;
      g.roundRect(x0 + 2.5, top + c * high + 2.5, x1 - x0 - 5, high - 5, 5).fill({ color: shade(stone, 0.82 + rng() * 0.3) });
    }
  }
  g.rect(wide * 0.56, top + 4, wide * 0.44 - 3, foot - top - 8).fill({ color: 0x000000, alpha: 0.16 });
  g.moveTo(-wide * 0.3, top + high).lineTo(-wide * 0.12, top + high * 1.6).lineTo(-wide * 0.34, top + high * 2.3).stroke({ color: shade(stone, 0.4), width: 3, join: 'round' });
  g.roundRect(-wide - 4, top - 6, wide * 2 + 8, r * 0.24, 9).fill({ color: moss }).stroke({ color: INK, width: 3 });
  for (const [dx, h] of [[-0.8, 0.34], [-0.35, 0.2], [0.42, 0.42], [0.78, 0.22]]) g.roundRect(dx * wide - r * 0.1, top + r * 0.08, r * 0.2, r * h, r * 0.1).fill({ color: moss });
  return g;
}

import type { Graphics } from 'pixi.js';
import { SEARCHLIGHT_HALF_ANGLE } from '../sim/act3Bosses';
import { getBeamAngles, getBeamReach, getShadow, type Searchlight } from '../sim/act3Moves';
import type { CollisionCircle, Vec2 } from '../sim/types';

const RAYS = 9;

/** The beam, cut off where a pillar stands in its way. Thin while it warms up, with an arrow for the way it will turn. */
export function drawSearchlight(g: Graphics, light: Searchlight, pillars: readonly CollisionCircle[]): void {
  const warming = light.warnSec > 0;
  for (const mid of getBeamAngles(light)) {
    const edge: number[] = [light.at.x, light.at.y];
    for (let i = 0; i <= RAYS; i++) {
      const a = mid + (i / RAYS - 0.5) * 2 * SEARCHLIGHT_HALF_ANGLE;
      const far = getBeamReach(light.at, a, pillars);
      edge.push(light.at.x + Math.cos(a) * far, light.at.y + Math.sin(a) * far);
    }
    g.poly(edge).fill({ color: 0xffe27a, alpha: warming ? 0.14 : 0.42 }).stroke({ color: 0xffb347, width: warming ? 2 : 4, alpha: 0.9 });
    if (!warming) continue;
    for (const far of [170, 290]) {
      const a = mid + light.dir * 0.3;
      const x = light.at.x + Math.cos(a) * far;
      const y = light.at.y + Math.sin(a) * far;
      const t = mid + light.dir * (Math.PI / 2 + 0.3);
      const [ux, uy] = [Math.cos(t), Math.sin(t)];
      g.poly([x + ux * 20, y + uy * 20, x - ux * 10 - uy * 14, y - uy * 10 + ux * 14, x - ux * 10 + uy * 14, y - uy * 10 - ux * 14]).fill({ color: 0xffb347, alpha: 0.95 });
    }
  }
}

/** Marks the dark strips behind the pillars as the place to be. */
export function drawShelter(g: Graphics, from: Vec2, pillars: readonly CollisionCircle[], pulse: number): void {
  for (const p of pillars) {
    // Only those close enough to be worth running to
    if (Math.hypot(p.x - from.x, p.y - from.y) > 560) continue;
    const corners = getShadow(from, p);
    g.poly(corners.flatMap((c) => [c.x, c.y])).fill({ color: 0x59e0a0, alpha: 0.2 + pulse * 0.14 }).stroke({ color: 0x9dffcb, width: 4, alpha: 0.9 });
  }
}

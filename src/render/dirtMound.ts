import { Graphics } from 'pixi.js';

/** Travelling heap of earth shown while something is digging beneath it. */
export function createDirtMound(size: number): Graphics {
  const g = new Graphics();
  const s = size;
  g.ellipse(0, 4, 46 * s, 15 * s).fill({ color: 0x120c08, alpha: 0.45 });
  g.moveTo(-42 * s, 4 * s)
    .bezierCurveTo(-34 * s, -18 * s, -14 * s, -32 * s, 4 * s, -28 * s)
    .bezierCurveTo(24 * s, -25 * s, 36 * s, -10 * s, 42 * s, 4 * s)
    .bezierCurveTo(20 * s, 13 * s, -20 * s, 13 * s, -42 * s, 4 * s)
    .fill({ color: 0x6b4a30 })
    .stroke({ color: 0x24150d, width: 3.5, join: 'round' });
  g.moveTo(-20 * s, -12 * s).quadraticCurveTo(-4 * s, -23 * s, 12 * s, -19 * s).stroke({ color: 0x9a7048, width: 3, cap: 'round' });
  for (const [x, y, r] of [
    [-26, 1, 6],
    [-4, -8, 5],
    [18, -4, 7],
    [30, 4, 5],
    [-38, 8, 4],
  ]) {
    g.circle(x * s, y * s, r * s).fill({ color: 0x835c3a }).stroke({ color: 0x24150d, width: 2 });
  }
  return g;
}

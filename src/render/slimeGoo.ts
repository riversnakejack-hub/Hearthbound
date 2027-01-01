import type { Graphics } from 'pixi.js';
import { GOO_SQUASH, type GooPuddle } from '../sim/slime';

/** Sticky puddle that spreads on landing and dries up at the end. */
export function drawPuddle(g: Graphics, p: GooPuddle): void {
  const spread = Math.min(1, p.ageSec / 0.22);
  const fade = Math.min(1, (p.lifeSec - p.ageSec) / 0.9);
  const r = p.radius * (0.55 + 0.45 * spread);
  const ry = r * GOO_SQUASH;
  g.ellipse(p.x, p.y, r, ry).fill({ color: 0x2f9c7c, alpha: 0.5 * fade }).stroke({ color: 0x12382d, width: 4, alpha: 0.85 * fade });
  g.ellipse(p.x - r * 0.12, p.y - ry * 0.14, r * 0.72, ry * 0.66).fill({ color: 0x6fe0b0, alpha: 0.42 * fade });
  for (const [dx, dy, size] of [
    [-0.42, 0.18, 7],
    [0.3, -0.3, 5],
    [0.48, 0.26, 6],
    [-0.1, 0.42, 4],
  ]) {
    const pulse = 1 + Math.sin(p.ageSec * 3.2 + dx * 9) * 0.22;
    g.circle(p.x + dx * r, p.y + dy * ry, size * pulse)
      .fill({ color: 0xc9ffe6, alpha: 0.55 * fade })
      .stroke({ color: 0x12382d, width: 1.6, alpha: 0.6 * fade });
  }
}

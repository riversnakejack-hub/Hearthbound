import type { Container } from 'pixi.js';

/** Room for what reaches past its first outline: nameplates, glows, a boss rearing up. */
const SPARE = 170;
const STEP_FRAMES = 6;

export interface ViewRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function isOutOfView(at: { x: number; y: number }, reach: number, view: ViewRect): boolean {
  return at.x < view.x - reach || at.x > view.x + view.width + reach || at.y < view.y - reach || at.y > view.y + view.height + reach;
}

/**
 * Leaves out of the drawing whatever stands far off screen. Only for layers whose children sit at their own position:
 * a child at 0,0 is drawn in world coordinates, so there is no telling where it is, and it stays.
 */
export class OffscreenCuller {
  private readonly reach = new WeakMap<Container, number>();
  private frame = 0;
  /** Where the view was on the last look. A jump calls for a new one at once. */
  private last = { x: 0, y: 0 };

  constructor(private readonly layers: readonly Container[]) {}

  step(view: ViewRect): void {
    const jumped = Math.abs(view.x - this.last.x) + Math.abs(view.y - this.last.y) > SPARE / 2;
    if (this.frame++ % STEP_FRAMES !== 0 && !jumped) return;
    this.last = { x: view.x, y: view.y };
    for (const layer of this.layers) {
      for (const child of layer.children) {
        if (child.x === 0 && child.y === 0) continue;
        const culled = isOutOfView(child, this.getReach(child), view);
        if (culled !== child.culled) child.culled = culled;
      }
    }
  }

  private getReach(child: Container): number {
    let reach = this.reach.get(child);
    if (reach === undefined) {
      const b = child.getLocalBounds();
      const scale = Math.max(Math.abs(child.scale.x), Math.abs(child.scale.y));
      reach = Math.max(Math.abs(b.minX), Math.abs(b.maxX), Math.abs(b.minY), Math.abs(b.maxY)) * scale + SPARE;
      // Nothing drawn yet, so its size is still to come
      if (!Number.isFinite(reach)) return Infinity;
      this.reach.set(child, reach);
    }
    return reach;
  }
}

import { describe, expect, it } from 'vitest';
import type { Container } from 'pixi.js';
import { OffscreenCuller } from './offscreen';

const thing = (x: number, y: number, size = 30) =>
  ({ x, y, scale: { x: 1, y: 1 }, culled: false, getLocalBounds: () => ({ minX: -size, maxX: size, minY: -size, maxY: size }) }) as unknown as Container;
const layer = (...children: Container[]) => ({ children }) as unknown as Container;
const view = { x: 1000, y: 1000, width: 800, height: 600 };

describe('leaving out what is off screen', () => {
  it('drops far things, keeps near ones and ones about to walk in', () => {
    const [far, near, edge, large] = [thing(100, 100), thing(1400, 1300), thing(900, 1300), thing(400, 1300, 500)];
    new OffscreenCuller([layer(far, near, edge, large)]).step(view);
    expect([far, near, edge, large].map((t) => t.culled)).toEqual([true, false, false, false]);
  });

  it('brings things back the moment the view jumps to them', () => {
    const far = thing(100, 100);
    const culler = new OffscreenCuller([layer(far)]);
    culler.step(view);
    expect(far.culled).toBe(true);
    culler.step({ ...view, x: 0, y: 0 });
    expect(far.culled).toBe(false);
  });

  it('never drops a drawing made in world coordinates', () => {
    const g = thing(0, 0);
    new OffscreenCuller([layer(g)]).step(view);
    expect(g.culled).toBe(false);
  });
});

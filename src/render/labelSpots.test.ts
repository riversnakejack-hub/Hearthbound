import { describe, expect, it } from 'vitest';
import { findFreeRow, getReadSec, stackAbove, type LabelBox } from './labelSpots';

const HEIGHT = 20;
const overlaps = (a: LabelBox, b: LabelBox) => Math.abs(a.x - b.x) < (a.width + b.width) / 2 && Math.abs(a.y - b.y) < HEIGHT;

describe('labels keep out of each other’s way', () => {
  it('stacks texts that start at the same spot', () => {
    const placed: LabelBox[] = [];
    for (let i = 0; i < 5; i++) {
      const box = { x: 100, y: 300, width: 80 };
      placed.push({ ...box, y: stackAbove(box, placed, HEIGHT) });
    }
    for (const a of placed) for (const b of placed) if (a !== b) expect(overlaps(a, b)).toBe(false);
  });

  it('leaves a text alone when nothing is near, and never lifts one without end', () => {
    expect(stackAbove({ x: 0, y: 50, width: 40 }, [{ x: 200, y: 50, width: 40 }], HEIGHT)).toBe(50);
    const tower = Array.from({ length: 40 }, (_, i) => ({ x: 0, y: -i * HEIGHT, width: 40 }));
    expect(stackAbove({ x: 0, y: 0, width: 40 }, tower, HEIGHT)).toBeGreaterThanOrEqual(-5 * HEIGHT);
  });

  it('gives loot dropped in one heap rows of its own, close to where it fell', () => {
    const placed: LabelBox[] = [];
    for (let i = 0; i < 5; i++) {
      const box = { x: 100 + i * 6, y: 300, width: 120 };
      placed.push({ ...box, y: findFreeRow(box, placed, HEIGHT) });
    }
    for (const a of placed) for (const b of placed) if (a !== b) expect(overlaps(a, b)).toBe(false);
    for (const a of placed) expect(Math.abs(a.y - 300)).toBeLessThanOrEqual(3 * HEIGHT);
  });

  it('keeps long messages up longer than short ones, within limits', () => {
    expect(getReadSec('Locked', 2.6, 7)).toBe(2.6);
    expect(getReadSec('x'.repeat(70), 2.6, 7)).toBeGreaterThan(4.5);
    expect(getReadSec('x'.repeat(400), 2.6, 7)).toBe(7);
  });
});

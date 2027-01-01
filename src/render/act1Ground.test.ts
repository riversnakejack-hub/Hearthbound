import { describe, expect, it } from 'vitest';
import { createRng } from '../sim/rng';
import { createSouthlandChests, createSouthlandHerbs } from '../sim/southlands';
import { CREEK_CENTER_X, CREEK_HALF_WIDTH, createAct1Chests, createAct1Herbs } from '../sim/world';
import { planForestClutter } from './act1Ground';
import { walkRoad, type RoadCurve } from './scenery';

describe('the forest floor', () => {
  it('keeps trails, water, chests and herbs clear', () => {
    const road: RoadCurve = { from: { x: 560, y: 1000 }, bend: { x: 760, y: 820 }, to: { x: 1140, y: 620 }, width: 62 };
    const spots = planForestClutter([road], 190, createRng(5));
    expect(spots.length).toBeGreaterThan(120);
    const trail = walkRoad(road, 10);
    const wanted = [...createAct1Chests(), ...createAct1Herbs(), ...createSouthlandChests(), ...createSouthlandHerbs()];
    for (const at of spots) {
      expect(Math.abs(at.x - CREEK_CENTER_X)).toBeGreaterThan(CREEK_HALF_WIDTH);
      for (const p of wanted) expect(Math.hypot(p.x - at.x, p.y - at.y)).toBeGreaterThan(80);
      for (const p of trail) expect(Math.hypot(p.x - at.x, p.y - at.y)).toBeGreaterThan(road.width / 2);
    }
  });
});

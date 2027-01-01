import { describe, expect, it } from 'vitest';
import { ACT2_PORTALS, createAct2Chests, createAct2Herbs } from '../sim/act2World';
import { createRng } from '../sim/rng';
import { createNorthRuin, planNorthClutter } from './act2Ground';
import { walkRoad, type RoadCurve } from './scenery';

const road: RoadCurve = { from: { x: 400, y: 1500 }, bend: { x: 1400, y: 700 }, to: { x: 2400, y: 1500 }, width: 70 };

describe('the ground between Act 2’s zones', () => {
  it('walks a road from end to end in even steps', () => {
    const points = walkRoad(road, 40);
    expect(Math.hypot(points[0].x - 400, points[0].y - 1500)).toBeLessThan(20);
    for (let i = 1; i < points.length; i++) {
      const step = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
      expect(step).toBeGreaterThan(38);
      expect(step).toBeLessThan(50);
    }
  });

  it('never covers the road, a chest, an herb or a door', () => {
    const spots = planNorthClutter([road], 3000, createRng(3));
    expect(spots.length).toBeGreaterThan(120);
    const onRoad = walkRoad(road, 10);
    for (const at of spots) {
      for (const p of [...ACT2_PORTALS, ...createAct2Chests(), ...createAct2Herbs()]) expect(Math.hypot(p.x - at.x, p.y - at.y)).toBeGreaterThan(80);
      for (const p of onRoad) expect(Math.hypot(p.x - at.x, p.y - at.y)).toBeGreaterThan(road.width / 2);
    }
  });

  it('puts no ruin on the road or in front of a chest', () => {
    expect(createNorthRuin(walkRoad(road, 40)[12], 1, 0.9, [road])).toBeNull();
    expect(createNorthRuin(createAct2Chests()[0], 1, 0.9, [road])).toBeNull();
  });
});

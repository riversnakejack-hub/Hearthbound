import { describe, expect, it } from 'vitest';
import { ALL_INTERIOR_SPECS, createActRun, getActRunMobs, type AreasMap } from '../render/areaRuntime';
import { resolveInteriorPosition } from './dungeons';
import { findNextStep, getBlockers, hasClearLine, pushOutOfWalls, type WallRect } from './rooms';
import { applyRunSnapshot, captureRunSnapshot, sanitizeRunSnapshot } from './runSnapshot';
import { createDeepElite, getDeepEliteId, SECOND_FLOORS, type SecondFloorSpec } from './secondFloors';
import type { Vec2, WorldTier } from './types';

const FLOORS = Object.values(SECOND_FLOORS);
const TIERS: readonly WorldTier[] = ['cozy', 'adventurer', 'heroic'];
const STEP = 20;

/** Everywhere a hero can walk to from the entrance, on a fine grid, with the game's own collision. */
function explore(floor: SecondFloorSpec, openDoors: readonly string[]): (spot: Vec2) => boolean {
  const walls = getBlockers(floor.rooms!, openDoors.map((id) => ({ id, open: true })));
  const key = (p: Vec2) => `${Math.round(p.x / STEP)},${Math.round(p.y / STEP)}`;
  const start = { x: Math.round(floor.spawnPos.x / STEP) * STEP, y: Math.round(floor.spawnPos.y / STEP) * STEP };
  const seen = new Set([key(start)]);
  const open = [start];
  while (open.length > 0) {
    const at = open.pop()!;
    for (const [dx, dy] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) {
      const to = { x: at.x + dx, y: at.y + dy };
      if (seen.has(key(to))) continue;
      const got = resolveInteriorPosition(to, floor, undefined, walls);
      if (Math.hypot(got.x - to.x, got.y - to.y) > 1) continue;
      seen.add(key(to));
      open.push(to);
    }
  }
  return (spot) => [-2, -1, 0, 1, 2].some((i) => [-2, -1, 0, 1, 2].some((j) => seen.has(key({ x: spot.x + i * STEP, y: spot.y + j * STEP }))));
}

describe('walls', () => {
  const wall: WallRect = { x: 100, y: 100, w: 40, h: 200 };

  it('keep bodies out, even ones dropped right inside', () => {
    for (let x = 60; x <= 180; x += 7) {
      for (let y = 60; y <= 340; y += 9) {
        const at = pushOutOfWalls({ x, y }, 18, [wall]);
        const gap = Math.hypot(at.x - Math.max(100, Math.min(140, at.x)), at.y - Math.max(100, Math.min(300, at.y)));
        expect(gap).toBeGreaterThanOrEqual(17.99);
      }
    }
  });

  it('block sight, and point the way round', () => {
    expect(hasClearLine({ x: 50, y: 200 }, { x: 200, y: 200 }, [wall])).toBe(false);
    expect(hasClearLine({ x: 50, y: 50 }, { x: 200, y: 50 }, [wall])).toBe(true);
    const corners = [{ x: 60, y: 60 }, { x: 180, y: 60 }];
    expect(findNextStep({ x: 50, y: 200 }, { x: 200, y: 200 }, [wall], corners)).toEqual(corners[0]);
    expect(findNextStep(corners[0], { x: 200, y: 200 }, [wall], corners)).toEqual(corners[1]);
    expect(findNextStep({ x: 50, y: 60 }, { x: 200, y: 60 }, [wall], corners)).toEqual({ x: 200, y: 60 });
  });
});

describe.each(FLOORS)('$name', (floor) => {
  const keyDoor = floor.rooms!.doors.find((d) => d.lock === 'key')!;
  const puzzleDoor = floor.rooms!.doors.find((d) => d.lock === 'puzzle')!;
  const shortcut = floor.portals.find((p) => p.requiresSlain)!;
  const mobs = floor.createMobs();
  const chests = floor.createChests();

  it('shows the key, the puzzle and its sign before any door opens, but not what the doors guard', () => {
    const canReach = explore(floor, []);
    for (const spot of [...mobs, ...floor.puzzle!.plates, floor.portals[0]]) expect(canReach(spot)).toBe(true);
    for (const spot of [...chests, floor.elite.at, shortcut]) expect(canReach(spot)).toBe(false);
  });

  it('needs the key for the boss and the puzzle for the treasure, in either order', () => {
    const withKey = explore(floor, [keyDoor.id]);
    expect(withKey(floor.elite.at) && withKey(shortcut)).toBe(true);
    expect(chests.some(withKey)).toBe(false);
    const withPuzzle = explore(floor, [puzzleDoor.id]);
    expect(chests.every(withPuzzle)).toBe(true);
    expect(withPuzzle(floor.elite.at)).toBe(false);
  });

  it('has room to stand everywhere something is', () => {
    const walls = getBlockers(floor.rooms!, []);
    const things = [...mobs, ...chests, ...floor.createHerbs(), ...floor.portals, ...floor.puzzle!.plates, ...floor.rooms!.waypoints, floor.spawnPos, floor.elite.at];
    for (const tier of TIERS) things.push(...createDeepElite(floor.id, 10, tier, 4));
    for (const p of things) {
      const at = resolveInteriorPosition(p, floor, undefined, walls);
      expect(Math.hypot(at.x - p.x, at.y - p.y), `${floor.id} ${p.x},${p.y}`).toBeLessThan(1);
    }
    expect(mobs.filter((m) => m.id === floor.carrierId && m.tier === 'normal')).toHaveLength(1);
    expect(floor.puzzle!.doorId).toBe(puzzleDoor.id);
  });

  it('lets a foe find its way to any corner of the floor', () => {
    const walls = getBlockers(floor.rooms!, floor.rooms!.doors.map((d) => ({ id: d.id, open: true })));
    for (const from of [...mobs, floor.elite.at]) {
      for (const goal of [floor.spawnPos, floor.elite.at, chests[0], mobs[0]]) {
        let at: Vec2 = { x: from.x, y: from.y };
        let previous = at;
        let walked = 0;
        while (Math.hypot(goal.x - at.x, goal.y - at.y) > 30 && walked < 6000) {
          const to = findNextStep(at, goal, walls, floor.rooms!.waypoints);
          const d = Math.hypot(to.x - at.x, to.y - at.y) || 1;
          previous = at;
          at = resolveInteriorPosition({ x: at.x + ((to.x - at.x) / d) * 6, y: at.y + ((to.y - at.y) / d) * 6 }, floor, undefined, walls);
          // Rounding a pillar: slip sideways, as a jostling pack does
          if (Math.hypot(at.x - previous.x, at.y - previous.y) < 1) at = resolveInteriorPosition({ x: at.x + 4, y: at.y + 5 }, floor, undefined, walls);
          walked += 6;
        }
        expect(walked, `${floor.id} ${from.x},${from.y} to ${goal.x},${goal.y}`).toBeLessThan(6000);
      }
    }
  });

  it('is reached by a stair behind the boss upstairs, and comes back up beside it', () => {
    const up = floor.portals.find((p) => !p.requiresSlain)!;
    const upstairs = ALL_INTERIOR_SPECS[up.targetArea as 'mossy_burrow'];
    const down = upstairs.portals.find((p) => p.targetArea === floor.id)!;
    expect(down.requiresSlain).toBe(upstairs.seal!.bossId);
    expect(down.x).toBeGreaterThan(upstairs.seal!.x);
    expect(Math.hypot(up.targetX - down.x, up.targetY - down.y)).toBeLessThan(90);
  });
});

describe('second floors in a run', () => {
  const build = (act: 1 | 2, seed: number) => createActRun(act, 9, 'adventurer', seed).areas as AreasMap;
  const whole = (seed: number): AreasMap => ({ ...build(1, seed), ...build(2, seed), ...createActRun(3, 21, 'cozy', seed).areas });

  it('add one boss each with fresh traits, count toward the act, and leave older foes alone', () => {
    const areas = whole(11);
    for (const floor of FLOORS) {
      const elite = areas[floor.id].mobs.find((m) => m.id === getDeepEliteId(floor.id))!;
      expect(elite).toMatchObject({ isElite: true, wildRank: 'named', alive: true });
      expect(elite.traits).toHaveLength(2);
      expect(getActRunMobs(areas, floor.act)).toContain(elite);
    }
    const rolled = new Set(Array.from({ length: 12 }, (_, i) => createDeepElite('engine_deeps', 15, 'heroic', i * 977)[0].traits!.join()));
    expect(rolled.size).toBeGreaterThan(3);
  });

  it('remember opened doors, and read runs saved before they existed', () => {
    const areas = whole(11);
    areas.rootway_deep.doors![0].open = true;
    const flags = { seed: 11, heroLevel: 9, worldTier: 'adventurer' as const, waystoneLit: true, shrineCleared: false, clearRewarded: false };
    const saved = JSON.parse(JSON.stringify(captureRunSnapshot(areas, [], flags)));
    const back = whole(11);
    applyRunSnapshot(back, [], sanitizeRunSnapshot(saved, 'adventurer')!);
    expect(back.rootway_deep.doors!.map((d) => d.open)).toEqual([true, false]);
    delete saved.openedDoorIds;
    const old = whole(11);
    applyRunSnapshot(old, [], sanitizeRunSnapshot(saved, 'adventurer')!);
    expect(old.rootway_deep.doors!.some((d) => d.open)).toBe(false);
  });
});

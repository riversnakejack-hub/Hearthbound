import { describe, expect, it } from 'vitest';
import { COTTAGE_EXIT_POS, FURNITURE_CATALOG, GARDEN_PLOT_SPOTS, HOME_ROOMS, MAX_PLACED_FLOOR, MAX_PLACED_WALL } from '../data/housing';
import { countPlaced, findWallSpot, fitInRoom, canTurn, getNextTurn, getCottageStep, walkInCottage } from './cottageRoom';
import { buildLoft, clearAllPlacedFurniture, createDefaultHousingState, deleteFurniture, getDeleteLoss, flipFurniture, placeFurniture, sanitizeHousingState, turnFurniture } from './housing';
import type { HousingState, Vec2 } from './types';

const rich = (): HousingState => ({ ...createDefaultHousingState(), ownedFurniture: FURNITURE_CATALOG.map((f) => f.id), placed: [] });

describe('Rooms and walls', () => {
  it('keeps every piece inside its room, on the wall or on the floor', () => {
    for (const room of ['main', 'loft'] as const) {
      const b = HOME_ROOMS[room];
      for (const f of FURNITURE_CATALOG) {
        for (const pos of [{ x: -999, y: -999 }, { x: 9999, y: 9999 }, { x: 500, y: 400 }]) {
          const at = fitInRoom(pos, f.id, room);
          if (f.wall) {
            expect(at.x - f.wall.w, f.id).toBeGreaterThanOrEqual(b.wall.xMin);
            expect(at.x + f.wall.w, f.id).toBeLessThanOrEqual(b.wall.xMax);
            expect(at.y - f.wall.h, f.id).toBeGreaterThanOrEqual(b.wall.yMin - 1);
            expect(at.y + f.wall.h, f.id).toBeLessThanOrEqual(b.wall.yMax + 1);
          } else {
            expect(at.y, f.id).toBeGreaterThan(b.yMin);
            expect(at.y, f.id).toBeLessThan(b.yMax);
          }
        }
      }
    }
  });

  it('leaves furniture from before the house grew exactly where it was', () => {
    const old = [{ uid: 'a', furnitureId: 'armchair', x: 242, y: 238 }, { uid: 'b', furnitureId: 'hearth_rug', x: 658, y: 608 }, { uid: 'c', furnitureId: 'mossy_clock', x: 455, y: 300 }];
    const { placed } = sanitizeHousingState({ ownedFurniture: old.map((p) => p.furnitureId), placed: old });
    expect(placed).toEqual(old);
  });

  it('fills walls and floors apart, and each floor of the house apart', () => {
    let h: HousingState = { ...rich(), loft: true };
    for (let i = 0; i < 60; i++) {
      h = placeFurniture(h, 'armchair', { x: 400, y: 400 }, { uid: `m${i}` }).housing;
      h = placeFurniture(h, 'wall_lantern', null, { uid: `w${i}` }).housing;
      h = placeFurniture(h, 'armchair', { x: 400, y: 400 }, { uid: `l${i}`, room: 'loft' }).housing;
    }
    expect(countPlaced(h.placed, 'main')).toEqual({ floor: MAX_PLACED_FLOOR, wall: MAX_PLACED_WALL });
    expect(countPlaced(h.placed, 'loft')).toEqual({ floor: MAX_PLACED_FLOOR, wall: 0 });
    expect(sanitizeHousingState(JSON.parse(JSON.stringify(h))).placed).toEqual(h.placed);
    expect(countPlaced(clearAllPlacedFurniture(h, 'loft').placed, 'main').floor).toBe(MAX_PLACED_FLOOR);
  });

  it('finds free wall for the next piece', () => {
    let h = rich();
    for (const id of ['xmas_lights', 'wall_painting', 'xmas_wreath', 'wall_clock', 'wall_shelf'] as const) h = placeFurniture(h, id, null, { uid: id }).housing;
    const spots = h.placed.map((p) => ({ x: p.x, w: FURNITURE_CATALOG.find((f) => f.id === p.furnitureId)!.wall!.w }));
    spots.forEach((a, i) => spots.slice(i + 1).forEach((b) => expect(Math.abs(a.x - b.x)).toBeGreaterThanOrEqual(a.w + b.w)));
    expect(findWallSpot([], 'wall_painting', 'loft').x).toBeGreaterThan(HOME_ROOMS.loft.wall.xMin);
  });

  it('turns a piece round and back, and remembers it', () => {
    const h = placeFurniture(rich(), 'armchair', { x: 400, y: 400 }, { uid: 'a', flip: true, dye: 'pine_moss' }).housing;
    expect(h.placed[0]).toMatchObject({ flip: true, dye: 'pine_moss' });
    expect(sanitizeHousingState(JSON.parse(JSON.stringify(h))).placed[0].flip).toBe(true);
    expect(flipFurniture(h, 'a').placed[0]).not.toHaveProperty('flip');
  });

  it('turns rugs and wall pieces all the way round, and never through a wall', () => {
    const corners = [{ x: -999, y: -999 }, { x: 9999, y: 9999 }, { x: 600, y: 400 }];
    for (const f of FURNITURE_CATALOG.filter((x) => canTurn(x.id))) {
      const b = f.wall ? HOME_ROOMS.loft.wall : HOME_ROOMS.loft;
      const base = f.wall ?? { w: f.radius * 1.4, h: f.radius * 0.95 };
      for (const way of [1, -1] as const) {
        const seen: number[] = [];
        for (let turn = getNextTurn(f.id, 0, way); turn !== 0; turn = getNextTurn(f.id, turn, way)) {
          seen.push(turn);
          const a = (turn * Math.PI) / 6;
          for (const corner of corners) {
            const at = fitInRoom(corner, f.id, 'loft', turn);
            for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
              const x = at.x + sx * base.w * Math.cos(a) - sy * base.h * Math.sin(a);
              const y = at.y + sx * base.w * Math.sin(a) + sy * base.h * Math.cos(a);
              expect(x >= b.xMin - 1 && x <= b.xMax + 1 && y >= b.yMin - 1 && y <= (f.wall ? HOME_ROOMS.loft.yMin : b.yMax) + 1, `${f.id} ${turn}`).toBe(true);
            }
          }
        }
        // Something to choose from for everybody, and the same round both ways
        expect(seen.length, f.id).toBeGreaterThanOrEqual(5);
        expect(new Set(seen).size).toBe(seen.length);
      }
    }
    expect(getNextTurn('hearth_rug', 11, 1)).toBe(0);
    expect(getNextTurn('xmas_lights', 1, 1)).toBe(5);
  });

  it('keeps its turn through a save, and throws out turns that make no sense', () => {
    let h = placeFurniture(rich(), 'hearth_rug', { x: 500, y: 400 }, { uid: 'r', turn: 2, flip: true, dye: 'pine_moss' }).housing;
    h = turnFurniture(h, 'r');
    expect(h.placed[0]).toMatchObject({ turn: 3, flip: true, dye: 'pine_moss', x: 500, y: 400 });
    expect(sanitizeHousingState(JSON.parse(JSON.stringify(h))).placed).toEqual(h.placed);
    for (let i = 0; i < 9; i++) h = turnFurniture(h, 'r');
    expect(h.placed[0]).not.toHaveProperty('turn');
    // A chair stands on its feet
    const chair = placeFurniture(rich(), 'armchair', { x: 400, y: 400 }, { uid: 'a', turn: 2 }).housing;
    expect(chair.placed[0]).not.toHaveProperty('turn');
    expect(turnFurniture(chair, 'a')).toBe(chair);
    for (const turn of [0, 12, -1, 1.5, '2', null, NaN]) {
      expect(sanitizeHousingState({ placed: [{ uid: 'r', furnitureId: 'hearth_rug', x: 500, y: 400, turn }] }).placed[0]).not.toHaveProperty('turn');
    }
    expect(sanitizeHousingState({ ownedFurniture: ['xmas_lights'], placed: [{ uid: 'l', furnitureId: 'xmas_lights', x: 500, y: 150, turn: 3 }] }).placed[0]).not.toHaveProperty('turn');
  });

  it('deletes one copy, and the piece itself only with the last copy', () => {
    const one = placeFurniture(rich(), 'armchair', { x: 400, y: 400 }, { uid: 'a' }).housing;
    const two = placeFurniture(one, 'armchair', { x: 500, y: 400 }, { uid: 'b' }).housing;
    expect(getDeleteLoss(two, 'armchair', 'a')).toBe('copy');
    const left = deleteFurniture(two, 'armchair', 'a');
    expect(left.placed.map((p) => p.uid)).toEqual(['b']);
    expect(left.ownedFurniture).toContain('armchair');
    expect(getDeleteLoss(left, 'armchair', 'b')).toBe('gone');
    const none = sanitizeHousingState(JSON.parse(JSON.stringify(deleteFurniture(left, 'armchair', 'b'))));
    expect(none.placed).toEqual([]);
    expect(none.ownedFurniture).not.toContain('armchair');
    // What the game hands out for free cannot be lost
    const rug = placeFurniture(rich(), 'hearth_rug', { x: 400, y: 400 }, { uid: 'r' }).housing;
    expect(getDeleteLoss(rug, 'hearth_rug', 'r')).toBe('free');
    expect(deleteFurniture(rug, 'hearth_rug', 'r')).toMatchObject({ placed: [], ownedFurniture: rug.ownedFurniture });
  });

  it('builds the loft once, after Act 1, for dust', () => {
    const h = createDefaultHousingState();
    expect(buildLoft(h, 999, false).ok).toBe(false);
    expect(buildLoft(h, 5, true).ok).toBe(false);
    const built = buildLoft(h, 999, true);
    expect(built.housing.loft).toBe(true);
    expect(buildLoft(built.housing, 999, true).ok).toBe(false);
    // Nobody ends up with furniture on a floor that is not there
    expect(sanitizeHousingState({ placed: [{ uid: 'x', furnitureId: 'hearth_rug', x: 500, y: 400, room: 'loft' }] }).placed[0]).not.toHaveProperty('room');
  });
});

describe('Walking through the cottage', () => {
  const walk = (from: Vec2, to: Vec2) => {
    let at = from;
    for (let i = 0; i < 2000 && Math.hypot(at.x - to.x, at.y - to.y) > 8; i++) {
      const step = getCottageStep(at, to, 'main');
      const d = Math.hypot(step.x - at.x, step.y - at.y) || 1;
      at = walkInCottage(at, { x: at.x + ((step.x - at.x) / d) * 4, y: at.y + ((step.y - at.y) / d) * 4 }, 'main');
    }
    return at;
  };
  it('reaches every garden bed and the way out from every corner of the room, and back', () => {
    const corners = [{ x: 220, y: 240 }, { x: 1020, y: 240 }, { x: 220, y: 690 }, { x: 1020, y: 690 }];
    for (const corner of corners) {
      for (const goal of [...GARDEN_PLOT_SPOTS.map(({ x, y }) => ({ x, y })), COTTAGE_EXIT_POS]) {
        for (const [a, b] of [[corner, goal], [goal, corner]]) {
          const end = walk(a, b);
          expect(Math.hypot(end.x - b.x, end.y - b.y), JSON.stringify([a, b, end])).toBeLessThan(12);
        }
      }
    }
  });
  it('does not let anybody through a wall', () => {
    expect(walkInCottage({ x: 1050, y: 600 }, { x: 1056, y: 600 }, 'main').x).toBeLessThan(1052);
    expect(walkInCottage({ x: 1050, y: 420 }, { x: 1056, y: 420 }, 'main').x).toBe(1056);
    expect(walkInCottage({ x: 600, y: 240 }, { x: 600, y: 100 }, 'main').y).toBeGreaterThan(220);
    expect(walkInCottage({ x: 600, y: 590 }, { x: 600, y: 700 }, 'loft').y).toBeLessThan(600);
  });
});

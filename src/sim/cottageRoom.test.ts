import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COTTAGE_EXIT_POS, FURNITURE_CATALOG, GARDEN_HOUSE, GARDEN_PLOT_SPOTS, GARDEN_STEPS, HOME_ROOMS, MAX_PLACED_FLOOR, MAX_PLACED_WALL, ROOM_CATALOG } from '../data/housing';
import { countPlaced, findFloorSpot, findWallSpot, fitInRoom, getBadSpot, getFacing, getNearestDoor, getTilt, getGardenStep, getNextTurn, isAtGardenDoor, walkInCottage } from './cottageRoom';
import { ORDERS_BOARD_POS } from '../data/garden';
import { PLAYER_COTTAGE_SPEC, buildRoom, hasRoom, clearAllPlacedFurniture, createDefaultHousingState, deleteFurniture, getDeleteLoss, flipFurniture, placeFurniture, sanitizeHousingState, turnFurniture } from './housing';
import type { HousingState, Vec2 } from './types';

const rich = (): HousingState => ({ ...createDefaultHousingState(), ownedFurniture: FURNITURE_CATALOG.map((f) => f.id), placed: [] });

const ROOM_IDS = ['main', ...ROOM_CATALOG.map((r) => r.id)] as const;

describe('Rooms and walls', () => {
  it('keeps every piece inside its room, on the wall or on the floor', () => {
    for (const room of ROOM_IDS) {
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
    let h: HousingState = { ...rich(), rooms: ['loft'] };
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
    for (const f of FURNITURE_CATALOG.filter((x) => x.flat || x.wall)) {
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

  it('shows standing pieces from the front and both sides, never tipped over', () => {
    const sided = FURNITURE_CATALOG.filter((f) => f.side !== undefined);
    expect(sided).toHaveLength(22);
    for (const { id, radius, side } of sided) {
      expect(existsSync(`public/assets/furniture/${id}_side.svg`), id).toBe(true);
      expect([getNextTurn(id, 0, 1), getNextTurn(id, 3, 1), getNextTurn(id, 9, 1)]).toEqual([3, 9, 0]);
      expect([getNextTurn(id, 0, -1), getNextTurn(id, 9, -1), getNextTurn(id, 3, -1)]).toEqual([9, 3, 0]);
      expect([0, 3, 9].map((t) => getFacing(id, t))).toEqual(['front', 'left', 'right']);
      for (const t of [0, 3, 9]) expect(getTilt(id, t)).toBe(0);
      // It gets closer to a side wall than it does from the front
      expect(side).toBeLessThan(Math.min(radius * 1.4, 64));
      expect(fitInRoom({ x: 0, y: 400 }, id, 'main', 3).x).toBe(HOME_ROOMS.main.xMin + (side ?? 0));
    }
    const at = (turn: unknown) => sanitizeHousingState({ ownedFurniture: ['armchair'], placed: [{ uid: 'a', furnitureId: 'armchair', x: 236, y: 400, turn }] }).placed[0];
    expect(at(3)).toMatchObject({ turn: 3, x: 236 });
    for (const turn of [1, 2, 4, 6, 11]) expect(at(turn)).not.toHaveProperty('turn');
    expect(getFacing('hearth_rug', 3)).toBe('front');
  });

  it('says no to the wrong surface and to a copy on the same spot, but lets a lamp stand on a table', () => {
    const placed = [{ uid: 't', furnitureId: 'oak_table', x: 500, y: 450 }] as const;
    const bad = (id: Parameters<typeof getBadSpot>[1], x: number, y: number, room: Parameters<typeof getBadSpot>[3] = 'main') => getBadSpot(placed, id, { x, y }, room);
    expect(bad('hearth_rug', 500, 130)).toBe('needs_floor');
    expect(bad('wall_lantern', 500, 450)).toBe('needs_wall');
    // Just over the line is close enough
    expect(bad('hearth_rug', 500, 200)).toBeNull();
    expect(bad('wall_lantern', 500, 240)).toBeNull();
    expect(bad('oak_table', 505, 455)).toBe('same_spot');
    expect(bad('oak_table', 532, 450)).toBeNull();
    expect(bad('oak_table', 505, 455, 'loft')).toBeNull();
    expect(bad('lantern_stand', 500, 450)).toBeNull();
  });

  it('finds a free place on the floor for every new piece', () => {
    const hero = { x: 420, y: 420 };
    let h = rich();
    for (let i = 0; i < 12; i++) {
      const spot = findFloorSpot(h.placed, 'armchair', 'main', hero);
      expect(Math.hypot(spot.x - hero.x, spot.y - hero.y)).toBeGreaterThan(20);
      for (const p of h.placed) expect(Math.abs(p.x - spot.x) > 60 || Math.abs(p.y - spot.y) > 30, `chair ${i}`).toBe(true);
      const res = placeFurniture(h, 'armchair', spot, { uid: `c${i}` });
      expect(res.placed).toMatchObject(spot);
      h = res.housing;
    }
    // A rug may lie under the hero and the chairs, but not on another rug
    expect(findFloorSpot(h.placed, 'hearth_rug', 'main', hero)).toEqual(hero);
    // No room left at all: it still lands somewhere inside
    const full = Array.from({ length: 400 }, (_, i) => ({ uid: `f${i}`, furnitureId: 'armchair' as const, x: 200 + (i % 25) * 35, y: 220 + Math.floor(i / 25) * 32 }));
    expect(findFloorSpot(full, 'armchair', 'main', hero)).toEqual(hero);
  });

  it('keeps its turn through a save, and throws out turns that make no sense', () => {
    let h = placeFurniture(rich(), 'hearth_rug', { x: 500, y: 400 }, { uid: 'r', turn: 2, flip: true, dye: 'pine_moss' }).housing;
    h = turnFurniture(h, 'r');
    expect(h.placed[0]).toMatchObject({ turn: 3, flip: true, dye: 'pine_moss', x: 500, y: 400 });
    expect(sanitizeHousingState(JSON.parse(JSON.stringify(h))).placed).toEqual(h.placed);
    for (let i = 0; i < 9; i++) h = turnFurniture(h, 'r');
    expect(h.placed[0]).not.toHaveProperty('turn');
    // A round table looks the same from everywhere
    const table = placeFurniture(rich(), 'oak_table', { x: 400, y: 400 }, { uid: 'a', turn: 3 }).housing;
    expect(table.placed[0]).not.toHaveProperty('turn');
    expect(turnFurniture(table, 'a')).toBe(table);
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

  it('builds every room once, for dust, when its act is beaten', () => {
    const won = { act1Completed: true, act2Completed: true, act3Completed: true };
    let h = createDefaultHousingState();
    for (const { id, cost, act } of ROOM_CATALOG) {
      expect(buildRoom(h, id, 9999, { act1Completed: act !== 1, act2Completed: act !== 2, act3Completed: act !== 3 }).ok, id).toBe(false);
      expect(buildRoom(h, id, cost - 1, won).ok).toBe(false);
      const built = buildRoom(h, id, cost, won);
      expect(built).toMatchObject({ ok: true, dustSpent: cost });
      h = built.housing;
      expect(hasRoom(h, id)).toBe(true);
      expect(buildRoom(h, id, 9999, won)).toMatchObject({ ok: false, dustSpent: 0 });
    }
    expect(h.rooms).toHaveLength(ROOM_CATALOG.length);
  });

  it('keeps rooms and what is in them through a save, and brings old lofts along', () => {
    const piece = (room: unknown, uid = 'x') => ({ uid, furnitureId: 'hearth_rug', x: 500, y: 400, room });
    const all = sanitizeHousingState({ rooms: ['hall', 'loft', 'balcony', 'cellar', 'sunroom'], placed: ROOM_CATALOG.map((r) => piece(r.id, r.id)) });
    expect(all.placed.map((p) => p.room)).toEqual(ROOM_CATALOG.map((r) => r.id));
    expect(sanitizeHousingState(JSON.parse(JSON.stringify(all)))).toEqual(all);
    const old = sanitizeHousingState({ loft: true, placed: [piece('loft')] });
    expect(old).toMatchObject({ rooms: ['loft'], placed: [{ room: 'loft' }] });
    // Nobody ends up with furniture in a room that is not there
    for (const room of ['loft', 'hall', 'attic', 7]) expect(sanitizeHousingState({ rooms: ['cellar', 'attic', 7], placed: [piece(room)] }).placed[0]).not.toHaveProperty('room');
    expect(sanitizeHousingState({ rooms: 'hall' }).rooms).toEqual([]);
  });

  it('has doors that can be reached, one at a time, and lead to solid ground', () => {
    const isStanding = (pos: { x: number; y: number }, room: (typeof ROOM_IDS)[number]) => expect(walkInCottage(pos, room)).toEqual(pos);
    for (const r of ROOM_CATALOG) {
      isStanding(r.returnAt, 'main');
      isStanding(r.enterAt, r.id);
      expect(getNearestDoor(walkInCottage(r.door, 'main'), 'main')?.id).toBe(r.id);
      expect(getNearestDoor(r.returnAt, 'main')?.id).toBe(r.id);
      expect(getNearestDoor(r.enterAt, r.id)?.id).toBe(r.id);
      for (const other of ROOM_CATALOG) if (other !== r) expect(Math.hypot(r.door.x - other.door.x, r.door.y - other.door.y)).toBeGreaterThan(184);
    }
    expect(getNearestDoor({ x: 620, y: 420 }, 'main')).toBeNull();
  });
});

describe('Walking through the cottage', () => {
  /** Straight on, the way a click on the floor walks. */
  const walk = (from: Vec2, to: Vec2, room: (typeof ROOM_IDS)[number] | 'garden') => {
    let at = from;
    for (let i = 0; i < 500 && Math.hypot(at.x - to.x, at.y - to.y) > 4; i++) {
      const d = Math.hypot(to.x - at.x, to.y - at.y);
      at = walkInCottage({ x: at.x + ((to.x - at.x) / d) * 4, y: at.y + ((to.y - at.y) / d) * 4 }, room);
    }
    return at;
  };

  it('leads out of the garden door and back in, without bouncing', () => {
    expect(getGardenStep(walk(GARDEN_STEPS.back, { x: 1100, y: 420 }, 'main'), 'main')).toBe('garden');
    expect(getGardenStep(walk(GARDEN_STEPS.out, { x: GARDEN_HOUSE.doorX, y: 200 }, 'garden'), 'garden')).toBe('main');
    expect(getGardenStep(GARDEN_STEPS.out, 'garden')).toBeNull();
    expect(getGardenStep(GARDEN_STEPS.back, 'main')).toBeNull();
    expect(isAtGardenDoor(GARDEN_STEPS.back, 'main') && isAtGardenDoor(GARDEN_STEPS.out, 'garden')).toBe(true);
    expect(isAtGardenDoor({ x: 1040, y: 420 }, 'hall')).toBe(false);
  });
  it('reaches every garden bed and the orders board, and nothing stands in the door', () => {
    for (const spot of [...GARDEN_PLOT_SPOTS.map(({ x, y }) => ({ x, y })), ORDERS_BOARD_POS]) {
      const end = walk(GARDEN_STEPS.out, spot, 'garden');
      expect(Math.hypot(end.x - spot.x, end.y - spot.y)).toBeLessThan(5);
      expect(Math.hypot(spot.x - GARDEN_STEPS.out.x, spot.y - GARDEN_STEPS.out.y)).toBeGreaterThan(150);
    }
  });
  it('can reach the way out to camp, which is not offered on arrival', () => {
    const end = walk(GARDEN_STEPS.back, COTTAGE_EXIT_POS, 'main');
    expect(Math.hypot(end.x - COTTAGE_EXIT_POS.x, end.y - COTTAGE_EXIT_POS.y)).toBeLessThan(40);
    expect(PLAYER_COTTAGE_SPEC.spawnPos.x - COTTAGE_EXIT_POS.x).toBeGreaterThan(96);
  });
  it('does not let anybody through a wall', () => {
    expect(walkInCottage({ x: 1056, y: 600 }, 'main').x).toBeLessThan(1040);
    expect(getGardenStep(walkInCottage({ x: 1056, y: 600 }, 'main'), 'main')).toBeNull();
    expect(walkInCottage({ x: 600, y: 100 }, 'main').y).toBeGreaterThan(220);
    expect(walkInCottage({ x: 600, y: 700 }, 'loft').y).toBeLessThan(600);
    expect(walkInCottage({ x: 1300, y: 20 }, 'garden')).toEqual({ x: 1022, y: 170 });
    // Along the house and around its corner, never into it
    expect(walkInCottage({ x: 380, y: 300 }, 'garden')).toEqual({ x: 380, y: GARDEN_HOUSE.y });
    expect(walkInCottage({ x: 420, y: 200 }, 'garden')).toEqual({ x: GARDEN_HOUSE.right, y: 200 });
  });
});

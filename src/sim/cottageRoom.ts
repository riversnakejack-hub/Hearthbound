import { FURNITURE_MAP, GARDEN_DOOR, HOME_ROOMS, MAX_PLACED_FLOOR, MAX_PLACED_WALL, ROOM_CATALOG, ROOM_MAP, type RoomDef } from '../data/housing';
import type { FurnitureId, HomeRoomId, PlacedFurniture, Vec2 } from './types';

export const getRoomOf = (piece: Pick<PlacedFurniture, 'room'>): HomeRoomId => piece.room ?? 'main';
export const isOnWall = (id: FurnitureId): boolean => FURNITURE_MAP[id].wall !== undefined;

const clamp = (v: number, lo: number, hi: number) => Math.round(Math.max(lo, Math.min(hi, v)));

// ===== Turning =====

export const TURN_STEPS = 12;
const QUARTER = TURN_STEPS / 4;
/** What lies flat or hangs is turned like a picture. What stands shows its front or one of its sides, and never tips over. */
const isTilting = (id: FurnitureId): boolean => isOnWall(id) || FURNITURE_MAP[id].flat === true;
export const canTurn = (id: FurnitureId): boolean => isTilting(id) || FURNITURE_MAP[id].side !== undefined;

/** How far to rotate the drawing. */
export const getTilt = (id: FurnitureId, turn = 0): number => (isTilting(id) ? (turn * Math.PI * 2) / TURN_STEPS : 0);

/** A quarter turn clockwise from facing the room is facing left. */
export function getFacing(id: FurnitureId, turn = 0): 'front' | 'left' | 'right' {
  if (isTilting(id) || turn === 0) return 'front';
  return turn < TURN_STEPS / 2 ? 'left' : 'right';
}

/** Half the width and height that a piece takes up, turned the way it is. */
function getHalfSize(id: FurnitureId, turn = 0): { w: number; h: number } {
  const { radius, flat, wall, side } = FURNITURE_MAP[id];
  // Tall pieces may lean against the back wall, but a rug has to fit
  const { w, h } = wall ?? { w: Math.min(radius * 1.4, 64), h: radius * (flat ? 0.95 : 0.6) };
  // Narrow from the side, so it can stand right against a side wall
  if (getFacing(id, turn) !== 'front') return { w: side ?? w, h };
  const angle = getTilt(id, turn);
  const [cos, sin] = [Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle))];
  return { w: w * cos + h * sin, h: w * sin + h * cos };
}

/** Every wall in the house is the same height, so this holds for all of them. A string of lights cannot hang upright. */
function isTurnAllowed(id: FurnitureId, turn: number): boolean {
  const { wall, yMin } = HOME_ROOMS.main;
  // Down to where the floor begins, a little below where straight pieces stop
  if (!isTilting(id)) return turn === 0 || turn === QUARTER || turn === QUARTER * 3;
  return !isOnWall(id) || getHalfSize(id, turn).h * 2 <= yMin - wall.yMin;
}

/** One step further round, past the ones that do not fit on a wall. */
export function getNextTurn(id: FurnitureId, turn: number, way: 1 | -1): number {
  if (!canTurn(id)) return 0;
  let next = turn;
  do next = (next + way + TURN_STEPS) % TURN_STEPS;
  while (!isTurnAllowed(id, next));
  return next;
}

/** What a save may hold: nothing at all for a piece that stands straight. */
export function cleanTurn(id: FurnitureId, raw: unknown): { turn?: number } {
  return typeof raw === 'number' && Number.isInteger(raw) && raw > 0 && raw < TURN_STEPS && canTurn(id) && isTurnAllowed(id, raw) ? { turn: raw } : {};
}

/** The nearest place in the room where this piece fits. Wall pieces go to the wall wherever they are dropped. */
export function fitInRoom(pos: Vec2, id: FurnitureId, room: HomeRoomId = 'main', turn = 0): Vec2 {
  const { w, h } = getHalfSize(id, turn);
  const b = isOnWall(id) ? HOME_ROOMS[room].wall : HOME_ROOMS[room];
  return { x: clamp(pos.x, b.xMin + w, b.xMax - w), y: clamp(pos.y, b.yMin + h, b.yMax - h) };
}

export const SNAP = 20;
export const snapToGrid = (pos: Vec2): Vec2 => ({ x: Math.round(pos.x / SNAP) * SNAP, y: Math.round(pos.y / SNAP) * SNAP });

/** Floor and walls fill up separately, and so do the two floors of the house. */
export function countPlaced(placed: readonly PlacedFurniture[], room: HomeRoomId): { floor: number; wall: number } {
  const here = placed.filter((p) => getRoomOf(p) === room);
  const wall = here.filter((p) => isOnWall(p.furnitureId)).length;
  return { floor: here.length - wall, wall };
}

export function hasRoomFor(placed: readonly PlacedFurniture[], id: FurnitureId, room: HomeRoomId): boolean {
  const n = countPlaced(placed, room);
  return isOnWall(id) ? n.wall < MAX_PLACED_WALL : n.floor < MAX_PLACED_FLOOR;
}

/** A free stretch of wall for a piece that was put up without pointing at a place. */
export function findWallSpot(placed: readonly PlacedFurniture[], id: FurnitureId, room: HomeRoomId): Vec2 {
  const size = FURNITURE_MAP[id].wall ?? { w: 20, h: 20 };
  const { wall } = HOME_ROOMS[room];
  const y = (wall.yMin + wall.yMax) / 2;
  const taken = placed.flatMap((p) => {
    return isOnWall(p.furnitureId) && getRoomOf(p) === room ? [{ x: p.x, w: getHalfSize(p.furnitureId, p.turn).w }] : [];
  });
  for (let x = wall.xMin + size.w; x <= wall.xMax - size.w; x += 8) {
    if (taken.every((t) => Math.abs(t.x - x) >= t.w + size.w + 4)) return fitInRoom({ x, y }, id, room);
  }
  return fitInRoom({ x: (wall.xMin + wall.xMax) / 2, y }, id, room);
}

/** How far the mouse may be on the other side of the line between wall and floor. */
const EDGE_SLACK = 40;
/** Standing pieces are drawn upward from their feet, so they need this much floor behind them to stay in view. */
const TALL_GAP = 72;
/** Closer than this, two copies look like one. */
const SAME_SPOT = 14;

export type BadSpot = 'needs_wall' | 'needs_floor' | 'same_spot';

/** Why a piece cannot go where the mouse is, or null if it can. Different pieces may overlap: a lamp belongs on a table. */
export function getBadSpot(placed: readonly PlacedFurniture[], id: FurnitureId, mouse: Vec2, room: HomeRoomId, turn = 0): BadSpot | null {
  const line = HOME_ROOMS[room].yMin;
  if (isOnWall(id) && mouse.y > line + EDGE_SLACK) return 'needs_wall';
  if (!isOnWall(id) && mouse.y < line - EDGE_SLACK) return 'needs_floor';
  const at = fitInRoom(mouse, id, room, turn);
  const isCopy = (p: PlacedFurniture) => p.furnitureId === id && getRoomOf(p) === room && Math.hypot(p.x - at.x, p.y - at.y) < SAME_SPOT;
  return placed.some(isCopy) ? 'same_spot' : null;
}

/** The nearest place on the floor where a piece hides nothing and nobody. A room too full for that gets it right here. */
export function findFloorSpot(placed: readonly PlacedFurniture[], id: FurnitureId, room: HomeRoomId, near: Vec2): Vec2 {
  const size = getHalfSize(id);
  const isFlat = FURNITURE_MAP[id].flat === true;
  const others = placed
    .filter((p) => getRoomOf(p) === room && !isOnWall(p.furnitureId) && (FURNITURE_MAP[p.furnitureId].flat === true) === isFlat)
    .map((p) => ({ x: p.x, y: p.y, ...getHalfSize(p.furnitureId, p.turn) }));
  // Nobody minds a rug under their feet
  if (!isFlat) others.push({ ...near, w: 20, h: 16 });
  const isFree = (at: Vec2) => others.every((o) => Math.abs(o.x - at.x) >= (o.w + size.w) * 0.8 || Math.abs(o.y - at.y) >= (isFlat ? o.h + size.h : Math.max(TALL_GAP, o.h + size.h)));
  for (let r = 0; r <= 800; r += 20) {
    const steps = Math.max(1, Math.round(r / 10));
    for (let i = 0; i < steps; i++) {
      const angle = (i / steps) * Math.PI * 2;
      const at = { x: Math.round(near.x + Math.cos(angle) * r), y: Math.round(near.y + Math.sin(angle) * r) };
      const fitted = fitInRoom(at, id, room);
      if (Math.hypot(fitted.x - at.x, fitted.y - at.y) < 1 && isFree(at)) return at;
    }
  }
  return fitInRoom(near, id, room);
}

// ===== Walking about =====

const LEFT = 188;
const TOP = 232;
const BOTTOM = HOME_ROOMS.main.yMax + 2;
/** The garden door lies straight across from the front door, so one pair of numbers does for both. */
const inDoorway = (y: number) => y >= GARDEN_DOOR.yMin && y <= GARDEN_DOOR.yMax;
const isInside = (p: Vec2) => p.x > LEFT && p.x < GARDEN_DOOR.x && p.y < BOTTOM + 14;

/** Walls are solid now that there is a real door. */
export function walkInCottage(from: Vec2, to: Vec2, room: HomeRoomId): Vec2 {
  if (room !== 'main') {
    const b = HOME_ROOMS[room];
    return { x: Math.max(b.xMin + 18, Math.min(b.xMax - 18, to.x)), y: Math.max(TOP, Math.min(b.yMax - 8, to.y)) };
  }
  let { x, y } = to;
  y = Math.max(from.x > GARDEN_DOOR.x ? 180 : TOP, y);
  for (const wall of [LEFT, GARDEN_DOOR.x]) {
    if (from.x < wall !== x < wall && !inDoorway(y) && y < BOTTOM + 14) x = from.x < wall ? wall - 1 : wall + 1;
  }
  if (isInside({ x, y }) && isInside(from)) y = Math.min(y, BOTTOM);
  else if (x > LEFT && x < GARDEN_DOOR.x && from.y >= BOTTOM + 14) y = Math.max(y, BOTTOM + 14);
  return { x, y };
}

const DOOR_RANGE = 92;

/** The room behind the door the hero stands at. Inside a built room, that is the room itself: its door leads back. */
export function getNearestDoor(pos: Vec2, room: HomeRoomId): RoomDef | null {
  const doors = room === 'main' ? ROOM_CATALOG.map((def) => ({ def, at: def.door })) : [{ def: ROOM_MAP[room], at: ROOM_MAP[room].exit }];
  const near = doors.map(({ def, at }) => ({ def, dist: Math.hypot(at.x - pos.x, at.y - pos.y) })).sort((a, b) => a.dist - b.dist)[0];
  return near.dist < DOOR_RANGE ? near.def : null;
}

/** Where to walk first to get to a place on the other side of a wall. */
export function getCottageStep(from: Vec2, to: Vec2, room: HomeRoomId): Vec2 {
  if (room !== 'main') return to;
  const mid = (GARDEN_DOOR.yMin + GARDEN_DOOR.yMax) / 2;
  for (const wall of from.x < to.x ? [LEFT, GARDEN_DOOR.x] : [GARDEN_DOOR.x, LEFT]) {
    if (from.x < wall === to.x < wall) continue;
    const side = from.x < wall ? -1 : 1;
    if (inDoorway(from.y) && Math.abs(from.x - wall) < 40) return { x: wall - side * 40, y: mid };
    return { x: wall + side * 26, y: mid };
  }
  return to;
}

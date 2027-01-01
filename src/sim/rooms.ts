import type { Vec2 } from './types';

/** A wall on the floor plan, from its top left corner. */
export interface WallRect extends Vec2 {
  w: number;
  h: number;
}

export type DoorLock = 'key' | 'puzzle';

/** Fills a doorway until its key or its puzzle opens it. */
export interface DoorSpec extends WallRect {
  id: string;
  lock: DoorLock;
  label: string;
}

export interface DoorState {
  id: string;
  open: boolean;
}

/** Walls and doors that split a dungeon floor into rooms. */
export interface RoomPlan {
  walls: readonly WallRect[];
  doors: readonly DoorSpec[];
  /** Spots on both sides of every doorway and round every corner, for finding the way from room to room. */
  waypoints: readonly Vec2[];
}

export const WALL_THICKNESS = 44;
/** How wide a body is when it squeezes past a corner. */
const BODY = 14;

type Gap = readonly [from: number, to: number];

function spans(from: number, to: number, gaps: readonly Gap[]): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  let at = from;
  for (const [start, end] of [...gaps].sort((a, b) => a[0] - b[0])) {
    if (start > at) out.push([at, start]);
    at = end;
  }
  if (to > at) out.push([at, to]);
  return out;
}

/** A wall running down the map, with doorways left open. */
export const wallDown = (x: number, from: number, to: number, gaps: readonly Gap[] = []): WallRect[] =>
  spans(from, to, gaps).map(([y, end]) => ({ x, y, w: WALL_THICKNESS, h: end - y }));

/** A wall running across the map, with doorways left open. */
export const wallAcross = (y: number, from: number, to: number, gaps: readonly Gap[] = []): WallRect[] =>
  spans(from, to, gaps).map(([x, end]) => ({ x, y, w: end - x, h: WALL_THICKNESS }));

/** Waypoints on both sides of a doorway. */
export const throughDown = (x: number, y: number): Vec2[] => [
  { x: x - 70, y },
  { x: x + WALL_THICKNESS + 70, y },
];
export const throughAcross = (x: number, y: number): Vec2[] => [
  { x, y: y - 70 },
  { x, y: y + WALL_THICKNESS + 70 },
];

export function getBlockers(plan: RoomPlan, doors: readonly DoorState[]): WallRect[] {
  return [...plan.walls, ...plan.doors.filter((d) => !doors.find((s) => s.id === d.id)?.open)];
}

/** Moves a round body out of any wall it stands in, by the shortest way. */
export function pushOutOfWalls(at: Vec2, radius: number, walls: readonly WallRect[]): Vec2 {
  let { x, y } = at;
  for (const r of walls) {
    const nearX = Math.max(r.x, Math.min(r.x + r.w, x));
    const nearY = Math.max(r.y, Math.min(r.y + r.h, y));
    const dx = x - nearX;
    const dy = y - nearY;
    const gap = Math.hypot(dx, dy);
    if (gap >= radius) continue;
    if (gap > 0.001) {
      x = nearX + (dx / gap) * radius;
      y = nearY + (dy / gap) * radius;
      continue;
    }
    const left = x - r.x;
    const right = r.x + r.w - x;
    const up = y - r.y;
    const down = r.y + r.h - y;
    const least = Math.min(left, right, up, down);
    if (least === left) x = r.x - radius;
    else if (least === right) x = r.x + r.w + radius;
    else if (least === up) y = r.y - radius;
    else y = r.y + r.h + radius;
  }
  return { x, y };
}

function crosses(a: Vec2, b: Vec2, r: WallRect, pad: number): boolean {
  let t0 = 0;
  let t1 = 1;
  for (const [from, by, low, high] of [
    [a.x, b.x - a.x, r.x - pad, r.x + r.w + pad],
    [a.y, b.y - a.y, r.y - pad, r.y + r.h + pad],
  ]) {
    if (Math.abs(by) < 1e-9) {
      if (from <= low || from >= high) return false;
      continue;
    }
    const near = (low - from) / by;
    const far = (high - from) / by;
    t0 = Math.max(t0, Math.min(near, far));
    t1 = Math.min(t1, Math.max(near, far));
    if (t0 >= t1) return false;
  }
  return true;
}

/** Whether a straight line between two spots is clear. Pad it to ask whether a body fits through. */
export function hasClearLine(a: Vec2, b: Vec2, walls: readonly WallRect[], pad = 0): boolean {
  return !walls.some((r) => crosses(a, b, r, pad));
}

/** The next spot to walk to on the shortest way round the walls, or the goal itself when it is in plain sight. */
export function findNextStep(from: Vec2, goal: Vec2, walls: readonly WallRect[], waypoints: readonly Vec2[]): Vec2 {
  if (hasClearLine(from, goal, walls, BODY)) return goal;
  const nodes = [goal, ...waypoints];
  const cost = nodes.map((_, i) => (i === 0 ? 0 : Infinity));
  const done = nodes.map(() => false);
  // Worked out from the goal backwards, so every node knows how far it still has to go
  for (;;) {
    let best = -1;
    for (let i = 0; i < nodes.length; i++) if (!done[i] && cost[i] < Infinity && (best < 0 || cost[i] < cost[best])) best = i;
    if (best < 0) break;
    done[best] = true;
    for (let i = 0; i < nodes.length; i++) {
      if (done[i]) continue;
      const next = cost[best] + Math.hypot(nodes[i].x - nodes[best].x, nodes[i].y - nodes[best].y);
      if (next < cost[i] && hasClearLine(nodes[i], nodes[best], walls, BODY)) cost[i] = next;
    }
  }
  let pick = goal;
  let least = Infinity;
  nodes.forEach((node, i) => {
    const gap = Math.hypot(node.x - from.x, node.y - from.y);
    // Standing on a waypoint already: look past it
    if (i === 0 || gap < 12 || cost[i] + gap >= least || !hasClearLine(from, node, walls, BODY)) return;
    least = cost[i] + gap;
    pick = node;
  });
  return pick;
}

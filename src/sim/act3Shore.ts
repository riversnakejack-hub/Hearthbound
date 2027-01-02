import type { Vec2 } from './types';

/** Where the Amber Tidecoast meets the sea, and the one way across that only low tide opens. Pure geometry. */

const WIDTH = 4800;
/** Room for the hero's feet at the water's edge. */
const EDGE = 14;

export const getNorthShore = (x: number): number => 430 + Math.sin(x / 260) * 26 + Math.sin(x / 97 + 1) * 14;
export const getSouthShore = (x: number): number => 3480 + Math.sin(x / 300) * 30 + Math.sin(x / 110) * 12;
export const getWestShore = (y: number): number => 100 + Math.sin(y / 170) * 14;
export const getEastShore = (y: number): number => WIDTH - 240 + Math.sin(y / 200) * 22;

/** A little island in the north sea. */
export const GULL_ROCK = { x: 1960, y: 205, rx: 205, ry: 92 } as const;
/** The sandbar between the beach and Gull Rock. */
export const SANDBAR = { from: { x: 1905, y: 470 }, to: { x: 1950, y: 250 }, halfWidth: 54 } as const;
/** The bar is dry while the tide stands below this level: a good half of every minute. */
export const SANDBAR_DRY_BELOW = 0.5;

export const isSandbarDry = (tideLevel: number): boolean => tideLevel < SANDBAR_DRY_BELOW;

export function isOnMainland({ x, y }: Vec2): boolean {
  return y >= getNorthShore(x) + EDGE && y <= getSouthShore(x) - EDGE && x >= getWestShore(y) + EDGE && x <= getEastShore(y) - EDGE;
}

function isOnGullRock({ x, y }: Vec2): boolean {
  return ((x - GULL_ROCK.x) / (GULL_ROCK.rx - EDGE)) ** 2 + ((y - GULL_ROCK.y) / (GULL_ROCK.ry - EDGE)) ** 2 <= 1;
}

function nearestOnSandbar(p: Vec2): Vec2 {
  const { from, to, halfWidth } = SANDBAR;
  const bx = to.x - from.x;
  const by = to.y - from.y;
  const t = Math.max(0, Math.min(1, ((p.x - from.x) * bx + (p.y - from.y) * by) / (bx * bx + by * by)));
  const on = { x: from.x + bx * t, y: from.y + by * t };
  const gap = Math.hypot(p.x - on.x, p.y - on.y);
  const reach = halfWidth - EDGE;
  return gap <= reach ? p : { x: on.x + ((p.x - on.x) / gap) * reach, y: on.y + ((p.y - on.y) / gap) * reach };
}

/** On the bar itself, with neither the beach nor the island underfoot. */
export function isOnSandbar(p: Vec2): boolean {
  return !isOnMainland(p) && !isOnGullRock(p) && nearestOnSandbar(p) === p;
}

/** The closest spot with dry ground, which is the spot itself on land. */
export function toDryLand(p: Vec2, sandbarDry: boolean): Vec2 {
  if (isOnMainland(p) || isOnGullRock(p)) return p;
  const spots: Vec2[] = [];
  const y = Math.max(getNorthShore(p.x) + EDGE, Math.min(getSouthShore(p.x) - EDGE, p.y));
  const x = Math.max(getWestShore(y) + EDGE, Math.min(getEastShore(y) - EDGE, p.x));
  spots.push({ x, y: Math.max(getNorthShore(x) + EDGE, Math.min(getSouthShore(x) - EDGE, y)) });
  const rock = Math.hypot((p.x - GULL_ROCK.x) / (GULL_ROCK.rx - EDGE), (p.y - GULL_ROCK.y) / (GULL_ROCK.ry - EDGE));
  spots.push({ x: GULL_ROCK.x + ((p.x - GULL_ROCK.x) / rock) * 0.999, y: GULL_ROCK.y + ((p.y - GULL_ROCK.y) / rock) * 0.999 });
  if (sandbarDry) spots.push(nearestOnSandbar(p));
  const gap = (s: Vec2) => Math.hypot(s.x - p.x, s.y - p.y);
  return spots.reduce((best, s) => (gap(s) < gap(best) ? s : best));
}

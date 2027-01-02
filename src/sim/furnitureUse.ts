import { FURNITURE_MAP, HOME_ROOMS, type FurnitureUse } from '../data/housing';
import { getRoomOf } from './cottageRoom';
import type { NightLightSource } from './nightfall';
import type { Rng } from './rng';
import type { HomeRoomId, HousingState, PlacedFurniture, Vec2 } from './types';

/** From the middle of a piece on the floor, or from the spot right under one on the wall. */
const USE_RANGE = 70;
/** The fire in the main room, which nobody ever puts out. */
const HEARTH_LIGHT: NightLightSource = { x: 620, y: 205, radius: 230 };
const HERO_LIGHT_RADIUS = 105;

/** Said about a piece before it is even bought. */
export const USE_NOTE: Record<FurnitureUse['kind'], string> = {
  sit: '🪑 Press E to sit down',
  lamp: '💡 Press E to put it out or light it',
  shake: '👋 Press E to shake it',
  trips: '🗺️ Press E to send somebody on a trip',
};

export const getUse = (piece: Pick<PlacedFurniture, 'furnitureId'>): FurnitureUse | undefined => FURNITURE_MAP[piece.furnitureId].use;

/** The garden and the front step are not part of any room. */
export function isInHomeRoom(pos: Vec2, room: HomeRoomId): boolean {
  return pos.x >= HOME_ROOMS[room].xMin && pos.x <= HOME_ROOMS[room].xMax;
}

/** The nearest piece the hero can do something with. */
export function getUsable(placed: readonly PlacedFurniture[], room: HomeRoomId, hero: Vec2): { piece: PlacedFurniture; dist: number } | null {
  if (!isInHomeRoom(hero, room)) return null;
  let best: { piece: PlacedFurniture; dist: number } | null = null;
  for (const piece of placed) {
    if (!getUse(piece) || getRoomOf(piece) !== room) continue;
    const y = FURNITURE_MAP[piece.furnitureId].wall ? HOME_ROOMS[room].yMin : piece.y;
    const dist = Math.hypot(piece.x - hero.x, y - hero.y);
    if (dist <= USE_RANGE && (!best || dist < best.dist)) best = { piece, dist };
  }
  return best;
}

export function describeUse(piece: PlacedFurniture): { title: string; subtitle: string } {
  const { name } = FURNITURE_MAP[piece.furnitureId];
  const kind = getUse(piece)?.kind;
  if (kind === 'sit') return { title: 'Sit Down', subtitle: name };
  if (kind === 'trips') return { title: 'Plan a Trip', subtitle: 'Who is home, who is out, and where to next' };
  if (kind === 'shake') return { title: 'Give It a Shake', subtitle: name };
  return { title: piece.off ? 'Light It Again' : 'Put Out the Light', subtitle: name };
}

export function toggleLamp(housing: HousingState, uid: string): HousingState {
  return {
    ...housing,
    placed: housing.placed.map((p) => {
      if (p.uid !== uid || getUse(p)?.kind !== 'lamp') return p;
      const { off, ...rest } = p;
      return off ? rest : { ...rest, off: true };
    }),
  };
}

/**
 * How dim a room is, from 0 to 1, and what still shines in it. Every lamp that is put out takes its share
 * of the light along, so a room without lamps, or with all of them lit, is as bright as ever.
 */
export function getRoomLight(placed: readonly PlacedFurniture[], room: HomeRoomId, hero: Vec2): { dimness: number; lights: NightLightSource[] } {
  const lamps = placed.filter((p) => getRoomOf(p) === room && getUse(p)?.kind === 'lamp');
  const lit = lamps.filter((p) => !p.off);
  const lights = [{ x: hero.x, y: hero.y - 30, radius: HERO_LIGHT_RADIUS }, ...(room === 'main' ? [HEARTH_LIGHT] : [])];
  for (const lamp of lit) {
    const use = getUse(lamp);
    if (use?.kind === 'lamp') lights.push({ x: lamp.x, y: lamp.y - use.y, radius: use.reach });
  }
  return { dimness: lamps.length > 0 && isInHomeRoom(hero, room) ? 1 - lit.length / lamps.length : 0, lights };
}

/** Never the same line twice in a row. */
export function pickShakeLine(lines: readonly string[], last: string | null, rng: Rng): string {
  const fresh = lines.filter((l) => l !== last);
  return fresh[Math.floor(rng() * fresh.length) % fresh.length] ?? lines[0];
}

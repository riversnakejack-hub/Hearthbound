import { FURNITURE_MAP, HOME_COMPANION_MAP, HOME_COMPANIONS, HOME_ROOMS, ROOM_MAP } from '../data/housing';
import type { Rng } from './rng';
import type { BuiltRoomId, CampUpgradeRanks, HomeCompanionId, HomeRoomId, PlacedFurniture, StoryQuestState, Vec2 } from './types';

/** Pip moves in once he has been walked home, the owl once it has been hung up at camp. */
export function getHomeCompanions(hero: { storyQuests: Pick<StoryQuestState, 'done'>; campUpgrades: Pick<CampUpgradeRanks, 'lantern_owl'> }): HomeCompanionId[] {
  const home: Record<HomeCompanionId, boolean> = {
    pip: hero.storyQuests.done.includes('a1_pip'),
    owl: hero.campUpgrades.lantern_owl > 0,
  };
  return HOME_COMPANIONS.filter((c) => home[c.id]).map((c) => c.id);
}

export interface RestSpot extends Vec2 {
  /** The piece it is on, or null for a spot that is always there. */
  uid: string | null;
  /** How far above the floor. */
  lift: number;
  love: number;
}

/** By the door back to the main room, and up on its frame. */
function besideDoor(room: BuiltRoomId): Record<HomeCompanionId, RestSpot> {
  const { x, y } = ROOM_MAP[room].exit;
  return { pip: { uid: null, x: x - 150, y: y + 8, lift: 0, love: 2 }, owl: { uid: null, x, y: y - 40, lift: 106, love: 1 } };
}

/** Always there, so an empty cottage still has somewhere to sleep: by the fire, and on its mantel. */
const HOME_SPOTS: Record<HomeRoomId, Record<HomeCompanionId, RestSpot>> = {
  main: { pip: { uid: null, x: 712, y: 262, lift: 0, love: 2 }, owl: { uid: null, x: 668, y: 200, lift: 4, love: 1 } },
  // At the top of the stairs, and on their railing
  loft: { pip: { uid: null, x: 800, y: 420, lift: 0, love: 2 }, owl: { uid: null, x: 858, y: 520, lift: 30, love: 1 } },
  sunroom: besideDoor('sunroom'),
  cellar: besideDoor('cellar'),
  hall: besideDoor('hall'),
  balcony: besideDoor('balcony'),
  // In the grass, and on a fence post: on the orders board it would be in the way
  garden: { pip: { uid: null, x: 350, y: 560, lift: 0, love: 2 }, owl: { uid: null, x: 1022, y: 470, lift: 44, love: 1 } },
};

export function getRestSpots(id: HomeCompanionId, placed: readonly PlacedFurniture[], room: HomeRoomId = 'main'): RestSpot[] {
  const spots = placed.flatMap((p) => {
    const rest = FURNITURE_MAP[p.furnitureId].rest?.[id];
    return rest ? [{ uid: p.uid, x: p.x, y: p.y, ...rest }] : [];
  });
  return [HOME_SPOTS[room][id], ...spots];
}

/** Better-loved spots come up more often, and never the one they just left if there is another. */
export function pickRestSpot(spots: readonly RestSpot[], lastUid: string | null | undefined, rng: Rng): RestSpot {
  const fresh = spots.filter((s) => s.uid !== lastUid);
  const pool = fresh.length > 0 ? fresh : spots;
  let roll = rng() * pool.reduce((sum, s) => sum + s.love, 0);
  return pool.find((s) => (roll -= s.love) < 0) ?? pool[pool.length - 1];
}

export interface HomeCompanion extends Vec2 {
  id: HomeCompanionId;
  room: HomeRoomId;
  /** Going somewhere, sitting awake, fast asleep, or saying hello to the hero. */
  mode: 'travel' | 'sit' | 'sleep' | 'greet';
  lift: number;
  facing: 1 | -1;
  spot: RestSpot;
  modeSec: number;
  /** Counts down after a pat. */
  happySec: number;
}

const ARRIVE = 4;
const GREET_RANGE = 54;
const GREET_SEC = 2.4;
/** Hellos are short: if the hero keeps running, they give up. */
const GREET_CHASE_SEC = 5;
const SIT_SEC = 5;
const SLEEP_SEC = { min: 16, spread: 16 };
const HAPPY_SEC = 1.8;
export const PET_RANGE = 62;

/** Everybody is already home and comfortable when the door opens, and comes over to say hello. */
export function createHomeCompanion(id: HomeCompanionId, placed: readonly PlacedFurniture[], rng: Rng, room: HomeRoomId = 'main'): HomeCompanion {
  const spot = pickRestSpot(getRestSpots(id, placed, room), undefined, rng);
  return { id, room, x: spot.x, y: spot.y, lift: spot.lift, facing: 1, spot, mode: 'greet', modeSec: 0, happySec: 0 };
}

const clampX = (x: number, room: HomeRoomId) => Math.max(HOME_ROOMS[room].xMin + 16, Math.min(HOME_ROOMS[room].xMax - 16, x));
const clampY = (y: number, room: HomeRoomId) => Math.max(HOME_ROOMS[room].yMin + 16, Math.min(HOME_ROOMS[room].yMax - 10, y));

function moveTo(c: HomeCompanion, to: Vec2 & { lift: number }, dt: number): HomeCompanion {
  const dx = to.x - c.x;
  const dy = to.y - c.y;
  const far = Math.hypot(dx, dy);
  const step = HOME_COMPANION_MAP[c.id].speed * dt;
  // Climbing up or down happens over the last stretch, so nobody walks through the air
  const lift = c.lift + (to.lift * (far < 50 ? 1 : 0) - c.lift) * Math.min(1, dt * 7);
  const facing = Math.abs(dx) > 2 ? (dx > 0 ? 1 : -1) : c.facing;
  if (far <= step) return { ...c, x: to.x, y: to.y, lift, facing };
  return { ...c, x: c.x + (dx / far) * step, y: c.y + (dy / far) * step, lift, facing };
}

const settle = (c: HomeCompanion, mode: HomeCompanion['mode']): HomeCompanion => ({ ...c, mode, modeSec: 0 });

function leave(c: HomeCompanion, placed: readonly PlacedFurniture[], rng: Rng): HomeCompanion {
  return settle({ ...c, spot: pickRestSpot(getRestSpots(c.id, placed, c.room), c.spot.uid, rng) }, 'travel');
}

export function stepHomeCompanion(c: HomeCompanion, hero: Vec2, placed: readonly PlacedFurniture[], rng: Rng, dt: number): HomeCompanion {
  const now = { ...c, modeSec: c.modeSec + dt, happySec: Math.max(0, c.happySec - dt) };

  // Their bed was carried off: find another
  const bed = now.spot.uid === null ? HOME_SPOTS[now.room][now.id] : placed.find((p) => p.uid === now.spot.uid);
  if (now.mode !== 'greet' && (!bed || bed.x !== now.spot.x || bed.y !== now.spot.y)) return leave(now, placed, rng);

  switch (now.mode) {
    case 'greet': {
      const side = now.x >= hero.x ? 1 : -1;
      const at = { x: clampX(hero.x + side * 42, now.room), y: clampY(hero.y + (now.id === 'owl' ? -6 : 6), now.room), lift: now.id === 'owl' ? 40 : 0 };
      const facing = hero.x >= now.x ? 1 : -1;
      if (Math.hypot(at.x - now.x, at.y - now.y) > GREET_RANGE - 40) {
        return now.modeSec > GREET_CHASE_SEC ? leave(now, placed, rng) : moveTo(now, at, dt);
      }
      if (now.happySec > 0) return { ...now, facing };
      return now.modeSec > GREET_SEC ? leave(now, placed, rng) : { ...moveTo(now, at, dt), facing };
    }
    case 'travel': {
      const moved = moveTo(now, now.spot, dt);
      const there = Math.hypot(moved.x - now.spot.x, moved.y - now.spot.y) < ARRIVE && Math.abs(moved.lift - now.spot.lift) < 1.5;
      return there ? settle({ ...moved, x: now.spot.x, y: now.spot.y, lift: now.spot.lift }, 'sit') : moved;
    }
    case 'sit':
      return now.modeSec > SIT_SEC && now.happySec <= 0 ? settle(now, 'sleep') : now;
    case 'sleep':
      return now.modeSec > SLEEP_SEC.min && rng() < dt / SLEEP_SEC.spread ? leave(now, placed, rng) : now;
  }
}

/** The piece somebody is resting on, until they have had a pat. Whoever only follows the hero around is on none. */
export function getBedToPet(c: HomeCompanion): string | null {
  return (c.mode === 'sit' || c.mode === 'sleep') && c.happySec <= 0 ? c.spot.uid : null;
}

/** A pat makes them happy. It never wakes anybody up. */
export function petCompanion(c: HomeCompanion, rng: Rng): { companion: HomeCompanion; line: string } {
  const def = HOME_COMPANION_MAP[c.id];
  const lines = c.mode === 'sleep' ? def.asleep : def.awake;
  return { companion: { ...c, happySec: HAPPY_SEC }, line: lines[Math.floor(rng() * lines.length) % lines.length] };
}

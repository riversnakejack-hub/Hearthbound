import { FAVOR_MAP, FAVOR_SPOTS, FAVORS, FAVORS_PER_RUN, FRIEND_AT, QUARRELS, type QuarrelCase } from '../data/favors';
import { EVENT_FOES } from '../data/wilds';
import { createRng, type Rng } from './rng';
import type { ActId, FavorId, FavorState, MobEntity, Vec2, WorldTier } from './types';
import { createCompanyFoe, getGroundAt } from './wilds';

const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

// ===== Who is out there =====

export interface Favor extends Vec2 {
  /** Stays the same for the whole run, and is saved once done. */
  key: string;
  id: FavorId;
  act: ActId;
}

export const createFavorState = (): FavorState => ({ helped: {} });

export function cleanFavors(raw: unknown): FavorState {
  const helped: FavorState['helped'] = {};
  const from = raw && typeof raw === 'object' ? (raw as { helped?: unknown }).helped : null;
  if (from && typeof from === 'object') {
    for (const { id } of FAVORS) {
      const n = (from as Record<string, unknown>)[id];
      if (typeof n === 'number' && Number.isFinite(n) && n >= 1) helped[id] = Math.floor(n);
    }
  }
  return { helped };
}

function shuffled<T>(list: readonly T[], rng: Rng): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** This far from a strong foe is far enough. */
export const FAVOR_ELBOW_ROOM = 560;
/** Nobody starts a fight in a traveler's lantern light. */
export const CALM_RADIUS = 300;

/** This run's travelers. They have dice of their own, so runs saved before them keep their elites and surprises. */
export function dealFavors(act: ActId, seed: number, strongFoes: readonly Vec2[] = []): Favor[] {
  const rng = createRng((seed ^ (act * 0x3c6ef372) ^ 0x51ed270b) >>> 0);
  const ids = shuffled(FAVORS, rng).slice(0, FAVORS_PER_RUN);
  const all = FAVOR_SPOTS[act];
  // Nobody asks for help right beside a named elite, unless there is no other place left
  const room = (spot: Vec2) => strongFoes.reduce((least, f) => Math.min(least, gap(f, spot)), FAVOR_ELBOW_ROOM);
  const byRoom = (list: readonly Vec2[]) => [...list].sort((a, b) => room(b) - room(a));
  // One always waits near home, where a new hero meets them
  const near = byRoom(shuffled(all.slice(0, 2), rng))[0];
  const places = [near, ...byRoom(shuffled(all.slice(2), rng))];
  return ids.map(({ id }, i) => ({ key: `favor-${act}-${id}`, id, act, ...places[i] }));
}

export const isFriend = (state: FavorState, id: FavorId): boolean => (state.helped[id] ?? 0) >= FRIEND_AT;
export const countHelped = (state: FavorState): number => Object.values(state.helped).reduce((sum, n) => sum + n, 0);

export function noteHelped(state: FavorState, id: FavorId): { state: FavorState; isNewFriend: boolean } {
  const n = (state.helped[id] ?? 0) + 1;
  return { state: { helped: { ...state.helped, [id]: n } }, isNewFriend: n === FRIEND_AT };
}

/** Where a friend from the road sits, seen from the fire. */
export const GUEST_OFFSET: Record<ActId, Vec2> = { 1: { x: -150, y: -20 }, 2: { x: -112, y: 34 }, 3: { x: -112, y: 34 } };

/** Which friend sits by the fire on this run, if the hero has made any. */
export function getCampGuest(state: FavorState, act: ActId, seed: number): { key: string; id: FavorId } | null {
  const friends = FAVORS.filter((f) => isFriend(state, f.id));
  if (friends.length === 0) return null;
  const rng = createRng((seed ^ (act * 0x1b873593)) >>> 0);
  return { key: `guest-${act}`, id: friends[Math.floor(rng() * friends.length) % friends.length].id };
}

// ===== The little games =====

/** What a game needs to know about the hero this frame. */
export interface FavorWorld {
  hero: Vec2;
  /** Hits taken since the last frame. */
  hits: number;
  hopped: boolean;
  /** The map's own collision. */
  resolve: (to: Vec2, from: Vec2) => Vec2;
}

export interface Pinecone extends Vec2 {
  sec: number;
}

export interface Pot {
  says: string;
}

export type FavorGame =
  | { kind: 'kite'; home: Vec2; at: Vec2; to: Vec2; sec: number; dips: number; grabs: number }
  | { kind: 'egg'; home: Vec2; nest: Vec2; cracks: number; wobble: number; wantsFoes: boolean; metFoes: boolean }
  | { kind: 'riddle'; home: Vec2; pots: Pot[]; right: number; tries: number }
  | { kind: 'fireflies'; home: Vec2; flies: Vec2[]; caught: number; stillSec: number; sec: number; last: Vec2 }
  | { kind: 'bird'; home: Vec2; at: Vec2; from: Vec2; flySec: number; hops: number; lonelySec: number }
  | { kind: 'pinecones'; home: Vec2; cones: Pinecone[]; thrown: number; nextSec: number; bonks: number }
  | { kind: 'quarrel'; home: Vec2; quarrel: QuarrelCase; ownerAt: 0 | 1 };

export interface FavorTurn {
  result: 'going' | 'won' | 'missed';
  /** One to three, how well it went. Only with `won`. */
  stars: 1 | 2 | 3;
  /** Something to show over the hero. */
  news?: string;
  isGood?: boolean;
}

export const KITE = { dipSec: 1.9, reach: 62, grabs: 3, maxDips: 10 } as const;
export const EGG = { nestAt: 620, reach: 62, cracks: 3, hopWobble: 0.45, calmPerSec: 0.3, foesAt: 0.45 } as const;
export const FLIES = { count: 7, need: 5, hearAt: 205, fleeAt: 150, comeSpeed: 66, fleeSpeed: 130, catchAt: 30, stillSec: 0.45, roam: 380 } as const;
export const BIRD = { hops: 5, hopPx: 300, nearAt: 105, flySec: 0.7, lonelyAt: 680, lonelySec: 9 } as const;
export const CONES = { count: 12, fallSec: 1.25, everySec: 1.05, radius: 54, maxBonks: 4, leaveAt: 430 } as const;
/** Where the three pots and the two toads stand, seen from their spot. */
export const POT_AT: readonly Vec2[] = [{ x: -130, y: 78 }, { x: 0, y: 112 }, { x: 130, y: 78 }];
export const TOAD_AT: readonly Vec2[] = [{ x: -62, y: 0 }, { x: 62, y: 0 }];

const at = (from: Vec2, angle: number, far: number): Vec2 => ({ x: from.x + Math.cos(angle) * far, y: from.y + Math.sin(angle) * far });

/** How far a hero gets from here in a straight line, up to `far`. */
function walkTo(from: Vec2, angle: number, far: number, resolve: FavorWorld['resolve']): Vec2 {
  let p = { x: from.x, y: from.y };
  for (let d = 30; d <= far; d += 30) {
    const want = at(from, angle, d);
    const next = resolve(want, p);
    if (gap(next, want) > 6) break;
    p = { x: next.x, y: next.y };
  }
  return p;
}

/** A place about this far away that can be walked to. Leans away from `shun`, if given. */
export function findPlace(from: Vec2, far: number, world: Pick<FavorWorld, 'resolve'>, rng: Rng, shun?: Vec2): Vec2 {
  const start = rng() * Math.PI * 2;
  let best = { x: from.x, y: from.y };
  let bestScore = -Infinity;
  for (let i = 0; i < 12; i++) {
    const p = walkTo(from, start + (i * Math.PI) / 6, far, world.resolve);
    // The first direction that goes all the way is good enough, unless there is something to get away from
    const score = gap(p, from) - i * 2 + (shun ? gap(p, shun) * 0.6 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best;
}

type Claim = { about: number; isThere: boolean };
const NAMES = ['the left pot', 'the middle pot', 'the right pot'];

const say = (me: number, { about, isThere }: Claim) =>
  about === me ? (isThere ? '“It’s under me.”' : '“It’s not under me.”') : `“It’s ${isThere ? '' : 'not '}under ${NAMES[about]}.”`;

/** Places for the present that make exactly one of the claims true. */
export const solveRiddle = (claims: readonly Claim[]): number[] =>
  claims.map((_, spot) => spot).filter((spot) => claims.filter((c) => (c.about === spot) === c.isThere).length === 1);

/** Three claims with exactly one answer. */
export function makeRiddle(rng: Rng): { pots: Pot[]; right: number; claims: Claim[] } {
  for (;;) {
    const claims = [0, 1, 2].map((): Claim => ({ about: Math.floor(rng() * 3) % 3, isThere: rng() < 0.5 }));
    const answers = solveRiddle(claims);
    const lines = claims.map((c, i) => say(i, c));
    // The same claim twice gives the game away
    if (answers.length !== 1 || new Set(claims.map((c) => `${c.about}${c.isThere}`)).size < 3) continue;
    return { pots: lines.map((says) => ({ says })), right: answers[0], claims };
  }
}

export function startFavor(kind: FavorId, home: Vec2, world: FavorWorld, rng: Rng): FavorGame {
  const here = { x: home.x, y: home.y };
  switch (kind) {
    case 'kite':
      return { kind, home: here, at: at(here, -1.2, 120), to: findPlace(here, 190, world, rng), sec: KITE.dipSec + 0.6, dips: 0, grabs: 0 };
    case 'egg':
      return { kind, home: here, nest: findPlace(here, EGG.nestAt, world, rng), cracks: 0, wobble: 0, wantsFoes: false, metFoes: false };
    case 'riddle': {
      const { pots, right } = makeRiddle(rng);
      return { kind, home: here, pots, right, tries: 0 };
    }
    case 'fireflies':
      return {
        kind, home: here, caught: 0, stillSec: 0, sec: 0, last: { ...world.hero },
        flies: Array.from({ length: FLIES.count }, (_, i) => walkTo(here, (i * Math.PI * 2) / FLIES.count + rng() * 0.5, 225 + rng() * 115, world.resolve)),
      };
    case 'bird':
      return { kind, home: here, at: here, from: here, flySec: 0, hops: 0, lonelySec: 0 };
    case 'pinecones':
      return { kind, home: here, cones: [], thrown: 0, nextSec: 1.1, bonks: 0 };
    case 'quarrel':
      return { kind, home: here, quarrel: QUARRELS[Math.floor(rng() * QUARRELS.length) % QUARRELS.length], ownerAt: rng() < 0.5 ? 0 : 1 };
  }
}

const GOING: FavorTurn = { result: 'going', stars: 1 };
const going = (news: string, isGood = true): FavorTurn => ({ result: 'going', stars: 1, news, isGood });
const won = (stars: 1 | 2 | 3): FavorTurn => ({ result: 'won', stars });
const MISSED: FavorTurn = { result: 'missed', stars: 1 };

/** One frame. Changes the game it is given. */
export function stepFavor(game: FavorGame, world: FavorWorld, dt: number, rng: Rng): FavorTurn {
  const { hero } = world;
  switch (game.kind) {
    case 'kite': {
      game.sec -= dt;
      const share = 1 - Math.max(0, game.sec) / KITE.dipSec;
      game.at = { x: game.at.x + (game.to.x - game.at.x) * Math.min(1, dt * (1 + share * 4)), y: game.at.y + (game.to.y - game.at.y) * Math.min(1, dt * (1 + share * 4)) };
      if (game.sec > 0) return GOING;
      game.dips += 1;
      const isCaught = gap(hero, game.to) <= KITE.reach;
      if (isCaught) game.grabs += 1;
      if (game.grabs >= KITE.grabs) return won(game.dips <= 4 ? 3 : game.dips <= 7 ? 2 : 1);
      if (game.dips >= KITE.maxDips) return MISSED;
      game.at = game.to;
      // Blows about, but never out of sight of its owner
      game.to = findPlace(gap(game.to, game.home) > 380 ? game.home : game.to, 170 + rng() * 90, world, rng);
      game.sec = KITE.dipSec;
      return isCaught ? going(`Got it! ${game.grabs}/${KITE.grabs}`) : going('Whoosh…', false);
    }
    case 'egg': {
      game.wobble = Math.max(0, game.wobble - EGG.calmPerSec * dt);
      let cracked = world.hits > 0;
      if (world.hopped) {
        game.wobble += EGG.hopWobble;
        if (game.wobble >= 1) {
          cracked = true;
          game.wobble = 0.3;
        }
      }
      if (cracked) {
        game.cracks += 1;
        if (game.cracks >= EGG.cracks) return MISSED;
      }
      const total = Math.max(1, gap(game.home, game.nest));
      if (!game.metFoes && gap(hero, game.home) > total * EGG.foesAt) {
        game.metFoes = true;
        game.wantsFoes = true;
      }
      if (gap(hero, game.nest) <= EGG.reach) return won((3 - game.cracks) as 1 | 2 | 3);
      if (cracked) return going(game.cracks === 1 ? 'Crack!' : 'Crack! One more and it’s breakfast', false);
      return world.hopped && game.wobble > 0.5 ? going('Careful! It’s wobbling', false) : GOING;
    }
    case 'fireflies': {
      game.sec += dt;
      const isMoving = gap(hero, game.last) > 40 * dt;
      game.last = { x: hero.x, y: hero.y };
      game.stillSec = isMoving ? 0 : game.stillSec + dt;
      let isNew = false;
      game.flies = game.flies.filter((fly, i) => {
        const d = gap(fly, hero);
        const a = Math.atan2(hero.y - fly.y, hero.x - fly.x);
        if (isMoving && d < FLIES.fleeAt) Object.assign(fly, at(fly, a + Math.PI, FLIES.fleeSpeed * dt));
        else if (game.stillSec >= FLIES.stillSec && d < FLIES.hearAt) Object.assign(fly, at(fly, a + Math.sin(game.sec * 3 + i) * 0.7, FLIES.comeSpeed * dt));
        else Object.assign(fly, at(fly, game.sec * 1.3 + i * 2, 18 * dt));
        if (gap(fly, game.home) > FLIES.roam) Object.assign(fly, at(fly, Math.atan2(game.home.y - fly.y, game.home.x - fly.x), 160 * dt));
        if (game.stillSec < FLIES.stillSec || gap(fly, hero) > FLIES.catchAt) return true;
        game.caught += 1;
        isNew = true;
        return false;
      });
      if (game.caught >= FLIES.need) return won(game.sec <= 28 ? 3 : game.sec <= 50 ? 2 : 1);
      return isNew ? going(`${game.caught}/${FLIES.need}`) : GOING;
    }
    case 'bird': {
      if (game.flySec > 0) {
        game.flySec = Math.max(0, game.flySec - dt);
        return GOING;
      }
      const d = gap(hero, game.at);
      game.lonelySec = d > BIRD.lonelyAt ? game.lonelySec + dt : 0;
      if (game.lonelySec >= BIRD.lonelySec) return MISSED;
      if (d > BIRD.nearAt) return GOING;
      if (game.hops >= BIRD.hops) return won(3);
      game.hops += 1;
      game.from = game.at;
      game.at = findPlace(game.at, BIRD.hopPx, world, rng, game.hops > 1 ? game.home : undefined);
      game.flySec = BIRD.flySec;
      return going(game.hops === BIRD.hops ? 'It lands, and stays' : '♪');
    }
    case 'pinecones': {
      if (gap(hero, game.home) > CONES.leaveAt) return MISSED;
      let bonked = 0;
      game.cones = game.cones.filter((c) => {
        c.sec -= dt;
        if (c.sec > 0) return true;
        if (gap(c, hero) <= CONES.radius) bonked += 1;
        return false;
      });
      game.bonks += bonked;
      if (game.bonks > CONES.maxBonks) return MISSED;
      game.nextSec -= dt;
      if (game.nextSec <= 0 && game.thrown < CONES.count) {
        // One at the hero, and later another where they might run
        game.cones.push({ x: hero.x, y: hero.y, sec: CONES.fallSec });
        if (game.thrown >= 4) game.cones.push({ ...at(hero, rng() * Math.PI * 2, 95), sec: CONES.fallSec + 0.15 });
        game.thrown += 1;
        game.nextSec = CONES.everySec;
      }
      if (game.thrown >= CONES.count && game.cones.length === 0) return won(game.bonks === 0 ? 3 : game.bonks <= 2 ? 2 : 1);
      return bonked > 0 ? going('Bonk!', false) : GOING;
    }
    default:
      return GOING;
  }
}

/** Things that are picked with E: pots and toads. Null for a game without any. */
export function getPicks(game: FavorGame): Vec2[] | null {
  const offsets = game.kind === 'riddle' ? POT_AT : game.kind === 'quarrel' ? TOAD_AT : null;
  return offsets && offsets.map((o) => ({ x: game.home.x + o.x, y: game.home.y + o.y }));
}

export function pickThing(game: FavorGame, index: number, rng: Rng): FavorTurn {
  if (game.kind === 'quarrel') return index === game.ownerAt ? won(3) : won(1);
  if (game.kind !== 'riddle') return GOING;
  if (index === game.right) return won(game.tries === 0 ? 3 : game.tries === 1 ? 2 : 1);
  const { pots, right } = makeRiddle(rng);
  Object.assign(game, { pots, right, tries: game.tries + 1 });
  return going(FAVOR_MAP.riddle.missed, false);
}

/** One line for the tracker. */
export function describeFavor(game: FavorGame): string {
  switch (game.kind) {
    case 'kite': return `Grabbed the string ${game.grabs}/${KITE.grabs} times`;
    case 'egg': return game.cracks === 0 ? 'Carry the egg to the nest' : `Carry the egg to the nest (${game.cracks} ${game.cracks === 1 ? 'crack' : 'cracks'})`;
    case 'riddle': return 'Only one pot tells the truth';
    case 'fireflies': return `Stand still. Fireflies ${game.caught}/${FLIES.need}`;
    case 'bird': return game.hops >= BIRD.hops ? 'See what the robin has found' : 'Follow the robin';
    case 'pinecones': return `Dodge! ${CONES.count - game.thrown} left, ${game.bonks} ${game.bonks === 1 ? 'bonk' : 'bonks'}`;
    case 'quarrel': return `It is ${game.quarrel.thing}. ${game.quarrel.clue}`;
  }
}

/** Dust for a favor. Three stars are worth twice one. */
export const getFavorDust = (act: ActId, stars: 1 | 2 | 3): number => Math.round((7 + act * 3) * (0.5 + stars * 0.5));

/** Two hungry somebodies who smelled the egg. They belong to the favor, not to the run. */
export function createEggSniffers(favor: Favor, at: Vec2, heroLevel: number, tier: WorldTier): MobEntity[] {
  const ground = getGroundAt(favor.act, favor);
  return [0, 1].map((i) =>
    createCompanyFoe(
      {
        id: `${favor.key}-sniffer-${i + 1}`,
        kind: EVENT_FOES[favor.act].robbers[i][0],
        name: 'Egg Sniffer',
        level: ground.level,
        hp: ground.foeHp * 0.7,
        at: { x: at.x + (i === 0 ? -95 : 95), y: at.y + (i === 0 ? 40 : -40) },
        extras: { eventId: favor.key, isSummon: true, wildRank: 'helper' },
      },
      heroLevel,
      tier,
    ),
  );
}

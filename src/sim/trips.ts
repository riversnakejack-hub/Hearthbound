import { SOUVENIR_CHANCE, SOUVENIR_MAP, SOUVENIRS, TRIP_DUST, TRIP_FOLK, TRIP_MAP, TRIP_MINUTES, TRIP_SLOTS, TRIPS, type TripDef, type TripFolk, type TripLength } from '../data/trips';
import { isFriend } from './favors';
import { createRng, type Rng } from './rng';
import type { ActId, CodexState, FavorState, ResidentId, TripFolkId, TripHaul, TripId, TripRun, TripState } from './types';

export const createTripState = (): TripState => ({ away: [], done: 0, seq: 0, souvenirs: [] });

/** What the board has to know about the hero. */
export interface TripWorld {
  residents: readonly ResidentId[];
  favors: FavorState;
  codex: Pick<CodexState, 'killsByKind'>;
  act2Open: boolean;
  act3Open: boolean;
}

export function getTripFolk(world: Pick<TripWorld, 'residents' | 'favors'>): TripFolk[] {
  return TRIP_FOLK.filter(({ id }) => (id === 'cook' || id === 'fisher' || id === 'peddler' ? world.residents.includes(id) : isFriend(world.favors, id)));
}

/** The board goes up with the first person who could go anywhere. */
export const hasTripBoard = (world: Pick<TripWorld, 'residents' | 'favors'>): boolean => getTripFolk(world).length > 0;

export const isAway = (trips: TripState, who: TripFolkId): boolean => trips.away.some((run) => run.who === who);

export const getTripSlots = (done: number): number => TRIP_SLOTS.findLast((s) => done >= s.from)?.slots ?? TRIP_SLOTS[0].slots;

const isOpen = (trip: TripDef, world: TripWorld): boolean =>
  (trip.act === 1 || (trip.act === 2 ? world.act2Open : world.act3Open)) && (!trip.after || (world.codex.killsByKind[trip.after.kind] ?? 0) > 0);

/** One of each length, and one more. They change each time somebody sets off, never by themselves. */
export function getTripOffers(trips: TripState, world: TripWorld): TripDef[] {
  const rng = createRng((trips.seq * 0x9e3779b1 + 0x2f6e2b1) >>> 0);
  const open = TRIPS.filter((t) => isOpen(t, world) && !trips.away.some((run) => run.tripId === t.id));
  const pick = (list: readonly TripDef[]) => list[Math.floor(rng() * list.length) % Math.max(1, list.length)];
  const offers: TripDef[] = [];
  for (const length of ['short', 'medium', 'long', null] as const) {
    const trip = pick(open.filter((t) => !offers.includes(t) && (length === null || t.length === length)));
    if (trip) offers.push(trip);
  }
  const order: TripLength[] = ['short', 'medium', 'long'];
  return offers.sort((a, b) => order.indexOf(a.length) - order.indexOf(b.length));
}

/** Everything is settled the moment they leave, so looking again never changes it. */
function rollHaul(trip: TripDef, suits: boolean, more: number, souvenirs: readonly string[], rng: Rng): TripHaul {
  const roll = rng();
  // Somebody who knows their business always comes home proud
  const went = suits ? (roll < 0.5 ? 'splendid' : 'well') : roll < 0.15 ? 'splendid' : roll < 0.7 ? 'well' : 'odd';
  const mult = (went === 'splendid' ? 1.5 : went === 'well' ? 1 : 0.6) * more;
  const [least, most] = TRIP_DUST[trip.length];
  const some = (n: number) => Math.max(1, Math.round(n * mult));
  const big = trip.length === 'long' ? 3 : trip.length === 'medium' ? 2 : 1;
  const missing = SOUVENIRS.filter((s) => s.act === trip.act && !souvenirs.includes(s.id));
  const findsOne = rng() < SOUVENIR_CHANCE[trip.length] * (went === 'splendid' ? 1.5 : 1) && missing.length > 0;
  return {
    went,
    dust: some(least + (most - least) * rng()),
    ...(trip.seeds ? { seeds: { id: trip.seeds, count: some(big) } } : {}),
    ...(trip.fish ? { fish: { id: trip.fish, count: some(big + 1) } } : {}),
    ...(trip.timber ? { timber: some(trip.timber) } : {}),
    ...(trip.amber ? { amber: some(trip.amber) } : {}),
    ...(trip.bait ? { bait: some(6) } : {}),
    ...(trip.key && rng() < trip.key * mult ? { key: true as const } : {}),
    ...(findsOne ? { souvenir: missing[Math.floor(rng() * missing.length)].id } : {}),
  };
}

/** Sends somebody off. Null when they cannot go. `pace` below 1 brings them home sooner. */
export function sendOnTrip(trips: TripState, world: TripWorld, tripId: TripId, who: TripFolkId, nowMs: number, seed: number, pace = 1, isBestFriend = false): TripState | null {
  const folk = getTripFolk(world).find((f) => f.id === who);
  const trip = getTripOffers(trips, world).find((t) => t.id === tripId);
  if (!folk || !trip || isAway(trips, who) || trips.away.length >= getTripSlots(trips.done)) return null;
  const seq = trips.seq + 1;
  const haul = rollHaul(trip, folk.skill === trip.skill || isBestFriend, isBestFriend ? 1.25 : 1, [...trips.souvenirs, ...trips.away.flatMap((r) => r.haul.souvenir ?? [])], createRng((seed ^ (seq * 0x85ebca6b)) >>> 0));
  const run: TripRun = { id: seq, tripId, who, startedMs: nowMs, endsMs: nowMs + Math.round(TRIP_MINUTES[trip.length] * 60_000 * pace), haul };
  return { ...trips, seq, away: [...trips.away, run] };
}

export const isHome = (run: TripRun, nowMs: number): boolean => nowMs >= run.endsMs;
export const countTripsHome = (trips: TripState, nowMs: number): number => trips.away.filter((run) => isHome(run, nowMs)).length;

/** They wait by the board until the hero has time for the story. */
export function welcomeHome(trips: TripState, runId: number, nowMs: number): { trips: TripState; run: TripRun; story: string } | null {
  const run = trips.away.find((r) => r.id === runId);
  if (!run || !isHome(run, nowMs)) return null;
  const { souvenir, went } = run.haul;
  const trip = TRIP_MAP[run.tripId];
  const { name } = TRIP_FOLK.find((f) => f.id === run.who)!;
  return {
    trips: {
      ...trips,
      away: trips.away.filter((r) => r !== run),
      done: trips.done + 1,
      souvenirs: souvenir && !trips.souvenirs.includes(souvenir) ? [...trips.souvenirs, souvenir] : trips.souvenirs,
    },
    run,
    story: (went === 'odd' ? trip.odd : trip.good).replaceAll('{who}', name),
  };
}

// ===== Saves =====

const whole = (v: unknown, min: number, max: number): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= min ? Math.min(max, Math.floor(v)) : null);

function cleanHaul(raw: unknown, trip: TripDef): TripHaul | null {
  if (!raw || typeof raw !== 'object') return null;
  const h = raw as Record<string, unknown>;
  const went = h.went === 'splendid' || h.went === 'odd' ? h.went : 'well';
  const pair = <T extends string>(v: unknown, id: T | undefined) => {
    const count = id && v && typeof v === 'object' ? whole((v as { count?: unknown }).count, 1, 20) : null;
    return id && count ? { id, count } : null;
  };
  const seeds = pair(h.seeds, trip.seeds);
  const fish = pair(h.fish, trip.fish);
  const timber = whole(h.timber, 1, 20);
  const amber = whole(h.amber, 1, 20);
  const bait = whole(h.bait, 1, 50);
  return {
    went,
    dust: whole(h.dust, 0, 200) ?? 0,
    ...(seeds ? { seeds } : {}),
    ...(fish ? { fish } : {}),
    ...(timber ? { timber } : {}),
    ...(amber ? { amber } : {}),
    ...(bait ? { bait } : {}),
    ...(h.key === true ? { key: true as const } : {}),
    ...(typeof h.souvenir === 'string' && Object.hasOwn(SOUVENIR_MAP, h.souvenir) ? { souvenir: h.souvenir as TripHaul['souvenir'] } : {}),
  };
}

export function cleanTrips(raw: unknown, nowMs = Date.now()): TripState {
  const clean = createTripState();
  if (!raw || typeof raw !== 'object') return clean;
  const from = raw as Partial<Record<keyof TripState, unknown>>;
  clean.done = whole(from.done, 0, 1e6) ?? 0;
  clean.seq = whole(from.seq, 0, 1e9) ?? 0;
  if (Array.isArray(from.souvenirs)) clean.souvenirs = SOUVENIRS.filter((s) => (from.souvenirs as unknown[]).includes(s.id)).map((s) => s.id);
  for (const entry of Array.isArray(from.away) ? from.away : []) {
    if (!entry || typeof entry !== 'object') continue;
    const { id, tripId, who, startedMs, endsMs, haul } = entry as Record<string, unknown>;
    const trip = typeof tripId === 'string' && Object.hasOwn(TRIP_MAP, tripId) ? TRIP_MAP[tripId as TripId] : null;
    const folk = TRIP_FOLK.find((f) => f.id === who);
    const key = whole(id, 1, 1e9);
    if (!trip || !folk || !key || clean.away.some((r) => r.id === key || r.who === folk.id) || clean.away.length >= 4) continue;
    const cleaned = cleanHaul(haul, trip);
    if (!cleaned) continue;
    // A clock that was set back must not keep anybody away for a year
    const latest = nowMs + TRIP_MINUTES[trip.length] * 60_000;
    const ends = Math.min(whole(endsMs, 0, 1e15) ?? 0, latest);
    clean.away.push({ id: key, tripId: trip.id, who: folk.id, startedMs: Math.min(whole(startedMs, 0, 1e15) ?? 0, ends), endsMs: ends, haul: cleaned });
    clean.seq = Math.max(clean.seq, key);
  }
  return clean;
}

/** Which acts a hero can send people to. */
export const getTripActs = (world: TripWorld): ActId[] => [1, ...(world.act2Open ? [2 as const] : []), ...(world.act3Open ? [3 as const] : [])];

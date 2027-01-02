import { describe, expect, it } from 'vitest';
import { RESIDENTS } from '../data/camp';
import { FAVORS, FRIEND_AT } from '../data/favors';
import { SKILLS, SOUVENIRS, TRIP_FOLK, TRIP_MINUTES, TRIPS } from '../data/trips';
import { ACT_IDS, type TripRun, type TripState } from './types';
import { cleanTrips, countTripsHome, createTripState, getTripFolk, getTripOffers, getTripSlots, hasTripBoard, sendOnTrip, welcomeHome, type TripWorld } from './trips';

const world: TripWorld = {
  residents: ['cook', 'fisher', 'peddler', 'board'],
  favors: { helped: Object.fromEntries(FAVORS.map((f) => [f.id, FRIEND_AT])) },
  codex: { killsByKind: Object.fromEntries(TRIPS.flatMap((t) => (t.after ? [[t.after.kind, 1]] : []))) },
  act2Open: true,
  act3Open: true,
};
const fresh: TripWorld = { residents: [], favors: { helped: {} }, codex: { killsByKind: {} }, act2Open: false, act3Open: false };
const NOW = 1_800_000_000_000;

const sendAnyone = (trips: TripState, seed: number, now = NOW): TripState => {
  const offer = getTripOffers(trips, world)[seed % 3];
  const who = getTripFolk(world).find((f) => !trips.away.some((r) => r.who === f.id))!;
  return sendOnTrip(trips, world, offer.id, who.id, now, seed)!;
};

describe('the story board', () => {
  it('goes up with the first person who could go somewhere', () => {
    expect(hasTripBoard(fresh)).toBe(false);
    expect(hasTripBoard({ ...fresh, residents: ['board'] })).toBe(false);
    expect(hasTripBoard({ ...fresh, residents: ['cook'] })).toBe(true);
    expect(hasTripBoard({ ...fresh, favors: { helped: { kite: FRIEND_AT } } })).toBe(true);
    expect(getTripFolk(world)).toHaveLength(TRIP_FOLK.length);
    expect(TRIP_FOLK).toHaveLength(RESIDENTS.length - 1 + FAVORS.length);
  });

  it('only offers places the hero has opened up', () => {
    for (let seq = 0; seq < 60; seq++) {
      const offers = getTripOffers({ ...createTripState(), seq }, fresh);
      expect(offers.length).toBeGreaterThan(1);
      for (const o of offers) expect([o.act, o.after]).toEqual([1, undefined]);
      const all = getTripOffers({ ...createTripState(), seq }, world);
      expect(new Set(all.map((o) => o.id)).size).toBe(4);
      expect(new Set(all.map((o) => o.length)).size).toBe(3);
    }
  });

  it('never repeats itself by chance alone: looking twice shows the same', () => {
    expect(getTripOffers(createTripState(), world)).toEqual(getTripOffers(createTripState(), world));
  });

  it('settles everything when they leave, and pays when they are home', () => {
    const sent = sendAnyone(createTripState(), 5);
    const [run] = sent.away;
    expect(sendAnyone(createTripState(), 5)).toEqual(sent);
    expect(welcomeHome(sent, run.id, run.endsMs - 1)).toBeNull();
    expect(countTripsHome(sent, run.endsMs - 1)).toBe(0);
    const back = welcomeHome(sent, run.id, run.endsMs + 9e9)!;
    expect(back.trips).toMatchObject({ away: [], done: 1, seq: 1 });
    expect(back.story).not.toContain('{who}');
    expect(back.run.haul.dust).toBeGreaterThan(0);
    expect(welcomeHome(back.trips, run.id, run.endsMs + 9e9)).toBeNull();
  });

  it('sends nobody twice, and no more than there is room for', () => {
    let trips = sendAnyone(createTripState(), 1);
    expect(sendOnTrip(trips, world, getTripOffers(trips, world)[0].id, trips.away[0].who, NOW, 1)).toBeNull();
    trips = sendAnyone(trips, 2);
    expect(trips.away).toHaveLength(getTripSlots(0));
    expect(sendOnTrip(trips, world, getTripOffers(trips, world)[0].id, 'bird', NOW, 1)).toBeNull();
    expect([getTripSlots(8), getTripSlots(25), getTripSlots(999)]).toEqual([3, 4, 4]);
  });

  it('is never worth more than playing', () => {
    // Dust an hour, for the best person on every trip
    for (const [length, atMost] of [['short', 75], ['medium', 30], ['long', 16]] as const) {
      for (const trip of TRIPS.filter((t) => t.length === length)) {
        const who = TRIP_FOLK.find((f) => f.skill === trip.skill)!.id;
        let dust = 0;
        for (let seed = 0; seed < 60; seed++) {
          const seq = Array.from({ length: 400 }, (_, n) => n).find((n) => getTripOffers({ ...createTripState(), seq: n }, world).some((o) => o.id === trip.id))!;
          dust += sendOnTrip({ ...createTripState(), seq }, world, trip.id, who, NOW, seed)!.away[0].haul.dust;
        }
        expect(dust / 60 / (TRIP_MINUTES[length] / 60), trip.id).toBeLessThan(atMost);
      }
    }
  });

  it('goes better with somebody who knows their business', () => {
    const went = (suits: boolean) => {
      let odd = 0;
      for (let seed = 0; seed < 200; seed++) {
        const trips = { ...createTripState(), seq: seed };
        const offer = getTripOffers(trips, world)[0];
        const who = TRIP_FOLK.find((f) => (f.skill === offer.skill) === suits)!.id;
        if (sendOnTrip(trips, world, offer.id, who, NOW, seed)!.away[0].haul.went === 'odd') odd += 1;
      }
      return odd;
    };
    expect(went(true)).toBe(0);
    expect(went(false)).toBeGreaterThan(30);
  });

  it('brings every souvenir home in the end, and none twice', () => {
    let trips = createTripState();
    let now = NOW;
    let rounds = 0;
    const found: string[] = [];
    while (trips.souvenirs.length < SOUVENIRS.length && rounds < 600) {
      while (trips.away.length < getTripSlots(trips.done)) trips = sendAnyone(trips, rounds * 7 + trips.away.length, now);
      now += 9 * 3600_000;
      for (const run of [...trips.away] as TripRun[]) {
        const back = welcomeHome(trips, run.id, now)!;
        if (run.haul.souvenir) found.push(run.haul.souvenir);
        trips = back.trips;
      }
      rounds += 1;
    }
    expect(trips.souvenirs).toHaveLength(SOUVENIRS.length);
    expect(new Set(found).size).toBe(found.length);
    expect(rounds).toBeLessThan(60);
  });

  it('has somebody for every kind of trip, and four souvenirs an act', () => {
    for (const skill of Object.keys(SKILLS)) {
      expect(TRIP_FOLK.some((f) => f.skill === skill), skill).toBe(true);
      expect(TRIPS.some((t) => t.skill === skill), skill).toBe(true);
    }
    for (const act of ACT_IDS) expect(SOUVENIRS.filter((s) => s.act === act)).toHaveLength(4);
  });

  it('comes back from a save, and shrugs off nonsense', () => {
    const trips = { ...sendAnyone(sendAnyone(createTripState(), 3), 4), done: 9, souvenirs: ['left_sock' as const] };
    expect(cleanTrips(JSON.parse(JSON.stringify(trips)), NOW)).toEqual(trips);
    expect(cleanTrips(undefined)).toEqual(createTripState());
    expect(cleanTrips({ away: [{ id: 1, tripId: 'moon', who: 'cook' }, 4, { id: 2, tripId: 'owl_post', who: 'cook' }], done: -4, souvenirs: ['gold', 'left_sock'] })).toMatchObject({ away: [], done: 0, souvenirs: ['left_sock'] });
    // The clock was set back a year
    const late = cleanTrips(JSON.parse(JSON.stringify(trips)), NOW - 365 * 864e5);
    for (const run of late.away) expect(run.endsMs - (NOW - 365 * 864e5)).toBeLessThanOrEqual(TRIP_MINUTES.long * 60_000);
  });
});

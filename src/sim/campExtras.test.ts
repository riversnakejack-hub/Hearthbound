import { describe, expect, it } from 'vitest';
import { FISH_MAP, RESIDENTS } from '../data/camp';
import { MOST_PARCELS, PARCEL_SPOTS, PARCELS, REST } from '../data/daily';
import { HARBOR, KEEP_FISH } from '../data/harbor';
import { SEED_MAP } from '../data/housing';
import { SNAIL_CAMP_POS } from '../data/mount';
import { COMPANIONS } from '../data/storyQuests';
import { GUEST_OFFSET } from './favors';
import { PET_FIND_EVERY, PET_SPOTS, PETS, TREATS_NEEDED } from '../data/pets';
import { TRIPS } from '../data/trips';
import { ACT2_HEIGHT, ACT2_WIDTH, createAct2WorldMobs, resolveAct2WorldPosition } from './act2World';
import { ACT3_HEIGHT, ACT3_WIDTH, createAct3WorldMobs, resolveAct3WorldPosition } from './act3World';
import { ACT_HOMES } from './actHomes';
import { HEART_IDS, HEARTS, MOST_HEARTS } from '../data/hearts';
import { describeHaul, isBestFriend, packParcel, putAway, runCampAction } from './campActions';
import { createCampState, sanitizeCamp, startCampRun } from './campLife';
import { resolveWorldPosition } from './collision';
import { cleanDaily, countDays, createDailyState, getDay, openParcel, restUp, spendRest } from './daily';
import { applyHarbor, canRepair, cleanHarbor, createHarborState, dealPiles, getRoadSpeed, isTaken, PILES_PER_ACT, repair, sellSpareFish, takePile } from './harbor';
import { cleanPets, countPetKill, createPetState, feedPet, getShyPet, stepPetWalk, walkWith } from './pets';
import { createDefaultSaveState } from './save';
import { createTripState, getTripOffers } from './trips';
import { getTripWorld } from './campActions';
import { ACT_IDS, type ActId, type HeroComputedStats, type PersistentRpgState, type Vec2 } from './types';
import { createAct1WorldMobs, WORLD_HEIGHT, WORLD_WIDTH } from './world';

const DUMMIES = { 1: createAct1WorldMobs, 2: createAct2WorldMobs, 3: createAct3WorldMobs };
const SIZE: Record<ActId, Vec2> = { 1: { x: WORLD_WIDTH, y: WORLD_HEIGHT }, 2: { x: ACT2_WIDTH, y: ACT2_HEIGHT }, 3: { x: ACT3_WIDTH, y: ACT3_HEIGHT } };
const settle = { 1: resolveWorldPosition, 2: resolveAct2WorldPosition, 3: resolveAct3WorldPosition };
const isFree = (act: ActId) => (p: Vec2) => {
  const at = settle[act](p, p, true);
  return Math.hypot(at.x - p.x, at.y - p.y) < 1;
};

describe('the harbor', () => {
  it('is put back together piece by piece, and every piece once', () => {
    let harbor = { ...createHarborState(), timber: 99 };
    let purse = { timber: 99, amber: 99, dust: 999 };
    for (const { id, cost } of HARBOR) {
      expect(canRepair(harbor, id, { timber: cost.timber, amber: cost.amber - 1, dust: cost.dust })).toBe(false);
      const done = repair(harbor, id, purse)!;
      expect(purse.timber - done.purse.timber).toBe(cost.timber);
      expect(done.harbor.timber).toBe(done.purse.timber);
      ({ harbor, purse } = done);
      expect(repair(harbor, id, purse)).toBeNull();
    }
    expect(harbor.fixed).toHaveLength(HARBOR.length);
    const base = { xpBonusPct: 0, magicFind: 0 } as HeroComputedStats;
    expect(applyHarbor(base, harbor)).toMatchObject({ xpBonusPct: 0.05, magicFind: 0.15 });
    expect(applyHarbor(base, undefined)).toBe(base);
    expect([getRoadSpeed(harbor, false), getRoadSpeed(harbor, true)]).toEqual([1.12, 1]);
  });

  it('finds wood and amber on free ground in every act, the same for the whole run', () => {
    for (const act of ACT_IDS) {
      for (const seed of [1, 77, 4242, 99999]) {
        const piles = dealPiles(act, seed, SIZE[act], ACT_HOMES[act].pos, isFree(act));
        expect(piles, `act ${act}, seed ${seed}`).toHaveLength(PILES_PER_ACT);
        expect(dealPiles(act, seed, SIZE[act], ACT_HOMES[act].pos, isFree(act))).toEqual(piles);
      }
    }
  });

  it('is affordable in a handful of runs', () => {
    const need = HARBOR.reduce((sum, h) => ({ timber: sum.timber + h.cost.timber, amber: sum.amber + h.cost.amber }), { timber: 0, amber: 0 });
    // Half an act's piles are of each kind, and they hold one and a half on average
    const perRun = (PILES_PER_ACT / 2) * 1.5;
    expect(need.timber / perRun).toBeLessThan(12);
    expect(need.amber / perRun).toBeLessThan(10);
  });

  it('gives each pile once a run', () => {
    const [pile] = dealPiles(1, 5, SIZE[1], ACT_HOMES[1].pos, isFree(1));
    const once = takePile(createHarborState(), 1, 5, pile);
    expect(once.timber).toBe(pile.count);
    expect(takePile(once, 1, 5, pile)).toBe(once);
    expect([isTaken(once, 1, 5, pile.id), isTaken(once, 1, 6, pile.id)]).toEqual([true, false]);
    expect(cleanHarbor(JSON.parse(JSON.stringify(once)))).toEqual(once);
    expect(cleanHarbor({ fixed: ['moon', 'bakery'], timber: -2, gathered: { 1: { seed: 'x' }, 2: { seed: 4, taken: [1, 1, 99] } } })).toEqual({ fixed: ['bakery'], timber: 0, gathered: { 2: { seed: 4, taken: [1] } } });
  });

  it('buys spare fish, and never the last few or one with a name', () => {
    const camp = { ...createCampState(), fish: { puddle_minnow: KEEP_FISH + 6, old_whiskers: 9, moonback_carp: 2 } };
    const sold = sellSpareFish(camp);
    expect(sold).toMatchObject({ count: 6, dust: 12 });
    expect(sold.camp.fish).toEqual({ puddle_minnow: KEEP_FISH, old_whiskers: 9, moonback_carp: 2 });
    expect(sellSpareFish(sold.camp)).toMatchObject({ count: 0, camp: sold.camp });
  });
});

describe('pets', () => {
  const codex = { killsByKind: Object.fromEntries(PETS.flatMap((p) => p.after.kinds.map((k) => [k, 99]))) };

  it('come one at a time, and stay after three treats', () => {
    let pets = createPetState();
    expect(getShyPet(pets, { killsByKind: {} }, 1)).toBeNull();
    const met: string[] = [];
    for (const act of [1, 3] as const) {
      for (let shy = getShyPet(pets, codex, act); shy; shy = getShyPet(pets, codex, act)) {
        met.push(shy.id);
        for (let i = 1; i <= TREATS_NEEDED; i++) {
          const fed = feedPet(pets, shy.id);
          expect(fed.isFriend).toBe(i === TREATS_NEEDED);
          pets = fed.pets;
        }
      }
    }
    expect(met).toHaveLength(PETS.length);
    expect(pets.with).toBe(PETS[0].id);
    expect(walkWith(pets, 'saltglass_gull').with).toBe('saltglass_gull');
    expect(walkWith(createPetState(), 'saltglass_gull').with).toBeNull();
    expect(getShyPet(createPetState(), codex, 2)).toEqual(getShyPet(createPetState(), codex, 1));
  });

  it('ask for things that exist', () => {
    for (const { treat, id } of PETS) expect('fish' in treat ? FISH_MAP[treat.fish] : SEED_MAP[treat.crop], id).toBeTruthy();
  });

  it('find something now and then, but only along for the walk', () => {
    expect(countPetKill(createPetState()).finds).toBe(false);
    let pets = walkWith({ ...createPetState(), friends: ['slimeling'] }, 'slimeling');
    let finds = 0;
    for (let i = 0; i < PET_FIND_EVERY * 3; i++) {
      const res = countPetKill(pets);
      pets = res.pets;
      if (res.finds) finds += 1;
    }
    expect(finds).toBe(3);
  });

  it('keep up with the hero without standing in the way', () => {
    let pet = { x: 0, y: 0, facing: 1 };
    const hero = { x: 400, y: 100, facing: 1 };
    for (let i = 0; i < 300; i++) pet = stepPetWalk(pet, hero, 1 / 60).at;
    const gap = Math.hypot(pet.x - hero.x, pet.y - hero.y);
    expect(gap).toBeGreaterThan(30);
    expect(gap).toBeLessThan(100);
    expect(stepPetWalk(pet, { x: 4000, y: 100, facing: 1 }, 1 / 60).at.x).toBeGreaterThan(3900);
  });

  it('come back from a save, and shrug off nonsense', () => {
    const pets = { friends: ['slimeling' as const], fed: { hatchling: 2 }, with: 'slimeling' as const, kills: 7 };
    expect(cleanPets(JSON.parse(JSON.stringify(pets)))).toEqual(pets);
    expect(cleanPets({ friends: ['dragon'], fed: { slimeling: 99, dragon: 1 }, with: 'hatchling', kills: 'x' })).toEqual({ friends: [], fed: { slimeling: TREATS_NEEDED - 1 }, with: null, kills: 0 });
    expect(cleanPets(null)).toEqual(createPetState());
  });
});

describe('a new day', () => {
  it('brings one parcel a day, and keeps three for somebody who was away', () => {
    let daily = countDays(createDailyState(), 20_000);
    expect(daily.parcels).toBe(1);
    expect(countDays(daily, 20_000)).toBe(daily);
    daily = countDays(daily, 20_030);
    expect(daily.parcels).toBe(MOST_PARCELS);
    // The clock was set back
    expect(countDays(daily, 19_000).parcels).toBe(MOST_PARCELS);
    expect(getDay(new Date(2027, 0, 2, 0, 5)) - getDay(new Date(2027, 0, 1, 23, 55))).toBe(1);
  });

  it('packs the same thing however often the game is reloaded, and everything in time', () => {
    let daily = { ...createDailyState(), parcels: 1 };
    expect(openParcel(daily, 9)).toEqual(openParcel(daily, 9));
    const seen = new Set<string>();
    for (let i = 0; i < 120; i++) {
      const res = openParcel({ ...daily, parcels: 1 }, 9)!;
      seen.add(res.parcel.kind);
      daily = res.daily;
    }
    expect(seen.size).toBe(PARCELS.length);
    expect(openParcel({ ...daily, parcels: 0 }, 9)).toBeNull();
  });

  it('turns time away into rest, and rest into XP, up to a limit', () => {
    const hour = 3_600_000;
    const left = { ...createDailyState(), seenMs: 1000 * hour };
    expect(restUp(left, 1000 * hour + 60_000).rest).toBe(0);
    const slept = restUp(left, 1008 * hour);
    expect(slept.rest).toBeCloseTo(8 * REST.perHour);
    expect(restUp(left, 9000 * hour).rest).toBe(REST.most);
    expect(restUp(left, 10 * hour).rest).toBe(0);
    let daily = slept;
    let bonus = 0;
    for (let i = 0; i < 1000; i++) {
      const res = spendRest(daily, 20, 1000);
      bonus += res.bonus;
      daily = res.daily;
    }
    expect(daily.rest).toBe(0);
    expect(bonus).toBeGreaterThan(8 * REST.perHour * 1000 - 12);
    expect(bonus).toBeLessThan(8 * REST.perHour * 1000 + 12);
    expect(cleanDaily({ day: -3, parcels: 88, opened: 2.5, rest: 9, seenMs: 'x' })).toEqual({ day: 0, parcels: MOST_PARCELS, opened: 2, rest: REST.most, seenMs: 0 });
  });
});

describe('asking for things at camp', () => {
  const rich = (): PersistentRpgState => ({ ...createDefaultSaveState(), hearthDust: 1000, sunAmber: 50, harbor: { ...createHarborState(), timber: 50 }, codex: { ...createDefaultSaveState().codex, killsByKind: { grumble_bear: 3, honey_badger: 9, thornback_matriarch: 3, marcus_rattlesnake: 3, mouse_baron: 2, moss_slime: 99 } } });

  it('pays for a repair, and changes nothing when it cannot', () => {
    const rpg = rich();
    const res = runCampAction(rpg, { kind: 'repair', id: 'bakery' }, 0, 1);
    expect(res.ok).toBe(true);
    expect(res.patch).toMatchObject({ hearthDust: 1000 - 110, sunAmber: 46, harbor: { fixed: ['bakery'], timber: 42 } });
    expect(runCampAction({ ...rpg, hearthDust: 5 }, { kind: 'repair', id: 'bakery' }, 0, 1)).toMatchObject({ ok: false, patch: {} });
    expect(runCampAction(rpg, { kind: 'sell_fish' }, 0, 1).ok).toBe(false);
  });

  it('feeds a shy one from the right bag', () => {
    const rpg = rich();
    expect(runCampAction(rpg, { kind: 'feed', id: 'slimeling' }, 0, 1).ok).toBe(false);
    const fed = { ...rpg, housing: { ...rpg.housing!, harvests: { ...rpg.housing!.harvests, sunpetal: 2 } } };
    const res = runCampAction(fed, { kind: 'feed', id: 'slimeling' }, 0, 1);
    expect(res.patch.housing!.harvests.sunpetal).toBe(1);
    expect(res.patch.pets!.fed.slimeling).toBe(1);
  });

  it('sends somebody off and puts away what they bring, exactly once', () => {
    let rpg = rich();
    const world = getTripWorld(rpg);
    expect(world.residents.length).toBeGreaterThan(0);
    const who = world.residents.find((r) => r !== 'board') as 'cook';
    const [trip] = getTripOffers(createTripState(), world);
    const sent = runCampAction(rpg, { kind: 'send', tripId: trip.id, who }, 1000, 7);
    expect(sent.ok).toBe(true);
    rpg = { ...rpg, ...sent.patch };
    const [run] = rpg.trips!.away;
    expect(runCampAction(rpg, { kind: 'welcome', runId: run.id }, 1000, 7).ok).toBe(false);
    const back = runCampAction(rpg, { kind: 'welcome', runId: run.id }, run.endsMs, 7);
    expect(back.patch.hearthDust).toBe(1000 + run.haul.dust);
    expect(runCampAction({ ...rpg, ...back.patch }, { kind: 'welcome', runId: run.id }, run.endsMs, 7).ok).toBe(false);
  });

  it('wins hearts with one favorite a run, and best friends travel well', () => {
    let rpg = rich();
    const likes = HEARTS.cook.likes;
    expect(runCampAction(rpg, { kind: 'gift', id: 'cook' }, 0, 1).ok).toBe(false);
    rpg = { ...rpg, housing: { ...rpg.housing!, harvests: { ...rpg.housing!.harvests, [likes]: 9 } } };
    for (let i = 1; i <= MOST_HEARTS; i++) {
      const res = runCampAction(rpg, { kind: 'gift', id: 'cook' }, 0, 1);
      expect(res.ok).toBe(true);
      expect(Boolean(res.banner)).toBe(i === MOST_HEARTS);
      rpg = { ...rpg, ...res.patch };
      expect(runCampAction(rpg, { kind: 'gift', id: 'cook' }, 0, 1).ok).toBe(false);
      rpg = { ...rpg, camp: startCampRun(rpg.camp, [1]) };
    }
    expect(rpg.housing!.harvests[likes]).toBe(9 - MOST_HEARTS);
    expect(sanitizeCamp(JSON.parse(JSON.stringify(rpg.camp))).hearts).toEqual({ cook: MOST_HEARTS });
    expect(isBestFriend(rpg.camp, 'cook')).toBe(true);
    for (const id of HEART_IDS) expect(SEED_MAP[HEARTS[id].likes]).toBeTruthy();
  });

  it('puts every kind of thing where it belongs', () => {
    const rpg = rich();
    const all = putAway(rpg, { dust: 5, seeds: { id: 'sunpetal', count: 2 }, fish: { id: 'puddle_minnow', count: 3 }, timber: 2, amber: 1, bait: 6, key: true });
    expect(all).toMatchObject({ hearthDust: 1005, sunAmber: 51, harbor: { timber: 52 }, chestKeys: { brass: rpg.chestKeys.brass + 1 } });
    expect(all.camp!.fish.puddle_minnow).toBe(3);
    expect(all.camp!.angler.bait).toBe(6);
    expect(all.housing!.seeds.sunpetal).toBe((rpg.housing!.seeds.sunpetal ?? 0) + 2);
    for (const { kind } of PARCELS) expect(Object.keys(packParcel(kind, 'sunpetal').goods)).toHaveLength(1);
    expect(describeHaul({ went: 'well', dust: 3, timber: 1 })).toHaveLength(2);
    expect(TRIPS.every((t) => t.good.includes('{who}') && t.odd.includes('{who}'))).toBe(true);
  });

  it('stands clear of everything else that answers to E', () => {
    for (const act of ACT_IDS) {
      const home = ACT_HOMES[act];
      const others: Array<[string, Vec2]> = [
        ...Object.entries(home).filter((e): e is [string, Vec2] => typeof e[1] === 'object' && e[1] !== null && 'x' in e[1]),
        ...RESIDENTS.map((r): [string, Vec2] => [r.id, r.home[act]]),
        ['snail', SNAIL_CAMP_POS[act]],
        ['guest', { x: home.pos.x + GUEST_OFFSET[act].x, y: home.pos.y + GUEST_OFFSET[act].y }],
        ...Object.entries(COMPANIONS).filter(([, f]) => f.home.area === home.area).map(([id, f]): [string, Vec2] => [id, f.home]),
      ];
      const spots: Array<[string, Vec2, number]> = [['parcel', PARCEL_SPOTS[act], 92], ['pet', PET_SPOTS[act], 92], ...(act === 3 ? HARBOR.map((h): [string, Vec2, number] => [h.id, h.at, 120]) : [])];
      for (const [id, at] of others) {
        // The fire, the gate and the well of each camp are far enough from everybody who lives there
        for (const [other, p] of others) if (other !== id) expect(Math.hypot(at.x - p.x, at.y - p.y), `${id} and ${other} in act ${act}`).toBeGreaterThan(50);
      }
      // These two are as big as a hut, and must not hide anybody
      const dummy = DUMMIES[act]().find((m) => m.isDummy)!;
      for (const big of ['vowShrine', 'marketStall'] as const) {
        expect(isFree(act)(home[big]), `${big} in act ${act}`).toBe(true);
        for (const [other, p] of [...others, ['dummy', dummy] as [string, Vec2], ...spots.map((s): [string, Vec2] => [s[0], s[1]])]) {
          if (other !== big) expect(Math.hypot(home[big].x - p.x, home[big].y - p.y), `${big} and ${other} in act ${act}`).toBeGreaterThan(105);
        }
      }
      for (const [id, at, room] of spots) {
        expect(isFree(act)(at), `${id} in act ${act}`).toBe(true);
        for (const [other, p] of [...others, ...spots.filter((s) => s[0] !== id).map((s): [string, Vec2] => [s[0], s[1]])]) {
          expect(Math.hypot(at.x - p.x, at.y - p.y), `${id} and ${other} in act ${act}`).toBeGreaterThan(room);
        }
      }
    }
  });
});

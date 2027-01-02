import { describe, expect, it } from 'vitest';
import { GIANT_MIN_LEVEL, GIANTS } from '../data/giants';
import { ACT_HOMES } from './actHomes';
import { canStroll, cleanGiants, createGiant, createGiantState, getGiantOut, isGiant, stepGiant } from './giants';
import { givesUpChase } from './encounters';
import { createRng } from './rng';
import { dealWilds } from './wilds';
import type { MobEntity } from './types';

const open = { level: 20, act1Completed: true, act2Completed: true };

describe('giants', () => {
  it('walk one at a time, wait to be found, and take a day off in between', () => {
    expect(getGiantOut({ ...open, level: GIANT_MIN_LEVEL - 1 }, 5)).toBeNull();
    expect(getGiantOut({ ...open, giants: createGiantState() }, 5)).toBe(GIANTS[0]);
    // Still the same one weeks later
    expect(getGiantOut({ ...open, giants: createGiantState() }, 40)).toBe(GIANTS[0]);
    expect(getGiantOut({ ...open, giants: { beaten: 1, day: 5 } }, 5)).toBeNull();
    expect(getGiantOut({ ...open, giants: { beaten: 1, day: 5 } }, 6)).toBe(GIANTS[1]);
    const met = new Set(Array.from({ length: GIANTS.length }, (_, beaten) => getGiantOut({ ...open, giants: { beaten, day: 1 } }, 9)!.id));
    expect(met.size).toBe(GIANTS.length);
  });

  it('stay in acts the hero can reach', () => {
    for (let beaten = 0; beaten < 12; beaten += 1) expect(getGiantOut({ ...open, level: 9, act1Completed: false, act2Completed: false, giants: { beaten, day: 1 } }, 9)!.act).toBe(1);
  });

  it('stand on open ground far from camp, and never count toward clearing an act', () => {
    for (const def of GIANTS) {
      for (const seed of [1, 99, 4321]) {
        const giant = createGiant(def, [], [], 12, 'adventurer', seed);
        const home = ACT_HOMES[def.act];
        expect(Math.hypot(giant.x - home.pos.x, giant.y - home.pos.y)).toBeGreaterThan(home.safeRadius);
        expect(isGiant(giant)).toBe(true);
        expect(createGiant(def, [], [], 12, 'adventurer', seed)).toEqual(giant);
      }
    }
  });

  it('never stand on top of another strong foe, and can walk their round', () => {
    for (const act of [1, 2, 3] as const) {
      for (let seed = 1; seed < 20; seed += 1) {
        const wilds = dealWilds(act, 14, 'adventurer', seed);
        const giant = createGiant(GIANTS.find((g) => g.act === act)!, wilds.mobs, wilds.events, 14, 'adventurer', seed);
        for (const m of wilds.mobs.filter((x) => x.isElite)) expect(Math.hypot(m.homeX - giant.homeX, m.homeY - giant.homeY), `act ${act}, run ${seed}, ${m.name}`).toBeGreaterThan(240);
        for (const p of giant.patrol!.points) expect(canStroll(act, giant, p)).toBe(true);
      }
    }
  });

  it('warn before every move, and each can be walked out of', () => {
    const mob = { ...createGiant(GIANTS[0], [], [], 12, 'cozy', 3), x: 0, y: 0 } as MobEntity;
    const rng = createRng(4);
    const names = new Set<string>();
    for (const hero of [{ x: 60, y: 0 }, { x: 400, y: 0 }]) {
      for (let t = 0; t < 40; t += 0.1) {
        const move = stepGiant(mob, hero, 0.1, rng);
        if (!move) continue;
        names.add(move.name);
        for (const s of move.spots) {
          const inside = move.radius - Math.hypot(s.x - hero.x, s.y - hero.y);
          // A hero walks at least 200 a second, and needs a moment to see it
          expect(s.warnSec - 0.45).toBeGreaterThan(Math.max(0, inside) / 200);
        }
      }
    }
    expect(names.size).toBe(3);
    expect(stepGiant(mob, { x: 3000, y: 0 }, 99, rng)).toBeNull();
  });

  it('stay in the fight when a hero shoots from far away', () => {
    const giant = createGiant(GIANTS[2], [], [], 17, 'cozy', 3);
    expect(givesUpChase(giant, 1200, 450)).toBe(false);
    expect(givesUpChase(giant, 100, 950)).toBe(true);
  });

  it('come back from a save', () => {
    expect(cleanGiants({ beaten: 3, day: 20000 })).toEqual({ beaten: 3, day: 20000 });
    expect(cleanGiants({ beaten: -1, day: 'x' })).toEqual(createGiantState());
    expect(cleanGiants(null)).toEqual(createGiantState());
  });
});

describe('giants and camps', () => {
  it('never walk where they could see a hero resting', () => {
    for (const giant of GIANTS) {
      const camp = ACT_HOMES[giant.act].pos;
      for (let run = 0; run < 25; run += 1) {
        const mob = createGiant(giant, [], [], 8, 'heroic', run * 977);
        for (const p of [{ x: mob.homeX, y: mob.homeY }, ...(mob.patrol?.points ?? [])]) expect(Math.hypot(p.x - camp.x, p.y - camp.y)).toBeGreaterThan(700);
      }
    }
  });
});

import { isOnMainland } from './act3Shore';
import { ACT3_OBSTACLES, resolveAct3WorldPosition } from './act3World';
import { describe, expect, it } from 'vitest';
import { FISH, FISHING_SPOTS, HUNT, MEALS, RESIDENTS } from '../data/camp';
import { ACT2_OBSTACLES, isInShallowWater, resolveAct2WorldPosition } from './act2World';
import { createDefaultCodex, recordCodexKill, recordNamedElite } from './bounties';
import {
  applyMeal,
  BITE_SEC,
  BITES_PER_SPOT,
  canCook,
  castLine,
  cookMeal,
  createCampState,
  dealStall,
  finishHunt,
  getBitesLeft,
  getHuntOffers,
  getMealFlaskMult,
  getResidents,
  isBiteOver,
  isBiting,
  landCatch,
  markWanted,
  rollCatch,
  sanitizeCamp,
  startCampRun,
} from './campLife';
import { isInCreekWater, resolveWorldPosition } from './collision';
import { createRng } from './rng';
import { createDefaultSaveState } from './save';
import { parseRpgSaveWithZod } from './saveSchema';
import { ACT1_OBSTACLES } from './world';
import { dealWilds, getFoeHit } from './wilds';

describe('who lives in camp', () => {
  it('fills up as the hero sets people free', () => {
    let codex = createDefaultCodex();
    expect(getResidents(codex)).toEqual([]);
    codex = recordCodexKill(codex, 'elder_bramble_slime');
    expect(getResidents(codex)).toEqual(['cook']);
    codex = recordNamedElite(codex, 'auntie_hiss');
    codex = recordCodexKill(recordCodexKill(codex, 'thornback_matriarch'), 'mouse_baron');
    expect(getResidents(codex)).toHaveLength(RESIDENTS.length);
  });

  it('gives everybody room to stand, in both acts', () => {
    for (const act of [1, 2] as const) {
      const homes = RESIDENTS.map((r) => r.home[act]);
      homes.forEach((a, i) => homes.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(90)));
    }
  });
});

describe('fishing', () => {
  it('puts every spot where the hero can stand, with water in reach', () => {
    for (const spot of FISHING_SPOTS) {
      const at = (spot.act === 1 ? resolveWorldPosition : spot.act === 2 ? resolveAct2WorldPosition : resolveAct3WorldPosition)(spot, spot, false);
      expect(Math.hypot(at.x - spot.x, at.y - spot.y), spot.id).toBeLessThan(1);
      expect(Math.hypot(spot.water.x - spot.x, spot.water.y - spot.y), spot.id).toBeLessThan(110);
      const isWet = (p: { x: number; y: number }) => (spot.act === 1 ? isInCreekWater(p.x, p.y) : spot.act === 2 ? isInShallowWater(p, new Set()) : !isOnMainland(p));
      expect([isWet(spot), isWet(spot.water)], spot.id).toEqual([false, true]);
      const rocks = { 1: ACT1_OBSTACLES, 2: ACT2_OBSTACLES, 3: ACT3_OBSTACLES }[spot.act];
      expect(rocks.every((o) => Math.hypot(o.x - spot.water.x, o.y - spot.water.y) > o.radius), spot.id).toBe(true);
    }
  });

  it('bites once, after any nibbles, and lets go again', () => {
    const rng = createRng(4);
    for (let i = 0; i < 200; i++) {
      const line = castLine(rng);
      expect(line.nibbles.every((n) => n + 0.3 < line.biteAt)).toBe(true);
      expect(line.biteAt).toBeLessThan(5.3);
      expect(isBiting(line)).toBe(false);
      line.sec = line.biteAt + 0.1;
      expect(isBiting(line)).toBe(true);
      line.sec = line.biteAt + BITE_SEC;
      expect(isBiting(line) || !isBiteOver(line)).toBe(false);
    }
  });

  it('catches the fish of its own act, about as often as written', () => {
    for (const act of [1, 2] as const) {
      const here = FISH.filter((f) => f.act === act);
      expect(here.reduce((sum, f) => sum + f.chance, 0)).toBeCloseTo(1);
      const rng = createRng(act);
      const tally: Record<string, number> = {};
      for (let i = 0; i < 4000; i++) {
        const got = rollCatch(act, rng);
        const id = got.kind === 'fish' ? got.id : got.kind;
        tally[id] = (tally[id] ?? 0) + 1;
        if (got.kind === 'fish') {
          const { cm } = here.find((f) => f.id === got.id)!;
          expect(got.cm).toBeGreaterThanOrEqual(cm[0]);
          expect(got.cm).toBeLessThanOrEqual(cm[1]);
        }
      }
      for (const f of here) expect(tally[f.id] / 4000).toBeCloseTo(f.chance * 0.89, 1);
    }
  });

  it('keeps the biggest one and uses up the spot', () => {
    let camp = createCampState();
    camp = landCatch(camp, 'fish-1-creek', { kind: 'fish', id: 'speckled_trout', cm: 40 }).camp;
    const second = landCatch(camp, 'fish-1-creek', { kind: 'fish', id: 'speckled_trout', cm: 51 });
    expect(second.isRecord).toBe(true);
    expect(getBitesLeft({ id: 'fish-1-creek' }, second.camp, 2)).toBe(3);
    const third = landCatch(second.camp, 'fish-1-creek', { kind: 'fish', id: 'speckled_trout', cm: 30 });
    expect(third.isRecord).toBe(false);
    expect(third.camp.bestCm.speckled_trout).toBe(51);
    expect(third.camp.fish.speckled_trout).toBe(3);
    expect(getBitesLeft({ id: 'fish-1-creek' }, third.camp)).toBe(BITES_PER_SPOT - 3);
  });
});

describe('meals', () => {
  it('uses up the fish, and one meal takes the place of the last', () => {
    const camp = { ...createCampState(), fish: { puddle_minnow: 4, moonback_carp: 1 } };
    expect(canCook('trout_supper', camp)).toBe(false);
    expect(cookMeal('trout_supper', camp)).toBe(camp);
    const soup = cookMeal('minnow_soup', camp);
    expect(soup).toMatchObject({ meal: 'minnow_soup', fish: { puddle_minnow: 1 } });
    expect(canCook('minnow_soup', soup)).toBe(false);
    expect(cookMeal('moonback_pie', soup)).toMatchObject({ meal: 'moonback_pie', fish: { puddle_minnow: 0, moonback_carp: 0 } });
  });

  it('every meal does something, and only fish of one act go into it', () => {
    const base = { maxHp: 200, moveSpeedBonus: 0, xpBonusPct: 0, magicFind: 0, critChance: 0.1, damageTakenMult: 1 } as Parameters<typeof applyMeal>[0];
    for (const meal of MEALS) {
      const changed = JSON.stringify(applyMeal(base, meal.id)) !== JSON.stringify(base) || getMealFlaskMult(meal.id) > 1;
      expect(changed, meal.id).toBe(true);
      expect(new Set(Object.keys(meal.recipe).map((id) => FISH.find((f) => f.id === id)!.act)).size).toBe(1);
    }
    expect(applyMeal(base, null)).toBe(base);
  });
});

describe('the hunt board', () => {
  it('offers this run’s named elites and makes one of them harder, once', () => {
    for (const act of [1, 2] as const) {
      const { mobs } = dealWilds(act, 12, 'adventurer', 99);
      const offers = getHuntOffers(mobs, act);
      expect(offers.length).toBeGreaterThan(1);
      const [target] = offers;
      const before = { hp: target.maxHp, hit: getFoeHit(target), traits: target.traits!.length };
      expect(markWanted(mobs, target.id)).toBe(target);
      expect(target.maxHp).toBe(Math.round(before.hp * HUNT.hp));
      expect(getFoeHit(target)).toBeCloseTo(before.hit * HUNT.hit);
      expect(target.traits).toHaveLength(before.traits + 1);
      expect(new Set(target.traits).size).toBe(target.traits!.length);
      expect(markWanted(mobs, target.id)).toBeNull();
    }
  });

  it('deals the same foe back after a reload', () => {
    const [a, b] = [0, 1].map(() => dealWilds(1, 6, 'heroic', 7).mobs);
    const id = getHuntOffers(a, 1)[0].id;
    expect(markWanted(a, id)).toEqual(markWanted(b, id));
  });
});

describe('the stall', () => {
  it('shows three rare pieces for three slots, the same until the next run', () => {
    const wares = dealStall(2, 15, 'ironbark_knight', 1234);
    expect(wares).toEqual(dealStall(2, 15, 'ironbark_knight', 1234));
    expect(wares).not.toEqual(dealStall(2, 15, 'ironbark_knight', 1235));
    expect(new Set(wares.map((i) => i.slot)).size).toBe(3);
    expect(dealStall(2, 15, 'ironbark_knight', 1234, 2).slice(0, 3)).toEqual(wares);
    expect(dealStall(2, 15, 'ironbark_knight', 1234, 2)).toHaveLength(5);
    expect(wares.every((i) => i.rarity === 'rare' && i.itemLevel === 15)).toBe(true);
  });
});

describe('the camp’s memory', () => {
  const full = {
    ...createCampState(),
    met: ['cook' as const],
    fish: { puddle_minnow: 2 },
    bestCm: { puddle_minnow: 9 },
    meal: 'minnow_soup' as const,
    fished: { 'fish-1-creek': 3, 'fish-2-lily': 1 },
    hunts: { 1: { mobId: 'wild-1-auntie_hiss', done: true }, 2: { mobId: 'wild-2-x', done: false } },
    bought: ['stall-1-0', 'stall-2-key'],
  };

  it('starts over only for the act that was restarted, and keeps the fish', () => {
    const next = startCampRun(full, [1]);
    expect(next).toMatchObject({ met: ['cook'], fish: { puddle_minnow: 2 }, meal: null, fished: { 'fish-2-lily': 1 }, bought: ['stall-2-key'] });
    expect(next.hunts).toEqual({ 2: { mobId: 'wild-2-x', done: false } });
    expect(finishHunt(next, 2).hunts[2]?.done).toBe(true);
    expect(finishHunt(next, 1)).toBe(next);
  });

  it('comes back from a save, and shrugs off nonsense', () => {
    expect(sanitizeCamp(JSON.parse(JSON.stringify(full)))).toEqual(full);
    // A hero from before the camp grew
    const { camp: _none, ...old } = createDefaultSaveState();
    expect(parseRpgSaveWithZod(old, createDefaultSaveState())?.camp).toEqual(createCampState());
    expect(sanitizeCamp(undefined)).toEqual(createCampState());
    expect(sanitizeCamp({ met: ['dragon', 3], fish: { puddle_minnow: -4, shark: 2, glass_eel: 'x' }, meal: 'cake', fished: { 'fish-1-creek': 99 }, hunts: [], bought: 'all' })).toEqual({
      ...createCampState(),
      fished: { 'fish-1-creek': 6 },
    });
  });
});

import { FISH_PLAQUES } from '../data/housing';
import { createDefaultHousingState, getNewPlaques } from './housing';
import { describe, expect, it } from 'vitest';
import { FISH, FISH_MAP } from '../data/camp';
import { FISHING_RANKS, LEGEND_PULLS, LEGENDS, MAX_FISHING_SKILL, RODS, WATER_LEVEL } from '../data/fishing';
import { ACT2_HEIGHT, ACT2_WIDTH, resolveAct2WorldPosition } from './act2World';
import { ACT3_HEIGHT, ACT3_WIDTH, resolveAct3WorldPosition } from './act3World';
import { resolveWorldPosition } from './collision';
import {
  buyRod,
  CAST,
  castLine,
  cleanAngler,
  createAngler,
  findFloatSpot,
  findShoalSpot,
  getBiteTable,
  getEscapeChance,
  getLegendChance,
  getRank,
  getSkillGain,
  holdRod,
  isBiteOver,
  isBiting,
  isWaterAt,
  LEGEND_SURE_AFTER,
  noteBite,
  pullLine,
  rollCatch,
  type FishingHour,
  type WaterNow,
} from './fishing';
import { createRng } from './rng';
import { ACT_IDS, type ActId, type AnglerState, type Vec2 } from './types';
import { WORLD_HEIGHT, WORLD_WIDTH } from './world';

const day = (act: ActId, more: Partial<FishingHour> = {}): FishingHour => ({ act, isNight: false, isLowTide: false, inShoal: false, ...more });
const dry: WaterNow = { openedGates: new Set(), sandbarDry: false };
const angler = (more: Partial<AnglerState> = {}): AnglerState => ({ ...createAngler(), ...more });
const SIZE: Record<ActId, Vec2> = { 1: { x: WORLD_WIDTH, y: WORLD_HEIGHT }, 2: { x: ACT2_WIDTH, y: ACT2_HEIGHT }, 3: { x: ACT3_WIDTH, y: ACT3_HEIGHT } };
const settle = { 1: resolveWorldPosition, 2: resolveAct2WorldPosition, 3: resolveAct3WorldPosition };
const isGround = (act: ActId) => (p: Vec2) => {
  const at = settle[act](p, p, true);
  return Math.hypot(at.x - p.x, at.y - p.y) < 2;
};

describe('the line', () => {
  it('bites once, after any nibbles, and lets go again', () => {
    const rng = createRng(4);
    for (let i = 0; i < 300; i++) {
      const line = castLine({ kind: 'boot' }, i % 2 ? 1 : 0.45, rng);
      expect(line.nibbles.every((n) => n > 0.3 && n + 0.3 < line.biteAt)).toBe(true);
      expect(line.biteAt).toBeLessThan(6.5);
      expect(isBiting(line)).toBe(false);
      line.sec = line.biteAt + 0.1;
      expect(isBiting(line)).toBe(true);
      line.sec = line.biteAt + line.biteSec;
      expect(isBiting(line) || !isBiteOver(line)).toBe(false);
      expect(pullLine(line, rng)).toBe(true);
    }
  });

  it('has to be won three times from a fish with a name', () => {
    const rng = createRng(5);
    const line = castLine({ kind: 'fish', id: 'old_whiskers', cm: 150 }, 1, rng);
    let pulls = 1;
    while (!pullLine(line, rng)) {
      pulls += 1;
      expect(line.sec).toBe(0);
      expect(line.biteAt).toBeGreaterThan(0.5);
    }
    expect(pulls).toBe(LEGEND_PULLS);
  });
});

describe('what bites', () => {
  it('is always a fish of these waters at this hour', () => {
    const rng = createRng(9);
    for (const act of ACT_IDS) {
      for (const isNight of [false, true]) {
        for (const isLowTide of act === 3 ? [false, true] : [false]) {
          const hour = day(act, { isNight, isLowTide, inShoal: true });
          expect(getBiteTable(angler(), hour).reduce((n, f) => n + f.chance, 0)).toBeCloseTo(1);
          for (let i = 0; i < 800; i++) {
            const got = rollCatch(angler({ skill: 300 }), hour, rng);
            if (got.kind !== 'fish') continue;
            const fish = FISH_MAP[got.id];
            expect(fish.act).toBe(act);
            expect(got.cm).toBeGreaterThanOrEqual(fish.cm[0]);
            expect(got.cm).toBeLessThanOrEqual(fish.cm[1]);
            if (fish.when === 'night') expect(isNight).toBe(true);
            if (fish.when === 'low tide') expect(isLowTide).toBe(true);
            if (fish.when === 'high tide') expect(isLowTide).toBe(false);
          }
        }
      }
    }
  });

  it('can all be caught, every last one', () => {
    const rng = createRng(2);
    const seen = new Set<string>();
    for (const act of ACT_IDS)
      for (let i = 0; i < 2500; i++) {
        const got = rollCatch(angler({ skill: 300 }), day(act, { isNight: i % 2 === 0, isLowTide: act === 3 && i % 3 === 0 }), rng);
        seen.add(got.kind === 'fish' ? got.id : got.kind);
      }
    for (const f of FISH) expect(seen.has(f.id), f.id).toBe(true);
    for (const kind of ['boot', 'purse', 'bottle', 'key', 'chest']) expect(seen.has(kind), kind).toBe(true);
  });

  it('brings up rare fish more often with skill, bait and a shoal', () => {
    const rare = (a: AnglerState, hour: FishingHour) => getBiteTable(a, hour).find((f) => f.fish.id === 'moonback_carp')!.chance;
    const plain = rare(angler(), day(1));
    expect(rare(angler({ skill: 200 }), day(1))).toBeGreaterThan(plain);
    expect(rare(angler({ bait: 3 }), day(1))).toBeGreaterThan(plain);
    expect(rare(angler(), day(1, { inShoal: true }))).toBeGreaterThan(plain);
  });

  it('keeps the fish with a name for those who have learned enough, and then for sure', () => {
    for (const act of ACT_IDS) {
      const { id, skill } = LEGENDS[act];
      expect(FISH_MAP[id]).toMatchObject({ act, legend: true });
      expect(getLegendChance(angler({ skill: skill - 1, sinceLegend: { [act]: 999 } }), day(act))).toBe(0);
      const due = angler({ skill, sinceLegend: { [act]: LEGEND_SURE_AFTER } });
      const got = rollCatch(due, day(act), createRng(1));
      expect(got).toMatchObject({ kind: 'fish', id });
      expect(noteBite(due, act, got).sinceLegend[act]).toBe(0);
    }
    expect(noteBite(angler({ bait: 1 }), 1, { kind: 'bottle' })).toMatchObject({ bait: 0, notes: 1, sinceLegend: { 1: 1 } });
  });
});

describe('the trade', () => {
  it('teaches all the way to the top, in a fair number of catches', () => {
    const rng = createRng(3);
    let who = angler();
    let catches = 0;
    while (who.skill < MAX_FISHING_SKILL && catches < 2000) {
      const act: ActId = who.skill < 80 ? 1 : who.skill < 160 ? 2 : 3;
      who = { ...who, skill: who.skill + getSkillGain(who, act, { isNew: false, isLegend: false }, rng) };
      catches += 1;
    }
    expect(who.skill).toBe(MAX_FISHING_SKILL);
    // A few evenings by the water, not a few weeks
    expect(catches).toBeGreaterThan(150);
    expect(catches).toBeLessThan(420);
  });

  it('teaches nothing more in water that is too easy, apart from something new', () => {
    const rng = createRng(3);
    expect(getSkillGain(angler({ skill: 130 }), 1, { isNew: false, isLegend: false }, rng)).toBe(0);
    expect(getSkillGain(angler({ skill: 130 }), 1, { isNew: true, isLegend: false }, rng)).toBeGreaterThan(0);
    expect(getSkillGain(angler({ skill: 299 }), 3, { isNew: false, isLegend: true }, rng)).toBe(1);
  });

  it('lets fewer fish get away the better the hero is', () => {
    expect(getEscapeChance(angler(), 1, false)).toBe(0);
    expect(getEscapeChance(angler(), 3, false)).toBe(0.5);
    expect(getEscapeChance(angler(), 3, true)).toBe(0.25);
    expect(getEscapeChance(angler({ skill: WATER_LEVEL[3] }), 3, false)).toBe(0);
    expect(getEscapeChance(angler({ skill: 100, rod: 'amber' }), 3, false)).toBe(0);
  });

  it('sells each rod once, to those who can use it', () => {
    expect(buyRod(angler(), 'brass', 999)).toBeNull();
    expect(buyRod(angler({ skill: 60 }), 'brass', 10)).toBeNull();
    const { angler: owner, price } = buyRod(angler({ skill: 60 }), 'brass', 999)!;
    expect([owner.rod, price]).toEqual(['brass', RODS[1].price]);
    expect(buyRod(owner, 'brass', 999)).toBeNull();
    expect(holdRod(owner, 'bamboo').rod).toBe('bamboo');
    expect(holdRod(owner, 'amber')).toBe(owner);
  });

  it('has a name for every stage', () => {
    for (const { from, name } of FISHING_RANKS) expect(getRank(from).name).toBe(name);
    expect(getRank(99).name).toBe('Bank Sitter');
  });

  it('comes back from a save, and shrugs off nonsense', () => {
    const full: AnglerState = { skill: 88, rod: 'brass', rods: ['bamboo', 'brass'], bait: 7, sinceLegend: { 1: 12 }, notes: 2 };
    expect(cleanAngler(JSON.parse(JSON.stringify(full)))).toEqual(full);
    expect(cleanAngler(undefined)).toEqual(createAngler());
    expect(cleanAngler({ skill: 9999, rod: 'amber', rods: ['laser'], bait: -3, sinceLegend: 'x', notes: NaN })).toEqual({ ...createAngler(), skill: MAX_FISHING_SKILL });
  });
});

describe('water', () => {
  it('throws the float into open water in reach, from any bank', () => {
    const rng = createRng(11);
    for (const act of ACT_IDS) {
      let banks = 0;
      for (let i = 0; i < 6000; i++) {
        const hero = { x: rng() * SIZE[act].x, y: rng() * SIZE[act].y };
        if (!isGround(act)(hero) || isWaterAt(act, hero, dry)) continue;
        const at = findFloatSpot(act, hero, { x: hero.x + 100, y: hero.y }, dry);
        if (!at) continue;
        banks += 1;
        expect(isWaterAt(act, at, dry)).toBe(true);
        const far = Math.hypot(at.x - hero.x, at.y - hero.y);
        expect(far).toBeGreaterThan(CAST.near - 1);
        expect(far).toBeLessThan(CAST.far + 1);
      }
      expect(banks, `act ${act}`).toBeGreaterThan(40);
    }
    expect(findFloatSpot(1, { x: 300, y: 1100 }, { x: 400, y: 1100 }, dry)).toBeNull();
  });

  it('always finds a place for the shoal, in reach of dry ground', () => {
    for (const act of ACT_IDS) {
      for (let seed = 1; seed <= 12; seed++) {
        const at = findShoalSpot(act, SIZE[act], dry, isGround(act), createRng(seed));
        expect(at, `act ${act}, seed ${seed}`).not.toBeNull();
        expect(isWaterAt(act, at!, dry)).toBe(true);
      }
    }
  });
});

describe('plaques for fish with a name', () => {
  it('hang one for each that was caught, and only once', () => {
    const housing = createDefaultHousingState();
    expect(getNewPlaques(housing, { puddle_minnow: 9 })).toEqual([]);
    const got = getNewPlaques(housing, { old_whiskers: 150, captains_regret: 200 });
    expect(got).toEqual(['whiskers_plaque', 'regret_plaque']);
    expect(getNewPlaques({ ownedFurniture: got }, { old_whiskers: 150, captains_regret: 200 })).toEqual([]);
    for (const act of [1, 2, 3] as const) expect(FISH_PLAQUES[LEGENDS[act].id]).toBeDefined();
  });
});

import { describe, expect, it } from 'vitest';
import { COMFORT_LEVELS, HOME_SETS } from '../data/homeSets';
import { FURNITURE_CATALOG, GARDEN_RECIPES, LUNCHBOX_SIZE, SOIL_RANKS } from '../data/housing';
import { GUEST_BOOK_VISITS, KILLS_PER_VISIT } from '../data/visitors';
import { getComfort, getSetProgress } from './comfort';
import { getDeedCount } from './deeds';
import {
  buySoil,
  cookGardenRecipe,
  createDefaultHousingState,
  eatPackedMeal,
  getMealSec,
  harvestAllReadyPlots,
  harvestPlot,
  packGardenRecipe,
  plantSeedInPlot,
  placeFurniture,
  sanitizeHousingState,
  waterPlot,
} from './housing';
import { createDefaultSaveState } from './save';
import { createRng } from './rng';
import type { FurnitureId, HousingState } from './types';
import { canGrantWish, countVisitorKill, grantWish, inviteVisitor } from './visitors';

const base = (over: Partial<HousingState> = {}): HousingState => ({ ...createDefaultHousingState(), ...over });
const reload = (h: HousingState) => sanitizeHousingState(JSON.parse(JSON.stringify(h)));
const always = () => 0;
const never = () => 0.999;
const fill = (ids: readonly FurnitureId[]): HousingState =>
  ids.reduce((h, id, i) => placeFurniture(h, id, null, { uid: `p${i}` }).housing.placed.length > i ? placeFurniture(h, id, { x: 400, y: 400 }, { uid: `p${i}` }).housing : h, base({ ownedFurniture: [...ids], placed: [] }));

describe('Comfort', () => {
  it('counts different pieces, not many of one', () => {
    const chairs = base({ placed: Array.from({ length: 20 }, (_, i) => ({ uid: `c${i}`, furnitureId: 'armchair' as const, x: 400, y: 400 })) });
    expect(getComfort(chairs)).toMatchObject({ points: 1, level: { name: 'Bare' } });
    const full = fill(FURNITURE_CATALOG.slice(0, 30).map((f) => f.id));
    expect(getComfort(full)).toMatchObject({ points: 30, level: COMFORT_LEVELS[4], next: null });
    expect(getMealSec(full, { id: 'ember_chili' })).toBe(Math.round(900 * 1.8));
  });
  it('can be finished: every set fits in the house and earns its deed', () => {
    for (const set of HOME_SETS) {
      expect(set.pieces.length).toBeGreaterThan(3);
      const housing = fill(set.pieces);
      expect(getSetProgress(housing, set)).toEqual({ have: set.pieces.length, need: set.pieces.length });
      const state = { ...createDefaultSaveState(), housing };
      const count = getDeedCount(state, set.id)!;
      expect(count.have).toBe(count.need);
    }
  });
});

describe('The garden, deeper', () => {
  const planted = (rng: () => number) => {
    const one = plantSeedInPlot(base({ seeds: { sunpetal: 6 } }), 2, 'sunpetal', 1000, rng).housing;
    return plantSeedInPlot(one, 3, 'sunpetal', 21_000, rng);
  };
  it('grows a giant out of two beds side by side, which ripens, waters and harvests as one', () => {
    expect(planted(never).giant).toBe(false);
    const res = planted(always);
    expect(res.giant).toBe(true);
    const wet = waterPlot(res.housing, 3, 22_000).housing;
    expect(wet.plots[2]).toEqual({ ...wet.plots[3], index: 2 });
    expect(reload(wet).plots).toEqual(wet.plots);
    const all = harvestAllReadyPlots(wet, 1000 + 46_000, never);
    expect(all.housing.harvests.sunpetal).toBe(7);
    expect(all.housing.plots.every((p) => !p.seedId)).toBe(true);
  });
  it('never makes a giant from two different crops, two rows, or half a save', () => {
    const h = plantSeedInPlot(base(), 2, 'sunpetal', 0, always).housing;
    expect(plantSeedInPlot(h, 3, 'moon_mint', 0, always).giant).toBe(false);
    expect(plantSeedInPlot(h, 4, 'sunpetal', 0, always).giant).toBe(false);
    const odd = planted(always).housing;
    expect(reload({ ...odd, plots: odd.plots.map((p) => (p.index === 3 ? { ...p, seedId: null } : p)) }).plots[2].giant).toBeUndefined();
  });
  it('makes better meals from golden crops, and uses them up', () => {
    const grown = plantSeedInPlot(base(), 0, 'sunpetal', 0).housing;
    const gold = harvestPlot(grown, 0, 60_000, always);
    expect(gold.golden).toBe(true);
    expect(gold.housing).toMatchObject({ harvests: { sunpetal: 2 }, golden: { sunpetal: 1 } });
    const fed = cookGardenRecipe('sunpetal_broth', gold.housing).housing;
    expect(fed.activeBuff!.totalSec).toBe(1350);
    expect(fed.golden).toEqual({});
    expect(reload(fed).activeBuff).toEqual(fed.activeBuff);
    // A golden count can never be more than the basket holds
    expect(reload(base({ harvests: { sunpetal: 1 }, golden: { sunpetal: 9, moon_mint: 3 } })).golden).toEqual({ sunpetal: 1 });
  });
  it('sells better soil up to the last rank', () => {
    let h = base();
    for (const { cost } of SOIL_RANKS) {
      expect(buySoil(h, cost - 1).ok).toBe(false);
      h = buySoil(h, cost).housing;
    }
    expect(buySoil(h, 9999).ok).toBe(false);
    expect(harvestPlot(plantSeedInPlot(h, 0, 'sunpetal', 0).housing, 0, 60_000, never).count).toBe(3);
  });
});

describe('The lunchbox', () => {
  it('holds a few meals, survives a save, and feeds the hero later', () => {
    let h = base({ harvests: { sunpetal: 20 }, golden: { sunpetal: 1 } });
    for (let i = 0; i < LUNCHBOX_SIZE; i++) h = packGardenRecipe('sunpetal_broth', h).housing;
    expect(h.lunchbox).toEqual([{ id: 'sunpetal_broth', golden: true }, { id: 'sunpetal_broth' }, { id: 'sunpetal_broth' }]);
    expect(packGardenRecipe('sunpetal_broth', h).ok).toBe(false);
    expect(h.activeBuff).toBeNull();
    const fed = eatPackedMeal(reload(h));
    expect(fed.housing.activeBuff).toMatchObject({ id: 'sunpetal_broth', totalSec: 1350 });
    expect(fed.housing.lunchbox).toHaveLength(2);
    // Not straight after the same thing
    expect(eatPackedMeal(fed.housing).ok).toBe(false);
    expect(eatPackedMeal(base()).ok).toBe(false);
  });
  it('can pack every dish there is', () => {
    const harvests = { sunpetal: 9, ember_pepper: 9, moon_mint: 9, iron_root: 9, star_berry: 9, golden_truffle: 9, sea_kelp: 9, sun_fig: 9, amber_lotus: 9, amber_corn: 9, lantern_gourd: 9, night_lily: 9, tide_kelp: 9, salt_melon: 9 };
    for (const r of GARDEN_RECIPES) expect(packGardenRecipe(r.id, base({ harvests })).ok, r.id).toBe(true);
  });
});

describe('Visitors', () => {
  const due = () => {
    let h = base();
    for (let i = 0; i < KILLS_PER_VISIT; i++) h = countVisitorKill(h);
    return h;
  };
  it('come after enough foes, one at a time, and wait as long as it takes', () => {
    const rng = createRng(3);
    expect(inviteVisitor(base(), { act1Completed: true }, rng).visitor).toBeFalsy();
    const h = inviteVisitor(due(), { act1Completed: true }, rng);
    expect(h.visitor).toBeTruthy();
    expect(countVisitorKill(h)).toBe(h);
    expect(inviteVisitor(h, { act1Completed: true }, rng)).toBe(h);
    expect(reload(h).visitor).toEqual(h.visitor);
  });
  it('only ask for what the hero has or can make, and nobody from the ruins comes early', () => {
    const rng = createRng(11);
    for (let i = 0; i < 300; i++) {
      const { visitor } = inviteVisitor(due(), { act1Completed: false }, rng);
      expect(['orin', 'wren']).not.toContain(visitor!.who);
      if (visitor!.wish.kind !== 'furniture') continue;
      const { id } = visitor!.wish;
      const def = FURNITURE_CATALOG.find((f) => f.id === id)!;
      expect(def.dustCost).toBeGreaterThan(0);
    }
  });
  it('thank the hero, and sign the guest book at the third wish', () => {
    const rng = createRng(1);
    let h = base({ harvests: { moon_mint: 3 }, golden: { moon_mint: 3 }, visitor: { who: 'hattie', wish: { kind: 'crop', seedId: 'moon_mint', count: 2 } } });
    const res = grantWish(h, rng)!;
    expect(res.housing).toMatchObject({ harvests: { moon_mint: 1 }, golden: { moon_mint: 1 }, visits: 1, visitor: null });
    expect(res.dust).toBeGreaterThan(0);
    h = base({ visits: GUEST_BOOK_VISITS - 1, visitor: { who: 'rowan', wish: { kind: 'furniture', id: 'armchair' } } });
    expect(canGrantWish(h)).toBe(false);
    expect(grantWish(h, rng)).toBeNull();
    h = placeFurniture({ ...h, ownedFurniture: [...h.ownedFurniture, 'armchair'] }, 'armchair', { x: 400, y: 400 }).housing;
    expect(grantWish(h, rng)).toMatchObject({ guestBook: true, housing: { ownedFurniture: expect.arrayContaining(['guest_book']) } });
  });
});

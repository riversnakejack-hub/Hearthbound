import { describe, expect, it } from 'vitest';
import { FOUND_FURNITURE, FURNITURE_CATALOG, HOME_ROOMS } from '../data/housing';
import { createRng } from './rng';
import { getDeepEliteId } from './secondFloors';
import { computeHeroStats } from './stats';
import {
  advanceGardenOnKill,
  applyGardenBuff,
  buyFurniture,
  buySeeds,
  cookGardenRecipe,
  createDefaultHousingState,
  dyeFurniture,
  getCarriedFurniture,
  getFindChance,
  getPlotProgress,
  harvestAllReadyPlots,
  harvestPlot,
  movePlacedFurniture,
  placeFurniture,
  plantSeedInPlot,
  removePlacedFurniture,
  rollFurnitureFind,
  sanitizeHousingState,
  tickGardenBuff,
  waterPlot,
} from './housing';

describe('Player Housing & Garden (Roadmap N)', () => {
  it('supports buying, freely placing, moving, and removing cottage furniture with bounds clamping', () => {
    let housing = createDefaultHousingState();
    expect(housing.placed.length).toBeGreaterThan(0);

    const bought = buyFurniture(housing, 'armchair', 100);
    expect(bought.ok).toBe(true);
    expect(bought.dustSpent).toBe(25);
    housing = bought.housing;

    // Clamps out-of-bounds click safely inside the cottage floor
    const placed = placeFurniture(housing, 'armchair', { x: 10, y: 9999 }, { uid: 'chair-1' });
    expect(placed.ok).toBe(true);
    expect(placed.placed?.x).toBeGreaterThanOrEqual(200);
    expect(placed.placed?.y).toBeLessThanOrEqual(HOME_ROOMS.main.yMax);
    housing = placed.housing;

    housing = movePlacedFurniture(housing, 'chair-1', { x: 520, y: 380 });
    expect(housing.placed.find((p) => p.uid === 'chair-1')).toMatchObject({ x: 520, y: 380 });

    housing = removePlacedFurniture(housing, 'chair-1');
    expect(housing.placed.some((p) => p.uid === 'chair-1')).toBe(false);
  });

  it('grows planted crops via time, watering, and wild kills, then harvests & cooks combat/XP buffs', () => {
    let housing = createDefaultHousingState();
    const now = 1_000_000;

    // Buy extra ember pepper seeds and plant Sunpetal in bed 0 + Ember Pepper in bed 1
    const boughtSeeds = buySeeds(housing, 'ember_pepper', 50, 2);
    expect(boughtSeeds.ok).toBe(true);
    housing = boughtSeeds.housing;

    const p0 = plantSeedInPlot(housing, 0, 'sunpetal', now);
    expect(p0.ok).toBe(true);
    housing = p0.housing;

    const p1 = plantSeedInPlot(housing, 1, 'ember_pepper', now);
    expect(p1.ok).toBe(true);
    housing = p1.housing;

    // Water bed 0 -> shaves grow time
    const w0 = waterPlot(housing, 0, now);
    expect(w0.ok).toBe(true);
    housing = w0.housing;
    expect(getPlotProgress(housing.plots[0], now).progress).toBeGreaterThan(0.2);

    // Wild kills accelerate all planted plots until ready
    housing = advanceGardenOnKill(housing, 8);
    expect(getPlotProgress(housing.plots[0], now).ready).toBe(true);
    expect(getPlotProgress(housing.plots[1], now).ready).toBe(true);

    const harvested = harvestAllReadyPlots(housing, now);
    expect(harvested.harvestedCount).toBe(2);
    housing = harvested.housing;
    expect(housing.harvests.sunpetal).toBe(2);
    expect(housing.harvests.ember_pepper).toBe(2);

    // Cook Sunpetal Study Broth (+25% XP Gain)
    const cookedXp = cookGardenRecipe('sunpetal_broth', housing);
    expect(cookedXp.ok).toBe(true);
    housing = cookedXp.housing;
    expect(housing.activeBuff?.id).toBe('sunpetal_broth');

    const baseStats = computeHeroStats(10, 'hearth_warden', { weapon: null, helm: null, chest: null, boots: null, trinket: null }, {}, 0, 'pine_classic', {
      lantern_owl: 0,
      wider_kettle: 0,
      reforged_anvil: 0,
      swift_trailboots: 0,
      flask_rack: 0,
      long_candles: 0,
      glow_jar: 0,
      tackle_box: 0,
      second_shelf: 0,
    });
    const buffedXp = applyGardenBuff(baseStats, housing.activeBuff);
    expect(buffedXp.xpBonusPct).toBeCloseTo(baseStats.xpBonusPct + 0.25, 4);

    // Cook Blazing Pepper Chili (+12% Power & +6% Crit)
    const cookedChili = cookGardenRecipe('ember_chili', housing);
    expect(cookedChili.ok).toBe(true);
    housing = cookedChili.housing;
    const buffedChili = applyGardenBuff(baseStats, housing.activeBuff);
    expect(buffedChili.power).toBeGreaterThan(baseStats.power);
    expect(buffedChili.critChance).toBeCloseTo(baseStats.critChance + 0.06, 4);

    // Buff expires cleanly after its duration
    housing = tickGardenBuff(housing, 950);
    expect(housing.activeBuff).toBeNull();

    // Harvesting empty plot fails cleanly
    expect(harvestPlot(housing, 0, now).ok).toBe(false);
  });

  it('migrates old saves without housing cleanly and awards act boss trophy furniture', () => {
    const migrated = sanitizeHousingState(undefined, { act1Completed: true, act2Completed: true });
    expect(migrated.ownedFurniture).toContain('marcus_trophy');
    expect(migrated.ownedFurniture).toContain('bellkeeper_chime');
    expect(migrated.plots).toHaveLength(6);
  });
});

describe('Rare furniture finds', () => {
  const BEAR = { id: 'mob-1', kind: 'grumble_bear' } as const;

  it('gives every piece exactly one carrier, and ordinary foes none', () => {
    for (const { find, id } of FOUND_FURNITURE) {
      expect(Boolean(find.kind) !== Boolean(find.mobId), id).toBe(true);
      expect(getCarriedFurniture({ id: find.mobId ?? 'x', kind: find.kind ?? 'spore_puffcap' })).toBe(id);
    }
    expect(getCarriedFurniture({ id: 'mob-2', kind: 'spore_puffcap' })).toBeNull();
    // These go by id, so a renamed elite would quietly stop dropping its piece
    const elites = (['rootway_deep', 'engine_deeps', 'sunken_stacks'] as const).map(getDeepEliteId);
    expect(FOUND_FURNITURE.flatMap((f) => f.find.mobId ?? []).sort()).toEqual([...elites].sort());
  });

  it('gets likelier with every empty-handed win, and never drops twice', () => {
    let housing = createDefaultHousingState();
    const miss = rollFurnitureFind(housing, BEAR, 'cozy', () => 0.99);
    expect(miss.found).toBeNull();
    expect(miss.housing.dryWins).toEqual({ bear_rocker: 1 });
    expect(getFindChance(1, 'cozy')).toBeGreaterThan(getFindChance(0, 'cozy'));
    expect(getFindChance(0, 'heroic')).toBeGreaterThan(getFindChance(0, 'cozy'));
    expect(getFindChance(11, 'cozy')).toBeCloseTo(1, 6);

    const hit = rollFurnitureFind(miss.housing, BEAR, 'cozy', () => 0);
    expect(hit.found).toBe('bear_rocker');
    expect(hit.housing.dryWins).toEqual({});
    housing = hit.housing;
    expect(rollFurnitureFind(housing, BEAR, 'cozy', () => 0)).toEqual({ housing, found: null });
  });

  it('takes about three to four wins on average', () => {
    const rng = createRng(11);
    let wins = 0;
    for (let i = 0; i < 2000; i++) {
      for (let housing = createDefaultHousingState(), found = null; !found; wins++) ({ housing, found } = rollFurnitureFind(housing, BEAR, 'cozy', rng));
    }
    expect(wins / 2000).toBeGreaterThan(3);
    expect(wins / 2000).toBeLessThan(4);
  });

  it('cannot be bought, and is not handed to new heroes', () => {
    const housing = createDefaultHousingState();
    for (const { id } of FOUND_FURNITURE) {
      expect(housing.ownedFurniture).not.toContain(id);
      expect(buyFurniture(housing, id, 9999, { act1Completed: true, act2Completed: true }).ok).toBe(false);
    }
  });

  it('survives a save, and throws out nonsense', () => {
    const saved = sanitizeHousingState({ ownedFurniture: ['cheese_table'], dryWins: { bear_rocker: 3, cheese_table: 4, frog_tub: -2, oak_table: 5, nope: 1 } });
    expect(saved.ownedFurniture).toContain('cheese_table');
    expect(saved.dryWins).toEqual({ bear_rocker: 3 });
    expect(sanitizeHousingState({}).dryWins).toEqual({});
  });
});

describe('Dyed furniture', () => {
  const unlocked = ['hearth_amber'] as const;

  it('colors one piece at a time, only with dyes the hero has', () => {
    const start = createDefaultHousingState();
    const dyed = dyeFurniture(start, 'starter-rug', 'hearth_amber', unlocked);
    expect(dyed.placed.map((p) => p.dye)).toEqual(['hearth_amber', undefined, undefined]);
    expect(dyeFurniture(start, 'starter-rug', 'starlight_gold', unlocked)).toBe(start);
    expect(dyeFurniture(dyed, 'starter-rug', null, unlocked)).toEqual(start);
    const plain = { ...start, ownedFurniture: FURNITURE_CATALOG.map((f) => f.id), placed: [{ uid: 'b', furnitureId: 'bookshelf' as const, x: 400, y: 400 }] };
    expect(dyeFurniture(plain, 'b', 'hearth_amber', unlocked)).toBe(plain);
  });

  it('keeps its dye through a move, a change of mind and a save', () => {
    const dyed = dyeFurniture(createDefaultHousingState(), 'starter-rug', 'hearth_amber', unlocked);
    const rug = dyed.placed[0];
    const lifted = removePlacedFurniture(dyed, rug.uid);
    expect(placeFurniture(lifted, 'hearth_rug', { x: 400, y: 400 }, { uid: 'r', dye: rug.dye }).placed?.dye).toBe('hearth_amber');
    expect(sanitizeHousingState(JSON.parse(JSON.stringify(dyed))).placed[0].dye).toBe('hearth_amber');
    expect(sanitizeHousingState({ placed: [{ ...rug, dye: 'toString' }] }).placed[0].dye).toBeUndefined();
  });
});

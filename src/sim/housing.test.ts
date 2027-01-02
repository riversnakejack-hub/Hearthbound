import { describe, expect, it } from 'vitest';
import { computeHeroStats } from './stats';
import {
  advanceGardenOnKill,
  applyGardenBuff,
  buyFurniture,
  buySeeds,
  cookGardenRecipe,
  createDefaultHousingState,
  getPlotProgress,
  harvestAllReadyPlots,
  harvestPlot,
  movePlacedFurniture,
  placeFurniture,
  plantSeedInPlot,
  removePlacedFurniture,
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
    const placed = placeFurniture(housing, 'armchair', { x: 10, y: 9999 }, 'chair-1');
    expect(placed.ok).toBe(true);
    expect(placed.placed?.x).toBeGreaterThanOrEqual(200);
    expect(placed.placed?.y).toBeLessThanOrEqual(650);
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

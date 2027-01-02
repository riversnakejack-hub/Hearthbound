import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CROSSES, GARDEN_TOOLS, NEXT_ORDER_SEC, ORDER_GIFTS, ORDER_SLOTS, WILD_SEEDS, NIGHT_SEED } from '../data/garden';
import { FURNITURE_MAP, GARDEN_RECIPES, GARDEN_SEEDS, SEED_MAP } from '../data/housing';
import { addSeeds, buyGardenTool, canFillOrder, declineOrder, fillOrder, formatGrowTime, getCrossFor, getNeighbours, getNextSeed, isWildSeed, refreshOrders, rollWildSeed } from './garden';
import { buySeeds, createDefaultHousingState, getPlotProgress, getWelcomeBack, harvestAllReadyPlots, harvestPlot, plantSeedInPlot, sanitizeHousingState } from './housing';
import { createRng } from './rng';
import type { HousingState, SeedId } from './types';

const base = (over: Partial<HousingState> = {}): HousingState => ({ ...createDefaultHousingState(), ...over });
const pouch = (n: number) => Object.fromEntries(GARDEN_SEEDS.map((s) => [s.id, n])) as Record<SeedId, number>;
const wilds = GARDEN_SEEDS.filter((s) => isWildSeed(s.id));
const YEAR = 31_536_000_000;
const HERO = { act1Completed: true, act2Completed: true };

describe('Slow crops', () => {
  it('cannot be bought, and every one can be found and crossed', () => {
    for (const s of wilds) {
      expect(buySeeds(base(), s.id, 9999).ok).toBe(false);
      expect([...Object.values(WILD_SEEDS).flat(), NIGHT_SEED]).toContain(s.id);
      expect(CROSSES.filter((c) => c.gives === s.id)).toHaveLength(1);
      for (const stage of ['sprout', 'half', 'ripe']) expect(existsSync(`public/assets/garden/${s.id}_${stage}.svg`), s.id).toBe(true);
      expect(GARDEN_RECIPES.some((r) => r.recipe[s.id])).toBe(true);
      expect(s.growSec).toBeGreaterThanOrEqual(1200);
    }
    // Both parents are for sale, so nobody has to be lucky first
    for (const { from } of CROSSES) for (const id of from) expect(isWildSeed(id)).toBe(false);
  });
  it('grow while the game is closed, and wait as long as it takes', () => {
    const h = plantSeedInPlot(base({ seeds: { salt_melon: 1 } }), 0, 'salt_melon', 1000).housing;
    expect(getPlotProgress(h.plots[0], 1000 + 3 * 3600_000).ready).toBe(false);
    expect(getPlotProgress(h.plots[0], 1000 + 4 * 3600_000).ready).toBe(true);
    expect(harvestPlot(h, 0, 1000 + YEAR)).toMatchObject({ ok: true, count: 2 });
    expect(getWelcomeBack(h, 5000)).toBeNull();
    expect(getWelcomeBack(h, YEAR)).toBe('🌾 Your garden kept growing: 🍈 Salt Melon is ripe!');
  });
  it('drop from foes now and then, more from bosses, and never from helpers', () => {
    const rate = (mob: object) => {
      const rng = createRng(5);
      return Array.from({ length: 4000 }, () => rollWildSeed(mob as never, 3, false, rng)).filter(Boolean).length / 4000;
    };
    expect(rate({ tier: 'normal' })).toBeLessThan(0.03);
    expect(rate({ tier: 'miniboss', isElite: true })).toBeGreaterThan(rate({ tier: 'normal', isElite: true }));
    expect(rate({ tier: 'actboss', isSummon: true })).toBe(0);
    const night = Array.from({ length: 60 }, (_, i) => rollWildSeed({ tier: 'actboss' } as never, 1, true, createRng(i)));
    expect(night).toContain('night_lily');
  });
});

describe('Crossing', () => {
  const pair = (a: SeedId, b: SeedId, second = 1, over: Partial<HousingState> = {}) =>
    plantSeedInPlot(plantSeedInPlot(base({ seeds: pouch(5), ...over }), 0, a, 0).housing, second, b, 0).housing;
  it('works for beds that touch, in any order', () => {
    expect(getNeighbours(0).sort()).toEqual([1, 2]);
    expect(getNeighbours(3).sort()).toEqual([1, 2, 5]);
    for (const { from: [a, b], gives } of CROSSES) {
      for (const at of [1, 2]) for (const h of [pair(a, b, at), pair(b, a, at)]) expect([getCrossFor(h.plots, 0), getCrossFor(h.plots, at)]).toEqual([gives, gives]);
      expect(getCrossFor(pair(a, b, 3).plots, 0)).toBeNull();
    }
    expect(getCrossFor(pair('sunpetal', 'moon_mint').plots, 0)).toBeNull();
  });
  it('gets likelier with every try, so it always happens in the end', () => {
    const dry = harvestPlot(pair('moon_mint', 'star_berry'), 0, YEAR, () => 0.99);
    expect(dry.crossed).toBeUndefined();
    expect(dry.housing.crossTries).toBe(1);
    const sure = harvestPlot(pair('moon_mint', 'star_berry', 1, { crossTries: 5 }), 0, YEAR, () => 0.99);
    expect(sure.crossed).toBe('night_lily');
    expect(sure.housing.seeds.night_lily).toBe(7);
    expect(sure.housing.crossTries).toBe(0);
  });
});

describe('Sprinkler and scarecrow', () => {
  it('water by themselves and plant again from the pouch', () => {
    let h = base({ seeds: { sunpetal: 3 } });
    for (const t of GARDEN_TOOLS) {
      expect(buyGardenTool(h, t.id, t.cost - 1).ok).toBe(false);
      const res = buyGardenTool(h, t.id, t.cost);
      expect(res).toMatchObject({ ok: true, dustSpent: t.cost });
      h = res.housing;
      expect(buyGardenTool(h, t.id, 9999).ok).toBe(false);
    }
    h = plantSeedInPlot(h, 0, 'sunpetal', 0).housing;
    expect(h.plots[0]).toMatchObject({ watered: true });
    expect(getPlotProgress(h.plots[0], 34_000).ready).toBe(true);
    h = harvestAllReadyPlots(h, 50_000).housing;
    expect(h.plots[0]).toMatchObject({ seedId: 'sunpetal', plantedAtMs: 50_000, watered: true });
    h = harvestAllReadyPlots(h, YEAR).housing;
    h = harvestAllReadyPlots(h, 2 * YEAR).housing;
    // Three seeds, three harvests, and then the bed is empty
    expect(h.plots[0].seedId).toBeNull();
    expect(h.harvests.sunpetal).toBe(6);
    expect(h.grown?.sunpetal).toBe(3);
  });
});

describe('The orders board', () => {
  const grown = { amber_corn: 1, night_lily: 2 };
  it('starts full, and only asks for what the hero can grow', () => {
    for (let seed = 1; seed < 200; seed++) {
      const { orders = [] } = refreshOrders(base(), { act1Completed: false }, YEAR, createRng(seed));
      expect(orders).toHaveLength(ORDER_SLOTS);
      expect(new Set(orders.map((o) => o.seedId)).size).toBe(ORDER_SLOTS);
      for (const o of orders) {
        expect(isWildSeed(o.seedId)).toBe(false);
        expect(['orin', 'wren']).not.toContain(o.who);
        // Act 1 heroes get Act 1 seeds
        if (o.seed) expect(o.seed).toBe('amber_corn');
      }
    }
    const later = Array.from({ length: 200 }, (_, i) => refreshOrders(base({ grown }), HERO, YEAR, createRng(i)).orders!).flat();
    const slow = new Set(later.map((o) => o.seedId).filter(isWildSeed));
    expect([...slow].sort()).toEqual(['amber_corn', 'night_lily']);
  });
  it('pays once, always more than the seeds cost, and sends the next one after a while', () => {
    let h = refreshOrders(base({ harvests: pouch(9) }), HERO, YEAR, createRng(3));
    const order = h.orders![0];
    expect(order.dust).toBeGreaterThan((SEED_MAP[order.seedId].dustCost * order.count) / SEED_MAP[order.seedId].yieldCount / 2);
    const res = fillOrder(h, order.id, YEAR);
    expect(res.ok).toBe(true);
    expect(res.housing.harvests[order.seedId]).toBe(9 - order.count);
    expect(fillOrder(res.housing, order.id, YEAR).ok).toBe(false);
    h = res.housing;
    expect(refreshOrders(h, HERO, YEAR + 1000, createRng(4)).orders).toHaveLength(2);
    expect(refreshOrders(h, HERO, YEAR + NEXT_ORDER_SEC * 1000, createRng(4)).orders).toHaveLength(3);
    // Two gone: both are back after a night, and not a dozen
    h = declineOrder(h, h.orders![0].id, YEAR + 1000);
    expect(refreshOrders(h, HERO, YEAR + NEXT_ORDER_SEC * 1000, createRng(4)).orders).toHaveLength(2);
    expect(refreshOrders(h, HERO, 2 * YEAR, createRng(4)).orders).toHaveLength(3);
    // A clock set back a year costs half an hour at most
    const back = refreshOrders(h, HERO, 1000, createRng(4));
    expect(back.orders!.length).toBeLessThan(3);
  });
  it('costs nothing when there is not enough', () => {
    const h = refreshOrders(base(), HERO, YEAR, createRng(3));
    const o = h.orders![0];
    expect(canFillOrder(h, o)).toBe(false);
    expect(fillOrder(h, o.id, YEAR).housing).toBe(h);
  });
  it('sends a gift along the way, each once', () => {
    let h = base({ harvests: {} });
    const gifts: string[] = [];
    for (let i = 1, now = YEAR; i <= 20; i++, now += NEXT_ORDER_SEC * 1000) {
      h = refreshOrders({ ...h, harvests: pouch(99) }, HERO, now, createRng(i));
      const res = fillOrder(h, h.orders![0].id, now);
      if (res.gift) gifts.push(`${i}:${res.gift}`);
      h = res.housing;
    }
    expect(gifts).toEqual(ORDER_GIFTS.map((g) => `${g.at}:${g.piece}`));
    for (const g of ORDER_GIFTS) expect(FURNITURE_MAP[g.piece].source).toBe(`Fill ${g.at} garden orders`);
  });
});

describe('Saves and words', () => {
  it('keeps everything, and throws out nonsense', () => {
    const h = refreshOrders(base({ harvests: pouch(9), grown: { sunpetal: 4 }, tools: ['sprinkler'], pickedSeed: 'moon_mint', crossTries: 2, ordersDone: 5 }), HERO, YEAR, createRng(9));
    const { orders, grown, tools, pickedSeed, crossTries, ordersDone, orderSeq } = sanitizeHousingState(JSON.parse(JSON.stringify(h)));
    expect({ orders, grown, tools, pickedSeed, crossTries, ordersDone, orderSeq }).toEqual({ orders: h.orders, grown: { sunpetal: 4 }, tools: ['sprinkler'], pickedSeed: 'moon_mint', crossTries: 2, ordersDone: 5, orderSeq: 3 });
    const bad = sanitizeHousingState({ orders: [{ id: 1, who: 'nobody', seedId: 'sunpetal', count: 2, dust: 5 }, { id: 2, who: 'hattie', seedId: 'sunpetal', count: 2, dust: 1e9 }, null, 7], tools: ['laser'], pickedSeed: '__proto__', nextOrderAtMs: Number.NaN });
    expect(bad).toMatchObject({ orders: [], tools: [], nextOrderAtMs: 0 });
    expect(bad.pickedSeed).toBeUndefined();
    // An old save has never seen the board: it starts full
    expect(refreshOrders(sanitizeHousingState({}), HERO, YEAR, createRng(1)).orders).toHaveLength(3);
  });
  it('plants what the hero chose, and never spends a rare seed unasked', () => {
    expect(getNextSeed({ seeds: { night_lily: 2, moon_mint: 1, sunpetal: 1 } })).toBe('sunpetal');
    expect(getNextSeed({ seeds: { night_lily: 2, sunpetal: 1 }, pickedSeed: 'night_lily' })).toBe('night_lily');
    expect(getNextSeed({ seeds: { night_lily: 2 } })).toBeNull();
    expect(addSeeds(base({ seeds: {} }), 'sunpetal', 2).seeds.sunpetal).toBe(2);
  });
  it('says times the way people do', () => {
    expect([0, 45, 99, 100, 600, 3541, 3600, 4800, 14400].map(formatGrowTime)).toEqual(['0s', '45s', '99s', '2m', '10m', '1h', '1h', '1h 20m', '4h']);
  });
});

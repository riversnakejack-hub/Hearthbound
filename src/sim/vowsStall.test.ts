import { describe, expect, it } from 'vitest';
import { ASKS, KILL_SPEEDS_SEC, STALL_SLOTS, WISH_MULT } from '../data/stall';
import { MOST_LANTERNS, VOW_SHELF, VOWS } from '../data/vows';
import { runCampAction } from './campActions';
import { createRng } from './rng';
import { generateSmartLootItem, getSalvageDustValue } from './loot';
import { createDefaultSaveState } from './save';
import { canSell, cleanStall, collectSales, countStallKill, createStallState, fitsWish, getPrice, getWish, putOnStall, takeBack } from './stall';
import { computeHeroStats } from './stats';
import type { GearItem } from './types';
import { applyVows, cleanVows, countLanterns, createVowState, getVowHpMult, getVowSips, lightVows, winWithVows } from './vows';

const all = Object.fromEntries(VOWS.map((v) => [v.id, v.maxRank]));
const rng = createRng(5);
const makeItem = (i: number, over: Partial<GearItem> = {}): GearItem => ({ ...generateSmartLootItem({ itemLevel: 12, classId: 'hearth_warden', tier: 'normal', magicFind: 0, rng, idSeed: `t-${i}` }), rarity: 'rare', setId: undefined, spellPower: undefined, passiveId: undefined, ...over });

describe('lantern vows', () => {
  it('only take whole ranks that exist, one act at a time', () => {
    const vows = lightVows(createVowState(), 2, { heavy: 9, slow: 1.7, moon: 3 } as never);
    expect(vows.lit).toEqual({ 2: { heavy: 3, slow: 1 } });
    expect(lightVows(vows, 2, {}).lit).toEqual({});
    expect(countLanterns(all)).toBe(MOST_LANTERNS);
    expect(countLanterns(undefined)).toBe(0);
  });

  it('make the road harder and pay for it, and do nothing when dark', () => {
    const stats = computeHeroStats(20, 'ironbark_knight', createDefaultSaveState().equipped, {}, 0);
    expect(applyVows(stats, undefined)).toBe(stats);
    const next = applyVows({ ...stats, runeSongs: new Set(['long_night'] as const) }, all);
    expect(next.damageTakenMult).toBeGreaterThan(stats.damageTakenMult * 1.4);
    expect(next.hopCooldownMult).toBeGreaterThan(stats.hopCooldownMult);
    expect(next.haste).toBeLessThanOrEqual(stats.haste);
    expect(next.haste).toBeGreaterThanOrEqual(0);
    expect(next.runeSongs.size).toBe(0);
    expect(next.magicFind).toBeGreaterThan(stats.magicFind + 0.9);
    expect(getVowHpMult(all)).toBeCloseTo(1.6);
    expect([getVowSips(3, all), getVowSips(1, all), getVowSips(3, undefined)]).toEqual([1, 1, 3]);
  });

  it('pay a record once, and every challenge on the shelf once', () => {
    expect(winWithVows(createVowState(), 1)).toBeNull();
    let vows = lightVows(createVowState(), 1, { heavy: 1, stiff: 1 });
    const first = winWithVows(vows, 1)!;
    expect(first).toMatchObject({ lanterns: 2, isBest: true, shelf: ['first_light'], keepsakes: 3, dust: 60 });
    const again = winWithVows(first.vows, 1)!;
    expect(again).toMatchObject({ isBest: false, shelf: [], keepsakes: 0, dust: 20 });
    vows = lightVows(first.vows, 3, all);
    const everything = winWithVows(vows, 3)!;
    expect(everything.vows.shelf).toHaveLength(VOW_SHELF.length);
    expect(everything.vows.best).toEqual({ 1: 2, 3: MOST_LANTERNS });
  });

  it('come back from a save, and shrug off nonsense', () => {
    const vows = winWithVows(lightVows(createVowState(), 1, all), 1)!.vows;
    expect(cleanVows(JSON.parse(JSON.stringify(vows)))).toEqual(vows);
    expect(cleanVows({ lit: { 1: 'x', 9: { heavy: 1 } }, best: { 1: -4, 2: 'y' }, shelf: ['moon'] })).toEqual(createVowState());
    expect(cleanVows(undefined)).toEqual(createVowState());
  });
});

describe('the market stall', () => {
  it('pays more for patience, and more than salvage always', () => {
    const item = makeItem(1);
    const prices = ASKS.map((a) => getPrice(item, a.id));
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(prices[0]).toBeGreaterThan(getSalvageDustValue(item));
    expect(WISH_MULT).toBeGreaterThan(Math.max(...ASKS.map((a) => a.mult)));
  });

  it('never sells anything with a power', () => {
    expect(canSell(makeItem(2, { rarity: 'epic' }))).toBe(false);
    expect(canSell(makeItem(3, { setId: 'night_watch' }))).toBe(false);
    expect(canSell(makeItem(4, { spellPower: 'warden_twice_told' }))).toBe(false);
  });

  it('sells each piece once, in time or a little sooner for every foe', () => {
    let stall = putOnStall(createStallState(), makeItem(5), 'quick', 0)!;
    const ms = ASKS[0].minutes * 60_000;
    expect(collectSales(stall, ms - 1)).toBeNull();
    stall = countStallKill(stall, 0);
    const paid = collectSales(stall, ms - KILL_SPEEDS_SEC * 1000)!;
    expect(paid.dust).toBe(getPrice(makeItem(5), 'quick'));
    expect(paid.stories).toHaveLength(1);
    expect(paid.stall).toMatchObject({ goods: [], sold: 1 });
    expect(collectSales(paid.stall, ms * 99)).toBeNull();
    expect(countStallKill(paid.stall, 0)).toBe(paid.stall);
  });

  it('gives a piece back until it is sold, and holds only so many', () => {
    let stall = createStallState();
    for (let i = 0; i < STALL_SLOTS; i += 1) stall = putOnStall(stall, makeItem(10 + i), 'dear', 0)!;
    expect(putOnStall(stall, makeItem(20), 'dear', 0)).toBeNull();
    const { item } = stall.goods[1];
    expect(takeBack(stall, item.id, 0)!.stall.goods).toHaveLength(STALL_SLOTS - 1);
    expect(takeBack(stall, item.id, 9e9)).toBeNull();
  });

  it('moves gear and dust through the camp, and nothing twice', () => {
    const item = makeItem(30);
    let rpg = { ...createDefaultSaveState(), bag: [item], hearthDust: 0 };
    const put = runCampAction(rpg, { kind: 'stall_put', itemId: item.id, ask: 'quick' }, 0, 1);
    expect(put.patch.bag).toEqual([]);
    rpg = { ...rpg, ...put.patch } as typeof rpg;
    expect(runCampAction(rpg, { kind: 'stall_put', itemId: item.id, ask: 'quick' }, 0, 1).ok).toBe(false);
    expect(runCampAction(rpg, { kind: 'stall_collect' }, 0, 1).ok).toBe(false);
    const back = runCampAction(rpg, { kind: 'stall_back', itemId: item.id }, 0, 1);
    expect(back.patch.bag).toEqual([item]);
    const sold = runCampAction(rpg, { kind: 'stall_collect' }, 9e9, 1);
    expect(sold.patch.hearthDust).toBe(getPrice(item, 'quick'));
    // Worn or locked pieces stay where they are
    const locked = { ...rpg, bag: [item], lockedItemIds: [item.id] };
    expect(runCampAction(locked, { kind: 'stall_put', itemId: item.id, ask: 'quick' }, 0, 1).ok).toBe(false);
  });

  it('has somebody asking for something findable, and grants it once', () => {
    for (let wish = 0; wish < 40; wish += 1) {
      const w = getWish({ ...createStallState(), wish });
      const item = makeItem(100 + wish, { slot: w.slot, rarity: 'rare' });
      expect(fitsWish(w, item)).toBe(true);
      expect(fitsWish(w, { ...item, rarity: 'common' })).toBe(false);
      const rpg = { ...createDefaultSaveState(), bag: [item], hearthDust: 0, stall: { ...createStallState(), wish } };
      const res = runCampAction(rpg, { kind: 'stall_wish', itemId: item.id }, 0, 1);
      expect(res.patch.hearthDust).toBeGreaterThan(getPrice(item, 'dear'));
      expect(res.patch.stall!.wish).toBe(wish + 1);
    }
  });

  it('comes back from a save without losing a piece', () => {
    const stall = { ...putOnStall(createStallState(), makeItem(50), 'fair', 1000)!, sold: 3, wish: 2 };
    const same = (raw: unknown) => raw as GearItem | null;
    expect(cleanStall(JSON.parse(JSON.stringify(stall)), same)).toEqual(JSON.parse(JSON.stringify(stall)));
    const broken = cleanStall({ goods: [{ item: makeItem(51), ask: 'free', soldAtMs: 'x' }, null], sold: -1 }, (r) => (r ? (r as GearItem) : null));
    expect(broken.goods).toHaveLength(1);
    expect(collectSales(broken, 1)!.dust).toBeGreaterThan(0);
    expect(cleanStall(null, same)).toEqual(createStallState());
  });
});

import { describe, expect, it } from 'vitest';
import { TREASURE_SPOTS } from '../data/treasure';
import { createFrontierChests, createFrontierMobs } from './act2Frontier';
import { ACT2_INTERIOR_AREAS } from './act2Dungeons';
import { ACT2_OBSTACLES, createAct2Chests, createAct2WorldMobs, resolveAct2WorldPosition } from './act2World';
import { addKey, CHESTS, getChestKind, getLandingSpot, isMimic, MAX_KEYS, MIMIC_MIN_HERO_LEVEL, planChest, rollKeyDrop, sanitizeKeys } from './chests';
import { resolveWorldPosition } from './collision';
import { INTERIOR_AREAS } from './dungeons';
import { createMimic, getMimicPace, isCoinTurn, MIMIC_COINS, MIMIC_LEAP, planCoins } from './mimic';
import { createRng } from './rng';
import { createDefaultSaveState } from './save';
import { parseRpgSaveWithZod } from './saveSchema';
import { SECOND_FLOORS } from './secondFloors';
import { createSouthlandChests, createSouthlandMobs } from './southlands';
import { createRivals, dealTreasureMap, getTreasureSpot, sanitizeTreasureMaps } from './treasure';
import type { ChestNode } from './types';
import { getGroundAt } from './wilds';
import { ACT1_OBSTACLES, createAct1Chests, createAct1WorldMobs } from './world';

const HERO_SPEED = 205;
const TIERS = ['cozy', 'adventurer', 'heroic'] as const;
const interiors = (specs: object) => Object.values(specs as Record<string, { createChests: () => ChestNode[] }>).flatMap((s) => s.createChests());
const deep = (act: 1 | 2) => interiors(Object.fromEntries(Object.entries(SECOND_FLOORS).filter(([, f]) => f.act === act)));
const CHESTS_IN = {
  1: [...createAct1Chests(), ...createSouthlandChests(), ...interiors(INTERIOR_AREAS), ...deep(1)],
  2: [...createAct2Chests(), ...createFrontierChests(), ...interiors(ACT2_INTERIOR_AREAS), ...deep(2)],
};

describe('loot chests', () => {
  it('puts one royal chest and a few brass ones in each act', () => {
    for (const act of [1, 2] as const) {
      const kinds = CHESTS_IN[act].map(getChestKind);
      expect(kinds.filter((k) => k === 'royal')).toHaveLength(1);
      expect(kinds.filter((k) => k === 'brass').length).toBeGreaterThanOrEqual(3);
      expect(CHESTS_IN[act].every((c) => !c.cursed || c.kind === undefined)).toBe(true);
    }
  });

  it('holds about as much altogether as when every chest held one thing', () => {
    for (const act of [1, 2] as const) {
      const locked = CHESTS_IN[act].filter((c) => !c.cursed);
      const expected = locked.reduce((sum, c) => sum + CHESTS[getChestKind(c)].loot.reduce((s, l) => s + l.chance, 0), 0);
      expect(expected / locked.length).toBeGreaterThan(0.9);
      expect(expected / locked.length).toBeLessThan(1.2);
    }
  });

  it('plans only what the act has to give', () => {
    const rng = createRng(5);
    for (let i = 0; i < 200; i++) {
      const one = planChest('royal', 1, rng);
      expect([one.brass, one.rune]).toEqual([0, false]);
      expect(one.loot.slice(0, 2)).toEqual(['actboss', 'miniboss']);
      expect(one.loot.length).toBeLessThanOrEqual(3);
      expect(planChest('royal', 2, rng).rune).toBe(true);
      expect(planChest('wooden', 1, rng).loot.length).toBeLessThanOrEqual(1);
    }
  });

  it('spreads loot out so every name can be read', () => {
    const spots = [0, 1, 2].map((i) => getLandingSpot({ x: 0, y: 0 }, i, 3));
    expect(spots[1].x - spots[0].x).toBeGreaterThan(60);
    expect(spots[0].x + spots[2].x).toBe(0);
  });
});

describe('keys', () => {
  it('come from elites and bosses, not from helpers, dummies or the crowd', () => {
    const rng = createRng(3);
    const share = (mob: Parameters<typeof rollKeyDrop>[0]) => Array.from({ length: 2000 }, () => rollKeyDrop(mob, rng)).filter(Boolean).length / 2000;
    expect(share({ tier: 'actboss' })).toBe(1);
    expect(share({ tier: 'miniboss', wildRank: 'named' })).toBeCloseTo(0.2, 1);
    expect(share({ tier: 'miniboss' })).toBeCloseTo(0.25, 1);
    expect(share({ tier: 'normal', wildRank: 'champion' })).toBeLessThan(0.12);
    expect(share({ tier: 'normal' }) + share({ tier: 'normal', wildRank: 'helper' }) + share({ tier: 'miniboss', isDummy: true })).toBe(0);
  });

  it('never goes past the ring, and cleans up odd saves', () => {
    expect(addKey({ brass: MAX_KEYS, royal: 0 }, 'brass').brass).toBe(MAX_KEYS);
    expect(addKey({ brass: 0, royal: 0 }, 'royal')).toEqual({ brass: 0, royal: 1 });
    expect(sanitizeKeys({ brass: -3, royal: 'x' }, { brass: 1, royal: 1 })).toEqual({ brass: 0, royal: 0 });
    expect(sanitizeKeys(undefined, { brass: 1, royal: 1 })).toEqual({ brass: 1, royal: 1 });
  });

  it('opens an old save with a welcome, and remembers keys, maps and finds', () => {
    const defaults = createDefaultSaveState();
    const { chestKeys: _keys, treasureMaps: _maps, ...old } = { ...defaults, act1Completed: true };
    const welcomed = parseRpgSaveWithZod(JSON.parse(JSON.stringify(old)), defaults)!;
    expect(welcomed.chestKeys).toEqual({ brass: 0, royal: 1 });
    expect(welcomed.treasureMaps).toEqual({});
    expect(welcomed.codex.foundRelics).toEqual([]);
    const spot = TREASURE_SPOTS[2][1].id;
    const kept = parseRpgSaveWithZod(JSON.parse(JSON.stringify({ ...defaults, chestKeys: { brass: 2, royal: 0 }, treasureMaps: { 1: 'nowhere', 2: spot } })), defaults)!;
    expect(kept.chestKeys).toEqual({ brass: 2, royal: 0 });
    expect(kept.treasureMaps).toEqual({ 2: spot });
  });
});

describe('the chest with teeth', () => {
  it('is always the same chest in the same run, always wooden, and never in the first levels', () => {
    let bites = 0;
    for (let seed = 1; seed <= 400; seed++) {
      for (const chest of CHESTS_IN[1]) {
        const bite = isMimic(chest, seed, 8);
        expect(isMimic(chest, seed, 8)).toBe(bite);
        expect(isMimic(chest, seed, MIMIC_MIN_HERO_LEVEL - 1)).toBe(false);
        if (!bite) continue;
        bites += 1;
        expect(chest.cursed ?? false).toBe(false);
        expect(getChestKind(chest)).toBe('wooden');
      }
    }
    expect(bites / 400).toBeGreaterThan(0.4);
    expect(bites / 400).toBeLessThan(1.1);
  });

  it('never counts toward the run', () => {
    const mob = createMimic({ id: 'chest-bramble', x: 500, y: 500 }, 1, 5, 6, 'cozy');
    expect(mob).toMatchObject({ kind: 'chest_mimic', eventId: 'mimic-chest-bramble', tier: 'normal', isElite: false });
  });

  it('can be dodged on foot on every tier, leaps and coins alike', () => {
    for (const tier of TIERS) {
      const { warnSec, cooldownSec, dazedSec } = getMimicPace(tier);
      const reaction = 0.35;
      expect((warnSec - reaction) * HERO_SPEED).toBeGreaterThan(MIMIC_LEAP.radius);
      expect(cooldownSec).toBeGreaterThan(dazedSec + warnSec * 0.5);
      const coins = planCoins({ x: 0, y: 0 }, { x: 200, y: 0 }, tier);
      expect(coins).toHaveLength(MIMIC_COINS.count);
      // One step to the side clears all three
      expect(coins.every((c) => Math.abs(c.y) < 1)).toBe(true);
      expect((coins[0].landsAtSec - reaction) * HERO_SPEED).toBeGreaterThan(MIMIC_COINS.radius);
    }
    expect([0, 1, 2, 3, 4, 5].map(isCoinTurn)).toEqual([false, false, true, false, false, true]);
  });
});

describe('treasure maps', () => {
  it('leads to open ground, away from chests, elites and packs', () => {
    for (const act of [1, 2] as const) {
      const mobs = act === 1 ? [...createAct1WorldMobs(), ...createSouthlandMobs()] : [...createAct2WorldMobs(), ...createFrontierMobs()];
      for (const spot of TREASURE_SPOTS[act]) {
        const at = act === 1 ? resolveWorldPosition(spot, spot, true) : resolveAct2WorldPosition(spot, spot, true);
        expect(Math.hypot(at.x - spot.x, at.y - spot.y)).toBeLessThan(1);
        const gap = (o: { x: number; y: number }) => Math.hypot(o.x - spot.x, o.y - spot.y);
        expect((act === 1 ? ACT1_OBSTACLES : ACT2_OBSTACLES).every((o) => gap(o) > o.radius + 50)).toBe(true);
        expect(mobs.every((m) => gap(m) > (m.isElite ? 400 : 120))).toBe(true);
      }
    }
  });

  it('sends nobody somewhere far over their head, and deals one map at a time', () => {
    const rng = createRng(8);
    for (let i = 0; i < 60; i++) {
      const spot = dealTreasureMap(1, {}, 4, rng)!;
      expect(getGroundAt(1, spot).level).toBeLessThanOrEqual(5);
      expect(dealTreasureMap(1, { 1: spot.id }, 4, rng)).toBeNull();
      expect(dealTreasureMap(2, { 1: spot.id }, 11, rng)).not.toBeNull();
      expect(getTreasureSpot(1, { 1: spot.id })).toBe(spot);
    }
    expect(sanitizeTreasureMaps(7)).toEqual({});
  });

  it('sends rivals that never count toward the run', () => {
    const foes = createRivals(2, TREASURE_SPOTS[2][0], 14, 'adventurer');
    expect(foes).toHaveLength(2);
    expect(foes.every((f) => f.eventId === TREASURE_SPOTS[2][0].id)).toBe(true);
  });
});

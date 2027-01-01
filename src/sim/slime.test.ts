import { describe, expect, it } from 'vitest';
import { createSlimelings, INTERIOR_AREAS } from './dungeons';
import { computeAct1QuestState } from './quest';
import {
  absorbSlimeling,
  addPuddle,
  applySlimeHit,
  crawlHome,
  findPuddleUnder,
  getSlimeBounce,
  getSlimelingSpots,
  getSlimePace,
  getSlimeSize,
  GOO_RADIUS,
  GOO_SQUASH,
  SLIME_SPLIT_FLOORS,
  SLIMELING_ABSORB_RADIUS,
  SLIMELING_THROW_RADIUS,
  stepPuddles,
  type GooPuddle,
} from './slime';
import type { WorldTier } from './types';

const TIERS: WorldTier[] = ['cozy', 'adventurer', 'heroic'];
const HERO_SPEED = 225;
const HOP_COOLDOWN = 1.05;

describe('Elder Bramble Slime', () => {
  const elder = INTERIOR_AREAS.mossy_burrow.createMobs().find((m) => m.id === 'elder-moss-slime')!;

  it('splits at both thresholds, however hard he is hit, and then can be finished off', () => {
    let hp = elder.maxHp;
    let splits = 0;
    for (const floor of SLIME_SPLIT_FLOORS) {
      const hit = applySlimeHit(hp, elder.maxHp, splits, 99_999);
      expect(hit).toEqual({ hp: Math.round(elder.maxHp * floor), splits: true });
      hp = hit.hp;
      splits++;
    }
    expect(applySlimeHit(hp, elder.maxHp, splits, 99_999)).toEqual({ hp: 0, splits: false });
    expect(applySlimeHit(elder.maxHp, elder.maxHp, 0, 10)).toEqual({ hp: elder.maxHp - 10, splits: false });
  });

  it('does not split again for health he already lost, even after healing back above the line', () => {
    const healed = absorbSlimeling(Math.round(elder.maxHp * SLIME_SPLIT_FLOORS[0]), elder.maxHp, 'heroic');
    expect(healed).toBeGreaterThan(elder.maxHp * SLIME_SPLIT_FLOORS[0]);
    expect(applySlimeHit(healed, elder.maxHp, 1, healed - elder.maxHp * 0.5).splits).toBe(false);
    expect(absorbSlimeling(elder.maxHp, elder.maxHp, 'heroic')).toBe(elder.maxHp);
  });

  it('never heals back everything a phase took, even if every slimeling gets home', () => {
    for (const tier of TIERS) {
      const pace = getSlimePace(tier);
      expect(pace.slimelings * pace.healPct).toBeLessThan(1 - SLIME_SPLIT_FLOORS[0]);
    }
  });

  it('shrinks as he goes, and is smallest as a core', () => {
    const sizes = [getSlimeSize({}), getSlimeSize({ splits: 1 }), getSlimeSize({ splits: 2 }), getSlimeSize({ splits: 1, scattered: true })];
    expect([...sizes].sort((a, b) => b - a)).toEqual(sizes);
  });

  it('asks more of the hero on each tier', () => {
    const [cozy, adventurer, heroic] = TIERS.map(getSlimePace);
    for (const key of ['bounces', 'gooSec', 'slimelings', 'crawlSpeed', 'healPct'] as const) {
      expect(cozy[key]).toBeLessThan(adventurer[key]);
      expect(adventurer[key]).toBeLessThan(heroic[key]);
    }
    for (const tier of TIERS) {
      const bounce = getSlimeBounce(tier);
      expect((bounce.windupSec + bounce.dashSec) * HERO_SPEED).toBeGreaterThan(bounce.radius * 1.8);
      // Every bounce in a chain can be hopped
      expect(bounce.windupSec + bounce.dashSec).toBeGreaterThan(HOP_COOLDOWN);
    }
  });

  it('throws his pieces clear, and they crawl home and no further', () => {
    const core = { x: 1345, y: 540 };
    for (const spot of getSlimelingSpots(core, 5, 1)) {
      expect(Math.hypot(spot.x - core.x, spot.y - core.y)).toBeCloseTo(SLIMELING_THROW_RADIUS);
    }
    let at = { x: core.x + SLIMELING_THROW_RADIUS, y: core.y };
    let seconds = 0;
    for (; seconds < 20; seconds += 1 / 60) {
      const step = crawlHome(at, core, getSlimePace('heroic').crawlSpeed, 1 / 60);
      at = step.position;
      if (step.home) break;
    }
    expect(seconds).toBeGreaterThan(3);
    expect(seconds).toBeLessThan(5);
    expect(Math.hypot(at.x - core.x, at.y - core.y)).toBeLessThanOrEqual(SLIMELING_ABSORB_RADIUS);
    expect(crawlHome(core, core, 60, 1)).toEqual({ position: core, home: true });
  });

  it('keeps slimelings out of the Serpent Gate count', () => {
    const pieces = createSlimelings(5, 0, 0, 5);
    expect(new Set(pieces.map((p) => p.id)).size).toBe(5);
    pieces.forEach((p) => (p.alive = false));
    expect(computeAct1QuestState({ waystoneLit: true, mobs: pieces, act1AlreadyCompleted: false }).gateKills).toBe(0);
  });

  it('leaves goo that dries up and never floods the floor', () => {
    let goo: GooPuddle[] = addPuddle([], { x: 100, y: 100 }, 'cozy', 5);
    expect(findPuddleUnder(goo, { x: 100 + GOO_RADIUS - 2, y: 100 })).toBeDefined();
    expect(findPuddleUnder(goo, { x: 100, y: 100 + GOO_RADIUS * GOO_SQUASH + 4 })).toBeUndefined();
    expect(stepPuddles(goo, getSlimePace('cozy').gooSec + 0.1)).toEqual([]);
    for (let i = 0; i < 30; i++) goo = addPuddle(goo, { x: i, y: 0 }, 'heroic', 5);
    expect(goo.length).toBeLessThan(10);
    expect(goo.at(-1)!.x).toBe(29);
  });
});

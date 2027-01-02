import { describe, expect, it } from 'vitest';
import { PROP_SPOTS } from '../render/campProps';
import { createActRun, createAllAreaStates, getActRunMobs, type AreasMap } from '../render/areaRuntime';
import { FISHING_SPOTS, RESIDENTS } from '../data/camp';
import { TREASURE_SPOTS } from '../data/treasure';
import { computeAct3QuestState, LIGHTHOUSE_REQUIRED_KILLS } from './act3Quest';
import { GULL_ROCK, isOnMainland, isOnSandbar, isSandbarDry, SANDBAR, toDryLand } from './act3Shore';
import {
  ACT3_DRIFT_BOTTLES,
  ACT3_LOW_TIDE_CHEST_IDS,
  ACT3_OBSTACLES,
  ACT3_PORTALS,
  ACT3_TIDE_POOLS,
  createAct3Chests,
  createAct3FoghornWave,
  createAct3Herbs,
  createAct3RoadLanterns,
  createAct3WorldMobs,
  getTideState,
  isInHighTidePool,
  LIGHTHOUSE_GATE_X,
  resolveAct3WorldPosition,
  TIDE_CYCLE_SEC,
} from './act3World';
import { ACT_HOMES } from './actHomes';
import { ACT3_STAR_SPOTS } from './fallingStars';
import { rollRandomRune } from './forging';
import { ALL_CHASE_EPICS } from '../data/items';
import { createRng } from './rng';
import { captureRunSnapshot, sanitizeRunSnapshot } from './runSnapshot';
import type { Vec2 } from './types';
import { WAYSTONES } from './waystones';

const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
const stands = (p: Vec2, dry = true) => gap(resolveAct3WorldPosition(p, p, true, dry), p) < 0.01;

describe('the coast', () => {
  it('has dry, open ground under everything a hero looks for', () => {
    const home = ACT_HOMES[3];
    const places: [string, Vec2][] = [
      ...createAct3WorldMobs().map((m): [string, Vec2] => [m.id, m]),
      ...createAct3Herbs().map((h): [string, Vec2] => [h.id, h]),
      ...createAct3Chests().map((c): [string, Vec2] => [c.id, c]),
      ...createAct3RoadLanterns().map((l): [string, Vec2] => [l.id, l]),
      ...ACT3_PORTALS.map((p): [string, Vec2] => [p.id, p]),
      ...ACT3_DRIFT_BOTTLES.map((b): [string, Vec2] => [b.id, b]),
      ...TREASURE_SPOTS[3].map((t): [string, Vec2] => [t.id, t]),
      ...ACT3_STAR_SPOTS.map((s, i): [string, Vec2] => [`star ${i}`, s]),
      ...WAYSTONES.filter((w) => w.act === 3).map((w): [string, Vec2] => [w.id, w.pos]),
      ...FISHING_SPOTS.filter((f) => f.act === 3).map((f): [string, Vec2] => [f.id, f]),
      ...RESIDENTS.map((r): [string, Vec2] => [r.id, r.home[3]]),
      ...Object.entries(PROP_SPOTS).map(([id, at]): [string, Vec2] => [id, at[3]]),
      ...[home.pos, home.rowan, home.orin!, home.stash, home.skiff!, home.cottageGate, home.kettleHatch].map((p, i): [string, Vec2] => [`home ${i}`, p]),
    ];
    for (const [id, at] of places) expect(stands(at), `${id} at ${at.x},${at.y}`).toBe(true);
  });

  it('keeps falling stars in front of the gate, out of the coves and away from home', () => {
    for (const s of ACT3_STAR_SPOTS) {
      expect(s.x).toBeLessThan(LIGHTHOUSE_GATE_X - 40);
      expect(isInHighTidePool(s, getTideState(TIDE_CYCLE_SEC / 2))).toBe(false);
      expect(gap(s, ACT_HOMES[3].pos)).toBeGreaterThan(390);
    }
  });

  it('puts the sea where nobody can walk, at any speed and in any direction', () => {
    const rng = createRng(77);
    let at: Vec2 = { ...ACT_HOMES[3].pos };
    for (let i = 0; i < 20000; i++) {
      const a = rng() * Math.PI * 2;
      at = resolveAct3WorldPosition({ x: at.x + Math.cos(a) * 60, y: at.y + Math.sin(a) * 60 }, at, false);
      expect(isOnMainland(at) && at.x < LIGHTHOUSE_GATE_X).toBe(true);
    }
  });
});

describe('the sandbar', () => {
  const walk = (from: Vec2, to: Vec2, dry: boolean) => {
    let at = from;
    for (let i = 0; i < 400 && gap(at, to) > 3; i++) {
      const d = gap(at, to);
      at = resolveAct3WorldPosition({ x: at.x + ((to.x - at.x) / d) * 3.5, y: at.y + ((to.y - at.y) / d) * 3.5 }, at, false, dry);
    }
    return at;
  };
  const beach = { x: 1905, y: 520 };
  const rock = { x: GULL_ROCK.x, y: GULL_ROCK.y };

  it('leads to Gull Rock and back while it is dry, and nowhere while it is not', () => {
    expect(gap(walk(beach, rock, true), rock)).toBeLessThan(4);
    expect(gap(walk(rock, beach, true), beach)).toBeLessThan(4);
    expect(isOnMainland(walk(beach, rock, false))).toBe(true);
    expect(isOnMainland(walk(rock, beach, false))).toBe(false);
  });

  it('puts whoever is standing on it ashore when the water comes, and leaves everybody else alone', () => {
    for (let t = 0.1; t < 0.95; t += 0.1) {
      const on = { x: SANDBAR.from.x + (SANDBAR.to.x - SANDBAR.from.x) * t, y: SANDBAR.from.y + (SANDBAR.to.y - SANDBAR.from.y) * t };
      const after = toDryLand(on, false);
      expect(isOnSandbar(after)).toBe(false);
      expect(gap(after, on)).toBeLessThan(130);
    }
    expect(toDryLand(rock, false)).toBe(rock);
    expect(toDryLand(beach, false)).toBe(beach);
  });

  it('stays dry long enough to walk there, open the chest and walk back', () => {
    let drySec = 0;
    for (let s = 0; s < TIDE_CYCLE_SEC; s++) if (isSandbarDry(getTideState(s).level)) drySec++;
    const chest = createAct3Chests().find((c) => c.id === 'a3-chest-gull-rock')!;
    expect(drySec).toBeGreaterThan(((gap(beach, chest) * 2) / 225) * 2);
    expect(drySec).toBeLessThan(40);
  });
});

describe('the tide', () => {
  it('goes round smoothly and always says how long is left', () => {
    for (let s = 0; s < 130; s += 0.25) {
      const now = getTideState(s);
      expect(Math.abs(getTideState(s + 0.25).level - now.level)).toBeLessThan(0.02);
      const before = getTideState(s + now.secondsToChange - 0.02);
      const after = getTideState(s + now.secondsToChange + 0.02);
      if (now.secondsToChange > 0.05) expect(before.phase).toBe(now.phase);
      expect(after.phase).not.toBe(now.phase);
    }
  });

  it('hides its chests and letters in coves, each with room to reach it', () => {
    const high = getTideState(TIDE_CYCLE_SEC / 2);
    const sunk = createAct3Chests().filter((c) => ACT3_LOW_TIDE_CHEST_IDS.has(c.id));
    expect(sunk).toHaveLength(ACT3_LOW_TIDE_CHEST_IDS.size);
    for (const thing of [...sunk, ...ACT3_DRIFT_BOTTLES]) expect(isInHighTidePool(thing, high), thing.id).toBe(true);
    for (const b of ACT3_DRIFT_BOTTLES) for (const c of sunk) expect(gap(b, c), b.id).toBeGreaterThan(90);
    for (const pool of ACT3_TIDE_POOLS) for (const o of ACT3_OBSTACLES) expect(gap(pool, o) - o.radius, pool.id).toBeGreaterThan(pool.ry * 0.5);
  });
});

describe('an Act 3 run', () => {
  const areas = createAllAreaStates(21, 'cozy', createRng(5)) as AreasMap;
  it('asks for three lenses and enough foes, then for the king', () => {
    const mobs = getActRunMobs(areas, 3);
    const quest = (beaten: (m: (typeof mobs)[number]) => boolean) =>
      computeAct3QuestState({ waystoneLit: true, mobs: mobs.map((m) => ({ ...m, alive: !beaten(m) })), act3AlreadyCompleted: false, bottlesOpened: 4 });
    expect(quest(() => false)).toMatchObject({ step: 2, gateUnsealed: false });
    expect(quest((m) => m.tier === 'normal')).toMatchObject({ step: 2, gateUnsealed: false });
    expect(quest((m) => m.tier === 'miniboss')).toMatchObject({ step: 2, gateUnsealed: false });
    expect(quest((m) => m.tier !== 'actboss')).toMatchObject({ step: 3, gateUnsealed: true });
    expect(quest(() => true)).toMatchObject({ step: 4, marcusDefeated: true });
  });

  it('has enough foes on this side of the gate to open it', () => {
    const near = getActRunMobs(areas, 3).filter((m) => m.tier === 'normal' && (!areas.act3_overworld.mobs.includes(m) || m.homeX < LIGHTHOUSE_GATE_X) && !areas.great_lighthouse.mobs.includes(m));
    expect(near.length).toBeGreaterThanOrEqual(LIGHTHOUSE_REQUIRED_KILLS + 5);
  });

  it('never counts the foghorn’s foes', () => {
    for (const wave of [1, 2] as const) for (const m of createAct3FoghornWave(wave)) expect(m.isWave).toBe(true);
  });

  it('remembers the coast, and leaves runs without one alone', () => {
    const act3 = { seed: 33, heroLevel: 22, waystoneLit: true, shrineCleared: false, clearRewarded: false };
    const run = { ...createActRun(1, 5, 'cozy', 1).areas, ...createActRun(2, 14, 'cozy', 2).areas, ...createActRun(3, 22, 'cozy', 33).areas } as AreasMap;
    run.act3_overworld.chests[0].opened = true;
    const flags = { seed: 1, heroLevel: 5, worldTier: 'cozy' as const, waystoneLit: true, shrineCleared: false, clearRewarded: false, areaId: 'act3_overworld' as const };
    const load = (raw: object) => sanitizeRunSnapshot(JSON.parse(JSON.stringify(raw)), 'cozy')!;
    const saved = load(captureRunSnapshot(run, [], { ...flags, act3 }));
    expect(saved.act3).toEqual(act3);
    expect(saved.openedChestIds).toEqual([run.act3_overworld.chests[0].id]);
    expect(load(captureRunSnapshot(run, [], flags)).act3).toBeUndefined();
    for (const bad of [5, {}, { seed: 'x', heroLevel: 3 }, { seed: 4, heroLevel: -1 }]) expect(load({ ...captureRunSnapshot(run, [], flags), act3: bad }).act3).toBeUndefined();
  });

  it('does not change the foes of the older acts', () => {
    const ids = (a: Partial<AreasMap>) => JSON.stringify([a.overworld?.mobs, a.act2_overworld?.mobs]);
    const only = { ...createActRun(1, 8, 'heroic', 9).areas, ...createActRun(2, 15, 'heroic', 9).areas };
    const all = { ...createActRun(1, 8, 'heroic', 9).areas, ...createActRun(2, 15, 'heroic', 9).areas, ...createActRun(3, 21, 'heroic', 9).areas };
    expect(ids(all)).toBe(ids(only));
  });
});

describe('what the coast gives', () => {
  it('has runes of its own, which never turn up in the older acts', () => {
    const roll = (act: 1 | 2 | 3) => {
      const rng = createRng(4);
      return new Set(Array.from({ length: 400 }, () => rollRandomRune(rng, act)));
    };
    for (const act of [1, 2] as const) expect(roll(act).size).toBe(6);
    expect(roll(3).size).toBe(9);
  });

  it('drops no epic whose power is not built, and by now all of them are', () => {
    expect(ALL_CHASE_EPICS.filter((x) => x.soon)).toHaveLength(0);
  });
});

import { describe, expect, it } from 'vitest';
import { createActRun, createAllAreaStates, type AreasMap } from '../render/areaRuntime';
import { HONEY_BADGER_ID } from './badger';
import { BARON_ID, CHEESE_RADIUS, countGuardCalls, getBaronPace, getWheelPosition, planCheeseWheels, planFlourBombs, stepCheeseWheel } from './baron';
import { isInRushPath } from './bear';
import { resolveWorldPosition } from './collision';
import { scaleMobForWorldTier } from './difficulty';
import { INTERIOR_AREAS, OVERWORLD_PORTALS, resolveInteriorPosition } from './dungeons';
import { stepCharge } from './encounters';
import { computeAct1QuestState, GATE_REQUIRED_KILLS } from './quest';
import { createRng } from './rng';
import { applyRunSnapshot, captureRunSnapshot, sanitizeRunSnapshot } from './runSnapshot';
import { createDefaultSaveState } from './save';
import { parseRpgSaveWithZod } from './saveSchema';
import { getHedgehogPace, planHedgehogRoll, planOwlSwoop } from './southFoes';
import { createSouthlandChests, createSouthlandHerbs, createSouthlandLanterns, createSouthlandMobs, SCARECROW_POS } from './southlands';
import type { MobCharge, Vec2, WorldTier } from './types';
import { getTravelStops, LASTING_WAYSTONES, lightWaystone, sanitizeWaystones, WAYSTONES } from './waystones';
import { WILD_SPOTS } from './wilds';
import {
  ACT1_OBSTACLES,
  CAMPFIRE_POS,
  createAct1Chests,
  createAct1Herbs,
  createAct1RoadLanterns,
  createAct1WorldMobs,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './world';

const TIERS: readonly WorldTier[] = ['cozy', 'adventurer', 'heroic'];
const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
const cellar = INTERIOR_AREAS.mill_cellar;
const cellarPortal = OVERWORLD_PORTALS.find((p) => p.targetArea === 'mill_cellar')!;
const arrival = { x: cellar.portals[0].targetX, y: cellar.portals[0].targetY };
const OPEN = { minX: -5000, maxX: 5000, minY: -5000, maxY: 5000 };

describe('the southlands map', () => {
  it('puts everything on ground a hero can stand on', () => {
    const places: Array<[string, Vec2]> = [
      ...createSouthlandMobs().map((m): [string, Vec2] => [m.id, m]),
      ...createSouthlandHerbs().map((h): [string, Vec2] => [h.id, h]),
      ...createSouthlandChests().map((c): [string, Vec2] => [c.id, c]),
      ...createSouthlandLanterns().map((l): [string, Vec2] => [l.id, l]),
      ...WAYSTONES.filter((w) => w.act === 1).map((w): [string, Vec2] => [w.id, { x: w.pos.x, y: w.pos.y + 52 }]),
      ...LASTING_WAYSTONES.filter((w) => w.act === 1).map((w): [string, Vec2] => [`${w.id} stone`, w.pos]),
      ...WILD_SPOTS[1].filter((s) => s.y > 2050).map((s): [string, Vec2] => [`wild spot ${s.x},${s.y}`, s]),
      ['cellar door', cellarPortal],
      ['cellar arrival', arrival],
      ['scarecrow', SCARECROW_POS],
    ];
    for (const [name, at] of places) {
      const stood = resolveWorldPosition(at, at, false);
      expect([stood.x, stood.y], name).toEqual([at.x, at.y]);
      for (const o of ACT1_OBSTACLES) expect(gap(at, o) - o.radius, `${name} by the obstacle at ${o.x},${o.y}`).toBeGreaterThan(18);
    }
    expect(gap(arrival, cellarPortal)).toBeGreaterThan(60);
  });

  it('never reuses an id anywhere in Act 1', () => {
    const interiors = Object.values(INTERIOR_AREAS);
    const lists = {
      foes: [...createAct1WorldMobs(), ...createSouthlandMobs(), ...interiors.flatMap((a) => a.createMobs())],
      herbs: [...createAct1Herbs(), ...createSouthlandHerbs(), ...interiors.flatMap((a) => a.createHerbs())],
      chests: [...createAct1Chests(), ...createSouthlandChests(), ...interiors.flatMap((a) => a.createChests())],
      lanterns: [...createAct1RoadLanterns(), ...createSouthlandLanterns()],
    };
    for (const [name, list] of Object.entries(lists)) {
      const ids = list.map((e) => e.id);
      expect(ids.filter((id, i) => ids.indexOf(id) !== i), name).toEqual([]);
    }
  });

  it('can be walked to, and loops back up to the Causeway, while the gate is shut', () => {
    const STEP = 20;
    const cell = (p: Vec2): Vec2 => ({ x: Math.round(p.x / STEP), y: Math.round(p.y / STEP) });
    const key = (c: Vec2) => c.y * 10_000 + c.x;
    /** Walks a grid of real steps. Nothing above `northEdge` may be used. */
    const walkFrom = (start: Vec2, northEdge = 0) => {
      const seen = new Set<number>([key(cell(start))]);
      const queue = [cell(start)];
      for (let c = queue.pop(); c; c = queue.pop()) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const next = { x: c.x + dx, y: c.y + dy };
          const to = { x: next.x * STEP, y: next.y * STEP };
          if (seen.has(key(next)) || to.y < northEdge || to.x > WORLD_WIDTH || to.y > WORLD_HEIGHT) continue;
          const got = resolveWorldPosition(to, { x: c.x * STEP, y: c.y * STEP }, false);
          if (gap(got, to) > 1) continue;
          seen.add(key(next));
          queue.push(next);
        }
      }
      return (p: Vec2) => seen.has(key(cell(p)));
    };
    const moonmoss = LASTING_WAYSTONES[0].pos;
    const mill = LASTING_WAYSTONES[1].pos;
    const reached = walkFrom(CAMPFIRE_POS);
    for (const p of [moonmoss, mill, arrival, { x: 2330, y: 1400 }]) expect(reached(p), `${p.x},${p.y}`).toBe(true);
    for (const m of createSouthlandMobs()) expect(reached(m), m.id).toBe(true);
    // Over the mill bridge alone: the two northern bridges are above this edge
    const south = walkFrom(moonmoss, 1500);
    expect(south(mill)).toBe(true);
    expect(south({ x: 2330, y: 1540 })).toBe(true);
  });
});

describe('the cellar', () => {
  const seal = cellar.seal!;
  const mobs = cellar.createMobs();
  const regular = mobs.filter((m) => m.tier === 'normal');

  it('keeps everything clear of the pillars and inside the walls', () => {
    for (const at of [...mobs, ...cellar.createHerbs(), ...cellar.createChests(), cellar.spawnPos]) {
      expect(resolveInteriorPosition(at, cellar)).toEqual({ x: at.x, y: at.y });
    }
    expect({ x: cellarPortal.targetX, y: cellarPortal.targetY }).toEqual(cellar.spawnPos);
  });

  it('puts the Baron and his vault behind the wall, and enough foes in front of it', () => {
    expect(seal.bossId).toBe(BARON_ID);
    expect(mobs.find((m) => m.id === BARON_ID)!.x).toBeGreaterThan(seal.x + 100);
    expect(cellar.createChests().find((c) => c.id === 'chest-cellar-vault')!.x).toBeGreaterThan(seal.x);
    for (const m of regular) expect(m.x, m.id).toBeLessThan(seal.x - 50);
    expect(regular.length).toBeGreaterThanOrEqual(seal.requiredKills);
  });
});

describe('southern foes', () => {
  const from = { x: 0, y: 0 };
  const hero = { x: 200, y: 0 };
  const rock = { x: 100, y: 0, radius: 40 };
  /** Plays the dash out in small steps. */
  const isHit = (charge: MobCharge, at: Vec2) => {
    for (let c = charge; ; ) {
      const step = stepCharge(c, 1 / 60);
      if (isInRushPath(step.charge, step.position, at)) return true;
      if (step.done) return false;
      c = step.charge;
    }
  };

  it('lets owls fly over rocks but stops a rolling hedgehog', () => {
    expect(planOwlSwoop(from, hero, 'cozy', OPEN).to.x).toBeGreaterThan(hero.x);
    const clear = planHedgehogRoll(from, hero, 'cozy', true, [], OPEN);
    expect([clear.to.x > hero.x, clear.rush!.crashes]).toEqual([true, false]);
    const blocked = planHedgehogRoll(from, hero, 'cozy', true, [rock], OPEN);
    expect(blocked.to.x).toBeLessThan(rock.x - rock.radius);
    expect(blocked.rush!.crashes).toBe(true);
  });

  it('hits a hero who stands in the lane, and misses one who steps aside', () => {
    for (const tier of TIERS) {
      for (const charge of [planOwlSwoop(from, hero, tier, OPEN), planHedgehogRoll(from, hero, tier, true, [], OPEN)]) {
        expect(isHit(charge, hero), tier).toBe(true);
        expect(isHit(charge, { x: 200, y: 75 }), tier).toBe(false);
        // A hero runs at 225: every warning leaves time to get clear
        expect(charge.windupSec * 225, tier).toBeGreaterThan(75);
      }
    }
  });

  it('gives less warning and rolls more often on harder tiers', () => {
    const swoops = TIERS.map((t) => planOwlSwoop(from, hero, t, OPEN).windupSec);
    const paces = TIERS.map(getHedgehogPace);
    for (const i of [1, 2]) {
      expect(swoops[i]).toBeLessThan(swoops[i - 1]);
      expect(paces[i].firstWindupSec).toBeLessThan(paces[i - 1].firstWindupSec);
      expect(paces[i].rolls).toBeGreaterThan(paces[i - 1].rolls);
      expect(paces[i].dizzySec).toBeLessThan(paces[i - 1].dizzySec);
    }
    const next = planHedgehogRoll(from, hero, 'heroic', false, [], OPEN);
    expect(next.windupSec).toBeLessThan(planHedgehogRoll(from, hero, 'heroic', true, [], OPEN).windupSec);
  });
});

describe('Baron von Crumb', () => {
  const from = { x: 0, y: 0 };
  const hero = { x: 300, y: 0 };
  const plan = (tier: WorldTier, pillars: Array<Vec2 & { radius: number }> = [], bounds = { minX: -600, maxX: 600, minY: -600, maxY: 600 }) =>
    planCheeseWheels('b', from, hero, tier, 40, pillars, bounds);
  const countHits = (tier: WorldTier, at: Vec2, dt: number) =>
    plan(tier).reduce((total, first) => {
      let wheel = first;
      for (let i = 0; i < 2000; i++) {
        const step = stepCheeseWheel(wheel, at, dt);
        if (step.touchesHero) total += 1;
        if (step.done) return total;
        wheel = step.wheel;
      }
      throw new Error('the wheel never stopped');
    }, 0);

  it('stops a wheel at a pillar or a wall', () => {
    expect(plan('cozy')[0].length).toBe(600);
    const hidden = plan('cozy', [{ x: 200, y: 0, radius: 50 }])[0];
    expect(hidden.length).toBeLessThan(150);
    expect(getWheelPosition({ ...hidden, travelled: hidden.length }).x + CHEESE_RADIUS).toBeLessThan(hero.x - 16);
  });

  it('hits once at most, even on a slow frame, and misses a sidestep', () => {
    for (const dt of [1 / 60, 0.1, 0.25, 0.5]) {
      expect(countHits('cozy', hero, dt), `dt ${dt}`).toBe(1);
      expect(countHits('heroic', hero, dt), `dt ${dt}`).toBe(1);
      expect(countHits('cozy', { x: 300, y: 60 }, dt), `dt ${dt}`).toBe(0);
    }
    // Between two of the Heroic wheels
    expect(countHits('heroic', { x: 600 * Math.cos(0.12), y: 600 * Math.sin(0.12) }, 0.1)).toBe(0);
  });

  it('leaves safe ground close by between the flour bags', () => {
    for (const tier of TIERS) {
      for (const turn of [0, 0.7, 2]) {
        const bombs = planFlourBombs(hero, tier, turn);
        expect(bombs).toHaveLength(getBaronPace(tier).flourBombs);
        expect(gap(bombs[0], hero)).toBe(0);
        const reach = Math.min(...bombs.map((b) => b.landsAtSec)) * 225;
        const ways = Array.from({ length: 48 }, (_, i) => (i * Math.PI) / 24).flatMap((a) =>
          [0.5, 0.65, 0.8, 0.95].map((d) => ({ x: hero.x + Math.cos(a) * reach * d, y: hero.y + Math.sin(a) * reach * d })),
        );
        const safe = ways.filter((p) => bombs.every((b) => gap(p, b) > b.radius));
        expect(safe.length, `${tier} turn ${turn}`).toBeGreaterThan(0);
      }
    }
  });

  it('calls his guards twice, and not as he falls', () => {
    let calls = 0;
    for (let hp = 2100; hp > 0; hp -= 7) {
      const due = countGuardCalls(hp, 2100);
      expect(due - calls).toBeLessThanOrEqual(1);
      calls = Math.max(calls, due);
    }
    expect(calls).toBe(2);
    expect(countGuardCalls(2100, 2100)).toBe(0);
    expect(countGuardCalls(0, 2100)).toBe(0);
  });
});

describe('waystones', () => {
  const load = (extra: object) => {
    const defaults = createDefaultSaveState();
    const { foundWaystones: _unused, ...old } = defaults;
    return parseRpgSaveWithZod(JSON.parse(JSON.stringify({ ...old, ...extra })), defaults)!.foundWaystones;
  };

  it('loads saves from before there were any, and drops ids it does not know', () => {
    expect(load({})).toEqual([]);
    expect(load({ foundWaystones: 'moonmoss' })).toEqual([]);
    expect(load({ foundWaystones: ['old_mill', 'outskirts', 7, 'atlantis'] })).toEqual(['old_mill']);
    expect(sanitizeWaystones(LASTING_WAYSTONES.map((w) => w.id))).toEqual(LASTING_WAYSTONES.map((w) => w.id));
  });

  it('always opens home, follows the run for the quest stone, and keeps the rest', () => {
    for (const act of [1, 2] as const) {
      const lit = (quest: boolean, found: string[]) => getTravelStops(act, quest, found).filter((s) => s.lit).map((s) => s.id);
      const home = act === 1 ? 'campfire' : 'dry_pier';
      const quest = act === 1 ? 'outskirts' : 'causeway';
      expect(lit(false, [])).toEqual([home]);
      expect(lit(true, [])).toEqual([home, quest]);
    }
    const found = lightWaystone(lightWaystone([], 'moonmoss'), 'moonmoss');
    expect(found).toEqual(['moonmoss']);
    expect(getTravelStops(1, false, found).find((s) => s.id === 'moonmoss')!.lit).toBe(true);
  });
});

describe('the Serpent Gate with the south open', () => {
  const runWith = (kills: number, badgerBeaten: boolean) => {
    const mobs = [...createAct1WorldMobs(), ...createSouthlandMobs(), ...Object.values(INTERIOR_AREAS).flatMap((a) => a.createMobs())];
    for (const m of mobs) if (['elder-moss-slime', 'thornback-matriarch'].includes(m.id)) m.alive = false;
    for (const m of mobs.filter((o) => o.tier === 'normal' && !o.isDummy).slice(0, kills)) m.alive = false;
    if (badgerBeaten) mobs.find((m) => m.id === HONEY_BADGER_ID)!.alive = false;
    return computeAct1QuestState({ waystoneLit: true, mobs, act1AlreadyCompleted: false });
  };

  it('asks for 30 foes, and counts the ones in the south', () => {
    expect(GATE_REQUIRED_KILLS).toBe(30);
    expect(runWith(29, false).gateReady).toBe(false);
    expect(runWith(30, false)).toMatchObject({ gateReady: true, gateUnsealed: false });
    expect(runWith(30, true).gateUnsealed).toBe(true);
    const south = createSouthlandMobs().map((m) => ({ ...m, alive: false }));
    expect(computeAct1QuestState({ waystoneLit: true, mobs: south, act1AlreadyCompleted: false }).gateKills).toBe(30);
  });

  it('stays open for a run that had already beaten the badger', () => {
    expect(runWith(20, true)).toMatchObject({ gateReady: true, gateUnsealed: true });
  });
});

describe('runs saved before the south existed', () => {
  it('keep every foe they were built from', () => {
    for (const seed of [3, 77, 4242, 90210]) {
      for (const tier of TIERS) {
        const rng = createRng(seed);
        const asBefore = [
          createAct1WorldMobs(),
          INTERIOR_AREAS.mossy_burrow.createMobs(),
          INTERIOR_AREAS.thornback_hollow.createMobs(),
          INTERIOR_AREAS.marcus_sanctum.createMobs(),
        ].map((list) => list.map((m) => scaleMobForWorldTier(m, 9, tier, rng)));
        const now = createAllAreaStates(9, tier, createRng(seed));
        const nowLists = [now.overworld, now.mossy_burrow, now.thornback_hollow, now.marcus_sanctum].map((a) => a.mobs);
        for (const [i, list] of asBefore.entries()) {
          const pick = (m: (typeof list)[number]) => [m.id, m.maxHp, m.level, m.heroicAffix];
          expect(nowLists[i].slice(0, list.length).map(pick), `seed ${seed} ${tier}`).toEqual(list.map(pick));
        }
      }
    }
  });

  it('can save and resume inside the cellar', () => {
    const build = () => ({ ...createActRun(1, 6, 'cozy', 5).areas, ...createActRun(2, 14, 'cozy', 6).areas, ...createActRun(3, 21, 'cozy', 7).areas }) as AreasMap;
    const areas = build();
    areas.mill_cellar.mobs.find((m) => m.id === BARON_ID)!.alive = false;
    areas.mill_cellar.chests[0].opened = true;
    areas.overworld.mobs.find((m) => m.id === 'moon-owl-1')!.alive = false;
    const flags = { seed: 5, heroLevel: 6, worldTier: 'cozy' as const, waystoneLit: true, shrineCleared: false, clearRewarded: false, areaId: 'mill_cellar' as const };
    const run = sanitizeRunSnapshot(JSON.parse(JSON.stringify(captureRunSnapshot(areas, [], flags))), 'cozy')!;
    expect(run.areaId).toBe('mill_cellar');
    const back = build();
    applyRunSnapshot(back, [], run);
    expect(back.mill_cellar.mobs.filter((m) => !m.alive).map((m) => m.id)).toEqual([BARON_ID]);
    expect(back.mill_cellar.chests[0].opened).toBe(true);
    expect(back.overworld.mobs.find((m) => m.id === 'moon-owl-1')!.alive).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { createAllAreaStates } from '../render/areaRuntime';
import { ACT2_INTERIOR_AREAS } from './act2Dungeons';
import {
  CONSERVATORY_EXIT,
  createFrontierChests,
  createFrontierHerbs,
  createFrontierLanterns,
  createFrontierMobs,
  FRONTIER_CLEARINGS,
  FRONTIER_HEIGHT,
  FRONTIER_OBSTACLES,
  FRONTIER_PORTAL,
  FRONTIER_ROADS,
  FRONTIER_WAYSTONES,
  FRONTIER_WILD_SPOTS,
} from './act2Frontier';
import {
  ACT2_OBSTACLES,
  ACT2_PORTALS,
  BELFRY_GATE_X,
  createAct2Chests,
  createAct2Herbs,
  createAct2RoadLanterns,
  createAct2WorldMobs,
  DRY_PIER_POS,
} from './act2World';
import { scaleMobForWorldTier } from './difficulty';
import { INTERIOR_AREAS, resolveInteriorPosition } from './dungeons';
import { createSouthlandMobs } from './southlands';
import { createAct1WorldMobs } from './world';
import {
  createMothBolt,
  getKnightPace,
  getMothPace,
  getShieldTakenMult,
  getTeapotDrySec,
  KNIGHT_ANCHOR,
  KNIGHT_FRONT_TAKEN_MULT,
  KNIGHT_SHIELD_HALF_ARC,
  planTeaSpout,
  stepMothBolts,
  turnShield,
  type MothBolt,
} from './frontierFoes';
import {
  CONSERVATORY,
  getSwellSize,
  hitSwell,
  isOnVine,
  MARROWBY_ID,
  planPipSpiral,
  planVineRounds,
  shouldSwell,
  startSwell,
  stepSwell,
  stepVineRound,
  SWELL_BURST_RADIUS,
} from './marrowby';
import { createRng } from './rng';
import type { MobEntity, Vec2, WorldTier } from './types';
import { WILD_SPOTS } from './wilds';

const TIERS: readonly WorldTier[] = ['cozy', 'adventurer', 'heroic'];
const HERO_RUN = 225;
const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
const ROCKS = [...ACT2_OBSTACLES, ...FRONTIER_OBSTACLES];
const isOpen = (p: Vec2) =>
  p.x >= 80 && p.x <= BELFRY_GATE_X - 18 && p.y >= 80 && p.y <= FRONTIER_HEIGHT - 80 && ROCKS.every((o) => gap(p, o) >= o.radius + 18);

describe('the land south of the Mire', () => {
  const places: Array<Vec2 & { id: string }> = [
    ...createFrontierMobs(),
    ...createFrontierHerbs(),
    ...createFrontierChests(),
    ...createFrontierLanterns(),
    ...FRONTIER_WAYSTONES.map((w) => ({ id: w.id, ...w.pos })),
    ...FRONTIER_WILD_SPOTS.map((s, i) => ({ id: `spot-${i}`, ...s })),
    { ...FRONTIER_PORTAL },
    { id: 'exit', ...CONSERVATORY_EXIT },
  ];

  it('puts everything on ground a hero can walk to from the pier', () => {
    const step = 30;
    const key = (x: number, y: number) => `${x},${y}`;
    const start = { x: Math.round(DRY_PIER_POS.x / step), y: Math.round(DRY_PIER_POS.y / step) };
    const seen = new Set([key(start.x, start.y)]);
    const queue = [start];
    for (let i = 0; i < queue.length; i++) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = { x: queue[i].x + dx, y: queue[i].y + dy };
        if (seen.has(key(n.x, n.y)) || !isOpen({ x: n.x * step, y: n.y * step })) continue;
        seen.add(key(n.x, n.y));
        queue.push(n);
      }
    }
    for (const p of places) {
      expect(isOpen(p), p.id).toBe(true);
      expect(queue.some((q) => gap({ x: q.x * step, y: q.y * step }, p) < 45), p.id).toBe(true);
    }
  });

  it('repeats no id, here or in the rest of the act', () => {
    const ids = [
      ...places.map((p) => p.id),
      ...CONSERVATORY.createMobs().map((m) => m.id),
      ...CONSERVATORY.createHerbs().map((h) => h.id),
      ...CONSERVATORY.createChests().map((c) => c.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
    const rest = [...createAct2WorldMobs(), ...createAct2Herbs(), ...createAct2Chests(), ...createAct2RoadLanterns()].map((p) => p.id);
    expect(rest.filter((id) => ids.includes(id))).toEqual([]);
  });

  it('adds about thirty foes in packs, at the levels on the signposts', () => {
    const mobs = createFrontierMobs();
    expect(mobs.length).toBeGreaterThanOrEqual(28);
    expect(mobs.every((m) => m.level >= 14 && m.level <= 19 && m.tier === 'normal')).toBe(true);
    for (const m of mobs) expect(mobs.some((o) => o !== m && gap(o, m) <= 130), m.id).toBe(true);
    for (const z of FRONTIER_CLEARINGS) expect(mobs.filter((m) => gap(m, z) < z.radius).length, z.id).toBeGreaterThanOrEqual(10);
  });

  it('keeps elite and surprise spots clear of rocks, portals, home and each other', () => {
    const others = WILD_SPOTS[2].filter((s) => !FRONTIER_WILD_SPOTS.some((f) => gap(f, s) < 1));
    for (const [i, s] of FRONTIER_WILD_SPOTS.entries()) {
      const at = `${s.x},${s.y}`;
      for (const o of ROCKS) expect(gap(s, o) - o.radius, at).toBeGreaterThan(100);
      for (const p of [...ACT2_PORTALS, FRONTIER_PORTAL]) expect(gap(s, p), at).toBeGreaterThan(200);
      expect(gap(s, DRY_PIER_POS), at).toBeGreaterThan(450);
      for (const o of [...others, ...FRONTIER_WILD_SPOTS.slice(i + 1)]) expect(gap(s, o), at).toBeGreaterThan(250);
    }
  });

  it('lays roads that never run into a rock', () => {
    for (const r of FRONTIER_ROADS) {
      for (let t = 0; t <= 1; t += 0.05) {
        const mix = (a: number, b: number, c: number) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t ** 2 * c;
        const p = { x: mix(r.from.x, r.bend.x, r.to.x), y: mix(r.from.y, r.bend.y, r.to.y) };
        expect(isOpen(p), `${Math.round(p.x)},${Math.round(p.y)}`).toBe(true);
      }
    }
  });
});

describe('snapping teapot', () => {
  it('pours a line through the hero that a step to the side always beats', () => {
    for (const tier of TIERS) {
      const spots = planTeaSpout({ x: 0, y: 0 }, { x: 150, y: 0 }, tier);
      expect(spots.some((s) => gap(s, { x: 150, y: 0 }) < s.radius)).toBe(true);
      const sidestep = { x: 150, y: HERO_RUN * 0.6 * spots[0].landsAtSec };
      expect(spots.every((s) => gap(s, sidestep) > s.radius)).toBe(true);
      expect(spots.every((s) => gap(s, { x: -60, y: 0 }) > s.radius)).toBe(true);
    }
  });

  it('warns for less time and refills faster on harder tiers', () => {
    const warn = TIERS.map((t) => planTeaSpout({ x: 0, y: 0 }, { x: 9, y: 0 }, t)[0].landsAtSec);
    expect(warn[0] > warn[1] && warn[1] > warn[2]).toBe(true);
    const dry = TIERS.map(getTeapotDrySec);
    expect(dry[0] > dry[1] && dry[1] > dry[2]).toBe(true);
  });
});

describe('mirror moth', () => {
  const moth = { id: 'm', name: 'Moth', x: 0, y: 0 };
  const fly = (bolts: MothBolt[], hero: Vec2, sec: number, dt = 1 / 60) => {
    const hits: MothBolt[] = [];
    let most = bolts.length;
    for (let t = 0; t < sec; t += dt) {
      const step = stepMothBolts(bolts, hero, dt);
      bolts = step.bolts;
      hits.push(...step.hits);
      most = Math.max(most, bolts.length);
    }
    return { bolts, hits, most };
  };

  it('splits once, into more and weaker splinters on harder tiers', () => {
    for (const tier of TIERS) {
      const { most, bolts } = fly([createMothBolt(moth, { x: 300, y: 0 }, tier, 100)], { x: 0, y: 5000 }, 5);
      expect(most).toBe(getMothPace(tier).splinters.length);
      expect(bolts).toHaveLength(0);
    }
    expect(TIERS.map((t) => getMothPace(t).splinters.length)).toEqual([2, 3, 5]);
  });

  it('hits once at full strength before the split, and for less after it', () => {
    const near = fly([createMothBolt(moth, { x: 90, y: 0 }, 'heroic', 100)], { x: 90, y: 0 }, 2);
    expect(near.hits.map((h) => h.damage)).toEqual([100]);
    const far = fly([createMothBolt(moth, { x: 320, y: 0 }, 'heroic', 100)], { x: 320, y: 0 }, 3);
    expect(far.hits.map((h) => h.damage)).toEqual([55]);
  });

  it('never skips over the hero on a slow frame', () => {
    expect(fly([createMothBolt(moth, { x: 100, y: 0 }, 'cozy', 50)], { x: 100, y: 0 }, 1, 0.4).hits).toHaveLength(1);
  });
});

describe('diving-bell knight', () => {
  const knight = { x: 0, y: 0 };

  it('blocks from the front and sides of the shield, never from behind', () => {
    expect(getShieldTakenMult(0, knight, { x: 80, y: 0 })).toBe(KNIGHT_FRONT_TAKEN_MULT);
    expect(getShieldTakenMult(0, knight, { x: 80, y: 60 })).toBe(KNIGHT_FRONT_TAKEN_MULT);
    expect(getShieldTakenMult(0, knight, { x: -80, y: 10 })).toBe(1);
    expect(getShieldTakenMult(Math.PI - 0.1, knight, { x: -80, y: -10 })).toBe(KNIGHT_FRONT_TAKEN_MULT);
    expect(getShieldTakenMult(undefined, knight, { x: 80, y: 0 })).toBe(1);
  });

  it('lets a hero who circles it get behind, on every tier', () => {
    for (const tier of TIERS) {
      let facing = turnShield(undefined, knight, { x: 78, y: 0 }, tier, 0);
      let angle = 0;
      let behindAfter = Infinity;
      for (let t = 0; t < 4; t += 1 / 60) {
        angle += HERO_RUN / 78 / 60;
        const hero = { x: Math.cos(angle) * 78, y: Math.sin(angle) * 78 };
        facing = turnShield(facing, knight, hero, tier, 1 / 60);
        if (getShieldTakenMult(facing, knight, hero) === 1) behindAfter = Math.min(behindAfter, t);
      }
      expect(behindAfter, tier).toBeLessThan(1.5);
    }
    const turns = TIERS.map((t) => getKnightPace(t).turnSpeed);
    expect(turns[0] < turns[1] && turns[1] < turns[2]).toBe(true);
  });

  it('leaves time to walk round it from anchor range while the anchor is swinging and stuck', () => {
    for (const tier of TIERS) {
      const pace = getKnightPace(tier);
      const walkSec = (KNIGHT_SHIELD_HALF_ARC * KNIGHT_ANCHOR.range) / HERO_RUN;
      expect(pace.anchorWarnSec + pace.stuckSec, tier).toBeGreaterThan(walkSec + 1);
      // And to step off the spot it lands on
      expect(pace.anchorWarnSec * HERO_RUN, tier).toBeGreaterThan(KNIGHT_ANCHOR.radius * 2);
    }
  });
});

describe('Lord Marrowby', () => {
  const center = { x: 1560, y: 560 };

  it('waits behind his seal in a room where everyone stands on open floor', () => {
    const mobs = CONSERVATORY.createMobs();
    expect(mobs.filter((m) => m.tier === 'normal').length).toBeGreaterThanOrEqual(CONSERVATORY.seal!.requiredKills);
    for (const p of [...mobs, ...CONSERVATORY.createHerbs(), ...CONSERVATORY.createChests(), CONSERVATORY.spawnPos]) {
      expect(resolveInteriorPosition(p, CONSERVATORY)).toEqual({ x: p.x, y: p.y });
    }
    for (const m of mobs) expect(m.x > CONSERVATORY.seal!.x, m.id).toBe(m.id === MARROWBY_ID);
  });

  it('aims a vine at the hero, and always leaves gaps close enough to reach in time', () => {
    for (const tier of TIERS) {
      const hero = { x: center.x - 170, y: center.y };
      const rounds = planVineRounds(MARROWBY_ID, center, hero, tier, 60);
      expect(isOnVine(rounds[0], hero)).toBe(true);
      // Walk each round from the last safe place, at an unhurried pace
      let at = hero;
      for (const r of rounds) {
        const reach = HERO_RUN * 0.7 * Math.min(r.warnSec, r.delaySec === 0 ? r.warnSec : 1);
        const safe = Array.from({ length: 72 }, (_, i) => (i / 72) * Math.PI * 2)
          .flatMap((a) => [0, 0.5, 1].map((d) => ({ x: at.x + Math.cos(a) * reach * d, y: at.y + Math.sin(a) * reach * d })))
          .find((p) => !isOnVine(r, p));
        expect(safe, tier).toBeDefined();
        at = safe!;
      }
    }
    expect(TIERS.map((t) => planVineRounds('b', center, center, t, 1).length)).toEqual([1, 2, 3]);
  });

  it('strikes once per round, and only whoever stands on a vine', () => {
    const hero = { x: center.x + 200, y: center.y };
    let round = planVineRounds(MARROWBY_ID, center, hero, 'cozy', 60)[0];
    let hits = 0;
    let done = false;
    for (let i = 0; i < 300 && !done; i++) {
      const step = stepVineRound(round, hero, 1 / 60);
      round = step.round;
      done = step.done;
      if (step.touchesHero) hits++;
    }
    expect([hits, done]).toEqual([1, true]);
    expect(isOnVine(round, { x: center.x + 200, y: center.y + 90 })).toBe(false);
  });

  it('spits more pips on harder tiers, never covering the whole floor', () => {
    const counts = TIERS.map((tier) => {
      const pips = planPipSpiral(center, { x: center.x - 180, y: center.y }, tier);
      const ring = Array.from({ length: 60 }, (_, i) => ({ x: center.x + Math.cos(i / 9.55) * 180, y: center.y + Math.sin(i / 9.55) * 180 }));
      const safe = ring.filter((p) => pips.every((s) => gap(s, p) > s.radius + 14));
      expect(safe.length, tier).toBeGreaterThan(8);
      expect(Math.min(...pips.map((p) => p.landsAtSec - p.appearsAtSec)), tier).toBeGreaterThan(0.7);
      return pips.length;
    });
    expect(counts[0] < counts[1] && counts[1] < counts[2]).toBe(true);
  });

  it('swells twice, and is popped by enough damage or bursts when time runs out', () => {
    expect([shouldSwell(70, 100, 0), shouldSwell(68, 100, 0), shouldSwell(50, 100, 1), shouldSwell(30, 100, 1), shouldSwell(5, 100, 2), shouldSwell(0, 100, 0)]).toEqual([false, true, false, true, false, false]);
    const asks: number[] = [];
    for (const tier of TIERS) {
      const swell = startSwell(11200, tier);
      const first = hitSwell(swell, swell.damageLeft - 1);
      expect(first.popped).toBe(false);
      expect(hitSwell(first.swell, 50).popped).toBe(true);
      expect(stepSwell(swell, 1).bursts).toBe(false);
      expect(stepSwell(swell, swell.remainingSec).bursts).toBe(true);
      // Even from right beside him there is time to leave at a walk
      expect(swell.remainingSec * HERO_RUN * 0.5).toBeGreaterThan(SWELL_BURST_RADIUS);
      // A level 18 hero in ordinary gear deals about 300 a second without a pause, so popping him is always possible
      const boss = scaleMobForWorldTier(CONSERVATORY.createMobs().find((m) => m.id === MARROWBY_ID)!, 18, tier, createRng(4));
      const needed = startSwell(boss.maxHp, tier);
      asks.push(needed.damageLeft / needed.remainingSec);
      expect([getSwellSize(undefined, tier), getSwellSize(swell, tier), getSwellSize({ ...swell, remainingSec: 0 }, tier)]).toEqual([1, 1, 1.5]);
    }
    expect(asks[0] < asks[1] && asks[1] < asks[2] && asks[2] < 250, asks.join()).toBe(true);
  });
});

describe('runs saved before the frontier existed', () => {
  it('keep every foe they were built from', () => {
    for (const seed of [3, 77, 90210]) {
      for (const tier of ['cozy', 'adventurer', 'heroic'] as const) {
        const rng = createRng(seed);
        const scale = (list: MobEntity[]) => list.map((m) => scaleMobForWorldTier(m, 14, tier, rng));
        // Act 1 draws from the stream first
        [
          createAct1WorldMobs(),
          INTERIOR_AREAS.mossy_burrow.createMobs(),
          INTERIOR_AREAS.thornback_hollow.createMobs(),
          INTERIOR_AREAS.marcus_sanctum.createMobs(),
          createSouthlandMobs(),
          INTERIOR_AREAS.mill_cellar.createMobs(),
        ].forEach(scale);
        const ids = ['clockwork_cistern', 'mire_grotto', 'drowned_scriptorium', 'barnacle_vault', 'sunken_belfry'] as const;
        const asBefore = [createAct2WorldMobs(), ...ids.map((id) => ACT2_INTERIOR_AREAS[id].createMobs())].map(scale);
        const now = createAllAreaStates(14, tier, createRng(seed));
        const nowLists = [now.act2_overworld, ...ids.map((id) => now[id])].map((a) => a.mobs);
        const pick = (m: MobEntity) => [m.id, m.maxHp, m.level, m.heroicAffix];
        for (const [i, list] of asBefore.entries()) {
          expect(nowLists[i].slice(0, list.length).map(pick), `seed ${seed} ${tier}`).toEqual(list.map(pick));
        }
      }
    }
  });
});

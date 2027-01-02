import { describe, expect, it } from 'vitest';
import { createRng } from './rng';
import {
  applyBarnacleKingHit,
  BARNACLE_REEF_DR_MULT,
  createHarborBuoys,
  createUndertowWaves,
  createWhirlpoolWaves,
  planClackclawBubbles,
  planClackclawDrag,
  planKrakenSlams,
  planPrismRings,
  SEARCHLIGHT_MAX_RANGE,
} from './act3Bosses';
import {
  countPassedMarks,
  createClawCrew,
  createKrakenArms,
  createReefGuards,
  getBeamReach,
  getClawPace,
  getKingPace,
  getKrakenPace,
  getReefTakenMult,
  getStormSlice,
  getWhirlpoolPull,
  getWispPace,
  isAct3Helper,
  isCaughtInStorm,
  isSafeSlice,
  isSheltered,
  KRAKEN_BURST,
  planGlassShards,
  planScepterLine,
  planStorms,
  planTideWalls,
  startSearchlight,
  stepSearchlight,
  stepTideWall,
  type Storm,
} from './act3Moves';
import { ACT3_INTERIOR_SPECS } from './act3Dungeons';
import { isPartOfRun } from './quest';
import type { Vec2, WorldTier } from './types';

const TIERS: readonly WorldTier[] = ['cozy', 'adventurer', 'heroic'];
/** Slower than any hero without boots, so what passes here is fair for everyone. */
const WALK = 200;
/** Time to see it and start moving. */
const REACT = 0.3;
const TAU = Math.PI * 2;
const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
const around = (at: Vec2, dist: number, n = 16): Vec2[] => Array.from({ length: n }, (_, i) => ({ x: at.x + Math.cos((i / n) * TAU) * dist, y: at.y + Math.sin((i / n) * TAU) * dist }));
const BOUNDS = { minX: 120, minY: 120, maxX: 1640, maxY: 1000 };

/** True when somebody at `hero` can walk somewhere that none of the circles covers when it lands. */
function canWalkOut(hero: Vec2, circles: ReadonlyArray<Vec2 & { radius: number; at: number }>): boolean {
  const soonest = Math.min(...circles.map((c) => c.at));
  const last = Math.max(...circles.map((c) => c.at));
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * TAU;
    for (const stop of [0, 70, 110, 150, 200, 260, 340]) {
      const safe = circles.every((c) => {
        const walked = Math.min(stop, Math.max(0, c.at - REACT) * WALK);
        return gap({ x: hero.x + Math.cos(a) * walked, y: hero.y + Math.sin(a) * walked }, c) > c.radius;
      });
      if (safe && last >= soonest) return true;
    }
  }
  return false;
}

describe('Captain Clackclaw', () => {
  const pillars = ACT3_INTERIOR_SPECS.seaglass_grotto.obstacles;
  const home = { x: 1420, y: 560 };

  it('can be steered into a crystal on every tier', () => {
    for (const tier of TIERS) {
      const crashes = pillars.filter((p) => p.x > 1100).some((p) => {
        const d = gap(home, p);
        const behind = { x: p.x + ((p.x - home.x) / d) * 90, y: p.y + ((p.y - home.y) / d) * 90 };
        return planClackclawDrag(home, behind, tier, pillars, BOUNDS).rush?.crashes;
      });
      expect(crashes, tier).toBe(true);
    }
  });

  it('leaves a way out of his bubbles and his falling glass', () => {
    for (const tier of TIERS) {
      for (const dist of [90, 200, 350]) for (const hero of around(home, dist)) {
        const bubbles = planClackclawBubbles(home, hero, tier, 7).map((b) => ({ ...b, at: b.delaySec + b.durationSec }));
        expect(canWalkOut(hero, bubbles), `${tier} ${dist}`).toBe(true);
      }
      const shards = planGlassShards(home, getClawPace(tier).shards, 0.4).map((s) => ({ ...s, at: s.landsAtSec }));
      if (shards.length > 0) for (const hero of around(home, 80)) expect(canWalkOut(hero, shards)).toBe(true);
    }
  });

  it('gains moves, drags and friends with the tier', () => {
    expect(getClawPace('cozy').moves).not.toContain('spin');
    expect(getClawPace('heroic').drags).toBeGreaterThan(getClawPace('cozy').drags);
    expect(getClawPace('cozy').crew).toBe(0);
    const crew = createClawCrew(home, 24, getClawPace('heroic').crew, 1);
    expect(crew).toHaveLength(2);
    for (const c of crew) {
      expect(isAct3Helper(c)).toBe(true);
      expect(isPartOfRun(c)).toBe(false);
    }
  });

  it('counts each mark of health once', () => {
    expect([1, 0.7, 0.5, 0.35, 0].map((hp) => countPassedMarks(hp * 100, 100, [0.7, 0.35]))).toEqual([0, 1, 1, 2, 2]);
  });
});

describe('The Lighthouse Wisp', () => {
  const home = { x: 1420, y: 560 };
  const pillars = ACT3_INTERIOR_SPECS.signal_tower.obstacles;

  it('gives time to step between its rings', () => {
    for (const tier of TIERS) {
      const rings = planPrismRings(home, tier);
      for (const r of rings) expect(r.durationSec - REACT, tier).toBeGreaterThan(0.5);
      // Nobody can stand still through all of it
      for (const d of [0, 100, 189, 200, 300, 419]) expect(rings.some((r) => d >= r.innerRadius && d <= r.outerRadius)).toBe(true);
      // From one band to the next before the next one lands
      for (let i = 1; i < rings.length; i++) expect((rings[i].delaySec - rings[i - 1].delaySec) * WALK, tier).toBeGreaterThan(150);
    }
  });

  it('has shade within reach of the whole room before the flash', () => {
    for (const tier of TIERS) {
      const reach = (getWispPace(tier).flashSec - REACT) * WALK;
      const shade: Vec2[] = pillars.map((p) => {
        const d = gap(home, p);
        return { x: p.x + ((p.x - home.x) / d) * (p.radius + 30), y: p.y + ((p.y - home.y) / d) * (p.radius + 30) };
      });
      for (const s of shade) expect(isSheltered(home, s, pillars)).toBe(true);
      for (const dist of [60, 200, 320]) for (const hero of around(home, dist)) {
        expect(Math.min(...shade.map((s) => gap(hero, s))), `${tier} ${dist}`).toBeLessThan(reach);
      }
    }
  });

  it('starts its light well away, turns it all the way, and never burns twice at once', () => {
    for (const tier of TIERS) for (const seed of [1, 2, 3, 4]) {
      const hero = { x: home.x - 200, y: home.y };
      let light = startSearchlight(home, hero, createRng(seed), { beams: getWispPace(tier).beams[1], warnSec: 1.1, turns: 1 });
      let hits = 0;
      let first = 0;
      let t = 0;
      for (let done = false; !done && t < 60; t += 1 / 60) {
        const s = stepSearchlight(light, hero, false, tier, [], 1 / 60);
        light = s.light;
        if (s.touchesHero) {
          hits += 1;
          first ||= t;
        }
        done = s.done;
      }
      expect(hits).toBeGreaterThanOrEqual(1);
      expect(hits).toBeLessThanOrEqual(getWispPace(tier).beams[1] * 2);
      expect(first, tier).toBeGreaterThan(2);
    }
  });

  it('passes over a hopping hero, and stops at a pillar', () => {
    const hero = { x: home.x - 200, y: home.y };
    const light = { ...startSearchlight(home, hero, createRng(1), { beams: 1, warnSec: 0, turns: 1 }), angle: Math.PI };
    expect(stepSearchlight(light, hero, false, 'cozy', [], 0.016).touchesHero).toBe(true);
    expect(stepSearchlight(light, hero, true, 'cozy', [], 0.016).touchesHero).toBe(false);
    const pillar = { x: home.x - 110, y: home.y, radius: 48 };
    expect(stepSearchlight(light, hero, false, 'cozy', [pillar], 0.016).touchesHero).toBe(false);
    expect(getBeamReach(home, Math.PI, [pillar])).toBeCloseTo(110);
    expect(getBeamReach(home, 0, [pillar])).toBe(SEARCHLIGHT_MAX_RANGE);
    // In front of the pillar is no shelter
    expect(isSheltered(home, { x: home.x - 50, y: home.y }, [pillar])).toBe(false);
  });
});

describe('The Tide-Glass Kraken', () => {
  const home = { x: 1445, y: 560 };

  it('leaves a way out of every slap and every dive', () => {
    for (const tier of TIERS) {
      for (const dist of [110, 220, 380]) for (const hero of around(home, dist)) {
        expect(canWalkOut(hero, planKrakenSlams(home, hero, tier, 5).map((s) => ({ ...s, at: s.delaySec + s.durationSec }))), `${tier} ${dist}`).toBe(true);
      }
      expect((getKrakenPace(tier).diveSec - REACT) * WALK, tier).toBeGreaterThan(KRAKEN_BURST.radius);
    }
  });

  it('pulls slower than anyone walks, lets a hop break free, and never drags anyone right in', () => {
    for (const tier of TIERS) {
      const hero = { x: home.x - 300, y: home.y };
      const pull = getWhirlpoolPull(home, hero, false, tier, 1);
      expect(pull.x).toBeGreaterThan(0);
      expect(Math.hypot(pull.x, pull.y), tier).toBeLessThan(WALK * 0.75);
      expect(getWhirlpoolPull(home, hero, true, tier, 1)).toEqual({ x: 0, y: 0 });
      expect(getWhirlpoolPull(home, { x: home.x - 125, y: home.y }, false, tier, 1)).toEqual({ x: 0, y: 0 });
      // Each ring leaves room for a hop of its own
      const rings = createWhirlpoolWaves('k', home, tier, 10);
      for (let i = 1; i < rings.length; i++) expect(rings[i].delaySec - rings[i - 1].delaySec).toBeGreaterThan(1);
    }
  });

  it('puts new arms where none stands, nearest first', () => {
    const hero = { x: 1280, y: 480 };
    const [one] = createKrakenArms({ x: 1445, y: 560 }, hero, 27, 1, 1);
    expect(gap(one, hero)).toBeLessThan(60);
    const more = createKrakenArms({ x: 1445, y: 560 }, hero, 27, 2, 2, [one]);
    expect(more).toHaveLength(2);
    for (const arm of more) expect(gap(arm, one)).toBeGreaterThan(100);
    for (const arm of more) expect(isPartOfRun(arm)).toBe(false);
  });
});

describe('The Old Barnacle King', () => {
  const home = { x: 1050, y: 560 };

  it('never skips a phase, however hard he is hit', () => {
    let hp = 1000;
    const entered: number[] = [];
    for (let i = 0; i < 5 && hp > 0; i++) {
      const hit = applyBarnacleKingHit(hp, 1000, hp, 99999);
      hp = hit.hp;
      if (hit.enteredPhase) entered.push(hit.enteredPhase);
    }
    expect(entered).toEqual([2, 3]);
    expect(hp).toBe(0);
  });

  it('is shielded for as long as one buoy stands', () => {
    expect([0, 1, 3].map(getReefTakenMult)).toEqual([1, BARNACLE_REEF_DR_MULT, BARNACLE_REEF_DR_MULT]);
    const buoys = createHarborBuoys(home, 30, 4);
    expect(new Set(buoys.map((b) => b.id)).size).toBe(3);
    const rocks = ACT3_INTERIOR_SPECS.great_lighthouse.obstacles;
    for (const b of buoys) {
      expect(isPartOfRun(b)).toBe(false);
      for (const r of rocks) expect(gap(b, r)).toBeGreaterThan(r.radius + 40);
    }
  });

  it('leaves a way out of his scepter', () => {
    for (const tier of TIERS) for (const dist of [110, 250, 400]) for (const hero of around(home, dist)) {
      expect(canWalkOut(hero, planScepterLine(home, hero, tier).map((b) => ({ ...b, at: b.landsAtSec }))), `${tier} ${dist}`).toBe(true);
    }
  });

  it('keeps two slices dry in every storm, close enough to reach', () => {
    for (const tier of TIERS) for (const seed of [1, 2, 3, 4, 5]) for (const hero of around(home, 110, 20)) {
      const storms = planStorms(home, hero, tier, getKingPace(tier).storms[3], createRng(seed));
      let at = hero;
      storms.forEach((storm: Storm, i) => {
        expect(Array.from({ length: storm.slices }, (_, s) => isSafeSlice(storm, s)).filter(Boolean)).toHaveLength(2);
        const spots = around(home, 110, 72).filter((p) => !isCaughtInStorm(storm, p));
        const next = spots.reduce((best, p) => (gap(p, at) < gap(best, at) ? p : best), spots[0]);
        // Only the first one comes as a surprise
        expect(gap(next, at), `${tier} storm ${i + 1}`).toBeLessThan((storm.warnSec - (i === 0 ? REACT : 0)) * WALK);
        at = next;
      });
      // A hero beside the throne starts in the wet, so there is always something to do
      expect(isSafeSlice(storms[0], getStormSlice(storms[0], hero))).toBe(false);
    }
  });

  it('sends walls of water whose gaps can be reached in time', () => {
    for (const tier of TIERS) for (let seed = 1; seed < 40; seed++) {
      const rng = createRng(seed);
      const hero = { x: 300 + rng() * 1100, y: 200 + rng() * 700 };
      const walls = planTideWalls(hero, BOUNDS, tier, rng);
      let y = hero.y;
      let free = 0;
      for (const w of walls) {
        const arrives = w.delaySec + Math.abs(hero.x - w.x) / w.speed;
        const need = Math.max(0, Math.abs(w.gapY - y) - w.gapHalf + 12) / WALK;
        expect(arrives - free, `${tier} ${seed}`).toBeGreaterThan(need + REACT);
        y = w.gapY;
        free = arrives;
        expect(w.gapY - w.gapHalf).toBeGreaterThanOrEqual(BOUNDS.minY);
        expect(w.gapY + w.gapHalf).toBeLessThanOrEqual(BOUNDS.maxY);
      }
    }
  });

  it('wets a hero outside the gap exactly once', () => {
    const hero = { x: 900, y: 200 };
    for (const [y, hits] of [[200, 1], [560, 0]] as const) {
      let wall = { x: BOUNDS.minX, dir: 1 as const, gapY: 560, gapHalf: 100, speed: 300, delaySec: 0.5, spent: false } as ReturnType<typeof planTideWalls>[number];
      let wet = 0;
      for (let i = 0, done = false; i < 2000 && !done; i++) {
        const s = stepTideWall(wall, { ...hero, y }, BOUNDS, 1 / 60);
        wall = s.wall;
        done = s.done;
        if (s.touchesHero) wet += 1;
      }
      expect(wet).toBe(hits);
    }
  });

  it('asks more of a hero on each tier', () => {
    const load = (t: WorldTier) => getKingPace(t).storms[3] + getKingPace(t).rings[3] + getKingPace(t).walls + getKingPace(t).crew;
    expect(load('cozy')).toBeLessThan(load('adventurer'));
    expect(load('adventurer')).toBeLessThan(load('heroic'));
    expect(createReefGuards(home, 30, 2, 1).every(isAct3Helper)).toBe(true);
    for (const t of TIERS) expect(createUndertowWaves('k', home, t, getKingPace(t).rings[3], 5)).toHaveLength(getKingPace(t).rings[3]);
  });
});

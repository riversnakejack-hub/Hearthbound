import { describe, expect, it } from 'vitest';
import { createAllAreaStates } from '../render/areaRuntime';
import { applyMarcusHit, getVenomRainSpots, MARCUS_LUNGE, MARCUS_PHASES, stepVenomDebuff, VENOM_RAIN_RADIUS, type MarcusPhase } from './boss';
import { computeHeal } from './combat';
import { scaleMobForWorldTier, WORLD_TIERS } from './difficulty';
import { createMarcusHatchlings, INTERIOR_AREAS, resolveInteriorPosition } from './dungeons';
import {
  aimCharge,
  getChargeSpec,
  getMobMovement,
  getOpenerDelays,
  getSealProgress,
  getSeparationPush,
  ignoresBeginner,
  LEASH_RADIUS,
  leadTarget,
  stepCharge,
} from './encounters';
import { createRng } from './rng';
import type { MobEntity, WorldTier } from './types';
import { CAMPFIRE_POS } from './world';

const HERO_SPEED = 225;

describe('Foes that chase', () => {
  const areas = createAllAreaStates(1, 'cozy', createRng(1));
  const mobs = Object.values(areas).flatMap((a) => a.mobs.filter((m) => !m.isDummy));

  it('notices from further off and keeps pace, but never outruns the hero', () => {
    for (const mob of mobs) {
      const move = getMobMovement(mob.kind);
      expect(move.aggroRadius).toBeGreaterThan(200);
      expect(move.chaseSpeed).toBeGreaterThan(HERO_SPEED * 0.5);
      expect(move.chaseSpeed).toBeLessThan(HERO_SPEED);
      expect(move.standoff).toBeLessThan(move.aggroRadius);
    }
  });

  it('never notices a hero who is inside the Campfire Sanctuary', () => {
    for (const mob of areas.overworld.mobs.filter((m) => !m.isDummy)) {
      const gap = Math.hypot(mob.homeX - CAMPFIRE_POS.x, mob.homeY - CAMPFIRE_POS.y) - 250;
      expect(gap).toBeGreaterThan(getMobMovement(mob.kind).aggroRadius);
    }
  });

  it('aims charges ahead of a runner, and they land exactly where they were shown', () => {
    const spec = getChargeSpec('bramble_boar')!;
    const lead = aimCharge({ x: 100, y: 100 }, { x: HERO_SPEED, y: 0 }, spec);
    const landsAfter = spec.windupSec + spec.dashSec;
    expect(Math.abs(100 + HERO_SPEED * landsAfter - lead.x)).toBeLessThan(spec.radius * 0.5); // kept running: hit
    expect(Math.hypot(100 - lead.x, HERO_SPEED * landsAfter)).toBeGreaterThan(spec.radius); // turned: safe
    expect(leadTarget({ x: 5, y: 6 }, { x: 0, y: 0 }, 1)).toEqual({ x: 5, y: 6 });
    expect(spec.range).toBeLessThan(LEASH_RADIUS);

    let charge = { from: { x: 0, y: 0 }, to: lead, elapsedSec: 0, windupSec: spec.windupSec, dashSec: spec.dashSec };
    let step = stepCharge(charge, spec.windupSec * 0.9);
    expect(step.position).toEqual({ x: 0, y: 0 });
    for (let i = 0; i < 60 && !step.done; i++) {
      charge = step.charge;
      step = stepCharge(charge, 1 / 60);
    }
    expect(step.done).toBe(true);
    expect(step.position).toEqual(lead);
  });

  it('has chargers strike before a runner is out of reach', () => {
    for (const mob of mobs.filter((m) => m.tier === 'normal' && getChargeSpec(m.kind))) {
      const secondsInReach = (getMobMovement(mob.kind).aggroRadius * 2) / HERO_SPEED;
      expect(getOpenerDelays(mob).specialSec).toBeLessThan(secondsInReach * 0.6);
    }
    expect(getOpenerDelays({ kind: 'marcus_rattlesnake', tier: 'actboss', wanderPhase: 1 }).specialSec).toBe(Infinity);
  });

  it('pushes crowded foes apart and leaves spaced ones alone', () => {
    expect(getSeparationPush({ x: 0, y: 0 }, [{ x: 20, y: 0 }]).x).toBeLessThan(0);
    expect(getSeparationPush({ x: 0, y: 0 }, [{ x: 200, y: 0 }])).toEqual({ x: 0, y: 0 });
  });
});

describe('Dungeon seals', () => {
  it.each(['mossy_burrow', 'thornback_hollow'] as const)('%s opens only after enough regular foes fall', (id) => {
    const spec = INTERIOR_AREAS[id];
    const seal = spec.seal!;
    const mobs = spec.createMobs();
    const regulars = mobs.filter((m) => m.tier === 'normal');
    expect(seal.requiredKills).toBeLessThanOrEqual(regulars.length);
    for (const m of regulars) expect(m.x).toBeLessThan(seal.x - 100);
    expect(mobs.find((m) => m.id === seal.bossId)!.x).toBeGreaterThan(seal.x + 100);

    regulars.slice(0, seal.requiredKills - 1).forEach((m) => (m.alive = false));
    expect(getSealProgress(seal, mobs)).toEqual({ slain: seal.requiredKills - 1, required: seal.requiredKills, guarded: id === 'mossy_burrow', open: false });
    expect(resolveInteriorPosition({ x: seal.x + 60, y: 200 }, spec, seal.x).x).toBeLessThan(seal.x);

    regulars[seal.requiredKills - 1].alive = false;
    if (seal.guardianId) {
      expect(getSealProgress(seal, mobs).open).toBe(false);
      mobs.find((m) => m.id === seal.guardianId)!.alive = false;
    }
    expect(getSealProgress(seal, mobs).open).toBe(true);
    expect(resolveInteriorPosition({ x: seal.x + 60, y: 200 }, spec).x).toBe(seal.x + 60);
  });

  it('stays open in an older saved run whose boss was already beaten', () => {
    const spec = INTERIOR_AREAS.mossy_burrow;
    const mobs = spec.createMobs();
    mobs.find((m) => m.id === spec.seal!.bossId)!.alive = false;
    expect(getSealProgress(spec.seal!, mobs).open).toBe(true);
  });
});

describe('Marcus in three phases', () => {
  const marcus = INTERIOR_AREAS.marcus_sanctum.createMobs()[0];

  it('plays every phase, however hard he is hit', () => {
    let state: { hp: number; phase: MarcusPhase } = { hp: marcus.maxHp, phase: 1 };
    const seen = [state.phase];
    for (let i = 0; i < 3; i++) {
      state = applyMarcusHit(state.hp, marcus.maxHp, state.phase, 999999);
      if (seen.at(-1) !== state.phase) seen.push(state.phase);
      if (i < 2) expect(state.hp).toBeGreaterThan(0);
    }
    expect(seen).toEqual([1, 2, 3]);
    expect(state.hp).toBe(0);
    expect(MARCUS_PHASES[3].spitAngles.length).toBeGreaterThan(MARCUS_PHASES[1].spitAngles.length);
  });

  it('always leaves a gap between venom pools', () => {
    const [a, b] = getVenomRainSpots({ x: 0, y: 0 }, 0.7);
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(VENOM_RAIN_RADIUS * 2 + 18);
  });

  it('brings hatchlings that match the World Tier', () => {
    const scaled = scaleMobForWorldTier(marcus, 15, 'heroic', createRng(1));
    const hatch = createMarcusHatchlings(0, 0, scaled.nativeLevel!).map((h) =>
      scaleMobForWorldTier(h, 15, 'heroic', createRng(1)),
    );
    for (const h of hatch) {
      expect(h.level).toBe(17);
      expect(h.maxHp).toBeLessThan(scaled.maxHp * 0.15);
      expect(h.isSummon).toBe(true);
    }
  });
});

describe('Fight length', () => {
  // Live damage per second in the gear of a first time through, with talents and spell forms; dodging costs about a quarter of it.
  const seconds = (mob: MobEntity, heroLevel: number, tier: WorldTier, liveDps: number) =>
    scaleMobForWorldTier(mob, heroLevel, tier, createRng(1)).maxHp / (liveDps * 0.75);
  const boss = (id: 'mossy_burrow' | 'thornback_hollow' | 'marcus_sanctum') =>
    INTERIOR_AREAS[id].createMobs().find((m) => m.id === (INTERIOR_AREAS[id].seal?.bossId ?? 'marcus-de-rattlesnake'))!;

  it('keeps Cozy brisk and asks for more on each tier above it', () => {
    const cozy = seconds(boss('marcus_sanctum'), 7, 'cozy', 330);
    const adventurer = seconds(boss('marcus_sanctum'), 10, 'adventurer', 340);
    const heroic = seconds(boss('marcus_sanctum'), 15, 'heroic', 440);
    expect(cozy).toBeGreaterThan(28);
    expect(cozy).toBeLessThan(50);
    expect(adventurer).toBeGreaterThan(cozy);
    expect(heroic).toBeGreaterThan(adventurer);
    expect(heroic).toBeLessThan(100);
    // Measured in play: the Elder Slime spends about 3s apart at each of his two splits
    const splitSec = 6;
    for (const t of [seconds(boss('mossy_burrow'), 4, 'cozy', 210) + splitSec, seconds(boss('thornback_hollow'), 6, 'cozy', 300)]) {
      expect(t).toBeGreaterThan(12);
      expect(t).toBeLessThan(35);
    }
  });

  it('makes avoidable damage the step up between tiers, with cures that keep pace', () => {
    const { cozy, adventurer, heroic } = WORLD_TIERS;
    expect(cozy.groundAttackMult).toBeLessThan(adventurer.groundAttackMult);
    expect(adventurer.groundAttackMult).toBeLessThan(heroic.groundAttackMult);
    // Once a tracking attack locks: walk clear on Adventurer, hop (any direction) on Heroic.
    expect(cozy.trackLockSec).toBeNull();
    expect(adventurer.trackLockSec! * HERO_SPEED).toBeGreaterThan(MARCUS_LUNGE.radius);
    expect(heroic.trackLockSec! * HERO_SPEED).toBeLessThan(MARCUS_LUNGE.radius);
    expect(heroic.trackLockSec!).toBeGreaterThanOrEqual(0.3);
    for (const tier of [cozy, adventurer, heroic]) {
      const drain = stepVenomDebuff({ stacks: 1, remainingSec: 6, tickAccumSec: 0, sourceName: 'x' }, 5.9, 1000, tier.venomPctPerStack);
      expect(drain.tickDamage).toBeLessThan(computeHeal(0, 1000)); // one cure outweighs one untreated stack
    }
  });

  it('keeps regular foes quick to beat', () => {
    for (const mob of INTERIOR_AREAS.thornback_hollow.createMobs().filter((m) => !m.isElite)) {
      expect(seconds(mob, 5, 'cozy', 110)).toBeLessThan(5);
      expect(seconds(mob, 15, 'heroic', 320)).toBeLessThan(11);
    }
  });
});

it('lets newcomers walk past the secret boss by the first road', () => {
  expect(ignoresBeginner('hollow_stalker', 2)).toBe(true);
  expect(ignoresBeginner('hollow_stalker', 4)).toBe(false);
  expect(ignoresBeginner('moss_slime', 1)).toBe(false);
});

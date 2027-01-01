import { describe, expect, it } from 'vitest';
import { getSlamWarnSec, getTollArrivalSec } from './act2Bosses';
import { ACT2_INTERIOR_AREAS } from './act2Dungeons';
import { COG, getFrogFlop, getScuttleSpec, planCogBurst, planInkTrails, planPages, planScuttle, type GroundSpot } from './act2Moves';
import { BEAR_RUSH, isInRushPath } from './bear';
import { aimCharge, getMobMovement, stepCharge } from './encounters';
import { getStaggerSec, WORLD_TIERS } from './difficulty';
import type { MobCharge, Vec2, WorldTier } from './types';

const TIERS: readonly WorldTier[] = ['cozy', 'adventurer', 'heroic'];
const HERO_SPEED = 225;
const ORIGIN = { x: 800, y: 500 };
const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
const hits = (spots: readonly GroundSpot[], hero: Vec2) => spots.filter((s) => gap(s, hero) <= s.radius);

const vault = ACT2_INTERIOR_AREAS.barnacle_vault;
const crab = vault.createMobs().find((m) => m.kind === 'gilded_dredge_crab')!;
const bounds = { minX: 100, maxX: vault.width - 60, minY: 110, maxY: vault.height - 90 };
const scuttle = (hero: Vec2, tier: WorldTier = 'cozy') => planScuttle(crab, hero, tier, vault.obstacles, bounds);

function runsOver(charge: MobCharge, hero: Vec2): boolean {
  let current = charge;
  for (;;) {
    const step = stepCharge(current, 1 / 60);
    if (isInRushPath(step.charge, step.position, hero)) return true;
    if (step.done) return false;
    current = step.charge;
  }
}

describe.each(TIERS)('Act 2 mini-boss second moves on %s', (tier) => {
  it('hit a hero who just stands there, at any distance that boss fights from', () => {
    const near = (kind: Parameters<typeof getMobMovement>[0]) => getMobMovement(kind).standoff;
    const east = (d: number, from: Vec2 = ORIGIN) => ({ x: from.x + d, y: from.y });

    for (const d of [near('gilded_dredge_crab'), 200]) {
      const hero = { x: crab.x - d, y: crab.y };
      expect(runsOver(scuttle(hero, tier), hero), `scuttle at ${d}`).toBe(true);
    }
    for (const d of [near('archivist_veyra'), 120, 300, 420]) {
      expect(hits(planInkTrails(ORIGIN, east(d), tier), east(d)).length, `ink at ${d}`).toBeGreaterThan(0);
    }
    for (const d of [near('clockwork_mosskeeper'), 240]) {
      expect(hits(planCogBurst(ORIGIN, tier), east(d)).length, `cog at ${d}`).toBeGreaterThan(0);
    }
    expect(aimCharge(east(150), { x: 0, y: 0 }, getFrogFlop(tier))).toEqual(east(150));
  });

  it('can be dodged on foot or with a hop', () => {
    expect(getScuttleSpec(tier).windupSec * HERO_SPEED).toBeGreaterThan(BEAR_RUSH.halfWidth * 1.5);

    const [inner, ...teeth] = planCogBurst(ORIGIN, tier);
    // Out of the steam from melee range, then back inside the teeth
    expect(inner.landsAtSec * HERO_SPEED).toBeGreaterThan(COG.innerRadius - getMobMovement('clockwork_mosskeeper').standoff);
    for (const t of teeth) {
      expect(t.appearsAtSec).toBe(inner.landsAtSec);
      expect(gap(t, ORIGIN) - t.radius).toBeGreaterThan(110);
      expect((t.landsAtSec - t.appearsAtSec) * HERO_SPEED).toBeGreaterThan(COG.innerRadius);
    }
    const flop = getFrogFlop(tier);
    expect((flop.windupSec + flop.dashSec) * HERO_SPEED).toBeGreaterThan(flop.radius * 1.4);
  });
});

describe('Flying Pages', () => {
  const hero = { x: ORIGIN.x + 250, y: ORIGIN.y };
  const walk = { x: 0, y: HERO_SPEED };
  it('aims straight at the hero on Cozy and ahead of a walking one above it', () => {
    expect(planPages(ORIGIN, hero, walk, 'cozy', 1)[1]).toBeCloseTo(0);
    const adventurer = planPages(ORIGIN, hero, walk, 'adventurer', 1)[1];
    expect(adventurer).toBeGreaterThan(0.3);
    expect(planPages(ORIGIN, hero, walk, 'heroic', 1)[1]).toBeGreaterThan(adventurer);
    expect(planPages(ORIGIN, hero, { x: 0, y: 0 }, 'heroic', 1)[1]).toBeCloseTo(0);
  });
  it('sends every third cast out as a ring that misses a hero who stands still, and never on Cozy', () => {
    for (const cast of [1, 2, 3]) expect(planPages(ORIGIN, hero, walk, 'cozy', cast)).toHaveLength(3);
    for (const tier of ['adventurer', 'heroic'] as const) {
      const ring = planPages(ORIGIN, hero, { x: 0, y: 0 }, tier, 3);
      expect(ring.length).toBeGreaterThan(8);
      // A page hits within 24 pixels
      expect(Math.min(...ring.map((a) => Math.abs(Math.sin(a) * 250)))).toBeGreaterThan(24);
    }
  });
});

describe('Spilled Ink', () => {
  it('runs outward blot by blot, and one sidestep clears it below Heroic', () => {
    const hero = { x: ORIGIN.x + 220, y: ORIGIN.y };
    for (const tier of ['cozy', 'adventurer'] as const) {
      const trail = planInkTrails(ORIGIN, hero, tier);
      for (let i = 1; i < trail.length; i++) {
        expect(trail[i].landsAtSec).toBeGreaterThan(trail[i - 1].landsAtSec);
        expect(gap(trail[i], ORIGIN)).toBeGreaterThan(gap(trail[i - 1], ORIGIN));
      }
      expect(hits(trail, { x: hero.x, y: hero.y + trail[0].landsAtSec * HERO_SPEED * 0.5 })).toHaveLength(0);
    }
  });

  it('leaves no two blots on the same spot too far apart for one hop to clear', () => {
    const hopSafeSec = 0.23;
    for (const tier of TIERS) {
      for (let d = 60; d <= 520; d += 10) {
        const times = hits(planInkTrails(ORIGIN, { x: ORIGIN.x + 200, y: ORIGIN.y }, tier), { x: ORIGIN.x + d, y: ORIGIN.y }).map((s) => s.landsAtSec);
        if (times.length > 1) expect(Math.max(...times) - Math.min(...times), `${tier} at ${d}`).toBeLessThan(hopSafeSec);
      }
    }
  });
});

describe('Tidal Scuttle', () => {
  it('can be baited into a pillar near the Dredge-Crab, which ends it early', () => {
    const near = vault.obstacles.filter((p) => gap(p, crab) < 400);
    expect(near.length).toBeGreaterThan(0);
    for (const pillar of near) {
      const away = gap(pillar, crab);
      const behind = { x: pillar.x + ((pillar.x - crab.x) / away) * 120, y: pillar.y + ((pillar.y - crab.y) / away) * 120 };
      const charge = scuttle(behind);
      expect(charge.rush!.crashes).toBe(true);
      expect(runsOver(charge, behind)).toBe(false);
      expect(gap(pillar, crab)).toBeGreaterThan(pillar.radius + getScuttleSpec('cozy').bodyRadius);
    }
    expect(scuttle({ x: crab.x - 200, y: crab.y }).rush!.crashes).toBe(false);
  });

  it('keeps clear of chests, herbs and the other guards when placing pillars', () => {
    for (const pillar of vault.obstacles) {
      for (const spot of [...vault.createHerbs(), ...vault.createChests(), ...vault.createMobs(), vault.spawnPos]) {
        expect(gap(pillar, spot)).toBeGreaterThan(pillar.radius + 30);
      }
    }
  });
});

describe('Staggering a boss', () => {
  it('wears off sooner on harder tiers, and always holds regular foes in full', () => {
    const secs = TIERS.map((tier) => getStaggerSec({ isElite: true }, 1.8, tier));
    expect(secs[0]).toBe(1.8);
    expect(secs[1]).toBeLessThan(secs[0]);
    expect(secs[2]).toBeLessThan(secs[1]);
    for (const tier of TIERS) expect(getStaggerSec({ isElite: false }, 1.8, tier)).toBe(1.8);
  });

  it('breaks moves freely on Cozy, but on Heroic the next one gets through', () => {
    const bashCooldown = 2.6;
    expect(WORLD_TIERS.cozy.bossBraceSec).toBe(0);
    expect(WORLD_TIERS.adventurer.bossBraceSec).toBeGreaterThan(bashCooldown);
    // Slowest boss: one full wait, then the move itself
    expect(WORLD_TIERS.heroic.bossBraceSec).toBeGreaterThan(5.6 * WORLD_TIERS.heroic.bossTempo + 1);
  });
});

describe('Bell Toll and Clapper Slam together', () => {
  const hopBackSec = 1.05;
  const hopSafeSec = 0.28;
  it.each(TIERS)('can always be cleared on %s: with one hop, or with a second one', (tier) => {
    for (const rings of [1, 2]) {
      for (let d = 60; d <= 520; d += 10) {
        const between = getSlamWarnSec(d, tier, rings) - getTollArrivalSec(d, tier, rings);
        expect(getSlamWarnSec(d, tier, rings)).toBeGreaterThanOrEqual(1.4);
        expect(between < hopSafeSec / 2 || between > hopBackSec, `${d} away, ${rings} rings`).toBe(true);
      }
    }
  });
});

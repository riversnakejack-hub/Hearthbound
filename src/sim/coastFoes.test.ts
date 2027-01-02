import { describe, expect, it } from 'vitest';
import { isInRushPath } from './bear';
import { ANCHOR_SLAM, BRINE_PULSE, COAST_RANGE, getCoastPace, isCoastFoe, planDive, planPinch, planSaltBolts, SALT_BOLT, stopAtShore } from './coastFoes';
import { isOnMainland } from './act3Shore';
import { ACT3_OBSTACLES, createAct3WorldMobs } from './act3World';
import { getOpenerDelays } from './encounters';
import type { MobCharge, Vec2, WorldTier } from './types';

const TIERS: readonly WorldTier[] = ['cozy', 'adventurer', 'heroic'];
const BOUNDS = { minX: 100, maxX: 4700, minY: 110, maxY: 3900 };
const HERO_SPEED = 225;
/** Time to notice the warning before moving. */
const REACTION_SEC = 0.3;

const runHits = (charge: MobCharge, heroAt: (sec: number) => Vec2) => {
  for (let t = charge.windupSec; t <= charge.windupSec + charge.dashSec; t += 0.008) {
    const share = (t - charge.windupSec) / charge.dashSec;
    const mob = { x: charge.from.x + (charge.to.x - charge.from.x) * share, y: charge.from.y + (charge.to.y - charge.from.y) * share };
    if (isInRushPath({ ...charge, elapsedSec: t + 0.001 }, mob, heroAt(t))) return true;
  }
  return false;
};

describe('foes of the Amber Tidecoast', () => {
  it('all have a move of their own', () => {
    for (const m of createAct3WorldMobs().filter((x) => !x.isDummy)) expect(isCoastFoe(m.kind), m.id).toBe(true);
  });

  it('show it at the start of a fight, before they can be beaten', () => {
    for (const m of createAct3WorldMobs().filter((x) => !x.isDummy)) expect(getOpenerDelays(m).specialSec, m.id).toBeLessThan(1.1);
  });

  it('hit a hero who stands still, and miss one who steps aside after the warning', () => {
    for (const tier of TIERS) {
      for (const [plan, range] of [[(f: Vec2, h: Vec2) => planPinch({ ...f, level: 21 }, h, tier, [], BOUNDS), COAST_RANGE.crab], [(f: Vec2, h: Vec2) => planDive({ ...f, level: 21 }, h, tier, BOUNDS), COAST_RANGE.gull]] as const) {
        for (const dist of [60, 140, range - 5]) {
          const hero = { x: 1000 + dist, y: 1000 };
          const charge = plan({ x: 1000, y: 1000 }, hero);
          expect(runHits(charge, () => hero), `${tier} ${dist}`).toBe(true);
          const step = (t: number) => ({ x: hero.x, y: hero.y + Math.max(0, t - REACTION_SEC) * HERO_SPEED });
          expect(runHits(charge, step), `${tier} ${dist}`).toBe(false);
        }
      }
    }
  });

  it('leave time to walk out of every ring', () => {
    for (const tier of TIERS) {
      const pace = getCoastPace(tier);
      expect((pace.anchorWarnSec - REACTION_SEC) * HERO_SPEED, tier).toBeGreaterThan(ANCHOR_SLAM.radius);
      // Melee heroes stand about 60 from its middle
      expect((pace.brineWarnSec - REACTION_SEC) * HERO_SPEED, tier).toBeGreaterThan(BRINE_PULSE.radius - 60);
      expect(pace.openSec).toBeGreaterThan(0.9);
      expect(pace.haulSec).toBeGreaterThan(1.5);
    }
  });

  it('throw salt with a gap to stand in, slow enough to step out of', () => {
    for (const tier of TIERS) {
      const angles = planSaltBolts({ x: 0, y: 0 }, { x: 220, y: 0 }, tier);
      expect(angles[0]).toBe(0);
      expect(angles).toHaveLength(getCoastPace(tier).bolts);
      const sorted = [...angles].sort((a, b) => a - b);
      for (let i = 1; i < sorted.length; i++) expect((sorted[i] - sorted[i - 1]) * 220).toBeGreaterThan(70);
      expect(getCoastPace(tier).boltSpeed * SALT_BOLT.lifeSec).toBeGreaterThan(COAST_RANGE.shade);
    }
  });

  it('stop at the water, at the same speed', () => {
    const crab = { x: 1500, y: 520, level: 21 };
    const charge = planDive(crab, { x: 1500, y: 440 }, 'heroic', BOUNDS);
    const cut = stopAtShore(charge, isOnMainland);
    expect(isOnMainland(charge.to)).toBe(false);
    expect(isOnMainland(cut.to)).toBe(true);
    expect(cut.dashSec).toBeLessThan(charge.dashSec);
    const inland = planPinch({ x: 1500, y: 1500, level: 21 }, { x: 1650, y: 1500 }, 'cozy', ACT3_OBSTACLES, BOUNDS);
    expect(stopAtShore(inland, isOnMainland)).toBe(inland);
  });
});

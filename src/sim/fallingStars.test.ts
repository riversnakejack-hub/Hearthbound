import { describe, expect, it } from 'vitest';
import {
  BELFRY_GATE_X,
  DRY_PIER_POS,
  isInShallowWater,
  resolveAct2WorldPosition,
} from './act2World';
import { isInCreekWater, resolveWorldPosition } from './collision';
import {
  ACT1_STAR_SPOTS,
  ACT2_STAR_SPOTS,
  createFallingStarEvent,
  FALLING_STAR_CONFIG,
  pickFallingStarSpot,
  stepFallingStar,
} from './fallingStars';
import { createRng } from './rng';
import type { MobEntity } from './types';
import { ACT1_CLEARINGS, CAMPFIRE_POS, SERPENT_GATE_X } from './world';

function makeTestMob(overrides: Partial<MobEntity> & { id: string; x: number; y: number }): MobEntity {
  return {
    kind: 'moss_slime',
    tier: 'normal',
    name: 'Test Mob',
    level: 4,
    isElite: false,
    homeX: overrides.x,
    homeY: overrides.y,
    hp: 150,
    maxHp: 150,
    alive: true,
    respawnTimer: 0,
    hitFlash: 0,
    knockVx: 0,
    knockVy: 0,
    wanderPhase: 0,
    scale: 0.42,
    attackCooldown: 1.5,
    specialCooldown: 5,
    aggroTimer: 0,
    ...overrides,
  };
}

describe('Falling Stars World Event Simulation', () => {
  it('exposes balanced config constants including starCrownedHpMult = 1.4', () => {
    expect(FALLING_STAR_CONFIG.intervalSec).toBeGreaterThan(0);
    expect(FALLING_STAR_CONFIG.claimRadius).toBeGreaterThan(0);
    expect(FALLING_STAR_CONFIG.eliteSpeed).toBeGreaterThan(0);
    expect(FALLING_STAR_CONFIG.starlightBuffSec).toBeGreaterThan(0);
    expect(FALLING_STAR_CONFIG.starCrownedHpMult).toBe(1.4);
  });

  it('places every single Act 1 star spot on open walkable ground clear of rocks, creek, sanctuary, and sealed gate', () => {
    expect(ACT1_STAR_SPOTS.length).toBeGreaterThanOrEqual(8);
    const sanctuaryRadius = ACT1_CLEARINGS.find((c) => c.id === 'campfire_hub')!.radius;

    for (const spot of ACT1_STAR_SPOTS) {
      const resolved = resolveWorldPosition(spot, spot, false);
      expect(resolved.x).toBeCloseTo(spot.x, 5);
      expect(resolved.y).toBeCloseTo(spot.y, 5);
      expect(resolved.blockedByGate).toBe(false);
      expect(isInCreekWater(spot.x, spot.y)).toBe(false);
      expect(Math.hypot(spot.x - CAMPFIRE_POS.x, spot.y - CAMPFIRE_POS.y)).toBeGreaterThan(sanctuaryRadius);
      expect(spot.x).toBeLessThan(SERPENT_GATE_X - 40);
    }
  });

  it('places every single Act 2 star spot on open walkable ground clear of pillars, shallow water, Dry Pier, and sealed Belfry gate', () => {
    expect(ACT2_STAR_SPOTS.length).toBeGreaterThanOrEqual(8);
    const noFloodgates = new Set<string>();

    for (const spot of ACT2_STAR_SPOTS) {
      const resolved = resolveAct2WorldPosition(spot, spot, false);
      expect(resolved.x).toBeCloseTo(spot.x, 5);
      expect(resolved.y).toBeCloseTo(spot.y, 5);
      expect(resolved.blockedByGate).toBe(false);
      expect(isInShallowWater(spot, noFloodgates)).toBe(false);
      expect(Math.hypot(spot.x - DRY_PIER_POS.x, spot.y - DRY_PIER_POS.y)).toBeGreaterThan(390);
      expect(spot.x).toBeLessThan(BELFRY_GATE_X - 40);
    }
  });

  it('prefers reachable spots 450-1500px away from the hero when available', () => {
    const rng = createRng(99);
    const act1Hero = { x: 1140, y: 620 };
    for (let i = 0; i < 40; i++) {
      const spot = pickFallingStarSpot(1, act1Hero, rng);
      const d = Math.hypot(spot.x - act1Hero.x, spot.y - act1Hero.y);
      expect(d).toBeGreaterThanOrEqual(450);
      expect(d).toBeLessThanOrEqual(1500);
    }

    const act2Hero = { x: 1850, y: 1580 };
    for (let i = 0; i < 40; i++) {
      const spot = pickFallingStarSpot(2, act2Hero, rng);
      const d = Math.hypot(spot.x - act2Hero.x, spot.y - act2Hero.y);
      expect(d).toBeGreaterThanOrEqual(450);
      expect(d).toBeLessThanOrEqual(1500);
    }

    // Fallback when hero is far outside all spots' 1500px band
    const farHero = { x: 100, y: 100 };
    const fallbackSpot = pickFallingStarSpot(2, farHero, createRng(7));
    expect(ACT2_STAR_SPOTS).toContainEqual(fallbackSpot);
  });

  it('assigns the nearest eligible living elite/champion, ignores dummies/bosses/dormant/dead, and falls back to normal mobs', () => {
    const heroPos = { x: 1140, y: 620 };
    const expectedSpot = pickFallingStarSpot(1, heroPos, createRng(42));

    const mobs: MobEntity[] = [
      makeTestMob({ id: 'dummy', x: expectedSpot.x, y: expectedSpot.y, isDummy: true, isElite: true }),
      makeTestMob({ id: 'boss', x: expectedSpot.x + 5, y: expectedSpot.y, tier: 'miniboss', isElite: true }),
      makeTestMob({ id: 'actboss', x: expectedSpot.x + 5, y: expectedSpot.y, tier: 'actboss', isElite: true }),
      makeTestMob({ id: 'dormant-champ', x: expectedSpot.x + 5, y: expectedSpot.y, wildRank: 'champion', dormant: true }),
      makeTestMob({ id: 'dead-champ', x: expectedSpot.x + 5, y: expectedSpot.y, wildRank: 'champion', alive: false, hp: 0 }),
      makeTestMob({ id: 'close-normal', x: expectedSpot.x + 20, y: expectedSpot.y }),
      makeTestMob({ id: 'far-champ', x: expectedSpot.x + 500, y: expectedSpot.y, wildRank: 'champion', isElite: true }),
      makeTestMob({ id: 'near-champ', x: expectedSpot.x + 180, y: expectedSpot.y, wildRank: 'champion', isElite: true }),
    ];

    const ev = createFallingStarEvent(1, heroPos, mobs, createRng(42));
    expect(ev).not.toBeNull();
    expect(ev!.x).toBe(expectedSpot.x);
    expect(ev!.y).toBe(expectedSpot.y);
    expect(ev!.rivalMobId).toBe('near-champ');
    expect(ev!.status).toBe('active');

    // Fallback to nearest living normal mob when no elites/champions exist
    const normalsOnly: MobEntity[] = [
      makeTestMob({ id: 'far-slime', x: expectedSpot.x + 400, y: expectedSpot.y }),
      makeTestMob({ id: 'near-slime', x: expectedSpot.x + 90, y: expectedSpot.y }),
    ];
    const fallbackEv = createFallingStarEvent(1, heroPos, normalsOnly, createRng(42));
    expect(fallbackEv?.rivalMobId).toBe('near-slime');

    // Returns null when no eligible living mobs exist
    const noEligible: MobEntity[] = [
      makeTestMob({ id: 'dummy', x: 500, y: 500, isDummy: true }),
      makeTestMob({ id: 'dead', x: 600, y: 600, alive: false, hp: 0 }),
      makeTestMob({ id: 'marcus', x: 900, y: 900, tier: 'actboss', isElite: true }),
    ];
    expect(createFallingStarEvent(1, heroPos, noEligible, createRng(42))).toBeNull();
  });

  it('resolves active, hero_won, elite_won, tie-break, dead rival, and expired outcomes cleanly', () => {
    const baseEvent = {
      id: 'star-test-1',
      act: 1 as const,
      x: 1460,
      y: 1500,
      rivalMobId: 'champ-1',
      elapsedSec: 0,
      durationSec: FALLING_STAR_CONFIG.durationSec,
      status: 'active' as const,
    };

    const farHero = { x: 1100, y: 1500 };
    const farRival = makeTestMob({ id: 'champ-1', x: 1800, y: 1500, wildRank: 'champion', isElite: true });

    // Still racing
    const step1 = stepFallingStar(baseEvent, farHero, farRival, 1.5);
    expect(step1.outcome).toBe('active');
    expect(step1.next.elapsedSec).toBeCloseTo(1.5, 5);
    expect(baseEvent.elapsedSec).toBe(0); // pure immutable

    // Hero wins race
    const heroAtCrater = { x: 1460 + FALLING_STAR_CONFIG.claimRadius - 5, y: 1500 };
    const heroWin = stepFallingStar(step1.next, heroAtCrater, farRival, 0.5);
    expect(heroWin.outcome).toBe('hero_won');
    expect(heroWin.next.status).toBe('hero_won');

    // Simultaneous arrival breaks tie in favor of hero
    const rivalAtCrater = makeTestMob({ id: 'champ-1', x: 1460, y: 1500, wildRank: 'champion', isElite: true });
    const tieWin = stepFallingStar(step1.next, heroAtCrater, rivalAtCrater, 0.5);
    expect(tieWin.outcome).toBe('hero_won');

    // Rival elite reaches crater first -> elite_won
    const eliteWin = stepFallingStar(step1.next, farHero, rivalAtCrater, 0.5);
    expect(eliteWin.outcome).toBe('elite_won');
    expect(eliteWin.next.status).toBe('elite_won');

    // Dead rival sitting on crater cannot claim it
    const deadRivalAtCrater = { ...rivalAtCrater, alive: false, hp: 0 };
    const stillActive = stepFallingStar(step1.next, farHero, deadRivalAtCrater, 0.5);
    expect(stillActive.outcome).toBe('active');

    // Expires once duration elapses
    const expired = stepFallingStar(step1.next, farHero, farRival, FALLING_STAR_CONFIG.durationSec);
    expect(expired.outcome).toBe('expired');
    expect(expired.next.status).toBe('expired');

    // Already terminal event stays unchanged on further steps
    const afterTerminal = stepFallingStar(eliteWin.next, heroAtCrater, farRival, 1);
    expect(afterTerminal.outcome).toBe('elite_won');
    expect(afterTerminal.next).toBe(eliteWin.next);
  });
});

import { describe, expect, it } from 'vitest';
import {
  BEAR_ID,
  BEAR_RUSH,
  BEAR_SLAM,
  BEAR_WAKE_RADIUS,
  createSlamWaves,
  getBearPace,
  isInRushPath,
  planBearRush,
  isHoppingOver,
  type Shockwave,
  stepShockwave,
} from './bear';
import { INTERIOR_AREAS } from './dungeons';
import type { Vec2, WorldTier } from './types';

const burrow = INTERIOR_AREAS.mossy_burrow;
const bear = burrow.createMobs().find((m) => m.id === BEAR_ID)!;
const bounds = { minX: 100, maxX: burrow.seal!.x - 60, minY: 110, maxY: burrow.height - 90 };
const TIERS: WorldTier[] = ['cozy', 'adventurer', 'heroic'];
const HERO_SPEED = 225;
const HOP_COOLDOWN = 1.05;

const rush = (hero: Vec2, tier: WorldTier = 'cozy', from: Vec2 = bear) => planBearRush(from, hero, tier, burrow.obstacles, bounds);

describe('Old Grumblepaw', () => {
  it('sleeps in the middle of the burrow, where neither pack nor pillar crowds him, and guards the seal', () => {
    expect(bear.asleep).toBe(true);
    expect(burrow.seal!.guardianId).toBe(BEAR_ID);
    for (const m of burrow.createMobs()) {
      if (m.id !== BEAR_ID) expect(Math.hypot(m.x - bear.x, m.y - bear.y)).toBeGreaterThan(BEAR_WAKE_RADIUS);
    }
    for (const p of burrow.obstacles) expect(Math.hypot(p.x - bear.x, p.y - bear.y)).toBeGreaterThan(p.radius + BEAR_RUSH.bodyRadius);
  });

  it('charges through the hero, and crashes when a pillar is in the way', () => {
    const open = rush({ x: 500, y: 540 });
    expect(open.rush!.crashes).toBe(false);
    expect(open.to.x).toBeLessThan(500);

    const pillar = burrow.obstacles[0];
    const behindPillar = { x: pillar.x - 90, y: pillar.y - 90 };
    const baited = rush(behindPillar);
    expect(baited.rush!.crashes).toBe(true);
    expect(Math.hypot(baited.to.x - pillar.x, baited.to.y - pillar.y)).toBeGreaterThanOrEqual(pillar.radius + BEAR_RUSH.bodyRadius);
  });

  it('stays inside the cavern, and can leave a pillar he is leaning on', () => {
    const right = rush({ x: 1090, y: 540 }, 'cozy', { x: 980, y: 540 });
    expect(right.to.x).toBeLessThanOrEqual(bounds.maxX);

    const stuck = rush({ x: 540, y: 310 });
    const away = rush({ x: 660, y: 560 }, 'cozy', stuck.to);
    expect(away.rush!.crashes).toBe(false);
  });

  it.each(TIERS)('%s: leaves time to step out of the lane', (tier) => {
    expect(getBearPace(tier).rushWindupSec * HERO_SPEED).toBeGreaterThan(BEAR_RUSH.halfWidth * 1.5);
  });

  it('only hurts while actually running, and only once', () => {
    const charge = rush({ x: 500, y: 540 });
    const mid = { x: 600, y: 540 };
    expect(isInRushPath(charge, mid, mid)).toBe(false);
    const running = { ...charge, elapsedSec: charge.windupSec + 0.1 };
    expect(isInRushPath(running, mid, { x: 600, y: 570 })).toBe(true);
    expect(isInRushPath(running, mid, { x: 600, y: 640 })).toBe(false);
    expect(isInRushPath({ ...running, rush: { ...running.rush!, struck: true } }, mid, mid)).toBe(false);
  });

  it('sends out more rings on harder tiers, never closer together than a hop can recharge', () => {
    expect(TIERS.map((t) => createSlamWaves('b', bear, t, 10).length)).toEqual([1, 2, 3]);
    const waves = createSlamWaves('b', bear, 'heroic', 10);
    expect(waves[1].delaySec - waves[0].delaySec).toBeGreaterThan(HOP_COOLDOWN);
  });

  it('sweeps each ring over the hero exactly once, and never reaches far away', () => {
    const roll = (hero: Vec2) => {
      let wave = createSlamWaves('b', { x: 0, y: 0 }, 'cozy', 10)[0];
      let touches = 0;
      for (let t = 0; t < 10; t += 1 / 60) {
        const step = stepShockwave(wave, hero, 1 / 60);
        wave = step.wave;
        if (step.touchesHero) touches++;
        if (step.done) return touches;
      }
      throw new Error('the ring never faded');
    };
    expect(roll({ x: 250, y: 0 })).toBe(1);
    expect(roll({ x: BEAR_SLAM.waveMaxRadius + 60, y: 0 })).toBe(0);
  });
});

describe('hopping a ring', () => {
  const ring = (over = {}): Shockwave => ({ mobId: 'x', x: 0, y: 0, delaySec: 0, radius: 200, speed: 320, damage: 1, label: '', spent: false, ...over });

  it('counts when the hero hops away from it, just ahead of the ring', () => {
    expect(isHoppingOver(ring(), { x: 250, y: 0 }, 0.2)).toBe(true);
    expect(isHoppingOver(ring(), { x: 320, y: 0 }, 0.2)).toBe(false);
  });

  it('does not count on foot, for a ring already past, spent or still waiting', () => {
    expect(isHoppingOver(ring(), { x: 250, y: 0 }, 0)).toBe(false);
    expect(isHoppingOver(ring(), { x: 150, y: 0 }, 0.2)).toBe(false);
    expect(isHoppingOver(ring({ spent: true }), { x: 250, y: 0 }, 0.2)).toBe(false);
    expect(isHoppingOver(ring({ delaySec: 0.4 }), { x: 250, y: 0 }, 0.2)).toBe(false);
  });
});

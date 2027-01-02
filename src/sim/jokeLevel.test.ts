import { describe, expect, it } from 'vitest';
import {
  JOKE_EXIT_POS,
  JOKE_FOE_TEMPLATES,
  JOKE_HEIGHT,
  JOKE_PORTAL_UNLOCK_DUST,
  JOKE_PORTAL_UNLOCK_LEVEL,
  JOKE_WIDTH,
  STRANGE_PORTAL_CAMP_POS,
} from '../data/jokeLevel';
import {
  STEEPED_PASTURE_SPEC,
  buildJokeLevelEncounter,
  canUnlockStrangePortal,
  createDefaultJokeLevelState,
  getJokeLevelMedal,
  planJokeBossMove,
  recordJokeLevelClear,
  sanitizeJokeLevelState,
  unlockStrangePortal,
} from './jokeLevel';
import { CAMPFIRE_POS, DUMMY_POS, ELDER_NPC_POS, STASH_POS } from './world';
import { KETTLE_HATCH_ACT1_POS } from './deepKettle';
import { COTTAGE_GATE_ACT1_POS } from './housing';
import { RESIDENTS } from '../data/camp';
import type { WorldTier } from './types';

describe('The Steeped Pasture (Roadmap M — Hidden Joke Level)', () => {
  it('places the Strange Portal cleanly in Campfire Sanctuary without colliding with NPCs or props', () => {
    const campProps = [
      CAMPFIRE_POS,
      ELDER_NPC_POS,
      STASH_POS,
      DUMMY_POS,
      KETTLE_HATCH_ACT1_POS,
      COTTAGE_GATE_ACT1_POS,
      ...RESIDENTS.map((r) => r.home[1]),
    ];
    for (const p of campProps) {
      expect(Math.hypot(STRANGE_PORTAL_CAMP_POS.x - p.x, STRANGE_PORTAL_CAMP_POS.y - p.y)).toBeGreaterThan(120);
    }
    expect(JOKE_EXIT_POS).toEqual({ x: 140, y: 490 });
    expect(STEEPED_PASTURE_SPEC.width).toBe(JOKE_WIDTH);
    expect(STEEPED_PASTURE_SPEC.height).toBe(JOKE_HEIGHT);
    expect(STEEPED_PASTURE_SPEC.obstacles).toHaveLength(4);
  });

  it('gates Strange Portal unlock behind Act 1 clear or Level 7 and 25 Dust (or free with trophy)', () => {
    const locked = createDefaultJokeLevelState();

    // Too early (not Act 1 cleared and below Level 7)
    const tooEarly = canUnlockStrangePortal({ act1Completed: false, level: JOKE_PORTAL_UNLOCK_LEVEL - 1 }, 100, locked);
    expect(tooEarly.ok).toBe(false);
    expect(tooEarly.dustCost).toBe(JOKE_PORTAL_UNLOCK_DUST);

    // Level 7 reached, but short on Dust
    const shortDust = canUnlockStrangePortal(
      { act1Completed: false, level: JOKE_PORTAL_UNLOCK_LEVEL },
      JOKE_PORTAL_UNLOCK_DUST - 1,
      locked,
    );
    expect(shortDust.ok).toBe(false);
    expect(shortDust.dustCost).toBe(JOKE_PORTAL_UNLOCK_DUST);

    // Level 7 reached with 25 Dust -> unlockable!
    const byLevel = canUnlockStrangePortal(
      { act1Completed: false, level: JOKE_PORTAL_UNLOCK_LEVEL },
      JOKE_PORTAL_UNLOCK_DUST,
      locked,
    );
    expect(byLevel.ok).toBe(true);
    expect(byLevel.dustCost).toBe(JOKE_PORTAL_UNLOCK_DUST);

    // Act 1 cleared at low level with 25 Dust -> unlockable!
    const byAct1 = canUnlockStrangePortal({ act1Completed: true, level: 5 }, JOKE_PORTAL_UNLOCK_DUST, locked);
    expect(byAct1.ok).toBe(true);
    expect(byAct1.dustCost).toBe(JOKE_PORTAL_UNLOCK_DUST);

    // Act 1 cleared + tea/cheese trophy -> free!
    const freeWithTrophy = canUnlockStrangePortal(
      { act1Completed: true, level: 6, ownedFurniture: ['tea_kettle_set'] },
      0,
      locked,
    );
    expect(freeWithTrophy.ok).toBe(true);
    expect(freeWithTrophy.dustCost).toBe(0);

    // Unlocking persists permanently and blocks double-charging
    const unlocked = unlockStrangePortal(locked);
    expect(unlocked.portalUnlocked).toBe(true);
    const alreadyOpen = canUnlockStrangePortal({ act1Completed: true, level: 10 }, 999, unlocked);
    expect(alreadyOpen.ok).toBe(false);
    expect(alreadyOpen.dustCost).toBe(0);
  });

  it('builds a deterministic encounter of 9 comedic mobs + Sovereign boss + 2 chests scaling across all 3 World Tiers', () => {
    const tiers: readonly WorldTier[] = ['cozy', 'adventurer', 'heroic'];
    const bossHps: number[] = [];

    for (const tier of tiers) {
      const a = buildJokeLevelEncounter({ heroLevel: 12, worldTier: tier, seed: 4242 });
      const b = buildJokeLevelEncounter({ heroLevel: 12, worldTier: tier, seed: 4242 });
      expect(a).toEqual(b);

      // 9 regular mobs (3 of each comedic kind) + 1 Sovereign boss = 10 total
      expect(a.mobs).toHaveLength(10);
      const normals = a.mobs.filter((m) => m.tier === 'normal');
      const bosses = a.mobs.filter((m) => m.tier === 'miniboss');
      expect(normals).toHaveLength(9);
      expect(bosses).toHaveLength(1);
      expect(a.boss.id).toBe('joke-sovereign-kettle');
      expect(a.boss.isElite).toBe(true);
      expect(a.boss.name).toBe(JOKE_FOE_TEMPLATES.sovereign_kettle.name);

      expect(normals.filter((m) => String(m.kind) === 'marching_teapot')).toHaveLength(3);
      expect(normals.filter((m) => String(m.kind) === 'turnip_knight')).toHaveLength(3);
      expect(normals.filter((m) => String(m.kind) === 'bouncing_cheese')).toHaveLength(3);

      // 2 reward chests (wooden + treasure)
      expect(a.chests).toHaveLength(2);
      expect(a.chests.map((c) => c.kind).sort()).toEqual(['treasure', 'wooden']);

      // All spawns stay inside arena bounds and outside teacup obstacles
      for (const mob of a.mobs) {
        expect(mob.x).toBeGreaterThan(100);
        expect(mob.x).toBeLessThan(JOKE_WIDTH - 100);
        expect(mob.y).toBeGreaterThan(100);
        expect(mob.y).toBeLessThan(JOKE_HEIGHT - 100);
        for (const obs of STEEPED_PASTURE_SPEC.obstacles) {
          expect(Math.hypot(mob.x - obs.x, mob.y - obs.y)).toBeGreaterThan(obs.radius + 20);
        }
      }

      bossHps.push(a.boss.maxHp);
    }

    // Heroic > Adventurer > Cozy HP scaling
    expect(bossHps[1]).toBeGreaterThan(bossHps[0]);
    expect(bossHps[2]).toBeGreaterThan(bossHps[1]);
  });

  it('cycles Sovereign of Steeped Tea moves through all 3 dodgeable telegraphs with fair windups', () => {
    const boss = { x: 1180, y: 490, hp: 2200, maxHp: 2200 };
    const hero = { x: 920, y: 490 };
    const tiers: readonly WorldTier[] = ['cozy', 'adventurer', 'heroic'];

    for (const tier of tiers) {
      const m0 = planJokeBossMove(boss, hero, 0, tier);
      const m1 = planJokeBossMove(boss, hero, 1, tier);
      const m2 = planJokeBossMove(boss, hero, 2, tier);
      const m3 = planJokeBossMove(boss, hero, 3, tier);

      expect(m0.kind).toBe('tea_ring');
      expect(m1.kind).toBe('biscuit_rain');
      expect(m2.kind).toBe('steep_slam');
      expect(m3.kind).toBe('tea_ring');

      if (m0.kind === 'tea_ring') {
        expect(m0.hoppable).toBe(true);
        expect(m0.windupSec).toBeGreaterThanOrEqual(0.8);
        expect(m0.maxRadius).toBeGreaterThan(m0.startRadius);
        expect(m0.expandSpeed).toBeGreaterThan(0);
      }

      if (m1.kind === 'biscuit_rain') {
        expect(m1.spots).toHaveLength(3);
        expect(m1.windupSec).toBeGreaterThanOrEqual(0.85);
        for (const s of m1.spots) {
          expect(s.landsAtSec - s.appearsAtSec).toBeGreaterThanOrEqual(0.8);
          expect(s.x).toBeGreaterThanOrEqual(110);
          expect(s.x).toBeLessThanOrEqual(JOKE_WIDTH - 110);
          expect(s.y).toBeGreaterThanOrEqual(110);
          expect(s.y).toBeLessThanOrEqual(JOKE_HEIGHT - 110);
        }
      }

      if (m2.kind === 'steep_slam') {
        expect(m2.windupSec).toBeGreaterThanOrEqual(1.0);
        expect(m2.radius).toBeGreaterThanOrEqual(180);
      }
    }

    // Windups get tighter (but still fair) on higher tiers, while damage rises
    const cozySlam = planJokeBossMove(boss, hero, 2, 'cozy');
    const heroicSlam = planJokeBossMove(boss, hero, 2, 'heroic');
    expect(cozySlam.windupSec).toBeGreaterThan(heroicSlam.windupSec);
    expect(heroicSlam.damage).toBeGreaterThan(cozySlam.damage);
  });

  it('tracks first clear and best clear time accurately', () => {
    const start = unlockStrangePortal(createDefaultJokeLevelState());

    const r1 = recordJokeLevelClear(start, 68.4);
    expect(r1.isFirstClear).toBe(true);
    expect(r1.isNewBest).toBe(true);
    expect(r1.state).toEqual({ portalUnlocked: true, clears: 1, bestClearSec: 68.4 });

    // Slower second run does not overwrite best time
    const r2 = recordJokeLevelClear(r1.state, 81.2);
    expect(r2.isFirstClear).toBe(false);
    expect(r2.isNewBest).toBe(false);
    expect(r2.state).toEqual({ portalUnlocked: true, clears: 2, bestClearSec: 68.4 });

    // Faster third run sets new best time
    const r3 = recordJokeLevelClear(r2.state, 54.0);
    expect(r3.isFirstClear).toBe(false);
    expect(r3.isNewBest).toBe(true);
    expect(r3.state).toEqual({ portalUnlocked: true, clears: 3, bestClearSec: 54.0 });

    // Speed-clear Teacup Medals
    expect(getJokeLevelMedal(null)).toBeNull();
    expect(getJokeLevelMedal(42)?.id).toBe('gold');
    expect(getJokeLevelMedal(60)?.id).toBe('silver');
    expect(getJokeLevelMedal(95)?.id).toBe('bronze');
  });

  it('sanitizes legacy or corrupted joke level state safely', () => {
    expect(sanitizeJokeLevelState(undefined)).toEqual(createDefaultJokeLevelState());
    expect(sanitizeJokeLevelState(null)).toEqual(createDefaultJokeLevelState());
    expect(sanitizeJokeLevelState(42)).toEqual(createDefaultJokeLevelState());
    expect(sanitizeJokeLevelState({ portalUnlocked: false, clears: -3, bestClearSec: -10 })).toEqual({
      portalUnlocked: false,
      clears: 0,
      bestClearSec: null,
    });
    expect(sanitizeJokeLevelState({ portalUnlocked: false, clears: 2.9, bestClearSec: 47.5 })).toEqual({
      portalUnlocked: true,
      clears: 2,
      bestClearSec: 47.5,
    });
    expect(sanitizeJokeLevelState({ portalUnlocked: true, clears: 0, bestClearSec: Number.NaN })).toEqual({
      portalUnlocked: true,
      clears: 0,
      bestClearSec: null,
    });
  });
});

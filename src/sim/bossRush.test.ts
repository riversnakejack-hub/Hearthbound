import { describe, expect, it } from 'vitest';
import {
  BOSS_RUSH_BOSS_POS,
  BOSS_RUSH_FLASK_REFILL_EVERY,
  BOSS_RUSH_ROSTER,
  BOSS_RUSH_SPEC,
  BOSS_RUSH_START_FLASK_CHARGES,
  buildBossRushMob,
  formatRushTime,
  getBossRushBest,
  getBossRushBestKey,
  recordBossRushTime,
  sanitizeBossRushBests,
  shouldRefillRushFlask,
} from './bossRush';
import { resolveInteriorPosition } from './dungeons';
import { isActEndedHere } from './finale';
import { createRng } from './rng';

describe('Boss Rush Gauntlet Simulation', () => {
  it('defines 5 iconic Act 1 bosses and 10 Grand bosses in roster order', () => {
    expect(BOSS_RUSH_ROSTER.act1).toHaveLength(5);
    expect(BOSS_RUSH_ROSTER.grand).toHaveLength(10);

    expect(BOSS_RUSH_ROSTER.act1.map((s) => s.name)).toEqual([
      'Old Grumblepaw',
      'Elder Bramble Slime',
      'Thornback Matriarch',
      'Baron von Crumb',
      'Marcus De Rattlesnake',
    ]);

    expect(BOSS_RUSH_ROSTER.grand.map((s) => s.name)).toEqual([
      'Old Grumblepaw',
      'Elder Bramble Slime',
      'Thornback Matriarch',
      'Baron von Crumb',
      'Marcus De Rattlesnake',
      'Clockwork Mosskeeper',
      'Mire-Lantern Frog',
      'Archivist Veyra',
      'Dredge-King Crab',
      'Bellkeeper Sentinel',
    ]);
  });

  it('provides a clean 1480x980 arena with 4 cover pillars and unobstructed hero/boss spawns', () => {
    expect(BOSS_RUSH_SPEC.width).toBe(1480);
    expect(BOSS_RUSH_SPEC.height).toBe(980);
    expect(BOSS_RUSH_SPEC.obstacles).toHaveLength(4);
    expect(BOSS_RUSH_SPEC.spawnPos.x).toBeLessThan(BOSS_RUSH_SPEC.width / 3);
    expect(BOSS_RUSH_BOSS_POS.x).toBeGreaterThan(BOSS_RUSH_SPEC.width / 2);

    const resolvedHero = resolveInteriorPosition(BOSS_RUSH_SPEC.spawnPos, BOSS_RUSH_SPEC);
    expect(resolvedHero).toEqual(BOSS_RUSH_SPEC.spawnPos);

    const resolvedBoss = resolveInteriorPosition(BOSS_RUSH_BOSS_POS, BOSS_RUSH_SPEC);
    expect(resolvedBoss).toEqual(BOSS_RUSH_BOSS_POS);
  });

  it('builds and scales every Grand Gauntlet boss cleanly across world tiers', () => {
    for (const stage of BOSS_RUSH_ROSTER.grand) {
      const cozy = buildBossRushMob(stage, 15, 'cozy', createRng(100));
      const adv = buildBossRushMob(stage, 15, 'adventurer', createRng(100));
      const heroic = buildBossRushMob(stage, 15, 'heroic', createRng(100));

      expect(cozy.alive).toBe(true);
      expect(cozy.isElite).toBe(true);
      expect(cozy.kind).toBe(stage.kind);
      expect(cozy.name).toBe(stage.name);
      expect(cozy.x).toBe(BOSS_RUSH_BOSS_POS.x);
      expect(cozy.y).toBe(BOSS_RUSH_BOSS_POS.y);
      expect(cozy.hp).toBe(cozy.maxHp);
      expect(cozy.hp).toBeGreaterThan(0);

      expect(adv.maxHp).toBeGreaterThan(cozy.maxHp);
      expect(heroic.maxHp).toBeGreaterThan(cozy.maxHp);
      expect(heroic.level).toBeGreaterThanOrEqual(stage.nativeLevel);
    }
  });

  it('starts with 1 Flask charge and refills +1 every 3 bosses defeated', () => {
    expect(BOSS_RUSH_START_FLASK_CHARGES).toBe(1);
    expect(BOSS_RUSH_FLASK_REFILL_EVERY).toBe(3);

    expect(shouldRefillRushFlask(0)).toBe(false);
    expect(shouldRefillRushFlask(1)).toBe(false);
    expect(shouldRefillRushFlask(2)).toBe(false);
    expect(shouldRefillRushFlask(3)).toBe(true);
    expect(shouldRefillRushFlask(4)).toBe(false);
    expect(shouldRefillRushFlask(5)).toBe(false);
    expect(shouldRefillRushFlask(6)).toBe(true);
    expect(shouldRefillRushFlask(9)).toBe(true);
    expect(shouldRefillRushFlask(-3)).toBe(false);
    expect(shouldRefillRushFlask(3.5)).toBe(false);
    expect(shouldRefillRushFlask(Number.NaN)).toBe(false);
  });

  it('records personal bests immutably per (mode, classId, tier) and sanitizes persisted records', () => {
    const first = recordBossRushTime(undefined, 'act1', 'hearth_warden', 'adventurer', 142.678);
    expect(first.isNewRecord).toBe(true);
    expect(getBossRushBest(first.next, 'act1', 'hearth_warden', 'adventurer')).toBe(142.68);

    // Slower run does not overwrite record
    const slower = recordBossRushTime(first.next, 'act1', 'hearth_warden', 'adventurer', 155.1);
    expect(slower.isNewRecord).toBe(false);
    expect(getBossRushBest(slower.next, 'act1', 'hearth_warden', 'adventurer')).toBe(142.68);

    // Faster run updates record immutably
    const faster = recordBossRushTime(first.next, 'act1', 'hearth_warden', 'adventurer', 118.42);
    expect(faster.isNewRecord).toBe(true);
    expect(getBossRushBest(faster.next, 'act1', 'hearth_warden', 'adventurer')).toBe(118.42);
    expect(getBossRushBest(first.next, 'act1', 'hearth_warden', 'adventurer')).toBe(142.68);

    // Different mode/class/tier stores independently
    const grandRec = recordBossRushTime(faster.next, 'grand', 'ember_pyromancer', 'heroic', 312.5);
    expect(grandRec.isNewRecord).toBe(true);
    expect(getBossRushBest(grandRec.next, 'act1', 'hearth_warden', 'adventurer')).toBe(118.42);
    expect(getBossRushBest(grandRec.next, 'grand', 'ember_pyromancer', 'heroic')).toBe(312.5);

    // Invalid times are ignored
    expect(recordBossRushTime(grandRec.next, 'grand', 'ember_pyromancer', 'heroic', 0).isNewRecord).toBe(false);
    expect(recordBossRushTime(grandRec.next, 'grand', 'ember_pyromancer', 'heroic', -12).isNewRecord).toBe(false);
    expect(recordBossRushTime(grandRec.next, 'grand', 'ember_pyromancer', 'heroic', Number.NaN).isNewRecord).toBe(false);

    // Sanitization drops corrupt keys/values while preserving valid records
    const validKey = getBossRushBestKey('grand', 'ironbark_knight', 'cozy');
    const sanitized = sanitizeBossRushBests({
      [validKey]: 204.346,
      'badmode:hearth_warden:cozy': 50,
      'act1:unknown_class:cozy': 50,
      'act1:hearth_warden:mythic': 50,
      'act1:hearth_warden:cozy': -10,
      'act1:ember_pyromancer:cozy': Number.NaN,
      'act1:ironbark_knight:cozy': '99.9',
      'grand:hearth_warden:heroic': Number.POSITIVE_INFINITY,
    });
    expect(sanitized).toEqual({ [validKey]: 204.35 });
    expect(sanitizeBossRushBests(null)).toEqual({});
    expect(sanitizeBossRushBests(['not-an-object'])).toEqual({});
  });

  it('formats rush times cleanly including tenths and minute rollovers', () => {
    expect(formatRushTime(0)).toBe('0:00.0');
    expect(formatRushTime(-5)).toBe('0:00.0');
    expect(formatRushTime(Number.NaN)).toBe('0:00.0');
    expect(formatRushTime(5.2)).toBe('0:05.2');
    expect(formatRushTime(59.96)).toBe('1:00.0');
    expect(formatRushTime(65.4)).toBe('1:05.4');
    expect(formatRushTime(612.84)).toBe('10:12.8');
  });

  it('never rolls into the ending of an act, not even after its last boss', () => {
    expect([1, 2].map((act) => isActEndedHere(act as 1 | 2, 'boss_rush'))).toEqual([false, false]);
    expect(isActEndedHere(1, 'marcus_sanctum')).toBe(true);
    expect(isActEndedHere(2, 'sunken_belfry')).toBe(true);
    expect(isActEndedHere(1, 'sunken_belfry')).toBe(false);
  });
});

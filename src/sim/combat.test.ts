import { describe, expect, it } from 'vitest';
import { SPELL_MAP } from '../data/spells';
import { awardExperience, isWithinSpellRange, rollSpellEffect, selectNextTabTarget, xpForLevel } from './combat';
import { createRng } from './rng';
import type { MobEntity } from './types';

function makeMob(id: string, x: number, y: number, alive = true): MobEntity {
  return {
    id,
    kind: 'moss_slime',
    tier: 'normal',
    name: `Slime ${id}`,
    level: 1,
    isElite: false,
    x,
    y,
    homeX: x,
    homeY: y,
    hp: 60,
    maxHp: 60,
    alive,
    respawnTimer: 0,
    hitFlash: 0,
    knockVx: 0,
    knockVy: 0,
    wanderPhase: 0,
    scale: 1,
    attackCooldown: 1.5,
    specialCooldown: 5,
    aggroTimer: 0,
  };
}

describe('Hearthbound combat sim', () => {
  it('scales spell output strictly upward from Rank I to Rank III', () => {
    const spell = SPELL_MAP.hearthbolt;
    const r1 = rollSpellEffect(spell, 1, 10, createRng(42), 0);
    const r2 = rollSpellEffect(spell, 2, 10, createRng(42), 0);
    const r3 = rollSpellEffect(spell, 3, 10, createRng(42), 0);

    expect(r2.amount).toBeGreaterThan(r1.amount);
    expect(r3.amount).toBeGreaterThan(r2.amount);
    expect(r1.isHeal).toBe(false);
  });

  it('cycles Tab targets nearest-first and skips dead or out-of-range mobs', () => {
    const caster = { x: 0, y: 0 };
    const mobs = [
      makeMob('far', 600, 0, true),
      makeMob('dead', 40, 0, false),
      makeMob('mid', 180, 0, true),
      makeMob('near', 90, 0, true),
    ];

    const first = selectNextTabTarget(caster, mobs, null);
    const second = selectNextTabTarget(caster, mobs, first);
    const third = selectNextTabTarget(caster, mobs, second);

    expect(first).toBe('near');
    expect(second).toBe('mid');
    expect(third).toBe('near');
  });

  it('skips the Campfire Training Dummy whenever a real hostile mob is within range', () => {
    const caster = { x: 0, y: 0 };
    const dummy: MobEntity = { ...makeMob('dummy', 50, 0, true), isDummy: true };
    const hostile = makeMob('slime-1', 260, 0, true);

    expect(selectNextTabTarget(caster, [dummy, hostile], null)).toBe('slime-1');
    expect(selectNextTabTarget(caster, [dummy, hostile], 'slime-1')).toBe('slime-1');
    // Still targets the dummy when practicing alone at camp
    expect(selectNextTabTarget(caster, [dummy], null)).toBe('dummy');
  });

  it('enforces enemy spell ranges while allowing self/AoE spells anywhere', () => {
    expect(isWithinSpellRange({ x: 0, y: 0 }, { x: 100, y: 0 }, SPELL_MAP.ember_strike)).toBe(true);
    expect(isWithinSpellRange({ x: 0, y: 0 }, { x: 200, y: 0 }, SPELL_MAP.ember_strike)).toBe(false);
    expect(isWithinSpellRange({ x: 0, y: 0 }, { x: 999, y: 0 }, SPELL_MAP.briar_nova)).toBe(true);
  });

  it('awards experience and handles multi-level rollovers cleanly', () => {
    const result = awardExperience(1, 0, xpForLevel(1) + xpForLevel(2) + 5);
    expect(result.leveledUp).toBe(true);
    expect(result.level).toBe(3);
    expect(result.xp).toBeGreaterThanOrEqual(0);
    expect(result.xp).toBeLessThan(result.xpToNext);
  });
});

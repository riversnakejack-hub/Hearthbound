import { describe, expect, it } from 'vitest';
import { BOSS_MOVES } from '../data/bossMoves';
import { countDueRaidMoves, FIREFLIES, isInPool, isOnOwnSide, RAID_MOVES, splitRoom, TWO_BELLS, VENOM_MARK } from './raidMoves';
import type { MobKind } from './types';

/** What the canvas walks a hero at, without any bonus. */
const WALK = 225;

describe('raid moves of the older bosses', () => {
  const frog = (share: number) => ({ kind: 'mire_lantern_frog' as const, tier: 'miniboss' as const, hp: share * 1000, maxHp: 1000 });

  it('come on Heroic only, once for each step down in health', () => {
    expect([1, 0.75, 0.5, 0.4, 0.01].map((s) => countDueRaidMoves(frog(s), 'heroic'))).toEqual([0, 1, 1, 2, 2]);
    expect([countDueRaidMoves(frog(0.1), 'cozy'), countDueRaidMoves(frog(0.1), 'adventurer')]).toEqual([0, 0]);
    expect(countDueRaidMoves({ ...frog(0.1), tier: 'normal' }, 'heroic')).toBe(0);
  });

  it('are on the page of their boss, marked as Heroic', () => {
    const names = { venom_mark: 'Venom Mark', fireflies: 'Fireflies', wound_spring: 'Wound Spring', two_bells: 'Sun and Moon' };
    for (const [kind, move] of Object.entries(RAID_MOVES)) expect(BOSS_MOVES[kind as MobKind]!.find((m) => m.name === names[move.id])?.from, kind).toBe('heroic');
  });

  it('always leave one half of the room safe, and time to walk there', () => {
    const bounds = { minX: 100, maxX: 1500, minY: 100, maxY: 900 };
    for (const a of [0.2, 0.8]) for (const b of [0.2, 0.8]) {
      const bells = splitRoom(bounds, a, b);
      expect(isOnOwnSide(bells, { x: 300, y: 500 })).not.toBe(isOnOwnSide(bells, { x: 1300, y: 500 }));
    }
    expect(WALK * (TWO_BELLS.warnSec - 0.6)).toBeGreaterThan((bounds.maxX - bounds.minX) / 2);
  });

  it('give time to step off the puddle, and never heal the frog by much', () => {
    expect(WALK * VENOM_MARK.graceSec).toBeGreaterThan(VENOM_MARK.radius);
    expect(FIREFLIES.healPerSec * FIREFLIES.sec).toBeLessThan(0.15);
    expect([isInPool({ x: 50, y: 0 }, { x: 0, y: 0 }, 92), isInPool({ x: 0, y: 80 }, { x: 0, y: 0 }, 92)]).toEqual([true, false]);
  });
});

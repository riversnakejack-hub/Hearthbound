import { describe, expect, it } from 'vitest';
import {
  createMomentumState,
  isPerfectHopTiming,
  MOMENTUM_DURATION_SEC,
  PERFECT_HOP_WINDOW_SEC,
  recordMomentumKill,
  stepMomentum,
} from './perfectHop';

describe('Perfect Hop & Pack-Clear Momentum', () => {
  it('triggers Perfect Hop only inside a warned danger zone within its final window', () => {
    const hero = { x: 500, y: 500 };
    expect(isPerfectHopTiming(hero, [{ x: 520, y: 500, radius: 90, remainingSec: 0.9 }])).toBe(false);
    expect(isPerfectHopTiming(hero, [{ x: 800, y: 500, radius: 90, remainingSec: 0.25 }])).toBe(false);
    expect(isPerfectHopTiming(hero, [{ x: 520, y: 500, radius: 90, remainingSec: PERFECT_HOP_WINDOW_SEC - 0.1 }])).toBe(true);
    expect(isPerfectHopTiming(hero, [{ x: 520, y: 500, radius: 90, remainingSec: 0 }])).toBe(false);
  });

  it('activates Momentum sprint after 3 rapid kills and decays cleanly', () => {
    let m = createMomentumState();
    let res = recordMomentumKill(m, 10);
    expect(res.triggeredStreak).toBeNull();
    m = res.next;

    res = recordMomentumKill(m, 11.2);
    expect(res.triggeredStreak).toBeNull();
    m = res.next;

    res = recordMomentumKill(m, 12.1);
    expect(res.triggeredStreak).toBe(3);
    expect(res.next.activeSec).toBe(MOMENTUM_DURATION_SEC);

    const faded = stepMomentum(res.next, MOMENTUM_DURATION_SEC + 0.5);
    expect(faded.activeSec).toBe(0);
    expect(faded.streakCount).toBe(0);
  });
});

import type { Vec2 } from './types';

/**
 * Pure Perfect Hop detection & Pack-Clear Momentum rules.
 * - Perfect Hop: pressing Space inside a warned boss/elite telegraph within its final 0.48s grants
 *   Counter-Spark (+1 class proc charge, -1.5s Slot 5 cooldown, crisp chime & afterimage).
 * - Momentum: slaying 3+ foes within 4.5s grants +12% sprint speed for 3.0s.
 */

export const PERFECT_HOP_WINDOW_SEC = 0.48;
export const PERFECT_HOP_SLOT5_REFUND_SEC = 1.5;
export const PERFECT_HOP_INTERNAL_CD_SEC = 1.4;
export const MOMENTUM_KILL_WINDOW_SEC = 4.5;
export const MOMENTUM_REQUIRED_KILLS = 3;
export const MOMENTUM_DURATION_SEC = 3.0;
export const MOMENTUM_SPEED_BONUS = 0.12;

export interface ActiveDangerZone {
  x: number;
  y: number;
  radius: number;
  remainingSec: number;
}

export function isPerfectHopTiming(heroPos: Vec2, dangers: readonly ActiveDangerZone[]): boolean {
  for (const d of dangers) {
    if (d.remainingSec <= 0 || d.remainingSec > PERFECT_HOP_WINDOW_SEC) continue;
    const dist = Math.hypot(heroPos.x - d.x, heroPos.y - d.y);
    if (dist <= d.radius + 22) return true;
  }
  return false;
}

export interface MomentumState {
  recentKillTimes: number[];
  activeSec: number;
  streakCount: number;
}

export function createMomentumState(): MomentumState {
  return { recentKillTimes: [], activeSec: 0, streakCount: 0 };
}

export function recordMomentumKill(
  state: MomentumState,
  nowSec: number,
): { next: MomentumState; triggeredStreak: number | null } {
  const cutoff = nowSec - MOMENTUM_KILL_WINDOW_SEC;
  const recentKillTimes = [...state.recentKillTimes.filter((t) => t >= cutoff), nowSec];
  if (recentKillTimes.length >= MOMENTUM_REQUIRED_KILLS) {
    const streakCount = recentKillTimes.length;
    return {
      next: { recentKillTimes, activeSec: MOMENTUM_DURATION_SEC, streakCount },
      triggeredStreak: streakCount,
    };
  }
  return {
    next: { ...state, recentKillTimes },
    triggeredStreak: null,
  };
}

export function stepMomentum(state: MomentumState, dt: number): MomentumState {
  if (state.activeSec <= 0) return state;
  const activeSec = Math.max(0, state.activeSec - dt);
  return activeSec === 0 ? { ...state, activeSec: 0, streakCount: 0 } : { ...state, activeSec };
}

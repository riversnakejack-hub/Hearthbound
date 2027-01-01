import type { PoisonDebuff } from './types';

export const MARCUS_RATTLE_DURATION_SEC = 3.0;
export const MARCUS_RATTLE_RADIUS = 158;
export const MARCUS_RATTLE_HP_PCT = 0.5; // Exact 50% of Max HP if still inside after 3 seconds

export const VENOM_MAX_STACKS = 3;
export const VENOM_DURATION_SEC = 6.0;
export const VENOM_TICK_INTERVAL_SEC = 1.25;
export const VENOM_HP_PCT_PER_STACK = 0.027; // Fair ~2.7% max HP per tick per stack — deadly if ignored, cleanable with slot 4!

export function applyVenomStack(
  current: PoisonDebuff | null,
  sourceName: string,
): PoisonDebuff {
  const nextStacks = Math.min(VENOM_MAX_STACKS, (current?.stacks ?? 0) + 1);
  return {
    stacks: nextStacks,
    remainingSec: VENOM_DURATION_SEC,
    tickAccumSec: current ? current.tickAccumSec : 0,
    sourceName,
  };
}

export function stepVenomDebuff(
  current: PoisonDebuff | null,
  dt: number,
  heroMaxHp: number,
): { next: PoisonDebuff | null; tickDamage: number } {
  if (!current) return { next: null, tickDamage: 0 };

  const remainingSec = current.remainingSec - dt;
  if (remainingSec <= 0) {
    return { next: null, tickDamage: 0 };
  }

  let tickAccumSec = current.tickAccumSec + dt;
  let tickDamage = 0;

  while (tickAccumSec >= VENOM_TICK_INTERVAL_SEC) {
    tickAccumSec -= VENOM_TICK_INTERVAL_SEC;
    tickDamage += Math.max(3, Math.round(heroMaxHp * VENOM_HP_PCT_PER_STACK * current.stacks));
  }

  return {
    next: {
      ...current,
      remainingSec,
      tickAccumSec,
    },
    tickDamage,
  };
}

export function computeMarcusRattleSlamDamage(heroMaxHp: number): number {
  return Math.max(10, Math.round(heroMaxHp * MARCUS_RATTLE_HP_PCT));
}

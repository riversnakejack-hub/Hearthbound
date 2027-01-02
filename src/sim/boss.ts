import type { ChargeSpec } from './encounters';
import type { PoisonDebuff, Vec2, WorldTier } from './types';

export const MARCUS_RATTLE_DURATION_SEC = 3.0;
/** The warning lasts 3 seconds on every tier; a wider rattle eats more of it on the way out. */
const MARCUS_RATTLE_RADIUS: Record<WorldTier, number> = { cozy: 200, adventurer: 245, heroic: 265 };

export function getMarcusRattleRadius(tier: WorldTier): number {
  return MARCUS_RATTLE_RADIUS[tier];
}

export const MARCUS_RATTLE_HP_PCT = 0.5; // Exact 50% of Max HP if still inside after 3 seconds

export const VENOM_MAX_STACKS = 3;
export const VENOM_DURATION_SEC = 6.0;
export const VENOM_TICK_INTERVAL_SEC = 1.25;
export const VENOM_HP_PCT_PER_STACK = 0.022; // Default share of max HP per tick per stack; each World Tier sets its own.
/** Curing with slot 4 keeps venom off for this long, so a well-timed cure beats a panicked one. */
export const VENOM_WARD_SEC = 2.5;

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
  hpPctPerStack: number = VENOM_HP_PCT_PER_STACK,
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
    tickDamage += Math.max(3, Math.round(heroMaxHp * hpPctPerStack * current.stacks));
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

export type MarcusPhase = 1 | 2 | 3;

export interface MarcusPhaseConfig {
  /** Marcus cannot drop below this share of his HP until the next phase begins. */
  hpFloorPct: number;
  spitCooldownSec: number;
  spitAngles: readonly number[];
  rattleCooldownSec: number;
  /** Seconds between uses of the phase's own move (none in phase 1). */
  moveCooldownSec: number;
  banner: string;
  status: string;
}

export const MARCUS_PHASES: Record<MarcusPhase, MarcusPhaseConfig> = {
  1: {
    hpFloorPct: 0.66,
    spitCooldownSec: 2.2,
    spitAngles: [0],
    rattleCooldownSec: 9.5,
    moveCooldownSec: Infinity,
    banner: '',
    status: '',
  },
  2: {
    hpFloorPct: 0.33,
    spitCooldownSec: 2.1,
    spitAngles: [-0.22, 0.22],
    rattleCooldownSec: 10,
    moveCooldownSec: 5.5,
    banner: 'PHASE 2: VENOM RAIN!',
    status: '🐍 PHASE 2! Hatchlings swarm and venom rains down. Keep moving!',
  },
  3: {
    hpFloorPct: 0,
    spitCooldownSec: 2,
    spitAngles: [-0.3, 0, 0.3],
    rattleCooldownSec: 9,
    moveCooldownSec: 4.2,
    banner: 'PHASE 3: SHED SKIN!',
    status: '🐍 PHASE 3! Marcus sheds his skin and lunges. Hop as he strikes!',
  },
};

/** Applies a hit to Marcus. One huge crit can end a phase, but never skip one. */
export function applyMarcusHit(
  hp: number,
  maxHp: number,
  phase: MarcusPhase,
  amount: number,
): { hp: number; phase: MarcusPhase } {
  const floor = Math.round(maxHp * MARCUS_PHASES[phase].hpFloorPct);
  const next = Math.max(floor, hp - amount);
  if (phase < 3 && next <= floor) return { hp: next, phase: (phase + 1) as MarcusPhase };
  return { hp: next, phase };
}

export const VENOM_RAIN_RADIUS = 78;
export const VENOM_RAIN_DURATION_SEC = 1.25;
export const VENOM_RAIN_DAMAGE = 30;

/** One pool where the hero is heading and two beside it, always leaving a way out. */
export function getVenomRainSpots(aim: Vec2, angle: number): Vec2[] {
  const gap = 185;
  return [
    aim,
    { x: aim.x + Math.cos(angle) * gap, y: aim.y + Math.sin(angle) * gap },
    { x: aim.x - Math.cos(angle) * gap, y: aim.y - Math.sin(angle) * gap },
  ];
}

/** However many lunges the World Tier would chain. */
export const MARCUS_MOST_LUNGES = 2;

export const MARCUS_LUNGE: ChargeSpec = {
  range: 560,
  windupSec: 0.8,
  dashSec: 0.35,
  // Over before the next lunge lands, or one mistake would decide the fight
  slowSec: 0.6,
  radius: 92,
  damage: 36,
  cooldownSec: MARCUS_PHASES[3].moveCooldownSec,
  label: "Marcus's Shedding Lunge",
  color: 0xffb13d,
};

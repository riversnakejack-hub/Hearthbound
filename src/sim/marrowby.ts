import type { GroundSpot } from './act2Moves';
import { CONSERVATORY_EXIT, makeFrontierMob } from './act2Frontier';
import { ACT2_TOUGHNESS } from './difficulty';
import type { InteriorAreaSpec } from './dungeons';
import type { Vec2, WorldTier } from './types';

/**
 * Lord Marrowby, undefeated Prize Pumpkin, and the overgrown Conservatory he refuses to leave.
 * Lashes the floor with vines, spits pips in a spiral, and swells with pride until somebody pops him.
 */
export const MARROWBY_ID = 'lord-marrowby';
export const MARROWBY_RANGE = 520;
export const MARROWBY_MOVE_COOLDOWN_SEC = 3.8;
/** Add to ACT2_BOSS_DAMAGE as `prize_pumpkin`. */
export const MARROWBY_DAMAGE = { melee: 46, vine: 60, pip: 48, burst: 74 };

// ===== Vine Lash =====
interface VinePace {
  vines: number;
  /** Each round fills the gaps the last one left. */
  rounds: number;
  warnSec: number;
  gapSec: number;
}

const VINE_PACE: Record<WorldTier, VinePace> = {
  cozy: { vines: 4, rounds: 1, warnSec: 1.25, gapSec: 1.3 },
  adventurer: { vines: 5, rounds: 2, warnSec: 1.05, gapSec: 1.15 },
  heroic: { vines: 6, rounds: 3, warnSec: 0.85, gapSec: 1 },
};

export const VINE_LENGTH = 560;
export const VINE_HALF_WIDTH = 26;
/** How long a vine stays on screen after it has struck. */
export const VINE_LINGER_SEC = 0.25;
const HERO_BODY = 14;

export interface VineRound {
  mobId: string;
  center: Vec2;
  angles: number[];
  /** Until the warning shows. */
  delaySec: number;
  warnSec: number;
  /** Since the warning showed. */
  elapsedSec: number;
  damage: number;
}

/** The first vine of each odd round points at the hero, so standing still is always wrong. */
export function planVineRounds(mobId: string, center: Vec2, hero: Vec2, tier: WorldTier, damage: number): VineRound[] {
  const pace = VINE_PACE[tier];
  const aim = Math.atan2(hero.y - center.y, hero.x - center.x);
  const step = (Math.PI * 2) / pace.vines;
  return Array.from({ length: pace.rounds }, (_, round) => ({
    mobId,
    center: { ...center },
    angles: Array.from({ length: pace.vines }, (_, i) => aim + (i + (round % 2) * 0.5) * step),
    delaySec: round * pace.gapSec,
    warnSec: pace.warnSec,
    elapsedSec: 0,
    damage,
  }));
}

export function isOnVine(round: Pick<VineRound, 'center' | 'angles'>, at: Vec2): boolean {
  const dx = at.x - round.center.x;
  const dy = at.y - round.center.y;
  return round.angles.some((a) => {
    const along = dx * Math.cos(a) + dy * Math.sin(a);
    const aside = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a));
    return along >= 0 && along <= VINE_LENGTH && aside <= VINE_HALF_WIDTH + HERO_BODY;
  });
}

/** `strikes` is true on the one step where the vines come down; `touchesHero` only then. */
export function stepVineRound(round: VineRound, hero: Vec2, dt: number): { round: VineRound; strikes: boolean; touchesHero: boolean; done: boolean } {
  if (round.delaySec > 0) {
    return { round: { ...round, delaySec: round.delaySec - dt }, strikes: false, touchesHero: false, done: false };
  }
  const elapsedSec = round.elapsedSec + dt;
  const strikes = round.elapsedSec < round.warnSec && elapsedSec >= round.warnSec;
  return {
    round: { ...round, elapsedSec },
    strikes,
    touchesHero: strikes && isOnVine(round, hero),
    done: elapsedSec >= round.warnSec + VINE_LINGER_SEC,
  };
}

// ===== Pip Spiral =====
export const PIP_RADIUS = 56;
const PIP_PACE: Record<WorldTier, { arms: number; pips: number; warnSec: number; stepSec: number }> = {
  cozy: { arms: 1, pips: 9, warnSec: 1.2, stepSec: 0.14 },
  adventurer: { arms: 2, pips: 8, warnSec: 1, stepSec: 0.12 },
  heroic: { arms: 3, pips: 8, warnSec: 0.82, stepSec: 0.1 },
};

/** Pips wind outward from him. Walk against the turn and there is always a gap. */
export function planPipSpiral(center: Vec2, hero: Vec2, tier: WorldTier): GroundSpot[] {
  const pace = PIP_PACE[tier];
  const aim = Math.atan2(hero.y - center.y, hero.x - center.x);
  return Array.from({ length: pace.arms }, (_, arm) =>
    Array.from({ length: pace.pips }, (_, i) => {
      const a = aim + (arm * Math.PI * 2) / pace.arms + i * 0.44 - 0.5;
      const reach = 92 + i * 42;
      return {
        x: center.x + Math.cos(a) * reach,
        y: center.y + Math.sin(a) * reach,
        radius: PIP_RADIUS,
        appearsAtSec: i * pace.stepSec * 0.5,
        landsAtSec: pace.warnSec + i * pace.stepSec,
      };
    }),
  ).flat();
}

// ===== Swelling with pride =====
const SWELLS_AT = [0.68, 0.34];
export const SWELL_BURST_RADIUS = 330;
/** `popShare` shrinks on harder tiers only because his health grows faster: the damage a second he asks for still goes up.
 * It is measured before ACT2_TOUGHNESS, so a sturdier pumpkin is no harder to pop. */
const SWELL_PACE: Record<WorldTier, { sec: number; popShare: number; dazedSec: number }> = {
  cozy: { sec: 7, popShare: 0.05, dazedSec: 3.2 },
  adventurer: { sec: 6, popShare: 0.045, dazedSec: 2.8 },
  heroic: { sec: 5.5, popShare: 0.035, dazedSec: 2.5 },
};

export interface SwellState {
  remainingSec: number;
  damageLeft: number;
}

/** True when his health has dropped far enough for the next swell. */
export function shouldSwell(hp: number, maxHp: number, swellsUsed: number): boolean {
  return hp > 0 && swellsUsed < SWELLS_AT.length && hp <= maxHp * SWELLS_AT[swellsUsed];
}

export function startSwell(maxHp: number, tier: WorldTier): SwellState {
  const pace = SWELL_PACE[tier];
  return { remainingSec: pace.sec, damageLeft: Math.round((maxHp * pace.popShare) / ACT2_TOUGHNESS[tier].bossHp) };
}

export function getSwellDazedSec(tier: WorldTier): number {
  return SWELL_PACE[tier].dazedSec;
}

/** Enough damage in time lets the air out of him: he whizzes about the room and lies there dazed. */
export function hitSwell(swell: SwellState, damage: number): { swell: SwellState; popped: boolean } {
  const damageLeft = Math.max(0, swell.damageLeft - damage);
  return { swell: { ...swell, damageLeft }, popped: damageLeft === 0 };
}

/** Time runs out: he bursts with pride. SWELL_BURST_RADIUS can be walked out of well before then. */
export function stepSwell(swell: SwellState, dt: number): { swell: SwellState; bursts: boolean } {
  const remainingSec = swell.remainingSec - dt;
  return { swell: { ...swell, remainingSec }, bursts: remainingSec <= 0 };
}

/** How big to draw him, from 1 up to half as big again. */
export function getSwellSize(swell: SwellState | undefined, tier: WorldTier): number {
  if (!swell) return 1;
  return 1 + 0.5 * Math.min(1, Math.max(0, 1 - swell.remainingSec / SWELL_PACE[tier].sec));
}

// ===== His home =====
export const CONSERVATORY: InteriorAreaSpec = {
  id: 'tangled_conservatory',
  name: 'The Tangled Conservatory',
  subtitle: 'Overgrown Glasshouse · Home of the Prize Pumpkin',
  width: 1900,
  height: 1120,
  floorColor: 0x1e3326,
  wallColor: 0x0f1c17,
  accentColor: 0xb7e86a,
  spawnPos: { x: 210, y: 560 },
  portals: [
    {
      id: 'portal-conservatory-exit',
      label: 'Return to the Glass Gardens',
      subtitle: 'Sunken Lantern Ruins',
      x: 145,
      y: 560,
      targetArea: 'act2_overworld',
      targetX: CONSERVATORY_EXIT.x,
      targetY: CONSERVATORY_EXIT.y,
      color: 0xb7e86a,
    },
  ],
  obstacles: [
    { x: 560, y: 330, radius: 56 },
    { x: 560, y: 790, radius: 56 },
    { x: 960, y: 560, radius: 60 },
  ],
  sporeTraps: [],
  seal: { bossId: MARROWBY_ID, x: 1210, requiredKills: 6, label: 'Bramble Trellis' },
  createMobs: () => [
    makeFrontierMob('conserv-teapot-1', 'snapping_teapot', 'normal', 'Potting-Shed Teapot', 17, 460, 500, 415, 0.45),
    makeFrontierMob('conserv-moth-1', 'mirror_moth', 'normal', 'Windowpane Moth', 17, 500, 590, 315, 0.44),
    makeFrontierMob('conserv-teapot-2', 'snapping_teapot', 'normal', 'Potting-Shed Teapot', 17, 450, 660, 415, 0.45),
    makeFrontierMob('conserv-knight-1', 'diving_knight', 'normal', 'Pond-Dredging Knight', 18, 800, 320, 465, 0.49),
    makeFrontierMob('conserv-moth-2', 'mirror_moth', 'normal', 'Windowpane Moth', 18, 890, 275, 335, 0.45),
    makeFrontierMob('conserv-knight-2', 'diving_knight', 'normal', 'Pond-Dredging Knight', 18, 800, 810, 465, 0.49),
    makeFrontierMob('conserv-golem-1', 'moss_golem', 'normal', 'Head Gardener', 19, 900, 850, 500, 0.52),
    makeFrontierMob('conserv-moth-3', 'mirror_moth', 'normal', 'Windowpane Moth', 18, 890, 760, 335, 0.45),
    makeFrontierMob(MARROWBY_ID, 'prize_pumpkin', 'miniboss', 'Lord Marrowby', 18, 1560, 560, 11200, 0.66, {
      affix: 'Prize Pumpkin · Pop Him When He Swells',
      // Ninety years of waiting for somebody to step on the flowerbed
      specialCooldown: 1.2,
    }),
  ],
  createHerbs: () => [
    { id: 'conserv-herb-1', x: 740, y: 560, available: true, respawnTimer: 0 },
    { id: 'conserv-herb-2', x: 1140, y: 880, available: true, respawnTimer: 0 },
  ],
  createChests: () => [{ id: 'chest-conservatory', x: 1760, y: 320, opened: false, respawnTimer: 0 }],
};

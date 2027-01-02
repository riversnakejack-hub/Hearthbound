import { ACT3_BOSS_DAMAGE, getAct3BossMelee } from './act3Bosses';
import type { Shockwave } from './bear';
import { MARROWBY_DAMAGE } from './marrowby';
import type { MobEntity, MobKind, SporeTrap, Vec2, WorldTier } from './types';

/**
 * Authored at each boss's own level, like all boss damage (`computeBossDamage` scales it by World Tier).
 * `melee` is hard to avoid, so it stays modest; `special` is the one to dodge.
 */
export const ACT2_BOSS_DAMAGE = {
  clockwork_mosskeeper: { melee: 42, special: 62 },
  mire_lantern_frog: { melee: 44, special: 58 },
  archivist_veyra: { melee: 38, special: 52 },
  veyra_illusion: { melee: 26, special: 26 },
  gilded_dredge_crab: { melee: 58, special: 46 },
  /** His ground attacks are in MARROWBY_DAMAGE (marrowby.ts). */
  /** Barrels and the snap are in ADMIRAL_DAMAGE (admiral.ts). */
  admiral_pelican: { melee: 46, special: 54 },
  prize_pumpkin: { melee: MARROWBY_DAMAGE.melee, special: MARROWBY_DAMAGE.vine },
  /** `special` is each toll ring, `slam` the clapper that lands on the hero. */
  bellkeeper_sentinel: { melee: 55, special: 60, slam: 66 },
} as const satisfies Partial<Record<MobKind, { melee: number; special: number; slam?: number }>>;

const DEFAULT_BOSS_MELEE = 30;

export function getBossMelee(kind: MobKind): number {
  return kind in ACT2_BOSS_DAMAGE
    ? ACT2_BOSS_DAMAGE[kind as keyof typeof ACT2_BOSS_DAMAGE].melee
    : kind in ACT3_BOSS_DAMAGE
      ? getAct3BossMelee(kind)
      : DEFAULT_BOSS_MELEE;
}

// ===== Clockwork Mosskeeper (Steam-Valve Overheat Boss) =====
export const MOSSKEEPER_PLATED_MULT = 0.6;
export const MOSSKEEPER_OVERHEAT_MULT = 1.6;
export const MOSSKEEPER_OVERHEAT_SEC = 4.6;

export function isMobOverActiveValve(mob: Vec2, valves: readonly SporeTrap[]): boolean {
  return valves.some((v) => Math.hypot(mob.x - v.x, mob.y - v.y) <= v.radius + 26);
}

// ===== Mire-Lantern Frog (Tongue Yank + Croak Shockwave) =====
export const FROG_TONGUE_RANGE = 420;
export const FROG_TONGUE_PULL_SPEED = 420;

export function computeTonguePullPosition(hero: Vec2, frog: Vec2, dt: number): Vec2 {
  const dx = frog.x - hero.x;
  const dy = frog.y - hero.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= 82) return { ...hero };
  const step = Math.min(dist - 82, FROG_TONGUE_PULL_SPEED * dt);
  return {
    x: hero.x + (dx / dist) * step,
    y: hero.y + (dy / dist) * step,
  };
}

// ===== Archivist Wraith Veyra (3-Copy Mirror Illusion Split) =====
export const VEYRA_SPLIT_FLOORS = [0.66, 0.33] as const;
export const VEYRA_ILLUSION_DAZE_SEC = 3.2;

export function applyVeyraHit(
  hp: number,
  maxHp: number,
  splits: number,
  amount: number,
): { hp: number; triggersSplit: boolean } {
  const floor = splits < VEYRA_SPLIT_FLOORS.length ? Math.round(maxHp * VEYRA_SPLIT_FLOORS[splits]) : 0;
  const next = Math.max(floor, hp - amount);
  return { hp: next, triggersSplit: floor > 0 && next <= floor };
}

export function createVeyraIllusions(center: Vec2, level: number, seed: number): {
  realPos: Vec2;
  illusions: MobEntity[];
} {
  const spots: Vec2[] = [
    { x: Math.max(1180, Math.min(1620, center.x - 160)), y: 340 },
    { x: Math.max(1180, Math.min(1620, center.x + 120)), y: 560 },
    { x: Math.max(1180, Math.min(1620, center.x - 160)), y: 780 },
  ];
  const realIdx = Math.abs(Math.floor(seed)) % 3;
  const realPos = spots[realIdx];
  const ts = Date.now();
  const illusions: MobEntity[] = [];

  for (let i = 0; i < 3; i++) {
    if (i === realIdx) continue;
    const sp = spots[i];
    illusions.push({
      id: `veyra-copy-${i}-${ts}`,
      kind: 'veyra_illusion',
      isWave: true,
      tier: 'normal',
      // Named like the real one: only the lantern gives a copy away
      name: 'Archivist Wraith Veyra',
      level,
      nativeLevel: level,
      isElite: false,
      x: sp.x,
      y: sp.y,
      homeX: sp.x,
      homeY: sp.y,
      hp: 900,
      maxHp: 900,
      alive: true,
      respawnTimer: 0,
      hitFlash: 0,
      knockVx: 0,
      knockVy: 0,
      wanderPhase: i * 1.9,
      scale: 0.64,
      attackCooldown: 1.8,
      specialCooldown: 99,
      aggroTimer: 20,
    });
  }

  return { realPos, illusions };
}

// ===== Gilded Dredge-Crab (Jeweled Shell + Sea-Glass Volley) =====
export const DREDGE_SHELL_DR_MULT = 0.35;
export const DREDGE_SHELL_DURATION_SEC = 3.2;

export function getDredgeShardCount(tier: WorldTier): number {
  return tier === 'heroic' ? 8 : tier === 'adventurer' ? 6 : 5;
}

// ===== Bellkeeper Sentinel (Act 2 3-Phase Final Boss) =====
export const BELLKEEPER_PHASE_FLOORS = [0.66, 0.33] as const;
export const BELLKEEPER_PYLON_DR_MULT = 0.5;
export const BELLKEEPER_OVERHEAT_MULT = 1.45;

export function applyBellkeeperHit(
  hp: number,
  maxHp: number,
  currentPhase: 1 | 2 | 3,
  amount: number,
): { hp: number; nextPhase: 1 | 2 | 3; enteredPhase: 2 | 3 | null } {
  const floorPct = currentPhase === 1 ? BELLKEEPER_PHASE_FLOORS[0] : currentPhase === 2 ? BELLKEEPER_PHASE_FLOORS[1] : 0;
  const floor = floorPct > 0 ? Math.round(maxHp * floorPct) : 0;
  const nextHp = Math.max(floor, hp - amount);
  if (currentPhase === 1 && nextHp <= floor) {
    return { hp: nextHp, nextPhase: 2, enteredPhase: 2 };
  }
  if (currentPhase === 2 && nextHp <= floor) {
    return { hp: nextHp, nextPhase: 3, enteredPhase: 3 };
  }
  return { hp: nextHp, nextPhase: currentPhase, enteredPhase: null };
}

export function createChimePylons(center: Vec2, level: number): MobEntity[] {
  const ts = Date.now();
  const offsets: Vec2[] = [
    { x: -240, y: -195 },
    { x: -240, y: 195 },
    { x: 220, y: 0 },
  ];
  return offsets.map((off, idx) => ({
    id: `chime-pylon-${idx + 1}-${ts}`,
    kind: 'chime_pylon',
    isWave: true,
    tier: 'normal',
    name: `Sunken Chime Pylon ${idx + 1}`,
    affix: 'Shields Bellkeeper (-50% Dmg)',
    level,
    nativeLevel: level,
    isElite: false,
    x: center.x + off.x,
    y: center.y + off.y,
    homeX: center.x + off.x,
    homeY: center.y + off.y,
    hp: 1100,
    maxHp: 1100,
    alive: true,
    respawnTimer: 0,
    hitFlash: 0,
    knockVx: 0,
    knockVy: 0,
    wanderPhase: idx,
    scale: 0.55,
    attackCooldown: 99,
    specialCooldown: 99,
    aggroTimer: 0,
  }));
}

export function createBellChimeWisps(center: Vec2, level: number): MobEntity[] {
  const ts = Date.now();
  return [-1, 1].map((sign, idx) => ({
    id: `chime-wisp-${idx + 1}-${ts}`,
    kind: 'chime_wisp',
    isWave: true,
    tier: 'normal',
    name: 'Resonant Chime Wisp',
    level: Math.max(18, level - 1),
    nativeLevel: Math.max(18, level - 1),
    isElite: false,
    x: center.x - 120,
    y: center.y + sign * 115,
    homeX: center.x - 120,
    homeY: center.y + sign * 115,
    hp: 600,
    maxHp: 600,
    alive: true,
    respawnTimer: 0,
    hitFlash: 0,
    knockVx: 0,
    knockVy: 0,
    wanderPhase: idx * 2,
    scale: 0.42,
    attackCooldown: 1.8,
    specialCooldown: 99,
    aggroTimer: 20,
  }));
}

const TOLL_DELAY_SEC = 0.75;
const TOLL_START_RADIUS = 96;
/** The frog's tongue leaves its catch right where the ring begins, so the ring waits until there is time to see it. */
export const YANK_EXTRA_SEC = 0.55;
const getTollPace = (tier: WorldTier) => ({ speed: tier === 'heroic' ? 320 : tier === 'adventurer' ? 265 : 215, gap: tier === 'heroic' ? 1.15 : 1.3 });
/** Shortest warning the slam ever gives. */
const SLAM_WARN_SEC = 1.4;
/** A little more than a hop takes to come back. */
const SECOND_HOP_SEC = 1.3;

/** When the last ring of a toll gets to a hero this far away. */
export function getTollArrivalSec(distance: number, tier: WorldTier, ringCount: number): number {
  const { speed, gap } = getTollPace(tier);
  return TOLL_DELAY_SEC + (ringCount - 1) * gap + Math.max(0, distance - TOLL_START_RADIUS) / speed;
}

/**
 * How long the slam that comes with a toll warns for. It lands right with the last ring, so one hop clears both, or
 * late enough for the next hop. Anything between the two could not be dodged at all.
 */
export function getSlamWarnSec(distance: number, tier: WorldTier, ringCount: number): number {
  const arrival = getTollArrivalSec(distance, tier, ringCount);
  return arrival + 0.1 >= SLAM_WARN_SEC ? arrival + 0.1 : arrival + SECOND_HOP_SEC;
}

export function createBellTollWaves(
  mobId: string,
  center: Vec2,
  tier: WorldTier,
  ringCount: number,
  damage: number,
  label: string,
): Shockwave[] {
  const { speed, gap } = getTollPace(tier);
  return Array.from({ length: ringCount }, (_, i) => ({
    mobId,
    x: center.x,
    y: center.y,
    delaySec: TOLL_DELAY_SEC + i * gap,
    radius: TOLL_START_RADIUS,
    speed,
    damage,
    label,
    spent: false,
  }));
}

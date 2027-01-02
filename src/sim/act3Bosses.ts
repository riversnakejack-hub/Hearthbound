import type { Act3MobKind } from './act3World';
import { planRush, type RushBounds, type RushSpec, type Shockwave } from './bear';
import { createRng } from './rng';
import type { CollisionCircle, MobCharge, MobEntity, MobKind, Vec2, WorldTier } from './types';

/**
 * Authored at each Act 3 boss's native level (Lv 24–30); `computeBossDamage` scales by World Tier.
 * `melee` stays modest and readable; `special` / signature abilities are fully dodgeable.
 */
export const ACT3_BOSS_DAMAGE = {
  captain_clackclaw: { melee: 54, special: 78, drag: 84 },
  lighthouse_wisp: { melee: 56, special: 78, beam: 86 },
  tideglass_kraken: { melee: 68, special: 88, wave: 74 },
  old_barnacle_king: { melee: 76, special: 96, wedge: 104, undertow: 82 },
  harbor_buoy: { melee: 0, special: 0 },
} as const satisfies Partial<
  Record<Act3MobKind, { melee: number; special: number; drag?: number; beam?: number; wave?: number; wedge?: number; undertow?: number }>
>;

const DEFAULT_ACT3_BOSS_MELEE = 60;

export function getAct3BossMelee(kind: Act3MobKind | MobKind | string): number {
  return kind in ACT3_BOSS_DAMAGE
    ? ACT3_BOSS_DAMAGE[kind as keyof typeof ACT3_BOSS_DAMAGE].melee
    : DEFAULT_ACT3_BOSS_MELEE;
}

function hashSeed(a: number, b: number, c: number, d: number): number {
  const x = Math.imul(Math.round(a) | 0, 374761393) ^ Math.imul(Math.round(b) | 0, 668265263);
  const y = Math.imul(Math.round(c) | 0, 2147483647) ^ Math.imul(Math.round(d) | 0, 1274126177);
  return ((x ^ (y >>> 7)) >>> 0) || 1;
}

// ===== 1. Captain Clackclaw (Anchor Drag Pillar-Crash + Bubble Barrage) =====
export const CLACKCLAW_DAZED_MULT = 1.5;
export const CLACKCLAW_DAZED_SEC = 3.2;

export const CLACKCLAW_DRAG: RushSpec = {
  windupSec: 0.9,
  speed: 860,
  overshoot: 280,
  maxLength: 680,
  bodyRadius: 34,
  damage: ACT3_BOSS_DAMAGE.captain_clackclaw.drag,
  label: 'Anchor Drag',
};

const CLACKCLAW_DRAG_WINDUP: Record<WorldTier, number> = {
  cozy: 1.15,
  adventurer: 0.9,
  heroic: 0.8,
};

export function planClackclawDrag(
  boss: Vec2,
  hero: Vec2,
  tier: WorldTier,
  pillars: readonly CollisionCircle[],
  bounds: RushBounds,
): MobCharge {
  return planRush(
    boss,
    hero,
    { ...CLACKCLAW_DRAG, windupSec: CLACKCLAW_DRAG_WINDUP[tier] },
    pillars,
    bounds,
  );
}

export interface ClackclawBubblePlan {
  x: number;
  y: number;
  radius: number;
  delaySec: number;
  durationSec: number;
  damage: number;
  label: string;
}

/** Plans staggered dodgeable sea-foam bubble bursts fanning toward the hero with clear safe lanes. */
export function planClackclawBubbles(
  boss: Vec2,
  hero: Vec2,
  tier: WorldTier,
  seed?: number,
): ClackclawBubblePlan[] {
  const count = tier === 'heroic' ? 8 : tier === 'adventurer' ? 6 : 4;
  const durationSec = tier === 'heroic' ? 1.15 : tier === 'adventurer' ? 1.35 : 1.55;
  const radius = tier === 'heroic' ? 76 : 70;
  const rng = createRng(seed ?? hashSeed(boss.x, boss.y, hero.x, hero.y));
  const baseAngle = Math.atan2(hero.y - boss.y, hero.x - boss.x);
  const heroDist = Math.max(120, Math.min(460, Math.hypot(hero.x - boss.x, hero.y - boss.y)));
  const bubbles: ClackclawBubblePlan[] = [];

  for (let i = 0; i < count; i++) {
    const spread = i === 0 ? 0 : ((i % 2 === 0 ? 1 : -1) * Math.ceil(i / 2) * 0.28) + (rng() - 0.5) * 0.08;
    const dist = i === 0 ? heroDist : Math.max(140, heroDist + (rng() - 0.5) * 180);
    bubbles.push({
      x: Math.round(boss.x + Math.cos(baseAngle + spread) * dist),
      y: Math.round(boss.y + Math.sin(baseAngle + spread) * dist),
      radius,
      delaySec: Number((i * 0.14).toFixed(2)),
      durationSec,
      damage: ACT3_BOSS_DAMAGE.captain_clackclaw.special,
      label: 'Brine Bubble Burst',
    });
  }

  return bubbles;
}

// ===== 2. The Lighthouse Wisp (Sweeping Searchlight + Prism Rings) =====
export const SEARCHLIGHT_MAX_RANGE = 760;
export const SEARCHLIGHT_HALF_ANGLE = 0.14;

const SEARCHLIGHT_ANGULAR_SPEED: Record<WorldTier, number> = {
  cozy: 0.55,
  adventurer: 0.78,
  heroic: 1.05,
};

function normalizeAngle(rad: number): number {
  const twoPi = Math.PI * 2;
  return ((rad % twoPi) + twoPi) % twoPi;
}

function angularDelta(a: number, b: number): number {
  const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b));
  return diff > Math.PI ? Math.PI * 2 - diff : diff;
}

/** Advances the sweeping searchlight beam angle smoothly based on World Tier. */
export function stepSearchlightBeam(angle: number, dt: number, tier: WorldTier): number {
  const safeDt = Number.isFinite(dt) && dt > 0 ? dt : 0;
  return normalizeAngle(angle + SEARCHLIGHT_ANGULAR_SPEED[tier] * safeDt);
}

/**
 * Returns true if the hero is caught inside the Lighthouse Wisp's searchlight cone AND
 * is NOT sheltered behind one of the Signal Tower's prism pillars.
 */
export function isHitBySearchlight(
  boss: Vec2,
  hero: Vec2,
  angle: number,
  pillars: readonly CollisionCircle[],
): boolean {
  const dx = hero.x - boss.x;
  const dy = hero.y - boss.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1e-3 || dist > SEARCHLIGHT_MAX_RANGE) return false;

  const angleToHero = Math.atan2(dy, dx);
  if (angularDelta(angleToHero, angle) > SEARCHLIGHT_HALF_ANGLE) return false;

  const ux = dx / dist;
  const uy = dy / dist;
  for (const pillar of pillars) {
    const px = pillar.x - boss.x;
    const py = pillar.y - boss.y;
    const proj = px * ux + py * uy;
    // Pillar must lie between boss and hero to cast a shadow
    if (proj <= 0 || proj >= dist) continue;
    const perp = Math.abs(px * uy - py * ux);
    if (perp <= pillar.radius + 8) {
      return false;
    }
  }

  return true;
}

export interface PrismRingPlan {
  x: number;
  y: number;
  innerRadius: number;
  outerRadius: number;
  delaySec: number;
  durationSec: number;
  damage: number;
  label: string;
}

/** Alternates safe inner/outer prism light rings around The Lighthouse Wisp. */
export function planPrismRings(boss: Vec2, tier: WorldTier): PrismRingPlan[] {
  const count = tier === 'heroic' ? 3 : 2;
  const durationSec = tier === 'heroic' ? 1.2 : tier === 'adventurer' ? 1.4 : 1.65;
  const gapSec = tier === 'heroic' ? 0.95 : tier === 'adventurer' ? 1.15 : 1.35;
  const bands: ReadonlyArray<readonly [number, number]> = [
    // Get out, get in, get out: nowhere stays safe
    [0, 190],
    [190, 420],
    [0, 190],
  ];

  return Array.from({ length: count }, (_, i) => {
    const [innerRadius, outerRadius] = bands[i % bands.length];
    return {
      x: boss.x,
      y: boss.y,
      innerRadius,
      outerRadius,
      delaySec: Number((i * gapSec).toFixed(2)),
      durationSec,
      damage: ACT3_BOSS_DAMAGE.lighthouse_wisp.special,
      label: 'Prism Flare Ring',
    };
  });
}

// ===== 3. Tide-Glass Kraken (Tentacle Slams + Whirlpool Shockwaves) =====
export interface KrakenSlamPlan {
  x: number;
  y: number;
  radius: number;
  delaySec: number;
  durationSec: number;
  damage: number;
  label: string;
}

export function planKrakenSlams(
  boss: Vec2,
  hero: Vec2,
  tier: WorldTier,
  seed?: number,
): KrakenSlamPlan[] {
  const count = tier === 'heroic' ? 5 : tier === 'adventurer' ? 4 : 3;
  const durationSec = tier === 'heroic' ? 1.15 : tier === 'adventurer' ? 1.35 : 1.6;
  const radius = tier === 'heroic' ? 92 : 84;
  const rng = createRng(seed ?? hashSeed(boss.x, boss.y, hero.x, hero.y));
  const baseAngle = Math.atan2(hero.y - boss.y, hero.x - boss.x);
  const heroDist = Math.max(130, Math.min(440, Math.hypot(hero.x - boss.x, hero.y - boss.y)));
  const slams: KrakenSlamPlan[] = [];

  for (let i = 0; i < count; i++) {
    const offsetAngle = i === 0 ? 0 : ((i % 2 === 0 ? 1 : -1) * Math.ceil(i / 2) * 0.42) + (rng() - 0.5) * 0.1;
    const dist = i === 0 ? heroDist : Math.max(150, heroDist + (rng() - 0.5) * 140);
    slams.push({
      x: Math.round(boss.x + Math.cos(baseAngle + offsetAngle) * dist),
      y: Math.round(boss.y + Math.sin(baseAngle + offsetAngle) * dist),
      radius,
      delaySec: Number((i * 0.22).toFixed(2)),
      durationSec,
      damage: ACT3_BOSS_DAMAGE.tideglass_kraken.special,
      label: 'Kraken Tentacle Slam',
    });
  }

  return slams;
}

const WHIRLPOOL_START_RADIUS = 92;
const WHIRLPOOL_DELAY_SEC = 0.75;

export function createWhirlpoolWaves(
  mobId: string,
  pos: Vec2,
  tier: WorldTier,
  damage: number,
): Shockwave[] {
  const rings = tier === 'heroic' ? 3 : tier === 'adventurer' ? 2 : 1;
  const speed = tier === 'heroic' ? 330 : tier === 'adventurer' ? 270 : 215;
  const gap = tier === 'heroic' ? 1.15 : 1.3;

  return Array.from({ length: rings }, (_, i) => ({
    mobId,
    x: pos.x,
    y: pos.y,
    delaySec: WHIRLPOOL_DELAY_SEC + i * gap,
    radius: WHIRLPOOL_START_RADIUS,
    speed,
    damage,
    label: 'Whirlpool Surge',
    spent: false,
  }));
}

// ===== 4. Old Barnacle King (Act 3 3-Phase Final Boss) =====
export const BARNACLE_KING_PHASE_FLOORS = [0.66, 0.33] as const;
export const BARNACLE_REEF_DR_MULT = 0.5;

/**
 * Anti-skipping damage resolver for Old Barnacle King:
 * Phase 2 locks at 66% HP, Phase 3 locks at 33% HP so burst hits never skip buoy/maelstrom phases.
 */
export function applyBarnacleKingHit(
  hp: number,
  maxHp: number,
  prevHp: number,
  damage: number,
): { hp: number; phase: 1 | 2 | 3; enteredPhase: 2 | 3 | null; clamped: boolean } {
  const safeDamage = Math.max(0, damage);
  const phase2Floor = Math.round(maxHp * BARNACLE_KING_PHASE_FLOORS[0]);
  const phase3Floor = Math.round(maxHp * BARNACLE_KING_PHASE_FLOORS[1]);

  if (prevHp > phase2Floor) {
    const rawNext = hp - safeDamage;
    if (rawNext <= phase2Floor) {
      return { hp: phase2Floor, phase: 2, enteredPhase: 2, clamped: rawNext < phase2Floor };
    }
    return { hp: rawNext, phase: 1, enteredPhase: null, clamped: false };
  }

  if (prevHp > phase3Floor) {
    const rawNext = hp - safeDamage;
    if (rawNext <= phase3Floor) {
      return { hp: phase3Floor, phase: 3, enteredPhase: 3, clamped: rawNext < phase3Floor };
    }
    return { hp: rawNext, phase: 2, enteredPhase: null, clamped: false };
  }

  return { hp: Math.max(0, hp - safeDamage), phase: 3, enteredPhase: null, clamped: false };
}

/**
 * Spawns 3 shatterable Harbor Buoys around Old Barnacle King.
 * While any buoy stands, Old Barnacle King gains 50% Reef Shield damage reduction (BARNACLE_REEF_DR_MULT).
 */
export function createHarborBuoys(bossPos: Vec2, level = 30, seq = 1): MobEntity[] {
  const offsets: readonly Vec2[] = [
    // Clear of the lens pillars, so nobody has to squeeze round one
    { x: -30, y: -185 },
    { x: -30, y: 185 },
    { x: 240, y: 0 },
  ];

  return offsets.map((off, idx) => {
    const x = Math.max(260, Math.min(1460, bossPos.x + off.x));
    const y = Math.max(220, Math.min(900, bossPos.y + off.y));
    return {
      id: `harbor-buoy-${idx + 1}-${seq}`,
      kind: 'harbor_buoy' as MobKind,
      isWave: true,
      tier: 'normal',
      name: `Harbor Shield Buoy ${idx + 1}`,
      affix: 'Reef Shield (-50% Boss Dmg)',
      level,
      nativeLevel: level,
      isElite: false,
      x,
      y,
      homeX: x,
      homeY: y,
      hp: 1800,
      maxHp: 1800,
      alive: true,
      respawnTimer: 0,
      hitFlash: 0,
      knockVx: 0,
      knockVy: 0,
      wanderPhase: idx * 2.1,
      scale: 0.56,
      attackCooldown: 99,
      specialCooldown: 99,
      aggroTimer: 0,
    };
  });
}

export interface MaelstromWedgePlan {
  center: Vec2;
  startAngle: number;
  endAngle: number;
  radius: number;
  windupSec: number;
  damage: number;
  label: string;
}

/**
 * Plans dodgeable pie-wedge maelstrom detonations around Old Barnacle King,
 * always leaving 2 opposite/spaced safe wedges so the player can cleanly step or hop to safety.
 */
export function planMaelstromWedges(
  boss: Vec2,
  hero: Vec2,
  tier: WorldTier,
  seed?: number,
): MaelstromWedgePlan[] {
  const totalSlices = tier === 'heroic' ? 8 : tier === 'adventurer' ? 6 : 4;
  const windupSec = tier === 'heroic' ? 1.3 : tier === 'adventurer' ? 1.55 : 1.8;
  const sliceSpan = (Math.PI * 2) / totalSlices;
  const rng = createRng(seed ?? hashSeed(boss.x, boss.y, hero.x, hero.y));
  const baseRotation = rng() * sliceSpan;

  // Keep one safe wedge adjacent to the hero's sector and its opposite partner safe
  const heroAngle = normalizeAngle(Math.atan2(hero.y - boss.y, hero.x - boss.x) - baseRotation);
  const heroSlice = Math.floor(heroAngle / sliceSpan) % totalSlices;
  const safe1 = (heroSlice + (rng() < 0.5 ? 1 : totalSlices - 1)) % totalSlices;
  const safe2 = (safe1 + Math.floor(totalSlices / 2)) % totalSlices;

  const wedges: MaelstromWedgePlan[] = [];
  for (let i = 0; i < totalSlices; i++) {
    if (i === safe1 || i === safe2) continue;
    wedges.push({
      center: { x: boss.x, y: boss.y },
      startAngle: normalizeAngle(baseRotation + i * sliceSpan),
      endAngle: normalizeAngle(baseRotation + (i + 1) * sliceSpan),
      radius: 560,
      windupSec,
      damage: ACT3_BOSS_DAMAGE.old_barnacle_king.wedge,
      label: 'Maelstrom Deluge',
    });
  }

  return wedges;
}

/** Pure point-in-wedge test handling wraparound across 0 / 2π. */
export function isPointInMaelstromWedge(pos: Vec2, wedge: MaelstromWedgePlan): boolean {
  const dx = pos.x - wedge.center.x;
  const dy = pos.y - wedge.center.y;
  const dist = Math.hypot(dx, dy);
  if (dist > wedge.radius || dist < 1e-3) return false;
  const angle = normalizeAngle(Math.atan2(dy, dx));
  const start = normalizeAngle(wedge.startAngle);
  const end = normalizeAngle(wedge.endAngle);
  if (start <= end) {
    return angle >= start && angle <= end;
  }
  return angle >= start || angle <= end;
}

const UNDERTOW_DELAY_SEC = 0.8;
const UNDERTOW_START_RADIUS = 104;

export function createUndertowWaves(
  mobId: string,
  pos: Vec2,
  tier: WorldTier,
  rings: number,
  damage: number,
): Shockwave[] {
  const count = Math.max(1, Math.floor(rings));
  const speed = tier === 'heroic' ? 335 : tier === 'adventurer' ? 275 : 220;
  const gap = tier === 'heroic' ? 1.15 : 1.3;

  return Array.from({ length: count }, (_, i) => ({
    mobId,
    x: pos.x,
    y: pos.y,
    delaySec: UNDERTOW_DELAY_SEC + i * gap,
    radius: UNDERTOW_START_RADIUS,
    speed,
    damage,
    label: 'Barnacle King Undertow',
    spent: false,
  }));
}

import {
  JOKE_BOSS_QUIPS,
  JOKE_FOE_TEMPLATES,
  JOKE_HEIGHT,
  JOKE_PORTAL_UNLOCK_DUST,
  JOKE_PORTAL_UNLOCK_LEVEL,
  JOKE_WIDTH,
  type JokeMobKind,
} from '../data/jokeLevel';
import { WORLD_TIERS, scaleMobForWorldTier } from './difficulty';
import type { InteriorAreaSpec } from './dungeons';
import { createRng } from './rng';
import type { ChestNode, FurnitureId, MobEntity, MobKind, Vec2, WorldTier } from './types';

export type { JokeMobKind };

export interface JokeLevelState {
  portalUnlocked: boolean;
  clears: number;
  bestClearSec: number | null;
}

export type JokeMedalId = 'bronze' | 'silver' | 'gold';

export interface JokeMedalInfo {
  id: JokeMedalId;
  icon: string;
  label: string;
}

/** Speed-clear Teacup Medals for The Steeped Pasture (Gold ≤ 45s, Silver ≤ 75s, Bronze any clear). */
export function getJokeLevelMedal(bestClearSec: number | null): JokeMedalInfo | null {
  if (bestClearSec === null || !Number.isFinite(bestClearSec) || bestClearSec <= 0) return null;
  if (bestClearSec <= 45) return { id: 'gold', icon: '🥇', label: 'Gold Teacup' };
  if (bestClearSec <= 75) return { id: 'silver', icon: '🥈', label: 'Silver Teacup' };
  return { id: 'bronze', icon: '🥉', label: 'Bronze Teacup' };
}

export type SteepedPastureSpec = Omit<InteriorAreaSpec, 'id'> & { id: 'steeped_pasture' };

export const STEEPED_PASTURE_SPEC: SteepedPastureSpec = {
  id: 'steeped_pasture',
  name: 'The Steeped Pasture',
  subtitle: 'A Very Serious Tea Party · Secret Level',
  width: JOKE_WIDTH,
  height: JOKE_HEIGHT,
  floorColor: 0x324d2f,
  wallColor: 0x1d2e1b,
  accentColor: 0xf7d16b,
  spawnPos: { x: 230, y: 490 },
  portals: [],
  obstacles: [
    // 4 giant porcelain teacup pillars offering playful sightlines & cover
    { x: 520, y: 290, radius: 52 },
    { x: 520, y: 690, radius: 52 },
    { x: 980, y: 290, radius: 52 },
    { x: 980, y: 690, radius: 52 },
  ],
  sporeTraps: [],
  createMobs: () => [],
  createHerbs: () => [],
  createChests: () => [],
};

export function createDefaultJokeLevelState(): JokeLevelState {
  return {
    portalUnlocked: false,
    clears: 0,
    bestClearSec: null,
  };
}

export function sanitizeJokeLevelState(raw: unknown): JokeLevelState {
  if (!raw || typeof raw !== 'object') return createDefaultJokeLevelState();
  const rec = raw as Record<string, unknown>;
  const clears =
    typeof rec.clears === 'number' && Number.isFinite(rec.clears) && rec.clears > 0
      ? Math.floor(rec.clears)
      : 0;
  const bestClearSec =
    typeof rec.bestClearSec === 'number' && Number.isFinite(rec.bestClearSec) && rec.bestClearSec > 0
      ? rec.bestClearSec
      : null;
  const portalUnlocked = Boolean(rec.portalUnlocked) || clears > 0;
  return { portalUnlocked, clears, bestClearSec };
}

const FREE_UNLOCK_TROPHIES: ReadonlySet<FurnitureId> = new Set(['tea_kettle_set', 'cheese_table']);

export function canUnlockStrangePortal(
  progress: { act1Completed: boolean; level: number; ownedFurniture?: readonly FurnitureId[] },
  hearthDust: number,
  state: JokeLevelState,
): { ok: boolean; dustCost: number; reason?: string } {
  if (state.portalUnlocked) {
    return { ok: false, dustCost: 0, reason: 'The Strange Portal is already awakened.' };
  }

  const meetsProgress = progress.act1Completed || progress.level >= JOKE_PORTAL_UNLOCK_LEVEL;
  if (!meetsProgress) {
    return {
      ok: false,
      dustCost: JOKE_PORTAL_UNLOCK_DUST,
      reason: `Clear Act 1 or reach Level ${JOKE_PORTAL_UNLOCK_LEVEL} to awaken the Suspicious Kettle Stone.`,
    };
  }

  const hasFreeTrophy =
    progress.act1Completed &&
    Boolean(progress.ownedFurniture?.some((id) => FREE_UNLOCK_TROPHIES.has(id)));
  const dustCost = hasFreeTrophy ? 0 : JOKE_PORTAL_UNLOCK_DUST;

  if (!Number.isFinite(hearthDust) || hearthDust < dustCost) {
    return {
      ok: false,
      dustCost,
      reason: `Need ${dustCost} Hearth Dust to steep the Suspicious Kettle Stone.`,
    };
  }

  return { ok: true, dustCost };
}

export function unlockStrangePortal(state: JokeLevelState): JokeLevelState {
  return { ...state, portalUnlocked: true };
}

export function recordJokeLevelClear(
  state: JokeLevelState,
  elapsedSec: number,
): { state: JokeLevelState; isFirstClear: boolean; isNewBest: boolean } {
  const cleanElapsed = Number.isFinite(elapsedSec) && elapsedSec > 0 ? elapsedSec : 0.1;
  const isFirstClear = state.clears === 0;
  const isNewBest = state.bestClearSec === null || cleanElapsed < state.bestClearSec;
  return {
    state: {
      portalUnlocked: true,
      clears: state.clears + 1,
      bestClearSec: isNewBest ? cleanElapsed : state.bestClearSec,
    },
    isFirstClear,
    isNewBest,
  };
}

export interface JokeLevelEncounter {
  mobs: MobEntity[];
  boss: MobEntity;
  chests: ChestNode[];
}

const REGULAR_SPAWN_LAYOUT: ReadonlyArray<{ kind: Exclude<JokeMobKind, 'sovereign_kettle'>; pos: Vec2 }> = [
  // Western lawn — Marching Teapot trio
  { kind: 'marching_teapot', pos: { x: 560, y: 465 } },
  { kind: 'marching_teapot', pos: { x: 620, y: 545 } },
  { kind: 'marching_teapot', pos: { x: 660, y: 430 } },
  // Mid pasture — Sir Turnip-at-Arms honor guard
  { kind: 'turnip_knight', pos: { x: 790, y: 360 } },
  { kind: 'turnip_knight', pos: { x: 830, y: 500 } },
  { kind: 'turnip_knight', pos: { x: 790, y: 640 } },
  // Eastern pavilion approach — Bouncing Wheels of Cheddar
  { kind: 'bouncing_cheese', pos: { x: 1060, y: 445 } },
  { kind: 'bouncing_cheese', pos: { x: 1110, y: 550 } },
  { kind: 'bouncing_cheese', pos: { x: 1045, y: 585 } },
];

const BOSS_SPAWN_POS: Vec2 = { x: 1280, y: 490 };

/** Builds a fresh, deterministically scaled Steeped Pasture encounter: 9 comedic mobs + Sovereign + 2 chests. */
export function buildJokeLevelEncounter(params: {
  heroLevel: number;
  worldTier: WorldTier;
  seed: number;
}): JokeLevelEncounter {
  const { heroLevel, worldTier, seed } = params;
  const rng = createRng((seed ^ 0x7ea9a57e) >>> 0);
  const mobs: MobEntity[] = [];

  REGULAR_SPAWN_LAYOUT.forEach((slot, idx) => {
    const tmpl = JOKE_FOE_TEMPLATES[slot.kind];
    const jitterX = Math.round((rng() - 0.5) * 28);
    const jitterY = Math.round((rng() - 0.5) * 28);
    const x = slot.pos.x + jitterX;
    const y = slot.pos.y + jitterY;
    const rawMob: MobEntity = {
      id: `joke-${slot.kind}-${idx + 1}`,
      kind: slot.kind as unknown as MobKind,
      tier: 'normal',
      name: tmpl.name,
      affix: tmpl.affix,
      level: tmpl.nativeLevel,
      nativeLevel: tmpl.nativeLevel,
      isElite: false,
      x,
      y,
      homeX: x,
      homeY: y,
      hp: tmpl.baseHp,
      maxHp: tmpl.baseHp,
      alive: true,
      respawnTimer: 0,
      hitFlash: 0,
      knockVx: 0,
      knockVy: 0,
      wanderPhase: idx * 0.9,
      scale: tmpl.scale,
      attackCooldown: tmpl.attackCooldown,
      specialCooldown: tmpl.specialCooldown,
      aggroTimer: 0,
    };
    mobs.push(scaleMobForWorldTier(rawMob, heroLevel, worldTier, rng));
  });

  const bossTmpl = JOKE_FOE_TEMPLATES.sovereign_kettle;
  const rawBoss: MobEntity = {
    id: 'joke-sovereign-kettle',
    kind: 'sovereign_kettle' as unknown as MobKind,
    tier: 'miniboss',
    name: bossTmpl.name,
    affix: bossTmpl.affix,
    level: bossTmpl.nativeLevel,
    nativeLevel: bossTmpl.nativeLevel,
    isElite: true,
    x: BOSS_SPAWN_POS.x,
    y: BOSS_SPAWN_POS.y,
    homeX: BOSS_SPAWN_POS.x,
    homeY: BOSS_SPAWN_POS.y,
    hp: bossTmpl.baseHp,
    maxHp: bossTmpl.baseHp,
    alive: true,
    respawnTimer: 0,
    hitFlash: 0,
    knockVx: 0,
    knockVy: 0,
    wanderPhase: 0,
    scale: bossTmpl.scale,
    attackCooldown: bossTmpl.attackCooldown,
    specialCooldown: bossTmpl.specialCooldown,
    aggroTimer: 0,
  };
  const boss = scaleMobForWorldTier(rawBoss, heroLevel, worldTier, rng);
  mobs.push(boss);

  const chests: ChestNode[] = [
    {
      id: 'joke-chest-picnic',
      x: 750,
      y: 165,
      opened: false,
      respawnTimer: 0,
      kind: 'wooden',
    },
    {
      id: 'joke-chest-royal-tea',
      x: 1415,
      y: 490,
      opened: false,
      respawnTimer: 0,
      kind: 'treasure',
    },
  ];

  return { mobs, boss, chests };
}

export type JokeBossMoveKind = 'tea_ring' | 'biscuit_rain' | 'steep_slam';

export interface BiscuitSpot {
  x: number;
  y: number;
  radius: number;
  appearsAtSec: number;
  landsAtSec: number;
}

export type JokeBossMovePlan =
  | {
      kind: 'tea_ring';
      label: string;
      quip: string;
      center: Vec2;
      windupSec: number;
      startRadius: number;
      maxRadius: number;
      expandSpeed: number;
      ringThickness: number;
      damage: number;
      hoppable: true;
    }
  | {
      kind: 'biscuit_rain';
      label: string;
      quip: string;
      spots: readonly BiscuitSpot[];
      windupSec: number;
      damage: number;
    }
  | {
      kind: 'steep_slam';
      label: string;
      quip: string;
      center: Vec2;
      radius: number;
      windupSec: number;
      damage: number;
    };

const MOVE_CYCLE: readonly JokeBossMoveKind[] = ['tea_ring', 'biscuit_rain', 'steep_slam'];

const TEA_RING_TUNING: Record<WorldTier, { windupSec: number; expandSpeed: number; maxRadius: number }> = {
  cozy: { windupSec: 1.05, expandSpeed: 210, maxRadius: 420 },
  adventurer: { windupSec: 0.9, expandSpeed: 245, maxRadius: 450 },
  heroic: { windupSec: 0.8, expandSpeed: 280, maxRadius: 480 },
};

const BISCUIT_TUNING: Record<WorldTier, { windupSec: number; stepSec: number; radius: number }> = {
  cozy: { windupSec: 1.25, stepSec: 0.22, radius: 68 },
  adventurer: { windupSec: 1.05, stepSec: 0.18, radius: 74 },
  heroic: { windupSec: 0.88, stepSec: 0.15, radius: 80 },
};

const STEEP_SLAM_TUNING: Record<WorldTier, { windupSec: number; radius: number }> = {
  cozy: { windupSec: 1.5, radius: 185 },
  adventurer: { windupSec: 1.28, radius: 210 },
  heroic: { windupSec: 1.08, radius: 235 },
};

function clampArena(pos: Vec2): Vec2 {
  const pad = 110;
  return {
    x: Math.max(pad, Math.min(JOKE_WIDTH - pad, pos.x)),
    y: Math.max(pad, Math.min(JOKE_HEIGHT - pad, pos.y)),
  };
}

/**
 * Pure comedic telegraph planner for The Sovereign of Steeped Tea.
 * Cycles cleanly through 3 dodgeable moves across all 3 World Tiers:
 * 1) `tea_ring` — hoppable expanding ring of scalding Darjeeling
 * 2) `biscuit_rain` — 3 staggered shortbread circles around the hero with open escape lanes
 * 3) `steep_slam` — grand warned tea-pot belly slam with generous windup
 */
export function planJokeBossMove(
  boss: { x: number; y: number; hp: number; maxHp: number },
  hero: Vec2,
  moveIndex: number,
  tier: WorldTier,
): JokeBossMovePlan {
  const normalizedIdx = ((Math.floor(moveIndex) % MOVE_CYCLE.length) + MOVE_CYCLE.length) % MOVE_CYCLE.length;
  const kind = MOVE_CYCLE[normalizedIdx];
  const cfg = WORLD_TIERS[tier];
  const baseDmg = JOKE_FOE_TEMPLATES.sovereign_kettle.telegraphDamage;
  const enraged = boss.maxHp > 0 && boss.hp / boss.maxHp <= 0.5;
  const quipIdx = (normalizedIdx + (enraged ? 3 : 0)) % JOKE_BOSS_QUIPS.length;
  const quip = JOKE_BOSS_QUIPS[quipIdx];

  if (kind === 'tea_ring') {
    const t = TEA_RING_TUNING[tier];
    return {
      kind: 'tea_ring',
      label: 'Rolling Boil Ring',
      quip,
      center: { x: boss.x, y: boss.y },
      windupSec: t.windupSec,
      startRadius: 56,
      maxRadius: t.maxRadius,
      expandSpeed: t.expandSpeed,
      ringThickness: 34,
      damage: Math.round(baseDmg * 0.85 * cfg.dmgMult),
      hoppable: true,
    };
  }

  if (kind === 'biscuit_rain') {
    const t = BISCUIT_TUNING[tier];
    const aim = Math.atan2(hero.y - boss.y, hero.x - boss.x);
    const spreadDist = t.radius * 1.95;
    const rawCenters: readonly Vec2[] = [
      hero,
      { x: hero.x + Math.cos(aim + 1.15) * spreadDist, y: hero.y + Math.sin(aim + 1.15) * spreadDist },
      { x: hero.x + Math.cos(aim - 1.15) * spreadDist, y: hero.y + Math.sin(aim - 1.15) * spreadDist },
    ];
    const spots: BiscuitSpot[] = rawCenters.map((pt, i) => {
      const clamped = clampArena(pt);
      return {
        x: Math.round(clamped.x),
        y: Math.round(clamped.y),
        radius: t.radius,
        appearsAtSec: i * 0.08,
        landsAtSec: Number((t.windupSec + i * t.stepSec).toFixed(2)),
      };
    });
    return {
      kind: 'biscuit_rain',
      label: 'Shortbread Squall',
      quip,
      spots,
      windupSec: t.windupSec,
      damage: Math.round(baseDmg * 0.78 * cfg.dmgMult),
    };
  }

  const t = STEEP_SLAM_TUNING[tier];
  return {
    kind: 'steep_slam',
    label: 'Royal Steep Slam',
    quip,
    center: { x: boss.x, y: boss.y },
    radius: t.radius,
    windupSec: t.windupSec,
    damage: Math.round(baseDmg * 1.2 * cfg.dmgMult),
  };
}

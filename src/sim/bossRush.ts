import { scaleMobForWorldTier } from './difficulty';
import type { InteriorAreaSpec } from './dungeons';
import type { Rng } from './rng';
import type { ActId, ClassId, MobEntity, MobKind, MobTier, Vec2, WorldTier } from './types';

export type BossRushMode = 'act1' | 'grand' | 'coast';

export interface BossRushStage {
  id: string;
  act: ActId;
  kind: MobKind;
  tier: MobTier;
  name: string;
  affix: string;
  nativeLevel: number;
  baseHp: number;
  scale: number;
  extras?: Partial<MobEntity>;
}

export const BOSS_RUSH_START_FLASK_CHARGES = 1;
export const BOSS_RUSH_FLASK_REFILL_EVERY = 3;
export const BOSS_RUSH_BOSS_POS: Vec2 = { x: 1060, y: 490 };

const ACT1_BOSS_STAGES: readonly BossRushStage[] = [
  {
    id: 'grumblepaw',
    act: 1,
    kind: 'grumble_bear',
    tier: 'miniboss',
    name: 'Old Grumblepaw',
    affix: 'Cranky · Bait him into a pillar!',
    nativeLevel: 5,
    baseHp: 2000,
    scale: 0.62,
    extras: { specialCooldown: 1.8, rushNext: true },
  },
  {
    id: 'elder_bramble_slime',
    act: 1,
    kind: 'elder_bramble_slime',
    tier: 'miniboss',
    name: 'Elder Bramble Slime',
    affix: 'Splits Apart · Gauntlet Stage 2',
    nativeLevel: 5,
    baseHp: 1800,
    scale: 0.58,
  },
  {
    id: 'thornback_matriarch',
    act: 1,
    kind: 'thornback_matriarch',
    tier: 'miniboss',
    name: 'Thornback Matriarch',
    affix: 'Thorn-Charger · Gauntlet Stage 3',
    nativeLevel: 6,
    baseHp: 2700,
    scale: 0.56,
  },
  {
    id: 'baron_von_crumb',
    act: 1,
    kind: 'mouse_baron',
    tier: 'miniboss',
    name: 'Baron von Crumb',
    affix: 'Mouse King · Rolls Cheese, Calls Guards',
    nativeLevel: 6,
    baseHp: 2300,
    scale: 0.56,
    extras: { specialCooldown: 2.0 },
  },
  {
    id: 'marcus_de_rattlesnake',
    act: 1,
    kind: 'marcus_rattlesnake',
    tier: 'actboss',
    name: 'Marcus De Rattlesnake',
    affix: 'Venomous · Enraged Rattle · Three Phases',
    nativeLevel: 7,
    baseHp: 5600,
    scale: 0.72,
    extras: { rattlingTimer: 0, bossPhase: 1 },
  },
];

const ACT2_BOSS_STAGES: readonly BossRushStage[] = [
  {
    id: 'clockwork_mosskeeper',
    act: 2,
    kind: 'clockwork_mosskeeper',
    tier: 'miniboss',
    name: 'Clockwork Mosskeeper',
    affix: 'Cogwheel Burst · Steam Surge',
    nativeLevel: 14,
    baseHp: 7000,
    scale: 0.68,
    extras: { plated: false },
  },
  {
    id: 'mire_lantern_frog',
    act: 2,
    kind: 'mire_lantern_frog',
    tier: 'miniboss',
    name: 'Mire-Lantern Frog',
    affix: 'Tongue Yank · Croak Shockwave · Belly Flop',
    nativeLevel: 16,
    baseHp: 11000,
    scale: 0.72,
  },
  {
    id: 'archivist_veyra',
    act: 2,
    kind: 'archivist_veyra',
    tier: 'miniboss',
    name: 'Archivist Veyra',
    affix: 'Mirror Illusions · Spilled Ink',
    nativeLevel: 18,
    baseHp: 11500,
    scale: 0.68,
    extras: { veyraSplits: 0 },
  },
  {
    id: 'dredge_king_crab',
    act: 2,
    kind: 'gilded_dredge_crab',
    tier: 'miniboss',
    name: 'Dredge-King Crab',
    affix: 'Jeweled Shell · Tidal Scuttle (Bait a Pillar!)',
    nativeLevel: 19,
    baseHp: 10500,
    scale: 0.72,
  },
  {
    id: 'bellkeeper_sentinel',
    act: 2,
    kind: 'bellkeeper_sentinel',
    tier: 'actboss',
    name: 'Bellkeeper Sentinel',
    affix: '3-Phase · Toll Shockwaves · Chime Pylons',
    nativeLevel: 20,
    baseHp: 12000,
    scale: 0.78,
    extras: { bossPhase: 1, bellPeals: 0 },
  },
];

const ACT3_BOSS_STAGES: readonly BossRushStage[] = [
  { id: 'captain_clackclaw', act: 3, kind: 'captain_clackclaw', tier: 'miniboss', name: 'Captain Clackclaw', affix: 'Anchor Drag (Bait a Pillar!) · Sea-Glass Shell', nativeLevel: 24, baseHp: 15500, scale: 0.72 },
  { id: 'lighthouse_wisp', act: 3, kind: 'lighthouse_wisp', tier: 'miniboss', name: 'The Lighthouse Wisp', affix: 'Searchlight · Blinding Flash (Hide!)', nativeLevel: 26, baseHp: 17500, scale: 0.68 },
  { id: 'tideglass_kraken', act: 3, kind: 'tideglass_kraken', tier: 'miniboss', name: 'Tide-Glass Kraken', affix: 'Whirlpool · Comes Up From Below', nativeLevel: 28, baseHp: 20000, scale: 0.76 },
  { id: 'old_barnacle_king', act: 3, kind: 'old_barnacle_king', tier: 'actboss', name: 'Old Barnacle King', affix: '3-Phase · Storms · Buoys · The Great Lamp', nativeLevel: 30, baseHp: 30000, scale: 0.84, extras: { bossPhase: 1 } },
];

export const BOSS_RUSH_ROSTER: Record<BossRushMode, readonly BossRushStage[]> = {
  act1: ACT1_BOSS_STAGES,
  grand: [...ACT1_BOSS_STAGES, ...ACT2_BOSS_STAGES],
  // A gauntlet of its own, so nobody's Grand record is measured against four more bosses
  coast: ACT3_BOSS_STAGES,
};

/** What beating the last boss of a gauntlet pays. */
export const BOSS_RUSH_PRIZE: Record<BossRushMode, { name: string; dust: number; brass: number; itemLevel: number; act: 1 | 2 | 3 }> = {
  act1: { name: 'Act 1', dust: 45, brass: 8, itemLevel: 9, act: 1 },
  grand: { name: 'Grand', dust: 95, brass: 20, itemLevel: 18, act: 2 },
  coast: { name: 'Tidecoast', dust: 90, brass: 18, itemLevel: 28, act: 3 },
};

export const BOSS_RUSH_SPEC: InteriorAreaSpec = {
  id: 'boss_rush' as InteriorAreaSpec['id'],
  name: 'The Hearthbound Gauntlet',
  subtitle: 'Boss Rush Arena · Back-to-Back Boss Showdown',
  width: 1480,
  height: 980,
  floorColor: 0x221c19,
  wallColor: 0x130f0d,
  accentColor: 0xffc857,
  spawnPos: { x: 220, y: 490 },
  portals: [],
  obstacles: [
    { x: 520, y: 290, radius: 48 },
    { x: 520, y: 690, radius: 48 },
    { x: 920, y: 290, radius: 48 },
    { x: 920, y: 690, radius: 48 },
  ],
  sporeTraps: [],
  createMobs: () => [],
  createHerbs: () => [],
  createChests: () => [],
};

/** Spawns and scales a Boss Rush stage boss at east-center of the gauntlet arena. */
export function buildBossRushMob(
  stage: BossRushStage,
  heroLevel: number,
  worldTier: WorldTier,
  rng: Rng,
): MobEntity {
  const baseMob: MobEntity = {
    id: `boss-rush-${stage.id}`,
    kind: stage.kind,
    tier: stage.tier,
    name: stage.name,
    affix: stage.affix,
    level: stage.nativeLevel,
    nativeLevel: stage.nativeLevel,
    isElite: true,
    x: BOSS_RUSH_BOSS_POS.x,
    y: BOSS_RUSH_BOSS_POS.y,
    homeX: BOSS_RUSH_BOSS_POS.x,
    homeY: BOSS_RUSH_BOSS_POS.y,
    hp: stage.baseHp,
    maxHp: stage.baseHp,
    alive: true,
    respawnTimer: 0,
    hitFlash: 0,
    knockVx: 0,
    knockVy: 0,
    wanderPhase: 0,
    scale: stage.scale,
    attackCooldown: 1.7,
    specialCooldown: stage.tier === 'actboss' ? 4.2 : 3.4,
    aggroTimer: 12,
    ...stage.extras,
  };
  return scaleMobForWorldTier(baseMob, heroLevel, worldTier, rng);
}

/** Gauntlet starts with 1 Flask charge and refills +1 charge every 3 bosses defeated. */
export function shouldRefillRushFlask(bossesDefeated: number): boolean {
  if (!Number.isFinite(bossesDefeated) || bossesDefeated <= 0) return false;
  if (!Number.isInteger(bossesDefeated)) return false;
  return bossesDefeated % BOSS_RUSH_FLASK_REFILL_EVERY === 0;
}

export type BossRushBestKey = `${BossRushMode}:${ClassId}:${WorldTier}`;
export type BossRushBests = Partial<Record<BossRushBestKey, number>>;

const VALID_MODES = new Set<string>(['act1', 'grand', 'coast']);
const VALID_CLASSES = new Set<string>(['hearth_warden', 'ember_pyromancer', 'ironbark_knight']);
const VALID_TIERS = new Set<string>(['cozy', 'adventurer', 'heroic']);
const MAX_RECORD_SEC = 86_400;

export function getBossRushBestKey(mode: BossRushMode, classId: ClassId, tier: WorldTier): BossRushBestKey {
  return `${mode}:${classId}:${tier}`;
}

export function getBossRushBest(
  bests: BossRushBests | undefined,
  mode: BossRushMode,
  classId: ClassId,
  tier: WorldTier,
): number | null {
  const val = bests?.[getBossRushBestKey(mode, classId, tier)];
  return typeof val === 'number' && Number.isFinite(val) && val > 0 ? val : null;
}

/** Pure immutable personal-best recorder keyed by (mode, classId, tier). */
export function recordBossRushTime(
  bests: BossRushBests | undefined,
  mode: BossRushMode,
  classId: ClassId,
  tier: WorldTier,
  elapsedSec: number,
): { next: BossRushBests; isNewRecord: boolean } {
  const copy: BossRushBests = { ...(bests ?? {}) };
  if (!Number.isFinite(elapsedSec) || elapsedSec <= 0 || elapsedSec > MAX_RECORD_SEC) {
    return { next: copy, isNewRecord: false };
  }

  const cleanSec = Math.max(0.01, Number(elapsedSec.toFixed(2)));
  const key = getBossRushBestKey(mode, classId, tier);
  const existing = copy[key];

  if (existing === undefined || !Number.isFinite(existing) || existing <= 0 || cleanSec < existing) {
    copy[key] = cleanSec;
    return { next: copy, isNewRecord: true };
  }

  return { next: copy, isNewRecord: false };
}

/** Strips corrupt keys, non-positive values, NaN, and oversized values from persisted Boss Rush records. */
export function sanitizeBossRushBests(raw: unknown): BossRushBests {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: BossRushBests = {};

  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const parts = key.split(':');
    if (parts.length !== 3) continue;
    const [mode, classId, tier] = parts;
    if (!VALID_MODES.has(mode) || !VALID_CLASSES.has(classId) || !VALID_TIERS.has(tier)) continue;
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || value > MAX_RECORD_SEC) continue;
    out[key as BossRushBestKey] = Math.max(0.01, Number(value.toFixed(2)));
  }

  return out;
}

/** Formats elapsed seconds as M:SS.d (e.g. 65.4 -> "1:05.4", 59.96 -> "1:00.0"). */
export function formatRushTime(sec: number): string {
  const safe = Number.isFinite(sec) && sec > 0 ? sec : 0;
  const totalTenths = Math.round(safe * 10);
  const mins = Math.floor(totalTenths / 600);
  const remTenths = totalTenths % 600;
  const secs = Math.floor(remTenths / 10);
  const tenths = remTenths % 10;
  return `${mins}:${String(secs).padStart(2, '0')}.${tenths}`;
}

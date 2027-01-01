import { scaleMobForWorldTier } from './difficulty';
import type { InteriorAreaSpec } from './dungeons';
import { createRng } from './rng';
import type { ActId, ChestNode, MobEntity, MobKind, Vec2, WorldTier } from './types';
import { CAMPFIRE_POS } from './world';
import { DRY_PIER_POS } from './act2World';

export const KETTLE_HATCH_ACT1_POS: Vec2 = { x: CAMPFIRE_POS.x - 170, y: CAMPFIRE_POS.y + 205 };
export const KETTLE_HATCH_ACT2_POS: Vec2 = { x: DRY_PIER_POS.x - 195, y: DRY_PIER_POS.y + 215 };
export const KETTLE_EXIT_POS: Vec2 = { x: 140, y: 490 };
export const KETTLE_DESCEND_POS: Vec2 = { x: 1335, y: 490 };

export type KettleMutatorId = 'boiling_steam' | 'gilded_spoils' | 'ember_surge' | 'tideglass_calm' | 'ironbound';

export interface KettleMutator {
  id: KettleMutatorId;
  icon: string;
  name: string;
  text: string;
  hpMult: number;
  bonusDust: number;
  bonusBrass: number;
  bonusHaste: number;
}

export const KETTLE_MUTATORS: readonly KettleMutator[] = [
  {
    id: 'boiling_steam',
    icon: '♨️',
    name: 'Boiling Steam',
    text: 'Warm updrafts grant +12% Haste while fighting inside the Kettle.',
    hpMult: 1.0,
    bonusDust: 4,
    bonusBrass: 1,
    bonusHaste: 0.12,
  },
  {
    id: 'gilded_spoils',
    icon: '🪙',
    name: 'Gilded Spoils',
    text: 'Richer pockets: +10 bonus Hearth Dust and +2 Sunken Brass on clear.',
    hpMult: 1.05,
    bonusDust: 10,
    bonusBrass: 2,
    bonusHaste: 0,
  },
  {
    id: 'ember_surge',
    icon: '🔥',
    name: 'Ember Surge',
    text: 'Foes crackle with ember heat (+10% HP) for hotter loot & +6 Dust.',
    hpMult: 1.1,
    bonusDust: 6,
    bonusBrass: 1,
    bonusHaste: 0.05,
  },
  {
    id: 'tideglass_calm',
    icon: '🌊',
    name: 'Tideglass Calm',
    text: 'Cool cellar waters steady your focus: +10% Haste & +1 Sunken Brass.',
    hpMult: 0.96,
    bonusDust: 5,
    bonusBrass: 1,
    bonusHaste: 0.1,
  },
  {
    id: 'ironbound',
    icon: '🛡️',
    name: 'Ironbound Vault',
    text: 'Sturdier foes (+18% HP), guarded by an extra Kettle Treasure Chest.',
    hpMult: 1.18,
    bonusDust: 8,
    bonusBrass: 2,
    bonusHaste: 0,
  },
];

export const DEEP_KETTLE_SPEC: InteriorAreaSpec = {
  id: 'deep_kettle',
  name: 'The Deep Kettle',
  subtitle: 'Endless Subterranean Delve · Beneath the Camp',
  width: 1480,
  height: 980,
  floorColor: 0x1e1a18,
  wallColor: 0x120f0d,
  accentColor: 0xffb648,
  spawnPos: { x: 230, y: 490 },
  portals: [],
  obstacles: [
    { x: 540, y: 310, radius: 52 },
    { x: 540, y: 670, radius: 52 },
    { x: 960, y: 310, radius: 52 },
    { x: 960, y: 670, radius: 52 },
  ],
  sporeTraps: [],
  createMobs: () => [],
  createHerbs: () => [
    { id: 'kettle-herb-1', x: 350, y: 210, available: true, respawnTimer: 0 },
    { id: 'kettle-herb-2', x: 350, y: 770, available: true, respawnTimer: 0 },
  ],
  createChests: () => [],
};

export function isKettleBossFloor(floor: number): boolean {
  return floor >= 5 && floor % 5 === 0;
}

export function getKettleMutator(floor: number, seed: number): KettleMutator {
  const rng = createRng((seed ^ (floor * 2654435761)) >>> 0);
  return KETTLE_MUTATORS[Math.floor(rng() * KETTLE_MUTATORS.length) % KETTLE_MUTATORS.length];
}

export function getKettleFloorScaling(floor: number): {
  hpMult: number;
  dmgMult: number;
  magicFindBonus: number;
  dustReward: number;
  brassReward: number;
  grantsKeepsake: boolean;
} {
  const f = Math.max(1, Math.floor(floor));
  const boss = isKettleBossFloor(f);
  return {
    hpMult: Number((1 + (f - 1) * 0.14).toFixed(2)),
    dmgMult: Number((1 + (f - 1) * 0.08).toFixed(2)),
    magicFindBonus: Math.min(0.8, f * 0.04),
    dustReward: (boss ? 28 : 10) + f * 3,
    brassReward: (boss ? 5 : 1) + Math.floor(f / 3),
    grantsKeepsake: boss,
  };
}

interface KettleBossTemplate {
  kind: MobKind;
  name: string;
  baseHp: number;
  scale: number;
}

const KETTLE_BOSS_ROTATION: readonly KettleBossTemplate[] = [
  { kind: 'elder_bramble_slime', name: 'Kettle-Born Elder Slime', baseHp: 1750, scale: 0.68 },
  { kind: 'thornback_matriarch', name: 'Cinder-Tusk Matriarch', baseHp: 2250, scale: 0.7 },
  { kind: 'clockwork_mosskeeper', name: 'Boiler-Core Mosskeeper', baseHp: 3100, scale: 0.72 },
  { kind: 'mire_lantern_frog', name: 'Deep-Well Lantern Frog', baseHp: 3200, scale: 0.7 },
  { kind: 'archivist_veyra', name: 'Kettle-Archivist Veyra', baseHp: 3150, scale: 0.68 },
  { kind: 'gilded_dredge_crab', name: 'Sunken-Vault Dredge-Crab', baseHp: 3450, scale: 0.7 },
];

const KETTLE_PACK_POOL: ReadonlyArray<{ kind: MobKind; name: string; baseHp: number; scale: number }> = [
  { kind: 'moss_slime', name: 'Kettle Slime', baseHp: 145, scale: 0.44 },
  { kind: 'bramble_boar', name: 'Cinder Boar', baseHp: 175, scale: 0.46 },
  { kind: 'lantern_wisp', name: 'Furnace Wisp', baseHp: 135, scale: 0.42 },
  { kind: 'moss_golem', name: 'Basalt Golem', baseHp: 310, scale: 0.5 },
  { kind: 'ruin_sprite', name: 'Soot Sprite', baseHp: 255, scale: 0.44 },
  { kind: 'amber_bog_toad', name: 'Steam Toad', baseHp: 340, scale: 0.48 },
  { kind: 'lantern_leech', name: 'Ash Leech', baseHp: 220, scale: 0.42 },
  { kind: 'tide_clock_automaton', name: 'Kettle Automaton', baseHp: 360, scale: 0.48 },
];

const EXTRA_BOSS_TRAITS: ReadonlyArray<{ id: 'swift' | 'venomous' | 'ember_ringed'; label: string }> = [
  { id: 'swift', label: 'Swift' },
  { id: 'venomous', label: 'Venomous' },
  { id: 'ember_ringed', label: 'Ember-Ringed' },
];

export interface KettleFloorEncounter {
  floor: number;
  isBossFloor: boolean;
  mutator: KettleMutator;
  mobs: MobEntity[];
  chests: ChestNode[];
}

export function buildKettleFloorEncounter(params: {
  floor: number;
  heroLevel: number;
  worldTier: WorldTier;
  seed: number;
  actNumber: ActId;
}): KettleFloorEncounter {
  const { floor, heroLevel, worldTier, seed } = params;
  const rng = createRng((seed ^ (floor * 0x9e3779b1)) >>> 0);
  const mutator = getKettleMutator(floor, seed);
  const scaling = getKettleFloorScaling(floor);
  const bossFloor = isKettleBossFloor(floor);
  const targetLevel = Math.max(4, heroLevel + Math.floor((floor - 1) / 2));

  const mobs: MobEntity[] = [];
  if (bossFloor) {
    const bossIdx = (Math.floor(floor / 5) - 1 + Math.abs(seed)) % KETTLE_BOSS_ROTATION.length;
    const tmpl = KETTLE_BOSS_ROTATION[bossIdx];
    const trait = EXTRA_BOSS_TRAITS[Math.floor(rng() * EXTRA_BOSS_TRAITS.length) % EXTRA_BOSS_TRAITS.length];
    const rawHp = Math.round(tmpl.baseHp * scaling.hpMult * mutator.hpMult);
    const boss: MobEntity = {
      id: `kettle-f${floor}-boss`,
      kind: tmpl.kind,
      tier: 'miniboss',
      name: `${tmpl.name} (F${floor})`,
      affix: `Deep Kettle Boss · ${trait.label}`,
      heroicAffix: trait.id,
      level: targetLevel + 1,
      nativeLevel: targetLevel + 1,
      isElite: true,
      x: 1050,
      y: 490,
      homeX: 1050,
      homeY: 490,
      hp: rawHp,
      maxHp: rawHp,
      alive: true,
      respawnTimer: 0,
      hitFlash: 0,
      knockVx: 0,
      knockVy: 0,
      wanderPhase: 0,
      scale: tmpl.scale,
      attackCooldown: 1.8,
      specialCooldown: 3.4,
      aggroTimer: 0,
      plated: tmpl.kind === 'clockwork_mosskeeper' ? false : undefined,
    };
    mobs.push(scaleMobForWorldTier(boss, heroLevel, worldTier, rng));
  } else {
    const count = Math.min(9, 5 + Math.floor(floor / 3));
    const spots: Vec2[] = [
      { x: 640, y: 390 },
      { x: 680, y: 590 },
      { x: 800, y: 490 },
      { x: 910, y: 390 },
      { x: 920, y: 600 },
      { x: 1080, y: 340 },
      { x: 1080, y: 640 },
      { x: 1140, y: 490 },
      { x: 760, y: 270 },
    ];
    for (let i = 0; i < count; i++) {
      const tmpl = KETTLE_PACK_POOL[Math.floor(rng() * KETTLE_PACK_POOL.length) % KETTLE_PACK_POOL.length];
      const sp = spots[i % spots.length];
      const hp = Math.round(tmpl.baseHp * scaling.hpMult * mutator.hpMult);
      const mob: MobEntity = {
        id: `kettle-f${floor}-mob-${i + 1}`,
        kind: tmpl.kind,
        tier: 'normal',
        name: tmpl.name,
        level: targetLevel,
        nativeLevel: targetLevel,
        isElite: false,
        x: sp.x + (rng() - 0.5) * 32,
        y: sp.y + (rng() - 0.5) * 32,
        homeX: sp.x,
        homeY: sp.y,
        hp,
        maxHp: hp,
        alive: true,
        respawnTimer: 0,
        hitFlash: 0,
        knockVx: 0,
        knockVy: 0,
        wanderPhase: i * 1.1,
        scale: tmpl.scale,
        attackCooldown: 1.5 + rng() * 0.5,
        specialCooldown: 4.5 + rng(),
        aggroTimer: 0,
      };
      mobs.push(scaleMobForWorldTier(mob, heroLevel, worldTier, rng));
    }
  }

  const chests: ChestNode[] = [];
  if (bossFloor || mutator.id === 'ironbound') {
    chests.push({
      id: `kettle-f${floor}-chest`,
      x: 1180,
      y: 230,
      opened: false,
      respawnTimer: 0,
      kind: bossFloor ? 'brass' : 'wooden',
    });
  }

  return { floor, isBossFloor: bossFloor, mutator, mobs, chests };
}

export function getUnlockedKettleCheckpoints(bestFloor: number): number[] {
  const checkpoints = [1];
  const maxMilestone = Math.floor(Math.max(0, bestFloor) / 5) * 5;
  for (let f = 5; f <= maxMilestone; f += 5) {
    checkpoints.push(f);
  }
  return checkpoints;
}

export function canStartAtKettleFloor(floor: number, bestFloor: number): boolean {
  return getUnlockedKettleCheckpoints(bestFloor).includes(floor);
}

export function sanitizeDeepKettle(raw: unknown): { bestFloor: number; totalFloorsCleared: number } {
  if (!raw || typeof raw !== 'object') return { bestFloor: 0, totalFloorsCleared: 0 };
  const rec = raw as Record<string, unknown>;
  const clean = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  return {
    bestFloor: clean(rec.bestFloor),
    totalFloorsCleared: clean(rec.totalFloorsCleared),
  };
}

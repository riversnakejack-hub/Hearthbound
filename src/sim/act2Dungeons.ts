import type { InteriorAreaSpec } from './dungeons';
import { CONSERVATORY } from './marrowby';
import type { AreaId, MobEntity } from './types';

export type Act2InteriorId = Extract<
  AreaId,
  'clockwork_cistern' | 'mire_grotto' | 'drowned_scriptorium' | 'barnacle_vault' | 'tangled_conservatory' | 'sunken_belfry'
>;

function makeDungeonMob(
  id: string,
  kind: MobEntity['kind'],
  tier: MobEntity['tier'],
  name: string,
  level: number,
  x: number,
  y: number,
  hp: number,
  scale: number,
  extras?: Partial<MobEntity>,
): MobEntity {
  return {
    id,
    kind,
    tier,
    name,
    level,
    nativeLevel: level,
    isElite: tier !== 'normal',
    x,
    y,
    homeX: x,
    homeY: y,
    hp,
    maxHp: hp,
    alive: true,
    respawnTimer: 0,
    hitFlash: 0,
    knockVx: 0,
    knockVy: 0,
    wanderPhase: (x * 0.013 + y * 0.017) % (Math.PI * 2),
    scale,
    attackCooldown: 1.7,
    specialCooldown: tier === 'actboss' ? 4.2 : tier === 'miniboss' ? 3.4 : 5.4,
    aggroTimer: 0,
    ...extras,
  };
}

export const ACT2_INTERIOR_AREAS: Record<Act2InteriorId, InteriorAreaSpec> = {
  clockwork_cistern: {
    id: 'clockwork_cistern',
    name: 'The Clockwork Cistern',
    subtitle: 'Steam-Driven Brass Vault · Bell Seal 1',
    width: 1760,
    height: 1120,
    floorColor: 0x22292d,
    wallColor: 0x12181b,
    accentColor: 0xf2b857,
    spawnPos: { x: 210, y: 560 },
    portals: [
      {
        id: 'portal-cistern-exit',
        label: 'Return to Drowned Causeway',
        subtitle: 'Sunken Lantern Ruins',
        x: 145,
        y: 560,
        targetArea: 'act2_overworld',
        targetX: 1560,
        targetY: 665,
        color: 0xf2b857,
      },
      {
        id: 'portal-cistern-down',
        label: 'The Engine Deeps',
        subtitle: 'Second Floor · Lv 14–15',
        x: 1600,
        y: 820,
        targetArea: 'engine_deeps',
        targetX: 240,
        targetY: 700,
        color: 0xff9d4f,
        requiresSlain: 'clockwork-mosskeeper',
      },
    ],
    obstacles: [
      { x: 540, y: 340, radius: 58 },
      { x: 540, y: 780, radius: 58 },
      { x: 980, y: 400, radius: 54 },
      { x: 980, y: 720, radius: 54 },
    ],
    // Steam Valves — damage hero if standing in jet AND overheat Clockwork Mosskeeper's armor!
    sporeTraps: [
      { id: 'steam-1', x: 760, y: 560, radius: 74, cycleSec: 4.8, phaseOffset: 0.0, damage: 28 },
      { id: 'steam-2', x: 1255, y: 390, radius: 78, cycleSec: 4.8, phaseOffset: 1.6, damage: 28 },
      { id: 'steam-3', x: 1255, y: 730, radius: 78, cycleSec: 4.8, phaseOffset: 3.2, damage: 28 },
    ],
    seal: { x: 1120, requiredKills: 4, bossId: 'clockwork-mosskeeper', label: 'Brass Seal' },
    createMobs: () => [
      makeDungeonMob('cistern-clock-1', 'tide_clock_automaton', 'normal', 'Cistern Gearguard', 12, 470, 500, 325, 0.46),
      makeDungeonMob('cistern-golem-1', 'moss_golem', 'normal', 'Boiler Moss Golem', 12, 510, 625, 345, 0.48),
      makeDungeonMob('cistern-sprite-1', 'ruin_sprite', 'normal', 'Steam-Spark Sprite', 13, 830, 370, 275, 0.44),
      makeDungeonMob('cistern-clock-2', 'tide_clock_automaton', 'normal', 'Cistern Gearguard', 13, 840, 750, 345, 0.46),
      makeDungeonMob('cistern-golem-2', 'moss_golem', 'normal', 'Valve Golem', 13, 980, 560, 365, 0.49),
      makeDungeonMob('clockwork-mosskeeper', 'clockwork_mosskeeper', 'miniboss', 'Clockwork Mosskeeper', 14, 1465, 560, 7000, 0.68, {
        affix: 'Plated · Lure Over Steam Valves · Cogwheel Burst',
        plated: true,
      }),
    ],
    createHerbs: () => [
      { id: 'cistern-herb-1', x: 750, y: 310, available: true, respawnTimer: 0 },
      { id: 'cistern-herb-2', x: 1190, y: 560, available: true, respawnTimer: 0 },
    ],
    createChests: () => [
      { id: 'chest-cistern-vault', x: 1620, y: 340, opened: false, respawnTimer: 0, kind: 'brass' },
    ],
  },

  mire_grotto: {
    id: 'mire_grotto',
    name: 'Mire-Lantern Grotto',
    subtitle: 'Bioluminescent Bog Cavern · Bell Seal 2',
    width: 1760,
    height: 1120,
    floorColor: 0x162922,
    wallColor: 0x0b1612,
    accentColor: 0x6ef096,
    spawnPos: { x: 210, y: 560 },
    portals: [
      {
        id: 'portal-grotto-exit',
        label: 'Return to The Amber Mire',
        subtitle: 'Sunken Lantern Ruins',
        x: 145,
        y: 560,
        targetArea: 'act2_overworld',
        targetX: 1860,
        targetY: 2470,
        color: 0x6ef096,
      },
    ],
    obstacles: [
      { x: 560, y: 360, radius: 62 },
      { x: 560, y: 760, radius: 62 },
      { x: 1020, y: 560, radius: 64 },
    ],
    sporeTraps: [
      { id: 'bog-vent-1', x: 780, y: 420, radius: 66, cycleSec: 4.5, phaseOffset: 0.4, damage: 30 },
      { id: 'bog-vent-2', x: 780, y: 700, radius: 66, cycleSec: 4.5, phaseOffset: 2.2, damage: 30 },
    ],
    seal: { x: 1140, requiredKills: 4, bossId: 'mire-lantern-frog', label: 'Mire Seal' },
    createMobs: () => [
      makeDungeonMob('grotto-toad-1', 'amber_bog_toad', 'normal', 'Grotto Bog Toad', 14, 480, 510, 355, 0.47),
      makeDungeonMob('grotto-leech-1', 'lantern_leech', 'normal', 'Glow-Mire Leech', 14, 520, 620, 265, 0.42),
      makeDungeonMob('grotto-toad-2', 'amber_bog_toad', 'normal', 'Amber Hopper', 15, 860, 330, 380, 0.48),
      makeDungeonMob('grotto-leech-2', 'lantern_leech', 'normal', 'Glow-Mire Leech', 15, 875, 790, 280, 0.43),
      makeDungeonMob('grotto-sprite-1', 'ruin_sprite', 'normal', 'Bog Lantern Sprite', 15, 940, 440, 320, 0.44),
      makeDungeonMob('mire-lantern-frog', 'mire_lantern_frog', 'miniboss', 'Mire-Lantern Frog', 16, 1465, 560, 11000, 0.72, {
        affix: 'Tongue Yank · Croak Shockwave · Belly Flop',
      }),
    ],
    createHerbs: () => [
      { id: 'grotto-herb-1', x: 700, y: 560, available: true, respawnTimer: 0 },
      { id: 'grotto-herb-2', x: 1220, y: 310, available: true, respawnTimer: 0 },
    ],
    createChests: () => [
      { id: 'chest-grotto-vault', x: 1620, y: 780, opened: false, respawnTimer: 0, cursed: true },
    ],
  },

  drowned_scriptorium: {
    id: 'drowned_scriptorium',
    name: 'The Drowned Scriptorium',
    subtitle: 'Sunken Mirror Library · Bell Seal 3',
    width: 1760,
    height: 1120,
    floorColor: 0x1e1d30,
    wallColor: 0x11101d,
    accentColor: 0x9b8cff,
    spawnPos: { x: 210, y: 560 },
    portals: [
      {
        id: 'portal-scriptorium-exit',
        label: 'Return to Moss-Choked Cloister',
        subtitle: 'Sunken Lantern Ruins',
        x: 145,
        y: 560,
        targetArea: 'act2_overworld',
        targetX: 2580,
        targetY: 660,
        color: 0x9b8cff,
      },
      {
        id: 'portal-scriptorium-down',
        label: 'The Sunken Stacks',
        subtitle: 'Second Floor · Lv 17–18',
        x: 1600,
        y: 820,
        targetArea: 'sunken_stacks',
        targetX: 240,
        targetY: 800,
        color: 0xc4a4ff,
        requiresSlain: 'archivist-veyra',
      },
    ],
    obstacles: [
      { x: 540, y: 320, radius: 54 },
      { x: 540, y: 800, radius: 54 },
      { x: 960, y: 320, radius: 54 },
      { x: 960, y: 800, radius: 54 },
    ],
    sporeTraps: [],
    seal: { x: 1120, requiredKills: 4, bossId: 'archivist-veyra', label: 'Ink Seal' },
    createMobs: () => [
      makeDungeonMob('scrip-sprite-1', 'ruin_sprite', 'normal', 'Ink-Lantern Sprite', 16, 480, 490, 330, 0.45),
      makeDungeonMob('scrip-sprite-2', 'ruin_sprite', 'normal', 'Ink-Lantern Sprite', 16, 510, 640, 330, 0.45),
      makeDungeonMob('scrip-clock-1', 'tide_clock_automaton', 'normal', 'Tome-Keeper Automaton', 17, 830, 460, 430, 0.48),
      makeDungeonMob('scrip-golem-1', 'moss_golem', 'normal', 'Marble Book-Golem', 17, 845, 670, 455, 0.5),
      makeDungeonMob('scrip-leech-1', 'lantern_leech', 'normal', 'Aether Leech', 17, 980, 560, 320, 0.43),
      makeDungeonMob('archivist-veyra', 'archivist_veyra', 'miniboss', 'Archivist Wraith Veyra', 18, 1465, 560, 11500, 0.68, {
        affix: 'Mirror Illusions (Spot the Unlit Lantern!) · Spilled Ink',
        veyraSplits: 0,
      }),
    ],
    createHerbs: () => [
      { id: 'scrip-herb-1', x: 750, y: 560, available: true, respawnTimer: 0 },
      { id: 'scrip-herb-2', x: 1200, y: 790, available: true, respawnTimer: 0 },
    ],
    createChests: () => [
      { id: 'chest-scrip-vault', x: 1620, y: 340, opened: false, respawnTimer: 0 },
    ],
  },

  tangled_conservatory: CONSERVATORY,
  barnacle_vault: {
    id: 'barnacle_vault',
    name: 'The Barnacle Vault',
    subtitle: 'Secret Drained Treasure Chamber · Lv 18–20',
    width: 1520,
    height: 1020,
    floorColor: 0x262620,
    wallColor: 0x141511,
    accentColor: 0xffd56b,
    spawnPos: { x: 210, y: 510 },
    portals: [
      {
        id: 'portal-vault-exit',
        label: 'Return to Floodgate Basin',
        subtitle: 'Sunken Lantern Ruins',
        x: 145,
        y: 510,
        targetArea: 'act2_overworld',
        targetX: 2660,
        targetY: 2290,
        color: 0xffd56b,
      },
    ],
    obstacles: [
      { x: 520, y: 300, radius: 52 },
      { x: 520, y: 720, radius: 52 },
      // Close enough to the Dredge-Crab to bait his scuttle into
      { x: 960, y: 290, radius: 52 },
      { x: 960, y: 730, radius: 52 },
    ],
    sporeTraps: [],
    createMobs: () => [
      makeDungeonMob('vault-clock-1', 'tide_clock_automaton', 'normal', 'Vault Dredge-Guard', 18, 560, 440, 470, 0.49),
      makeDungeonMob('vault-clock-2', 'tide_clock_automaton', 'normal', 'Vault Dredge-Guard', 18, 560, 590, 470, 0.49),
      makeDungeonMob('gilded-dredge-crab', 'gilded_dredge_crab', 'miniboss', 'Gilded Dredge-Crab', 19, 1140, 510, 10500, 0.72, {
        affix: 'Jeweled Shell · Tidal Scuttle (Bait a Pillar!)',
      }),
    ],
    createHerbs: () => [
      { id: 'vault-herb-1', x: 780, y: 510, available: true, respawnTimer: 0 },
    ],
    createChests: () => [
      { id: 'chest-barnacle-gold-1', x: 1340, y: 340, opened: false, respawnTimer: 0, kind: 'royal' },
      { id: 'chest-barnacle-gold-2', x: 1340, y: 680, opened: false, respawnTimer: 0, cursed: true },
    ],
  },

  sunken_belfry: {
    id: 'sunken_belfry',
    name: 'The Sunken Belfry',
    subtitle: 'Cathedral of the Drowned Bell · Act 2 Final Boss',
    width: 1520,
    height: 1040,
    floorColor: 0x1d292f,
    wallColor: 0x0e1519,
    accentColor: 0x6ff5dd,
    spawnPos: { x: 220, y: 520 },
    portals: [
      {
        id: 'portal-belfry-exit',
        label: 'Return to Belfry Approach',
        subtitle: 'Leave The Sunken Belfry',
        x: 145,
        y: 520,
        targetArea: 'act2_overworld',
        targetX: 3580,
        targetY: 1500,
        color: 0x6ff5dd,
      },
    ],
    obstacles: [
      { x: 520, y: 240, radius: 46 },
      { x: 520, y: 800, radius: 46 },
      { x: 1120, y: 240, radius: 46 },
      { x: 1120, y: 800, radius: 46 },
    ],
    sporeTraps: [],
    createMobs: () => [
      makeDungeonMob('bellkeeper-sentinel', 'bellkeeper_sentinel', 'actboss', 'Bellkeeper Sentinel', 20, 1020, 520, 12000, 0.78, {
        affix: '3-Phase · Toll Shockwaves · Chime Pylons',
        bossPhase: 1,
        bellPeals: 0,
      }),
    ],
    createHerbs: () => [
      { id: 'belfry-herb-1', x: 520, y: 390, available: true, respawnTimer: 0 },
      { id: 'belfry-herb-2', x: 520, y: 650, available: true, respawnTimer: 0 },
    ],
    createChests: () => [],
  },
};

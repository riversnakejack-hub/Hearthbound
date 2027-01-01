import { BEAR_ID } from './bear';
import { getEncounterHp } from './encounters';
import type {
  AreaId,
  BossSeal,
  ChestNode,
  CollisionCircle,
  HerbNode,
  MobEntity,
  PortalDef,
  SporeTrap,
  Vec2,
} from './types';
import { WAYSTONE_POS } from './world';

export interface InteriorAreaSpec {
  id: Exclude<AreaId, 'overworld' | 'act2_overworld'>;
  name: string;
  subtitle: string;
  width: number;
  height: number;
  floorColor: number;
  wallColor: number;
  accentColor: number;
  spawnPos: Vec2;
  portals: readonly PortalDef[];
  obstacles: readonly CollisionCircle[];
  sporeTraps: readonly SporeTrap[];
  seal?: BossSeal;
  createMobs: () => MobEntity[];
  createHerbs: () => HerbNode[];
  createChests: () => ChestNode[];
}

function makeMob(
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
  const scaledHp = getEncounterHp(tier, level, hp);
  return {
    id,
    kind,
    tier,
    name,
    level,
    isElite: tier !== 'normal',
    x,
    y,
    homeX: x,
    homeY: y,
    hp: scaledHp,
    maxHp: scaledHp,
    alive: true,
    respawnTimer: 0,
    hitFlash: 0,
    knockVx: 0,
    knockVy: 0,
    wanderPhase: (x * 0.013 + y * 0.017) % (Math.PI * 2),
    scale,
    attackCooldown: 1.7,
    specialCooldown: tier === 'actboss' ? 4.4 : tier === 'miniboss' ? 3.4 : 6.0,
    aggroTimer: 0,
    ...extras,
  };
}

export const OVERWORLD_PORTALS: readonly PortalDef[] = [
  {
    id: 'portal-to-burrow',
    label: 'The Mossy Burrow',
    subtitle: 'Dungeon · Lv 3–5 · Hearth Shard 1',
    x: 1335,
    y: 495,
    targetArea: 'mossy_burrow',
    targetX: 210,
    targetY: 540,
    color: 0x5be083,
  },
  {
    id: 'portal-to-hollow',
    label: 'Thornback Hollow',
    subtitle: 'Dungeon · Lv 5–6 · Hearth Shard 2',
    x: 1690,
    y: 1455,
    targetArea: 'thornback_hollow',
    targetX: 210,
    targetY: 540,
    color: 0xff9a3d,
  },
  {
    id: 'portal-to-sanctum',
    label: "Marcus's Sunken Sanctum",
    subtitle: 'Act 1 Final Boss Lair · Lv 7+',
    x: 2945,
    y: 1100,
    targetArea: 'marcus_sanctum',
    targetX: 210,
    targetY: 490,
    color: 0xff5a42,
    requiresGateUnsealed: true,
  },
];

export const INTERIOR_AREAS: Record<'mossy_burrow' | 'thornback_hollow' | 'marcus_sanctum', InteriorAreaSpec> = {
  mossy_burrow: {
    id: 'mossy_burrow',
    name: 'The Mossy Burrow',
    subtitle: 'Subterranean Root Cavern · Hearth Shard 1',
    width: 1620,
    height: 1080,
    floorColor: 0x182b24,
    wallColor: 0x101c18,
    accentColor: 0x5be083,
    spawnPos: { x: 210, y: 540 },
    portals: [
      {
        id: 'portal-burrow-exit',
        label: 'Return to Lantern Outskirts',
        subtitle: 'Misty Pinewood Overworld',
        x: 150,
        y: 540,
        targetArea: 'overworld',
        targetX: WAYSTONE_POS.x + 165,
        targetY: WAYSTONE_POS.y - 30,
        color: 0x7ef5e3,
      },
    ],
    obstacles: [
      { x: 540, y: 310, radius: 64 },
      { x: 540, y: 770, radius: 64 },
      { x: 930, y: 420, radius: 52 },
      { x: 930, y: 660, radius: 52 },
    ],
    sporeTraps: [
      { id: 'spore-1', x: 640, y: 540, radius: 68, cycleSec: 4.5, phaseOffset: 0.0, damage: 22 },
      { id: 'spore-2', x: 1055, y: 325, radius: 64, cycleSec: 4.5, phaseOffset: 2.1, damage: 22 },
      { id: 'spore-3', x: 1055, y: 755, radius: 64, cycleSec: 4.5, phaseOffset: 1.1, damage: 22 },
    ],
    seal: { bossId: 'elder-moss-slime', x: 1150, requiredKills: 5, label: 'Root Seal', guardianId: BEAR_ID },
    createMobs: () => [
      // Entry Slime Pack
      makeMob('burrow-slime-1', 'moss_slime', 'normal', 'Burrow Moss Slime', 3, 450, 480, 125, 0.4),
      makeMob('burrow-slime-2', 'moss_slime', 'normal', 'Burrow Moss Slime', 3, 480, 595, 125, 0.4),
      makeMob('burrow-wisp-1', 'lantern_wisp', 'normal', 'Cave Spore Wisp', 4, 560, 530, 140, 0.42),
      // Mid Cavern Pack
      makeMob('burrow-slime-3', 'moss_slime', 'normal', 'Deep Dewcap Slime', 4, 830, 320, 145, 0.42),
      makeMob('burrow-wisp-2', 'lantern_wisp', 'normal', 'Cave Spore Wisp', 4, 875, 760, 145, 0.42),
      makeMob('burrow-viper-1', 'pine_viper', 'normal', 'Rootfang Viper', 4, 980, 540, 155, 0.43),
      // Snoring between the pillars, in everybody's way
      makeMob(BEAR_ID, 'grumble_bear', 'miniboss', 'Old Grumblepaw', 5, 775, 540, 1150, 0.62, {
        affix: 'Cranky · Bait him into a pillar!',
        asleep: true,
        specialCooldown: 1.8,
        rushNext: true,
      }),
      // Dungeon Boss: Elder Bramble Slime (Hearth Shard 1!)
      makeMob('elder-moss-slime', 'elder_bramble_slime', 'miniboss', 'Elder Bramble Slime', 5, 1345, 540, 1350, 0.58, {
        affix: 'Splits Apart · Hearth Shard 1',
      }),
    ],
    createHerbs: () => [
      { id: 'burrow-herb-1', x: 745, y: 225, available: true, respawnTimer: 0 },
      { id: 'burrow-herb-2', x: 1185, y: 310, available: true, respawnTimer: 0 },
    ],
    createChests: () => [
      { id: 'chest-burrow-vault', x: 1475, y: 350, opened: false, respawnTimer: 0 },
    ],
  },

  thornback_hollow: {
    id: 'thornback_hollow',
    name: 'Thornback Hollow',
    subtitle: 'Rocky Boar Den · Hearth Shard 2',
    width: 1620,
    height: 1080,
    floorColor: 0x26211c,
    wallColor: 0x171310,
    accentColor: 0xff9a3d,
    spawnPos: { x: 210, y: 540 },
    portals: [
      {
        id: 'portal-hollow-exit',
        label: 'Return to Whispering Bramblewood',
        subtitle: 'Misty Pinewood Overworld',
        x: 150,
        y: 540,
        targetArea: 'overworld',
        targetX: 1625,
        targetY: 1505,
        color: 0xffcf66,
      },
    ],
    obstacles: [
      { x: 520, y: 360, radius: 66 },
      { x: 520, y: 720, radius: 66 },
      { x: 960, y: 540, radius: 74 },
    ],
    sporeTraps: [],
    seal: { bossId: 'thornback-matriarch', x: 1150, requiredKills: 5, label: 'Thorn Seal' },
    createMobs: () => [
      // Chokepoint Boar Pack
      makeMob('hollow-boar-1', 'bramble_boar', 'normal', 'Hollow Charger', 4, 460, 495, 165, 0.44),
      makeMob('hollow-boar-2', 'bramble_boar', 'normal', 'Hollow Charger', 5, 490, 595, 175, 0.45),
      // Flanking Packs
      makeMob('hollow-boar-3', 'bramble_boar', 'normal', 'Tuskroot Bruiser', 5, 845, 310, 185, 0.46),
      makeMob('hollow-viper-1', 'pine_viper', 'normal', 'Briar Viper', 5, 920, 275, 165, 0.43),
      makeMob('hollow-boar-4', 'bramble_boar', 'normal', 'Tuskroot Bruiser', 5, 845, 770, 185, 0.46),
      makeMob('hollow-wisp-1', 'lantern_wisp', 'normal', 'Ember Den Wisp', 5, 935, 805, 160, 0.42),
      // Dungeon Boss: Thornback Matriarch (Hearth Shard 2!)
      makeMob('thornback-matriarch', 'thornback_matriarch', 'miniboss', 'Thornback Matriarch', 6, 1345, 540, 2200, 0.56, {
        affix: 'Thorn-Charger · Hearth Shard 2',
      }),
    ],
    createHerbs: () => [
      { id: 'hollow-herb-1', x: 740, y: 540, available: true, respawnTimer: 0 },
      { id: 'hollow-herb-2', x: 1185, y: 780, available: true, respawnTimer: 0 },
    ],
    createChests: () => [
      { id: 'chest-hollow-vault', x: 1475, y: 740, opened: false, respawnTimer: 0, cursed: true },
    ],
  },

  marcus_sanctum: {
    id: 'marcus_sanctum',
    name: "Marcus's Sunken Sanctum",
    subtitle: 'Ancient Serpent Temple · Act 1 Final Boss',
    width: 1360,
    height: 980,
    floorColor: 0x26291e,
    wallColor: 0x151711,
    accentColor: 0xff6b42,
    spawnPos: { x: 220, y: 490 },
    portals: [
      {
        id: 'portal-sanctum-exit',
        label: 'Return to Campfire Sanctuary',
        subtitle: 'Leave Sanctum',
        x: 150,
        y: 490,
        targetArea: 'overworld',
        targetX: 2490,
        targetY: 1100,
        color: 0xffcf66,
      },
    ],
    obstacles: [
      { x: 460, y: 230, radius: 44 },
      { x: 460, y: 750, radius: 44 },
      { x: 960, y: 230, radius: 44 },
      { x: 960, y: 750, radius: 44 },
    ],
    sporeTraps: [],
    createMobs: () => [
      makeMob('marcus-de-rattlesnake', 'marcus_rattlesnake', 'actboss', 'Marcus De Rattlesnake', 7, 940, 490, 5600, 0.72, {
        affix: 'Venomous · Enraged Rattle · Three Phases',
        rattlingTimer: 0,
        bossPhase: 1,
      }),
    ],
    createHerbs: () => [
      { id: 'sanctum-herb-1', x: 460, y: 345, available: true, respawnTimer: 0 },
      { id: 'sanctum-herb-2', x: 460, y: 635, available: true, respawnTimer: 0 },
    ],
    createChests: () => [],
  },
};

/** Pieces of the Elder Slime. They only want to get home. */
export function createSlimelings(count: number, x: number, y: number, level: number): MobEntity[] {
  const ts = Date.now();
  return Array.from({ length: count }, (_, i) =>
    makeMob(`slimeling-${i}-${ts}`, 'slimeling', 'normal', 'Slimeling', level, x, y, 36, 0.24, { isSummon: true }),
  );
}

export function createMarcusHatchlings(x: number, y: number, level: number): MobEntity[] {
  const ts = Date.now();
  return [
    makeMob(`marcus-hatch-1-${ts}`, 'rattling_hatchling', 'normal', 'Rattling Hatchling', Math.max(5, level - 1), x - 95, y - 65, 110, 0.34, {
      isSummon: true,
      aggroTimer: 16,
    }),
    makeMob(`marcus-hatch-2-${ts}`, 'rattling_hatchling', 'normal', 'Rattling Hatchling', Math.max(5, level - 1), x - 95, y + 65, 110, 0.34, {
      isSummon: true,
      aggroTimer: 16,
    }),
  ];
}

export function resolveInteriorPosition(
  desired: Vec2,
  spec: InteriorAreaSpec,
  /** Pass the seal's x while it is closed to keep everyone on the entrance side. */
  sealedX?: number,
): Vec2 {
  const margin = 86;
  const heroRadius = 18;
  let x = Math.max(margin, Math.min(spec.width - margin, desired.x));
  let y = Math.max(margin, Math.min(spec.height - margin, desired.y));

  for (const obs of spec.obstacles) {
    const dx = x - obs.x;
    const dy = y - obs.y;
    const dist = Math.hypot(dx, dy);
    const minDist = obs.radius + heroRadius;
    if (dist < minDist) {
      if (dist < 0.001) x = obs.x + minDist;
      else {
        const push = (minDist - dist) / dist;
        x += dx * push;
        y += dy * push;
      }
    }
  }
  if (sealedX !== undefined) x = Math.min(x, sealedX - heroRadius - 10);
  return { x, y };
}

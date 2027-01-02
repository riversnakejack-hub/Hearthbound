import { DEEP_ELITES } from '../data/wilds';
import { makeFrontierMob } from './act2Frontier';
import { makeMob, type InteriorAreaSpec } from './dungeons';
import { createRng } from './rng';
import { throughAcross, throughDown, wallAcross, wallDown } from './rooms';
import type { ActId, AreaId, EliteTrait, MobEntity, WorldTier } from './types';
import { createCompanyFoe, getFoeHpAtLevel, HELPERS_BY_TIER, rollTraits, TRAITS_BY_TIER } from './wilds';
import { WAYSTONE_POS } from './world';

export type SecondFloorId = Extract<AreaId, 'rootway_deep' | 'engine_deeps' | 'sunken_stacks'>;

/** Every second floor: an entry, a foe with the key, a puzzle that guards the treasure, and someone who runs the place. */
export interface SecondFloorSpec extends InteriorAreaSpec {
  id: SecondFloorId;
  act: ActId;
  /** The foe who carries the key to the key door. */
  carrierId: string;
  /** What to call the key. */
  keyName: string;
  elite: { at: { x: number; y: number }; level: number };
}

export const getDeepEliteId = (floor: SecondFloorId) => `wild-deep-${DEEP_ELITES[floor].id}`;

const KEY_CARRIER = { traits: ['swift'] as EliteTrait[], affix: '🗝️ Carries the key' };

export const SECOND_FLOORS: Record<SecondFloorId, SecondFloorSpec> = {
  rootway_deep: {
    id: 'rootway_deep',
    act: 1,
    name: 'The Rootway Below',
    subtitle: 'Mossy Burrow · Second Floor · Lv 5–6',
    width: 2200,
    height: 1500,
    floorColor: 0x1a2530,
    wallColor: 0x0c141a,
    accentColor: 0x6fe0c8,
    spawnPos: { x: 210, y: 750 },
    portals: [
      { id: 'portal-rootway-up', label: 'Climb back up', subtitle: 'The Mossy Burrow', x: 150, y: 750, targetArea: 'mossy_burrow', targetX: 1420, targetY: 790, color: 0x5be083 },
      {
        id: 'portal-rootway-shortcut',
        label: 'Root Ladder to the Outskirts',
        subtitle: 'Misty Pinewood Overworld',
        x: 2020,
        y: 950,
        targetArea: 'overworld',
        targetX: WAYSTONE_POS.x + 165,
        targetY: WAYSTONE_POS.y - 30,
        color: 0x7ef5e3,
        requiresSlain: getDeepEliteId('rootway_deep'),
      },
    ],
    rooms: {
      walls: [
        ...wallDown(700, 64, 1436, [[300, 470], [1030, 1200]]),
        ...wallDown(1460, 64, 1436, [[300, 470], [1030, 1200]]),
        ...wallAcross(740, 744, 1460, [[1020, 1180]]),
        ...wallAcross(740, 1504, 2136),
      ],
      doors: [
        { id: 'rootway-treasure', lock: 'puzzle', label: 'Sleeping Root Door', x: 1460, y: 300, w: 44, h: 170 },
        { id: 'rootway-boss', lock: 'key', label: 'Knotted Root Door', x: 1460, y: 1030, w: 44, h: 170 },
      ],
      waypoints: [...throughDown(700, 385), ...throughDown(700, 1115), ...throughAcross(1100, 740), ...throughDown(1460, 385), ...throughDown(1460, 1115)],
    },
    puzzle: {
      kind: 'ring',
      title: 'The Sleepy Ring',
      hint: 'Each cap you step on nudges its two neighbours. Wake all five.',
      plates: [
        { x: 1100, y: 250 },
        { x: 1243, y: 354 },
        { x: 1188, y: 521 },
        { x: 1012, y: 521 },
        { x: 957, y: 354 },
      ],
      doorId: 'rootway-treasure',
      signAt: { x: 1100, y: 130 },
    },
    carrierId: 'rootway-carrier',
    keyName: 'Root Key',
    elite: { at: { x: 1830, y: 1130 }, level: 7 },
    obstacles: [
      { x: 470, y: 760, radius: 52 },
      { x: 860, y: 1330, radius: 50 },
      { x: 1640, y: 1330, radius: 50 },
      { x: 2000, y: 1320, radius: 50 },
    ],
    sporeTraps: [
      { id: 'rootway-spore-1', x: 900, y: 1115, radius: 64, cycleSec: 4.5, phaseOffset: 0, damage: 24 },
      { id: 'rootway-spore-2', x: 1340, y: 1115, radius: 64, cycleSec: 4.5, phaseOffset: 2.2, damage: 24 },
    ],
    createMobs: () => [
      // Two ways in, two welcomes
      makeMob('rootway-puff-1', 'spore_puffcap', 'normal', 'Cellar-Dark Puffcap', 5, 440, 300, 170, 0.43),
      makeMob('rootway-slime-1', 'moss_slime', 'normal', 'Root-Sap Slime', 5, 520, 390, 160, 0.42),
      makeMob('rootway-viper-1', 'pine_viper', 'normal', 'Blind Root Viper', 5, 450, 1120, 165, 0.43),
      makeMob('rootway-slime-2', 'moss_slime', 'normal', 'Root-Sap Slime', 5, 540, 1200, 160, 0.42),
      // Keeping the ring asleep
      makeMob('rootway-wisp-1', 'lantern_wisp', 'normal', 'Lullaby Wisp', 6, 1350, 190, 165, 0.42),
      makeMob('rootway-puff-2', 'spore_puffcap', 'normal', 'Cellar-Dark Puffcap', 6, 1350, 620, 182, 0.44),
      makeMob('rootway-wisp-2', 'lantern_wisp', 'normal', 'Lullaby Wisp', 6, 860, 620, 165, 0.42),
      // The den of the key
      makeMob('rootway-carrier', 'thistle_hedgehog', 'normal', 'Jingling Hedgehog', 6, 1130, 1270, 300, 0.5, KEY_CARRIER),
      makeMob('rootway-hedge-1', 'thistle_hedgehog', 'normal', 'Burr-Back Hedgehog', 6, 1010, 1330, 186, 0.43),
      makeMob('rootway-hedge-2', 'thistle_hedgehog', 'normal', 'Burr-Back Hedgehog', 6, 1270, 1320, 186, 0.43),
      makeMob('rootway-viper-2', 'pine_viper', 'normal', 'Blind Root Viper', 6, 1340, 940, 178, 0.43),
    ],
    createHerbs: () => [
      { id: 'rootway-herb-1', x: 300, y: 1330, available: true, respawnTimer: 0 },
      { id: 'rootway-herb-2', x: 1930, y: 560, available: true, respawnTimer: 0 },
    ],
    createChests: () => [
      { id: 'chest-rootway-1', x: 1740, y: 330, opened: false, respawnTimer: 0, kind: 'brass' },
      { id: 'chest-rootway-2', x: 1920, y: 330, opened: false, respawnTimer: 0, kind: 'royal' },
    ],
  },

  engine_deeps: {
    id: 'engine_deeps',
    act: 2,
    name: 'The Engine Deeps',
    subtitle: 'Clockwork Cistern · Second Floor · Lv 14–15',
    width: 2400,
    height: 1400,
    floorColor: 0x2b2420,
    wallColor: 0x15100d,
    accentColor: 0xff9d4f,
    spawnPos: { x: 210, y: 700 },
    portals: [
      { id: 'portal-engine-up', label: 'Climb back up', subtitle: 'The Clockwork Cistern', x: 150, y: 700, targetArea: 'clockwork_cistern', targetX: 1540, targetY: 850, color: 0xf2b857 },
      {
        id: 'portal-engine-shortcut',
        label: 'Service Lift to the Causeway',
        subtitle: 'Sunken Lantern Ruins',
        x: 2240,
        y: 470,
        targetArea: 'act2_overworld',
        targetX: 1560,
        targetY: 665,
        color: 0x7ef5e3,
        requiresSlain: getDeepEliteId('engine_deeps'),
      },
    ],
    rooms: {
      walls: [
        ...wallAcross(516, 64, 1780, [[420, 580], [1260, 1420]]),
        ...wallAcross(840, 64, 1780, [[420, 580], [1260, 1420]]),
        ...wallDown(900, 64, 516),
        ...wallDown(900, 884, 1336),
        ...wallDown(1780, 64, 1336, [[620, 780]]),
      ],
      doors: [
        { id: 'engine-treasure', lock: 'puzzle', label: 'Pressure Door', x: 1260, y: 840, w: 160, h: 44 },
        { id: 'engine-boss', lock: 'key', label: 'Foreman’s Door', x: 1780, y: 620, w: 44, h: 160 },
      ],
      waypoints: [...throughAcross(500, 516), ...throughAcross(1340, 516), ...throughAcross(500, 840), ...throughAcross(1340, 840), ...throughDown(1780, 700)],
    },
    puzzle: {
      kind: 'echo',
      title: 'The Morning Drill',
      hint: 'The plates flash an order. Step on them the same way.',
      plates: [
        { x: 1180, y: 190 },
        { x: 1500, y: 190 },
        { x: 1500, y: 400 },
        { x: 1180, y: 400 },
      ],
      doorId: 'engine-treasure',
      signAt: { x: 1340, y: 122 },
    },
    carrierId: 'engine-carrier',
    keyName: 'Foreman’s Key',
    elite: { at: { x: 2050, y: 760 }, level: 16 },
    obstacles: [
      { x: 690, y: 210, radius: 50 },
      { x: 720, y: 1090, radius: 50 },
      { x: 1980, y: 290, radius: 54 },
      { x: 1980, y: 1110, radius: 54 },
    ],
    sporeTraps: [
      { id: 'engine-steam-1', x: 900, y: 700, radius: 72, cycleSec: 4.8, phaseOffset: 0, damage: 30 },
      { id: 'engine-steam-2', x: 1180, y: 700, radius: 72, cycleSec: 4.8, phaseOffset: 1.6, damage: 30 },
      { id: 'engine-steam-3', x: 1610, y: 700, radius: 72, cycleSec: 4.8, phaseOffset: 3.2, damage: 30 },
    ],
    createMobs: () => [
      // The long corridor
      makeFrontierMob('engine-clock-1', 'tide_clock_automaton', 'normal', 'Day-Shift Gearguard', 14, 740, 660, 365, 0.46),
      makeFrontierMob('engine-sprite-1', 'ruin_sprite', 'normal', 'Boiler Spark', 14, 1040, 760, 290, 0.44),
      makeFrontierMob('engine-golem-1', 'moss_golem', 'normal', 'Coal-Heap Golem', 15, 1480, 690, 400, 0.49),
      // Canteen
      makeFrontierMob('engine-teapot-1', 'snapping_teapot', 'normal', 'Canteen Teapot', 14, 330, 210, 375, 0.45),
      makeFrontierMob('engine-teapot-2', 'snapping_teapot', 'normal', 'Canteen Teapot', 14, 480, 280, 375, 0.45),
      makeFrontierMob('engine-clock-2', 'tide_clock_automaton', 'normal', 'Gearguard on a Break', 14, 340, 360, 365, 0.46),
      // Drill hall
      makeFrontierMob('engine-sprite-2', 'ruin_sprite', 'normal', 'Boiler Spark', 15, 1030, 290, 305, 0.44),
      makeFrontierMob('engine-clock-3', 'tide_clock_automaton', 'normal', 'Drill Sergeant', 15, 1650, 300, 385, 0.48),
      // Key office
      makeFrontierMob('engine-carrier', 'tide_clock_automaton', 'normal', 'Jingling Caretaker', 15, 480, 1190, 640, 0.53, KEY_CARRIER),
      makeFrontierMob('engine-golem-2', 'moss_golem', 'normal', 'Coal-Heap Golem', 15, 340, 1120, 400, 0.49),
      makeFrontierMob('engine-sprite-3', 'ruin_sprite', 'normal', 'Boiler Spark', 15, 610, 1230, 305, 0.44),
    ],
    createHerbs: () => [
      { id: 'engine-herb-1', x: 800, y: 400, available: true, respawnTimer: 0 },
      { id: 'engine-herb-2', x: 1060, y: 1230, available: true, respawnTimer: 0 },
    ],
    createChests: () => [
      { id: 'chest-engine-1', x: 1250, y: 1180, opened: false, respawnTimer: 0, kind: 'brass' },
      { id: 'chest-engine-2', x: 1430, y: 1180, opened: false, respawnTimer: 0 },
    ],
  },

  sunken_stacks: {
    id: 'sunken_stacks',
    act: 2,
    name: 'The Sunken Stacks',
    subtitle: 'Drowned Scriptorium · Second Floor · Lv 17–18',
    width: 2300,
    height: 1600,
    floorColor: 0x24203a,
    wallColor: 0x100e1c,
    accentColor: 0xc4a4ff,
    spawnPos: { x: 210, y: 800 },
    portals: [
      { id: 'portal-stacks-up', label: 'Climb back up', subtitle: 'The Drowned Scriptorium', x: 150, y: 800, targetArea: 'drowned_scriptorium', targetX: 1540, targetY: 850, color: 0x9b8cff },
      {
        id: 'portal-stacks-shortcut',
        label: 'Book Chute to the Cloister',
        subtitle: 'Sunken Lantern Ruins',
        x: 2130,
        y: 520,
        targetArea: 'act2_overworld',
        targetX: 2580,
        targetY: 660,
        color: 0x7ef5e3,
        requiresSlain: getDeepEliteId('sunken_stacks'),
      },
    ],
    rooms: {
      // A reading room in the middle, and shelves all the way round it
      walls: [
        ...wallAcross(560, 860, 1444),
        ...wallAcross(1016, 860, 1444, [[1072, 1232]]),
        ...wallDown(860, 604, 1016),
        ...wallDown(1400, 604, 1016),
        ...wallDown(1110, 64, 300),
        ...wallDown(1110, 1300, 1536),
        ...wallAcross(430, 64, 500),
        ...wallAcross(1170, 64, 500),
        ...wallDown(1700, 64, 1536, [[720, 880]]),
      ],
      doors: [
        { id: 'stacks-treasure', lock: 'puzzle', label: 'Reading Room', x: 1072, y: 1016, w: 160, h: 44 },
        { id: 'stacks-boss', lock: 'key', label: 'Returns Desk', x: 1700, y: 720, w: 44, h: 160 },
      ],
      waypoints: [
        { x: 680, y: 430 },
        { x: 680, y: 1180 },
        { x: 1560, y: 430 },
        { x: 1560, y: 1180 },
        { x: 570, y: 300 },
        { x: 570, y: 1320 },
        { x: 1132, y: 430 },
        { x: 1132, y: 1180 },
        ...throughAcross(1152, 1016),
        ...throughDown(1700, 800),
      ],
    },
    puzzle: {
      kind: 'riddle',
      title: 'Who Reads First?',
      hint: 'Light the reading lamps in the order of the verse.',
      plates: [
        // Zigzag, so there is a way past each lamp without touching it
        { x: 1230, y: 170 },
        { x: 1355, y: 290 },
        { x: 1480, y: 170 },
        { x: 1605, y: 290 },
      ],
      names: ['Owl', 'Fish', 'Moon', 'Fox'],
      doorId: 'stacks-treasure',
      signAt: { x: 1425, y: 420 },
    },
    carrierId: 'stacks-carrier',
    keyName: 'Library Key',
    elite: { at: { x: 1970, y: 860 }, level: 19 },
    obstacles: [
      { x: 1920, y: 380, radius: 52 },
      { x: 1920, y: 1230, radius: 52 },
      { x: 320, y: 620, radius: 46 },
      { x: 320, y: 990, radius: 46 },
    ],
    sporeTraps: [],
    createMobs: () => [
      makeFrontierMob('stacks-sprite-1', 'ruin_sprite', 'normal', 'Overdue Ink Sprite', 17, 260, 230, 345, 0.45),
      makeFrontierMob('stacks-moth-1', 'mirror_moth', 'normal', 'Page-Eating Moth', 17, 400, 290, 320, 0.44),
      makeFrontierMob('stacks-golem-1', 'moss_golem', 'normal', 'Encyclopedia Golem', 17, 270, 1370, 460, 0.5),
      makeFrontierMob('stacks-sprite-2', 'ruin_sprite', 'normal', 'Overdue Ink Sprite', 17, 420, 1310, 345, 0.45),
      makeFrontierMob('stacks-knight-1', 'diving_knight', 'normal', 'Silence Enforcer', 17, 900, 260, 455, 0.49),
      makeFrontierMob('stacks-moth-2', 'mirror_moth', 'normal', 'Page-Eating Moth', 17, 1000, 180, 320, 0.44),
      makeFrontierMob('stacks-clock-1', 'tide_clock_automaton', 'normal', 'Shelf-Stacking Automaton', 18, 860, 1380, 450, 0.48),
      makeFrontierMob('stacks-knight-2', 'diving_knight', 'normal', 'Silence Enforcer', 18, 1340, 1400, 475, 0.49),
      makeFrontierMob('stacks-moth-3', 'mirror_moth', 'normal', 'Page-Eating Moth', 18, 1480, 1340, 335, 0.44),
      makeFrontierMob('stacks-clock-2', 'tide_clock_automaton', 'normal', 'Shelf-Stacking Automaton', 18, 1580, 620, 450, 0.48),
      // Does the rounds, all the way round the reading room
      makeFrontierMob('stacks-carrier', 'tide_clock_automaton', 'normal', 'Jingling Night Librarian', 18, 680, 1180, 760, 0.54, {
        ...KEY_CARRIER,
        patrol: { points: [{ x: 680, y: 430 }, { x: 1560, y: 430 }, { x: 1560, y: 1180 }, { x: 680, y: 1180 }], next: 0 },
      }),
    ],
    createHerbs: () => [
      { id: 'stacks-herb-1', x: 150, y: 1450, available: true, respawnTimer: 0 },
      { id: 'stacks-herb-2', x: 1620, y: 1440, available: true, respawnTimer: 0 },
    ],
    createChests: () => [
      { id: 'chest-stacks-1', x: 1060, y: 760, opened: false, respawnTimer: 0 },
      { id: 'chest-stacks-2', x: 1244, y: 760, opened: false, respawnTimer: 0, kind: 'brass' },
    ],
  },
};

export const isSecondFloor = (area: AreaId): area is SecondFloorId => area in SECOND_FLOORS;

const ELITE_HP: Record<ActId, number> = { 1: 7.5, 2: 12, 3: 12 };

/** Whoever runs the floor, with fresh traits every run, and the staff. */
export function createDeepElite(floor: SecondFloorId, heroLevel: number, tier: WorldTier, seed: number): MobEntity[] {
  const spec = SECOND_FLOORS[floor];
  const who = DEEP_ELITES[floor];
  const id = getDeepEliteId(floor);
  const traits = rollTraits(who.signature, TRAITS_BY_TIER[tier], createRng((seed ^ (spec.width * 31 + spec.height)) >>> 0));
  const foeHp = getFoeHpAtLevel(spec.act, spec.elite.level - 1);
  const { at, level } = spec.elite;
  return [
    createCompanyFoe(
      { id, kind: who.kind, name: who.name, level, hp: foeHp * ELITE_HP[spec.act], at, scale: 1.6, boss: true, extras: { wildRank: 'named', traits, affix: who.quip } },
      heroLevel,
      tier,
    ),
    ...Array.from({ length: HELPERS_BY_TIER[tier] }, (_, i) => {
      const a = -Math.PI / 2 + ((i + 0.5) / HELPERS_BY_TIER[tier]) * Math.PI;
      const homeOffset = { x: -Math.cos(a) * 110, y: Math.sin(a) * 130 };
      return createCompanyFoe(
        {
          id: `${id}-helper-${i + 1}`,
          kind: who.kind,
          name: who.helper,
          level: level - 1,
          hp: foeHp * 0.8,
          at: { x: at.x + homeOffset.x, y: at.y + homeOffset.y },
          scale: 0.86,
          extras: { wildRank: 'helper', leaderId: id, homeOffset },
        },
        heroLevel,
        tier,
      );
    }),
  ];
}

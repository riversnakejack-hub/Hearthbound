import { makeAct3Mob } from './act3World';
import type { InteriorAreaSpec } from './dungeons';
import type { AreaId } from './types';

export type Act3InteriorId = 'seaglass_grotto' | 'signal_tower' | 'barnacle_drydock' | 'great_lighthouse';

export const ACT3_INTERIOR_SPECS: Record<Act3InteriorId, InteriorAreaSpec> = {
  seaglass_grotto: {
    id: 'seaglass_grotto' as InteriorAreaSpec['id'],
    name: 'The Sea-Glass Grotto',
    subtitle: 'Sun-Lit Crystal Sea Cave · Lighthouse Lens 1',
    width: 1760,
    height: 1120,
    floorColor: 0x1c3438,
    wallColor: 0x0e1d21,
    accentColor: 0x5ce6d0,
    spawnPos: { x: 210, y: 560 },
    portals: [
      {
        id: 'portal-grotto3-exit',
        label: 'Return to Sunlit Driftwood Piers',
        subtitle: 'Sunlit Lighthouse Coast',
        x: 145,
        y: 560,
        targetArea: 'act3_overworld' as AreaId,
        targetX: 1620,
        targetY: 710,
        color: 0x5ce6d0,
      },
    ],
    // Entry pillars + 4 Sea-Glass crystal pillars positioned for Captain Clackclaw's Anchor Drag pillar-crash!
    obstacles: [
      { x: 540, y: 350, radius: 54 },
      { x: 540, y: 770, radius: 54 },
      { x: 1190, y: 340, radius: 52 },
      { x: 1190, y: 780, radius: 52 },
      { x: 1500, y: 315, radius: 52 },
      { x: 1500, y: 805, radius: 52 },
    ],
    sporeTraps: [
      { id: 'grotto-geyser-1', x: 820, y: 420, radius: 68, cycleSec: 5.0, phaseOffset: 0.0, damage: 44 },
      { id: 'grotto-geyser-2', x: 820, y: 700, radius: 68, cycleSec: 5.0, phaseOffset: 2.5, damage: 44 },
    ],
    seal: { x: 1060, requiredKills: 4, bossId: 'captain-clackclaw', label: 'Sea-Glass Seal' },
    createMobs: () => [
      makeAct3Mob('grotto3-crab-1', 'coral_hermit_crab', 'normal', 'Grotto Shellguard', 22, 470, 500, 610, 0.49),
      makeAct3Mob('grotto3-jelly-1', 'tidepool_jelly', 'normal', 'Crystal Tide-Jelly', 22, 515, 630, 545, 0.46),
      makeAct3Mob('grotto3-gull-1', 'saltglass_gull', 'normal', 'Sea-Glass Gull', 23, 820, 340, 560, 0.45),
      makeAct3Mob('grotto3-crab-2', 'coral_hermit_crab', 'normal', 'Sea-Glass Pincher', 23, 845, 785, 645, 0.5),
      makeAct3Mob('grotto3-shade-1', 'driftwood_shade', 'normal', 'Cavern Brine-Shade', 23, 965, 560, 635, 0.48),
      makeAct3Mob('captain-clackclaw', 'captain_clackclaw', 'miniboss', '★ Captain Clackclaw', 24, 1420, 560, 15500, 0.72, {
        affix: 'Anchor Drag (Bait Into Crystal Pillars!) · Bubble Barrage',
      }),
    ],
    createHerbs: () => [
      { id: 'grotto3-herb-1', x: 740, y: 560, available: true, respawnTimer: 0 },
      { id: 'grotto3-herb-2', x: 1120, y: 560, available: true, respawnTimer: 0 },
    ],
    createChests: () => [
      { id: 'chest-seaglass-grotto', x: 1645, y: 560, opened: false, respawnTimer: 0, kind: 'brass' },
    ],
  },

  signal_tower: {
    id: 'signal_tower' as InteriorAreaSpec['id'],
    name: 'Old Signal Tower',
    subtitle: 'Sun-Prism Beacon Spire · Lighthouse Lens 2',
    width: 1760,
    height: 1120,
    floorColor: 0x2d2922,
    wallColor: 0x181510,
    accentColor: 0xffd166,
    spawnPos: { x: 210, y: 560 },
    portals: [
      {
        id: 'portal-signal-exit',
        label: 'Return to Sea-Glass Tidepools',
        subtitle: 'Sunlit Lighthouse Coast',
        x: 145,
        y: 560,
        targetArea: 'act3_overworld' as AreaId,
        targetX: 2660,
        targetY: 1020,
        color: 0xffd166,
      },
    ],
    // Entry pillars + 4 symmetrical Prism Pillars surrounding boss arena for searchlight cover!
    obstacles: [
      { x: 540, y: 340, radius: 52 },
      { x: 540, y: 780, radius: 52 },
      { x: 1245, y: 380, radius: 48 },
      { x: 1245, y: 740, radius: 48 },
      { x: 1595, y: 380, radius: 48 },
      { x: 1595, y: 740, radius: 48 },
    ],
    sporeTraps: [],
    seal: { x: 1060, requiredKills: 4, bossId: 'lighthouse-wisp', label: 'Prism Seal' },
    createMobs: () => [
      makeAct3Mob('signal-gull-1', 'saltglass_gull', 'normal', 'Spire Prism-Gull', 24, 480, 495, 585, 0.45),
      makeAct3Mob('signal-shade-1', 'driftwood_shade', 'normal', 'Beacon Shade', 24, 510, 635, 655, 0.48),
      makeAct3Mob('signal-kelp-1', 'kelp_automaton', 'normal', 'Lens-Polisher Automaton', 25, 830, 430, 740, 0.51),
      makeAct3Mob('signal-jelly-1', 'tidepool_jelly', 'normal', 'Sun-Glow Jelly', 25, 845, 695, 640, 0.46),
      makeAct3Mob('signal-shade-2', 'driftwood_shade', 'normal', 'Tower Lantern-Shade', 25, 970, 560, 685, 0.48),
      makeAct3Mob('lighthouse-wisp', 'lighthouse_wisp', 'miniboss', '★ The Lighthouse Wisp', 26, 1420, 560, 17500, 0.7, {
        affix: 'Sweeping Searchlight (Duck Behind Prism Pillars!) · Prism Rings',
      }),
    ],
    createHerbs: () => [
      { id: 'signal-herb-1', x: 740, y: 560, available: true, respawnTimer: 0 },
      { id: 'signal-herb-2', x: 1130, y: 310, available: true, respawnTimer: 0 },
    ],
    createChests: () => [
      { id: 'chest-signal-tower', x: 1645, y: 560, opened: false, respawnTimer: 0, cursed: true },
    ],
  },

  barnacle_drydock: {
    id: 'barnacle_drydock' as InteriorAreaSpec['id'],
    name: 'Barnacle Drydock',
    subtitle: 'Timber Slipway & Sunken Hulls · Lighthouse Lens 3',
    width: 1760,
    height: 1120,
    floorColor: 0x222c36,
    wallColor: 0x11171e,
    accentColor: 0x82b8ff,
    spawnPos: { x: 210, y: 560 },
    portals: [
      {
        id: 'portal-drydock-exit',
        label: 'Return to Shipwreck Reef',
        subtitle: 'Sunlit Lighthouse Coast',
        x: 145,
        y: 560,
        targetArea: 'act3_overworld' as AreaId,
        targetX: 2560,
        targetY: 2900,
        color: 0x82b8ff,
      },
    ],
    // Heavy iron drydock bollards & keel supports
    obstacles: [
      { x: 520, y: 340, radius: 52 },
      { x: 520, y: 780, radius: 52 },
      { x: 920, y: 330, radius: 52 },
      { x: 920, y: 790, radius: 52 },
      { x: 1245, y: 300, radius: 48 },
      { x: 1245, y: 820, radius: 48 },
    ],
    sporeTraps: [
      { id: 'drydock-surge-1', x: 760, y: 560, radius: 74, cycleSec: 4.8, phaseOffset: 0.6, damage: 52 },
    ],
    seal: { x: 1060, requiredKills: 4, bossId: 'tideglass-kraken', label: 'Drydock Seal' },
    createMobs: () => [
      makeAct3Mob('drydock-crab-1', 'coral_hermit_crab', 'normal', 'Slipway Shell-Breaker', 26, 465, 505, 740, 0.51),
      makeAct3Mob('drydock-kelp-1', 'kelp_automaton', 'normal', 'Drydock Rigging-Guard', 26, 515, 625, 780, 0.52),
      makeAct3Mob('drydock-shade-1', 'driftwood_shade', 'normal', 'Shipwright Shade', 27, 825, 445, 755, 0.49),
      makeAct3Mob('drydock-jelly-1', 'tidepool_jelly', 'normal', 'Bilge-Glow Jelly', 27, 835, 680, 705, 0.47),
      makeAct3Mob('drydock-kelp-2', 'kelp_automaton', 'normal', 'Keel-Plate Automaton', 27, 975, 560, 820, 0.52),
      makeAct3Mob('tideglass-kraken', 'tideglass_kraken', 'miniboss', '★ Tide-Glass Kraken', 28, 1445, 560, 20500, 0.76, {
        affix: 'Tentacle Slams · Whirlpool Undertow Waves',
      }),
    ],
    createHerbs: () => [
      { id: 'drydock-herb-1', x: 710, y: 315, available: true, respawnTimer: 0 },
      { id: 'drydock-herb-2', x: 1140, y: 790, available: true, respawnTimer: 0 },
    ],
    createChests: () => [
      { id: 'chest-barnacle-drydock', x: 1640, y: 340, opened: false, respawnTimer: 0, kind: 'royal' },
    ],
  },

  great_lighthouse: {
    id: 'great_lighthouse' as InteriorAreaSpec['id'],
    name: 'The Great Lighthouse',
    subtitle: 'Grand Stone Lantern Platform · Act 3 Final Boss',
    width: 1640,
    height: 1120,
    floorColor: 0x2c2b26,
    wallColor: 0x151412,
    accentColor: 0xffb347,
    spawnPos: { x: 220, y: 560 },
    portals: [
      {
        id: 'portal-lighthouse-exit',
        label: 'Return to Lighthouse Causeway',
        subtitle: 'Leave The Great Lighthouse',
        x: 145,
        y: 560,
        targetArea: 'act3_overworld' as AreaId,
        targetX: 3740,
        targetY: 1650,
        color: 0xffb347,
      },
    ],
    // Grand circular stone lantern platform with 4 symmetrical Lens Pillars
    obstacles: [
      { x: 780, y: 320, radius: 50 },
      { x: 780, y: 800, radius: 50 },
      { x: 1320, y: 320, radius: 50 },
      { x: 1320, y: 800, radius: 50 },
    ],
    sporeTraps: [],
    createMobs: () => [
      makeAct3Mob('old-barnacle-king', 'old_barnacle_king', 'actboss', '☠ Old Barnacle King', 30, 1050, 560, 30000, 0.84, {
        affix: '3-Phase · Reef Shield Buoys · Maelstrom Wedges · Undertow Waves',
        bossPhase: 1,
      }),
    ],
    createHerbs: () => [
      { id: 'lighthouse-herb-1', x: 540, y: 380, available: true, respawnTimer: 0 },
      { id: 'lighthouse-herb-2', x: 540, y: 740, available: true, respawnTimer: 0 },
    ],
    createChests: () => [],
  },
};

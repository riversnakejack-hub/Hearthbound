import { GIANT_EVENT, GIANT_GIVES_UP_AT } from '../data/giants';
import type { BossSeal, MobCharge, MobEntity, MobKind, MobTier, Vec2, WildRank } from './types';

/** Foes give up once dragged this far from home. */
export const LEASH_RADIUS = 560;
export const PACK_LINK_RADIUS = 230;
export const RETURN_HOME_SPEED = 260;
/** Speed multiplier while a charge or bite has the hero hobbled. Hopping shakes it off. */
export const HERO_SLOW_MULT = 0.6;

export interface MobMovement {
  aggroRadius: number;
  /** Pixels per second; the hero runs at 225 before gear. */
  chaseSpeed: number;
  /** Ranged foes stop closing in at this distance. */
  standoff: number;
  /** Overrides LEASH_RADIUS. */
  leashRadius?: number;
}

const MOVEMENT: Record<MobKind, MobMovement> = {
  moss_slime: { aggroRadius: 230, chaseSpeed: 150, standoff: 74 },
  lantern_wisp: { aggroRadius: 290, chaseSpeed: 140, standoff: 190 },
  bramble_boar: { aggroRadius: 250, chaseSpeed: 165, standoff: 74 },
  pine_viper: { aggroRadius: 270, chaseSpeed: 190, standoff: 74 },
  rattling_hatchling: { aggroRadius: 400, chaseSpeed: 200, standoff: 70 },
  // His bounces carry him far from his corner
  elder_bramble_slime: { aggroRadius: 260, chaseSpeed: 120, standoff: 74, leashRadius: 1100 },
  slimeling: { aggroRadius: 0, chaseSpeed: 0, standoff: 0, leashRadius: 1100 },
  // Backing away across her cave is part of the fight, so it must not send her home to heal
  thornback_matriarch: { aggroRadius: 280, chaseSpeed: 160, standoff: 74, leashRadius: 1100 },
  // Her chained burrows cover a lot of ground, and she holds a grudge
  honey_badger: { aggroRadius: 380, chaseSpeed: 165, standoff: 74, leashRadius: 1100 },
  // Two more who belong to a gate, and are in no hurry to give it up
  admiral_pelican: { aggroRadius: 460, chaseSpeed: 138, standoff: 92, leashRadius: 1400 },
  deck_gull: { aggroRadius: 460, chaseSpeed: 196, standoff: 62, leashRadius: 1400 },
  honey_badger_kit: { aggroRadius: 400, chaseSpeed: 200, standoff: 62, leashRadius: 1100 },
  grumble_bear: { aggroRadius: 420, chaseSpeed: 145, standoff: 78, leashRadius: 1100 },
  hollow_stalker: { aggroRadius: 300, chaseSpeed: 130, standoff: 210 },
  marcus_rattlesnake: { aggroRadius: 420, chaseSpeed: 120, standoff: 74 },
  target_dummy: { aggroRadius: 0, chaseSpeed: 0, standoff: 0 },
  // Act 2: Sunken Lantern Ruins
  moss_golem: { aggroRadius: 240, chaseSpeed: 118, standoff: 80 },
  ruin_sprite: { aggroRadius: 310, chaseSpeed: 148, standoff: 215 },
  amber_bog_toad: { aggroRadius: 260, chaseSpeed: 152, standoff: 84 },
  lantern_leech: { aggroRadius: 255, chaseSpeed: 192, standoff: 64 },
  tide_clock_automaton: { aggroRadius: 260, chaseSpeed: 142, standoff: 78 },
  clockwork_mosskeeper: { aggroRadius: 360, chaseSpeed: 132, standoff: 88, leashRadius: 1300 },
  mire_lantern_frog: { aggroRadius: 380, chaseSpeed: 126, standoff: 110, leashRadius: 1300 },
  archivist_veyra: { aggroRadius: 400, chaseSpeed: 144, standoff: 220, leashRadius: 1100 },
  veyra_illusion: { aggroRadius: 400, chaseSpeed: 138, standoff: 220, leashRadius: 1100 },
  gilded_dredge_crab: { aggroRadius: 360, chaseSpeed: 155, standoff: 82, leashRadius: 1100 },
  bellkeeper_sentinel: { aggroRadius: 460, chaseSpeed: 124, standoff: 96, leashRadius: 1200 },
  chime_pylon: { aggroRadius: 0, chaseSpeed: 0, standoff: 0, leashRadius: 1200 },
  chime_wisp: { aggroRadius: 460, chaseSpeed: 175, standoff: 165, leashRadius: 1200 },
  // Act 1, southern half
  spore_puffcap: { aggroRadius: 235, chaseSpeed: 122, standoff: 82 },
  dusk_owl: { aggroRadius: 310, chaseSpeed: 172, standoff: 165 },
  thistle_hedgehog: { aggroRadius: 260, chaseSpeed: 138, standoff: 76 },
  mill_mouse: { aggroRadius: 300, chaseSpeed: 205, standoff: 64 },
  mouse_baron: { aggroRadius: 400, chaseSpeed: 118, standoff: 190, leashRadius: 1300 },
  // Act 2, southern half
  snapping_teapot: { aggroRadius: 245, chaseSpeed: 148, standoff: 84 },
  mirror_moth: { aggroRadius: 305, chaseSpeed: 146, standoff: 215 },
  diving_knight: { aggroRadius: 250, chaseSpeed: 114, standoff: 84 },
  prize_pumpkin: { aggroRadius: 400, chaseSpeed: 116, standoff: 104, leashRadius: 1300 },
  // Never fights: runs, and is steered by its own rules (wilds.ts)
  lantern_thief: { aggroRadius: 0, chaseSpeed: 205, standoff: 0, leashRadius: 99999 },
  // A chest with teeth (mimic.ts)
  chest_mimic: { aggroRadius: 320, chaseSpeed: 150, standoff: 84 },
  // Hidden Joke Level: The Steeped Pasture (jokeLevel.ts)
  marching_teapot: { aggroRadius: 270, chaseSpeed: 144, standoff: 95 },
  turnip_knight: { aggroRadius: 280, chaseSpeed: 158, standoff: 78 },
  bouncing_cheese: { aggroRadius: 290, chaseSpeed: 175, standoff: 72 },
  sovereign_kettle: { aggroRadius: 420, chaseSpeed: 122, standoff: 105, leashRadius: 1300 },
  // Act 3: Amber Tidecoast
  coral_hermit_crab: { aggroRadius: 255, chaseSpeed: 152, standoff: 76 },
  tidepool_jelly: { aggroRadius: 265, chaseSpeed: 138, standoff: 86 },
  driftwood_shade: { aggroRadius: 315, chaseSpeed: 146, standoff: 220 },
  saltglass_gull: { aggroRadius: 325, chaseSpeed: 184, standoff: 155 },
  kelp_automaton: { aggroRadius: 255, chaseSpeed: 126, standoff: 84 },
  captain_clackclaw: { aggroRadius: 380, chaseSpeed: 154, standoff: 86, leashRadius: 1300 },
  lighthouse_wisp: { aggroRadius: 410, chaseSpeed: 142, standoff: 215, leashRadius: 1300 },
  tideglass_kraken: { aggroRadius: 400, chaseSpeed: 128, standoff: 112, leashRadius: 1300 },
  old_barnacle_king: { aggroRadius: 480, chaseSpeed: 126, standoff: 104, leashRadius: 1400 },
  harbor_buoy: { aggroRadius: 0, chaseSpeed: 0, standoff: 0, leashRadius: 1400 },
  kraken_tentacle: { aggroRadius: 0, chaseSpeed: 0, standoff: 0, leashRadius: 1400 },
};

export function getMobMovement(kind: MobKind): MobMovement {
  return MOVEMENT[kind];
}

/** Backing away in circles is how ranged heroes fight, so it must not send an elite home to heal. */
const NAMED_LEASH_RADIUS = 1000;

export function getLeashRadius(kind: MobKind, wildRank?: WildRank): number {
  return MOVEMENT[kind].leashRadius ?? (wildRank === 'named' ? NAMED_LEASH_RADIUS : LEASH_RADIUS);
}

/**
 * Too far from home to go on. A named elite's own swoops and blinks can carry a fair fight a long way, so it
 * stays as long as the hero does, and only heals once it has really been left behind.
 */
export function givesUpChase(
  mob: Pick<MobEntity, 'kind' | 'wildRank' | 'tier' | 'eventId'>,
  distFromHome: number,
  distToHero: number,
  isIndoors = false,
): boolean {
  // A lair has walls. Backing up to its door is no reason for a boss to walk off and heal.
  if (isIndoors && mob.tier !== 'normal') return false;
  if (mob.eventId === GIANT_EVENT) return distToHero > GIANT_GIVES_UP_AT;
  if (distFromHome <= getLeashRadius(mob.kind, mob.wildRank)) return false;
  return mob.wildRank !== 'named' || distToHero > MOVEMENT[mob.kind].aggroRadius * 1.6;
}

/** Regular foes get sturdier as spell ranks and gear come online; bosses are authored directly. */
export function getEncounterHp(tier: MobTier, level: number, baseHp: number): number {
  if (tier !== 'normal') return baseHp;
  return Math.round(baseHp * Math.min(1.7, 1.1 + 0.12 * (level - 1)));
}

export interface ChargeSpec {
  range: number;
  windupSec: number;
  dashSec: number;
  slowSec: number;
  radius: number;
  damage: number;
  cooldownSec: number;
  label: string;
  color: number;
  burrow?: boolean;
  /** Jumps to its mark and never corrects its aim on the way. */
  leap?: boolean;
  /** Follows the hero on every tier, stopping this long before it lands. */
  lockSec?: number;
}

/** Foes whose signature move is planned in southFoes.ts or frontierFoes.ts. They open a fight with it, like any charger. */
const OPENERS: ReadonlySet<MobKind> = new Set<MobKind>(['dusk_owl', 'thistle_hedgehog', 'snapping_teapot', 'mirror_moth', 'diving_knight', 'coral_hermit_crab', 'tidepool_jelly', 'driftwood_shade', 'saltglass_gull', 'kelp_automaton']);

const CHARGES: Partial<Record<MobKind, ChargeSpec>> = {
  bramble_boar: {
    range: 320,
    windupSec: 0.75,
    dashSec: 0.35,
    slowSec: 1.2,
    radius: 54,
    damage: 24,
    cooldownSec: 5.6,
    label: 'Bramble Charge',
    color: 0xf2a93b,
  },
  pine_viper: {
    range: 260,
    windupSec: 0.7,
    dashSec: 0.3,
    slowSec: 1,
    radius: 52,
    damage: 22,
    cooldownSec: 5.2,
    label: 'Viper Venom Lunge',
    color: 0x76f065,
  },
  thornback_matriarch: {
    range: 400,
    windupSec: 0.85,
    dashSec: 0.4,
    slowSec: 1.4,
    radius: 86,
    damage: 28,
    cooldownSec: 5.4,
    label: 'Matriarch Thorn Rush',
    color: 0xff914d,
  },
};

export function getChargeSpec(kind: MobKind): ChargeSpec | undefined {
  return CHARGES[kind];
}

/**
 * How soon a foe acts once it notices the hero. Regular chargers open with their charge, spread out so a
 * pack does not strike in unison; bosses keep their own timing.
 */
export function getOpenerDelays(mob: Pick<MobEntity, 'kind' | 'tier' | 'wanderPhase'>): {
  attackSec: number;
  specialSec: number;
} {
  if (mob.tier !== 'normal') return { attackSec: Infinity, specialSec: Infinity };
  const spread = Math.abs(mob.wanderPhase * 1.7) % 1;
  return {
    attackSec: 0.5 + spread * 0.5,
    specialSec: getChargeSpec(mob.kind) || OPENERS.has(mob.kind) ? 0.15 + spread * 0.9 : Infinity,
  };
}

/** Aims ahead of a moving hero, so running in a straight line past a charger is no longer safe. */
export function leadTarget(hero: Vec2, velocity: Vec2, leadSec: number, maxLead = 340): Vec2 {
  const dx = velocity.x * leadSec;
  const dy = velocity.y * leadSec;
  const len = Math.hypot(dx, dy);
  const scale = len > maxLead ? maxLead / len : 1;
  return { x: hero.x + dx * scale, y: hero.y + dy * scale };
}

/** Where a charge should land to catch a hero who keeps running the same way. Turning or hopping beats it. */
export function aimCharge(hero: Vec2, velocity: Vec2, spec: Pick<ChargeSpec, 'windupSec' | 'dashSec'>): Vec2 {
  return leadTarget(hero, velocity, spec.windupSec + spec.dashSec);
}

/** Advances a charge: holds still through the windup, then dashes to its mark. `done` once it lands. */
export function stepCharge(charge: MobCharge, dt: number): { charge: MobCharge; position: Vec2; done: boolean } {
  const elapsedSec = charge.elapsedSec + dt;
  const t = Math.max(0, Math.min(1, (elapsedSec - charge.windupSec) / charge.dashSec));
  return {
    charge: { ...charge, elapsedSec },
    position: {
      x: charge.from.x + (charge.to.x - charge.from.x) * t,
      y: charge.from.y + (charge.to.y - charge.from.y) * t,
    },
    done: t >= 1,
  };
}

/** Push that keeps chasing foes from stacking into a single sprite. */
export function getSeparationPush(mob: Vec2, others: readonly Vec2[], spacing = 56): Vec2 {
  let x = 0;
  let y = 0;
  for (const other of others) {
    const dx = mob.x - other.x;
    const dy = mob.y - other.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 0.01 || dist >= spacing) continue;
    const strength = (spacing - dist) / spacing;
    x += (dx / dist) * strength;
    y += (dy / dist) * strength;
  }
  return { x, y };
}

export interface SealProgress {
  slain: number;
  required: number;
  /** The seal's guardian is still standing. */
  guarded: boolean;
  open: boolean;
}

/** A dungeon boss stays behind its seal until enough of the dungeon's regular foes have fallen. */
export function getSealProgress(seal: BossSeal, areaMobs: readonly MobEntity[]): SealProgress {
  const slain = areaMobs.filter((m) => m.tier === 'normal' && !m.alive).length;
  const boss = areaMobs.find((m) => m.id === seal.bossId);
  const guarded = areaMobs.some((m) => m.id === seal.guardianId && m.alive);
  return {
    slain: Math.min(slain, seal.requiredKills),
    required: seal.requiredKills,
    guarded,
    open: (slain >= seal.requiredKills && !guarded) || boss?.alive === false,
  };
}

/** A secret boss close to the first road leaves newcomers alone, unless they start it. */
const SECRET_BOSS_MIN_LEVEL = 4;
export const ignoresBeginner = (kind: MobKind, heroLevel: number): boolean => kind === 'hollow_stalker' && heroLevel < SECRET_BOSS_MIN_LEVEL;

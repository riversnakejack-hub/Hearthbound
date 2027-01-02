import { CHAMPION_TRAITS, ELITE_TRAITS, EVENT_FOES, NAMED_ELITES, WANDERERS, type NamedEliteSpec } from '../data/wilds';
import { HUNT } from '../data/camp';
import { createFrontierMobs, FRONTIER_WILD_SPOTS } from './act2Frontier';
import { ACT2_OBSTACLES, createAct2WorldMobs } from './act2World';
import { ACT3_OBSTACLES, createAct3WorldMobs } from './act3World';
import { getRegularMobHit, scaleMobForWorldTier, WORLD_TIERS } from './difficulty';
import { PACK_LINK_RADIUS } from './encounters';
import { createRng, type Rng } from './rng';
import { createSouthlandMobs } from './southlands';
import type {
  ActId,
  BlessingId,
  EliteTrait,
  HeroComputedStats,
  ItemRarity,
  MobEntity,
  MobKind,
  Vec2,
  WildEvent,
  WildEventKind,
  WildRank,
  WorldTier,
} from './types';
import { ACT1_OBSTACLES, CAMPFIRE_POS, createAct1WorldMobs } from './world';

/**
 * Open ground, well away from packs, portals, shrines and home. Each run deals its elites and surprises onto a
 * different handful of these, so the same trail is never quite the same twice.
 */
export const WILD_SPOTS: Record<ActId, readonly Vec2[]> = {
  1: [
    { x: 620, y: 470 },
    { x: 650, y: 1760 },
    { x: 1010, y: 1940 },
    { x: 1640, y: 1220 },
    { x: 260, y: 440 },
    { x: 770, y: 200 },
    { x: 1280, y: 920 },
    { x: 260, y: 1670 },
    { x: 1280, y: 1340 },
    { x: 300, y: 1960 },
    { x: 1310, y: 200 },
    { x: 1280, y: 2000 },
    { x: 1790, y: 500 },
    // Southlands
    { x: 430, y: 2330 },
    { x: 1420, y: 2560 },
    { x: 1130, y: 3060 },
    { x: 1720, y: 2380 },
    { x: 1640, y: 2120 },
    { x: 1760, y: 3060 },
    { x: 2830, y: 2380 },
    { x: 2790, y: 2060 },
    { x: 3060, y: 2740 },
    { x: 2960, y: 3050 },
    { x: 400, y: 3060 },
    { x: 3120, y: 2250 },
  ],
  2: [
    { x: 2570, y: 1790 },
    { x: 1220, y: 1760 },
    { x: 3290, y: 980 },
    { x: 1760, y: 1160 },
    { x: 2090, y: 1760 },
    { x: 740, y: 680 },
    { x: 1430, y: 1370 },
    { x: 2240, y: 1340 },
    { x: 1070, y: 440 },
    { x: 2300, y: 2690 },
    { x: 2300, y: 290 },
    { x: 1010, y: 2360 },
    { x: 1910, y: 230 },
    { x: 2930, y: 2090 },
    { x: 3380, y: 2090 },
    { x: 2900, y: 680 },
    { x: 590, y: 2390 },
    { x: 1310, y: 2630 },
    { x: 830, y: 1970 },
    ...FRONTIER_WILD_SPOTS,
  ],
  3: [
    { x: 1120, y: 1450 },
    { x: 1800, y: 1260 },
    { x: 1520, y: 2150 },
    { x: 1960, y: 1850 },
    { x: 2740, y: 1580 },
    { x: 2980, y: 2180 },
    { x: 1780, y: 2840 },
    { x: 3120, y: 1120 },
    { x: 3320, y: 2240 },
    { x: 2280, y: 620 },
    { x: 3560, y: 1180 },
    { x: 1180, y: 2420 },
  ],
};

export const NAMED_PER_RUN: Record<ActId, number> = { 1: 5, 2: 6, 3: 5 };
export const SHRINES_PER_RUN: Record<ActId, number> = { 1: 3, 2: 3, 3: 3 };
/** One card always stays in the deck, so a run never shows everything. */
const SURPRISE_DECK: Record<ActId, readonly WildEventKind[]> = {
  1: ['merchant', 'thief', 'burrow', 'burrow', 'wanderer'],
  2: ['merchant', 'thief', 'burrow', 'burrow', 'wanderer'],
  3: ['merchant', 'thief', 'burrow', 'burrow', 'wanderer'],
};
export const SURPRISES_PER_RUN: Record<ActId, number> = { 1: 4, 2: 4, 3: 4 };
export const MERCHANT_WARES = 2;
export const MERCHANT_PRICE = 30;

export const TRAITS_BY_TIER: Record<WorldTier, number> = { cozy: 1, adventurer: 2, heroic: 3 };
export const HELPERS_BY_TIER: Record<WorldTier, number> = { cozy: 2, adventurer: 2, heroic: 3 };

/** Heroes hit relatively harder by Act 2 & Act 3, so elites need more to give them a proper fight. */
const NAMED_HP: Record<ActId, number> = { 1: 6, 2: 10, 3: 12 };
const WILD_HP = { helper: 0.8, champion: 1.9, thief: 4.2, robber: 0.9, burrower: 0.8 };
const WILD_HIT: Record<WildRank, number> = { named: 1.5, helper: 0.8, champion: 1.2 };

const KIND_SCALE: Partial<Record<MobKind, number>> = {
  moss_slime: 0.4,
  lantern_wisp: 0.41,
  bramble_boar: 0.44,
  pine_viper: 0.43,
  moss_golem: 0.5,
  ruin_sprite: 0.44,
  amber_bog_toad: 0.48,
  lantern_leech: 0.42,
  tide_clock_automaton: 0.47,
  lantern_thief: 0.42,
  spore_puffcap: 0.43,
  snapping_teapot: 0.44,
  mirror_moth: 0.44,
  diving_knight: 0.48,
  dusk_owl: 0.43,
  thistle_hedgehog: 0.42,
  mill_mouse: 0.4,
  chest_mimic: 0.44,
  coral_hermit_crab: 0.45,
  tidepool_jelly: 0.44,
  driftwood_shade: 0.46,
  saltglass_gull: 0.44,
  kelp_automaton: 0.5,
};

const dist = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

function shuffled<T>(list: readonly T[], rng: Rng): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ===== Traits =====

export function hasTrait(mob: Pick<MobEntity, 'traits' | 'heroicAffix'>, trait: EliteTrait): boolean {
  return mob.heroicAffix === trait || mob.traits?.includes(trait) === true;
}

export function describeTraits(traits: readonly EliteTrait[]): string {
  return traits.map((t) => ELITE_TRAITS[t].label).join(' · ');
}

export const STONESKIN_TAKEN_MULT = 0.67;
export const WARDED_TAKEN_MULT = 0.25;
export const LANTERNFED_HEAL_PCT = 0.04;

export function hasLivingHelpers(mob: Pick<MobEntity, 'id'>, mobs: readonly MobEntity[]): boolean {
  return mobs.some((m) => m.leaderId === mob.id && m.alive);
}

/** Share of a hit that gets through this foe's traits. */
export function getTraitDamageTakenMult(mob: MobEntity, mobs: readonly MobEntity[]): number {
  const stone = hasTrait(mob, 'stoneskin') ? STONESKIN_TAKEN_MULT : 1;
  const ward = hasTrait(mob, 'warded') && hasLivingHelpers(mob, mobs) ? WARDED_TAKEN_MULT : 1;
  return stone * ward;
}

/** Plain hit of a foe that is no authored boss, before World Tier damage. */
export function getFoeHit(mob: Pick<MobEntity, 'level' | 'wildRank' | 'wanted'>): number {
  return getRegularMobHit(mob.level) * (mob.wildRank ? WILD_HIT[mob.wildRank] : 1) * (mob.wanted ? HUNT.hit : 1);
}

export interface TraitStrike {
  trait: 'ember_ringed' | 'stormkissed' | 'moonstep';
  spots: Vec2[];
  radius: number;
  warnSec: number;
  /** Before World Tier scaling. */
  damage: number;
}

const TRAIT_RANGE = 380;
const TRAIT_COOLDOWN_SEC = 6.2;

/** Runs down the foe's trait timer and returns the move it makes, if any. Foes with several traits mix them up. */
export function stepTraitStrike(mob: MobEntity, hero: Vec2, dt: number, rng: Rng): TraitStrike | null {
  const moves = (['ember_ringed', 'stormkissed', 'moonstep'] as const).filter((t) => mob.traits?.includes(t));
  if (moves.length === 0) return null;
  mob.traitCooldown = (mob.traitCooldown ?? 2.4) - dt;
  if (mob.traitCooldown > 0 || dist(mob, hero) > TRAIT_RANGE) return null;
  mob.traitCooldown = TRAIT_COOLDOWN_SEC;
  const trait = moves[Math.floor(rng() * moves.length) % moves.length];
  const hit = getRegularMobHit(mob.nativeLevel ?? mob.level);
  if (trait === 'ember_ringed') {
    return { trait, spots: [{ x: hero.x, y: hero.y }], radius: 78, warnSec: 1.25, damage: hit * 1.5 };
  }
  if (trait === 'stormkissed') {
    const turn = rng() * Math.PI * 2;
    const spots = [{ x: hero.x, y: hero.y }];
    for (let i = 0; i < 3; i++) {
      const a = turn + (i * Math.PI * 2) / 3;
      spots.push({ x: hero.x + Math.cos(a) * 105, y: hero.y + Math.sin(a) * 105 });
    }
    return { trait, spots, radius: 46, warnSec: 1.15, damage: hit * 1.35 };
  }
  // Lands beside the hero, on the far side: turn around
  const d = Math.max(1, dist(mob, hero));
  const spot = { x: hero.x + ((hero.x - mob.x) / d) * 70, y: hero.y + ((hero.y - mob.y) / d) * 70 };
  return { trait, spots: [spot], radius: 62, warnSec: 0.95, damage: hit * 1.2 };
}

// ===== Building a run =====

interface Ground {
  level: number;
  foeHp: number;
}

const getActFoes = (act: ActId) =>
  (act === 3
    ? createAct3WorldMobs()
    : act === 2
      ? [...createAct2WorldMobs(), ...createFrontierMobs()]
      : [...createAct1WorldMobs(), ...createSouthlandMobs()]
  ).filter((m) => m.tier === 'normal' && !m.isDummy);

/** Health of a regular foe of about this level, wherever in the act it lives. */
export function getFoeHpAtLevel(act: ActId, level: number): number {
  const close = getActFoes(act)
    .sort((a, b) => Math.abs(a.level - level) - Math.abs(b.level - level))
    .slice(0, 6);
  return close.reduce((sum, m) => sum + m.maxHp, 0) / close.length;
}

/** What regular foes around here are like, read from the act's own packs so the wilds always fit the zone. */
export function getGroundAt(act: ActId, spot: Vec2): Ground {
  const near = getActFoes(act).sort((a, b) => dist(a, spot) - dist(b, spot)).slice(0, 4);
  const mean = (pick: (m: MobEntity) => number) => near.reduce((sum, m) => sum + pick(m), 0) / near.length;
  return { level: Math.round(mean((m) => m.level)), foeHp: mean((m) => m.maxHp) };
}

export interface WildFoe {
  id: string;
  kind: MobKind;
  name: string;
  level: number;
  hp: number;
  at: Vec2;
  scale?: number;
  boss?: boolean;
  extras?: Partial<MobEntity>;
}

function makeWildFoe(foe: WildFoe, heroLevel: number, tier: WorldTier): MobEntity {
  const mob: MobEntity = {
    id: foe.id,
    kind: foe.kind,
    tier: foe.boss ? 'miniboss' : 'normal',
    name: foe.name,
    level: foe.level,
    isElite: foe.boss === true,
    x: foe.at.x,
    y: foe.at.y,
    homeX: foe.at.x,
    homeY: foe.at.y,
    hp: Math.round(foe.hp),
    maxHp: Math.round(foe.hp),
    alive: true,
    respawnTimer: 0,
    hitFlash: 0,
    knockVx: 0,
    knockVy: 0,
    wanderPhase: (foe.at.x * 0.013 + foe.at.y * 0.017) % (Math.PI * 2),
    scale: (foe.scale ?? 1) * (KIND_SCALE[foe.kind] ?? 0.44),
    attackCooldown: 1.7,
    specialCooldown: foe.boss ? 3.5 : 6.2,
    aggroTimer: 0,
    ...foe.extras,
  };
  // Traits are dealt here, so the roll for a Heroic affix always misses
  return scaleMobForWorldTier(mob, heroLevel, tier, () => 1);
}

/** A foe that some other scene brings along, built and scaled like the wilds' own. */
export const createCompanyFoe = makeWildFoe;

/** Traits that never belong together, because one would drag the fight out on top of the other. */
function clashes(a: EliteTrait, b: EliteTrait): boolean {
  const slow: readonly EliteTrait[] = ['stoneskin', 'warded', 'lanternfed'];
  return slow.includes(a) && slow.includes(b);
}

export function rollTraits(first: EliteTrait, count: number, rng: Rng): EliteTrait[] {
  const traits = [first];
  for (const t of shuffled([...CHAMPION_TRAITS, 'moonstep'] as EliteTrait[], rng)) {
    if (traits.length >= count) break;
    if (!traits.includes(t) && !traits.some((have) => clashes(have, t))) traits.push(t);
  }
  return traits;
}

const HELPER_OFFSETS: readonly Vec2[] = [
  { x: -78, y: 44 },
  { x: 78, y: 44 },
  { x: 0, y: -74 },
];

const OBSTACLES: Record<ActId, ReadonlyArray<Vec2 & { radius: number }>> = {
  1: ACT1_OBSTACLES,
  2: ACT2_OBSTACLES,
  3: ACT3_OBSTACLES,
};

/** A short stroll around the spot that stays clear of rocks and trees. */
export function strollAround(act: ActId, spot: Vec2, reach: number, rng: Rng): Vec2[] {
  const turn = rng() * Math.PI * 2;
  const points: Vec2[] = [{ x: spot.x, y: spot.y }];
  for (let i = 0; i < 3; i++) {
    const a = turn + (i * Math.PI * 2) / 3;
    const p = { x: spot.x + Math.cos(a) * reach, y: spot.y + Math.sin(a) * reach };
    if (p.x < 130 || p.y < 130) continue;
    if (OBSTACLES[act].every((o) => dist(o, p) > o.radius + 50)) points.push(p);
  }
  return points;
}

function createNamedElite(spec: NamedEliteSpec, spot: Vec2, ground: Ground, heroLevel: number, tier: WorldTier, rng: Rng): MobEntity[] {
  const id = `wild-${spec.act}-${spec.id}`;
  const traits = rollTraits(spec.signature, TRAITS_BY_TIER[tier], rng);
  const leader = makeWildFoe(
    {
      id,
      kind: spec.kind,
      name: spec.name,
      level: ground.level + 1,
      hp: ground.foeHp * NAMED_HP[spec.act],
      at: spot,
      scale: 1.34,
      boss: true,
      extras: { wildRank: 'named', traits, affix: describeTraits(traits), patrol: { points: strollAround(spec.act, spot, 120, rng), next: 0 } },
    },
    heroLevel,
    tier,
  );
  const helpers = HELPER_OFFSETS.slice(0, HELPERS_BY_TIER[tier]).map((offset, i) =>
    makeWildFoe(
      {
        id: `${id}-helper-${i + 1}`,
        kind: spec.kind,
        name: spec.helper,
        level: ground.level,
        hp: ground.foeHp * WILD_HP.helper,
        at: { x: spot.x + offset.x, y: spot.y + offset.y },
        scale: 0.86,
        extras: { wildRank: 'helper', leaderId: id, homeOffset: offset },
      },
      heroLevel,
      tier,
    ),
  );
  return [leader, ...helpers];
}

/** How many of a pack become champions. */
export const CHAMPIONS_PER_PACK: Record<WorldTier, number> = { cozy: 2, adventurer: 3, heroic: 3 };

/** Turns packmates into champions that share a trait. Changes the given foes. */
function crownPack(pack: readonly MobEntity[], size: number, rng: Rng): void {
  const trait = CHAMPION_TRAITS[Math.floor(rng() * CHAMPION_TRAITS.length) % CHAMPION_TRAITS.length];
  for (const mob of pack.slice(0, size)) {
    mob.wildRank = 'champion';
    mob.heroicAffix = undefined;
    mob.traits = [trait];
    mob.affix = `Champion · ${ELITE_TRAITS[trait].label}`;
    mob.maxHp = Math.round(mob.maxHp * WILD_HP.champion);
    mob.hp = mob.maxHp;
    mob.scale *= 1.15;
  }
}

/** Groups regular foes standing close enough to fight together. */
export function findPacks(mobs: readonly MobEntity[]): MobEntity[][] {
  const left = mobs.filter((m) => m.tier === 'normal' && !m.isDummy && !m.isSummon && !m.wildRank && !m.teaOnly);
  const packs: MobEntity[][] = [];
  while (left.length > 0) {
    const pack = [left.shift()!];
    for (let i = left.length - 1; i >= 0; i--) {
      if (dist(pack[0], left[i]) <= PACK_LINK_RADIUS) pack.push(...left.splice(i, 1));
    }
    packs.push(pack);
  }
  return packs;
}

/** Nobody meets champions in the first few minutes of the game, and on Cozy not before the second half of Act 1's road. */
export const CHAMPION_MIN_LEVEL: Record<WorldTier, number> = { cozy: 5, adventurer: 3, heroic: 3 };

export function crownChampions(mobs: readonly MobEntity[], count: number, rng: Rng, tier: WorldTier): void {
  const packs = findPacks(mobs).filter((p) => p.length >= 2 && p.every((m) => (m.nativeLevel ?? m.level) >= CHAMPION_MIN_LEVEL[tier]));
  for (const pack of shuffled(packs, rng).slice(0, count)) crownPack(pack, CHAMPIONS_PER_PACK[tier], rng);
}

const BLESSING_DECK: readonly BlessingId[] = ['ember', 'gale', 'fortune', 'insight', 'mending'];

export interface WildLayout {
  /** To add to the act's overworld. */
  mobs: MobEntity[];
  events: WildEvent[];
}

/** Two elites at once is a fight nobody chose, so each gets this much room to itself. */
export const ELITE_SPACING = 700;
/** The wandering mini-boss is far above a new hero, and keeps well away from the first campfire. */
export const WANDERER_CAMP_GAP = 1150;
const WANDERER_MIN_GROUND = 4;

/** Elites that stand in the act in every run. */
function getSettledElites(act: ActId): Vec2[] {
  const mobs =
    act === 3
      ? createAct3WorldMobs()
      : act === 2
        ? [...createAct2WorldMobs(), ...createFrontierMobs()]
        : [...createAct1WorldMobs(), ...createSouthlandMobs()];
  return mobs.filter((m) => m.isElite && !m.isDummy).map((m) => ({ x: m.homeX, y: m.homeY }));
}

/** Distance to the nearest of the given places. */
const gapTo = (spot: Vec2, others: readonly Vec2[]) => others.reduce((gap, o) => Math.min(gap, dist(spot, o)), Infinity);

/** Deals this run's elites and surprises. The same seed always deals the same hand. */
export function dealWilds(act: ActId, heroLevel: number, tier: WorldTier, seed: number): WildLayout {
  const rng = createRng((seed ^ (act * 0x5bd1e995)) >>> 0);
  const spots = shuffled(WILD_SPOTS[act], rng).map((at) => ({ at, ground: getGroundAt(act, at) }));
  const mobs: MobEntity[] = [];
  const events: WildEvent[] = [];
  const used = new Set<string>();
  const elites = getSettledElites(act);

  for (let i = 0; i < NAMED_PER_RUN[act]; i++) {
    // Roomy spots first, in the order they were dealt; if none is left, the roomiest
    const roomy = spots.filter((s) => gapTo(s.at, elites) >= ELITE_SPACING);
    const rest = spots.filter((s) => !roomy.includes(s)).sort((a, b) => gapTo(b.at, elites) - gapTo(a.at, elites));
    for (const spot of [...roomy, ...rest]) {
      const { at, ground } = spot;
      const fits = NAMED_ELITES.filter((e) => e.act === act && !used.has(e.id) && ground.level >= e.levels[0] && ground.level <= e.levels[1]);
      if (fits.length === 0) continue;
      const spec = fits[Math.floor(rng() * fits.length) % fits.length];
      used.add(spec.id);
      mobs.push(...createNamedElite(spec, at, ground, heroLevel, tier, rng));
      elites.push(at);
      spots.splice(spots.indexOf(spot), 1);
      break;
    }
  }

  const surprises = shuffled(SURPRISE_DECK[act], rng).slice(0, SURPRISES_PER_RUN[act]);
  const blessings = shuffled(BLESSING_DECK, rng).slice(0, SHRINES_PER_RUN[act]);
  const kinds: Array<[WildEventKind, BlessingId?]> = [
    ...surprises.map((k): [WildEventKind] => [k]),
    ...blessings.map((b): [WildEventKind, BlessingId] => ['shrine', b]),
  ];
  for (const [kind, blessing] of kinds) {
    const spot = kind === 'wanderer' ? takeWandererSpot(act, spots, elites) : spots.shift();
    if (!spot) break;
    const copies = events.filter((e) => e.kind === kind && !blessing).length;
    const event: WildEvent = {
      id: `event-${act}-${blessing ? `shrine-${blessing}` : kind}${copies > 0 ? `-${copies + 1}` : ''}`,
      kind,
      act,
      ...spot.at,
      level: spot.ground.level,
      foeHp: spot.ground.foeHp,
      stage: 'waiting',
      mobIds: [],
      blessing,
    };
    if (kind === 'wanderer') {
      const wanderer = createWanderer(event, spots.map((s) => s.at), elites, heroLevel, tier, rng);
      event.mobIds = [wanderer.id];
      mobs.push(wanderer);
    }
    events.push(event);
  }
  return { mobs, events };
}

interface Spot {
  at: Vec2;
  ground: Ground;
}

const isFarFromCamp = (act: ActId, p: Vec2) => act !== 1 || dist(p, CAMPFIRE_POS) >= WANDERER_CAMP_GAP;

/** Takes the best free spot for the wandering mini-boss out of the list. */
function takeWandererSpot(act: ActId, spots: Spot[], elites: readonly Vec2[]): Spot | undefined {
  const wild = spots.filter((s) => isFarFromCamp(act, s.at) && (act !== 1 || s.ground.level >= WANDERER_MIN_GROUND));
  const pool = wild.length > 0 ? wild : spots;
  const pick = pool.find((s) => gapTo(s.at, elites) >= ELITE_SPACING) ?? [...pool].sort((a, b) => gapTo(b.at, elites) - gapTo(a.at, elites))[0];
  if (pick) spots.splice(spots.indexOf(pick), 1);
  return pick;
}

const WANDER_REACH = 420;

function isWalkClear(act: ActId, from: Vec2, to: Vec2): boolean {
  for (let t = 0; t <= 1; t += 0.1) {
    const p = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
    if (OBSTACLES[act].some((o) => dist(o, p) < o.radius + 45)) return false;
  }
  return true;
}

function createWanderer(event: WildEvent, places: readonly Vec2[], elites: readonly Vec2[], heroLevel: number, tier: WorldTier, rng: Rng): MobEntity {
  const pool = WANDERERS.filter((w) => w.act === event.act);
  const who = pool[Math.floor(rng() * pool.length) % pool.length];
  const traits = rollTraits(who.trait, TRAITS_BY_TIER[tier], rng);
  const walks = places
    .map((to) => {
      const reach = Math.min(1, WANDER_REACH / dist(event, to));
      return { x: event.x + (to.x - event.x) * reach, y: event.y + (to.y - event.y) * reach };
    })
    .filter((to) => isWalkClear(event.act, event, to) && isFarFromCamp(event.act, to))
    .sort((a, b) => gapTo(b, elites) - gapTo(a, elites));
  const points = walks.length > 0 ? [{ x: event.x, y: event.y }, walks[0]] : strollAround(event.act, event, 150, rng);
  return makeWildFoe(
    {
      id: `${event.id}-${who.id}`,
      kind: who.kind,
      name: who.name,
      level: event.act === 3 ? 26 : event.act === 2 ? 17 : 6,
      hp: who.hp,
      at: event,
      scale: who.scale / (KIND_SCALE[who.kind] ?? 0.44),
      boss: true,
      extras: { wildRank: 'named', traits, affix: describeTraits(traits), eventId: event.id, patrol: { points, next: 1 } },
    },
    heroLevel,
    tier,
  );
}

const ringAround = (at: Vec2, i: number, count: number, radius: number): Vec2 => {
  const a = Math.PI * 0.25 + (i * Math.PI * 2) / count;
  return { x: at.x + Math.cos(a) * radius, y: at.y + Math.sin(a) * radius * 0.72 };
};

/** Foes that turn up when a surprise begins. Their places are around the event, or the hero for an ambush. */
export function createEventFoes(event: WildEvent, around: Vec2, heroLevel: number, tier: WorldTier): MobEntity[] {
  const shared = { eventId: event.id, isSummon: true } as const;
  if (event.kind === 'thief') {
    return [
      makeWildFoe(
        {
          id: `${event.id}-thief`,
          kind: 'lantern_thief',
          name: event.act === 1 ? 'Lantern Thief' : 'Master Lantern Thief',
          level: event.level,
          hp: event.foeHp * WILD_HP.thief,
          at: event,
          extras: { ...shared, affix: 'Catch it before it gets away!' },
        },
        heroLevel,
        tier,
      ),
    ];
  }
  const cast = event.kind === 'merchant' ? EVENT_FOES[event.act].robbers : event.kind === 'burrow' ? EVENT_FOES[event.act].burrowers : [];
  const hp = event.foeHp * (event.kind === 'merchant' ? WILD_HP.robber : WILD_HP.burrower);
  return cast.map(([kind, name], i) =>
    makeWildFoe(
      {
        id: `${event.id}-${i + 1}`,
        kind,
        name,
        level: event.level,
        hp,
        at: ringAround(around, i, cast.length, event.kind === 'merchant' ? 165 : 150),
        extras: { ...shared, wildRank: 'helper' },
      },
      heroLevel,
      tier,
    ),
  );
}

// ===== Strolling =====

const STROLL_SPEED = 30;

/** Moves a strolling foe's home along its path; the foe itself ambles after it. */
export function stepPatrol(mob: MobEntity, dt: number): void {
  if (!mob.patrol || mob.patrol.points.length < 2) return;
  const goal = mob.patrol.points[mob.patrol.next % mob.patrol.points.length];
  const d = Math.hypot(goal.x - mob.homeX, goal.y - mob.homeY);
  const step = STROLL_SPEED * dt;
  if (d <= step) {
    mob.homeX = goal.x;
    mob.homeY = goal.y;
    mob.patrol.next = (mob.patrol.next + 1) % mob.patrol.points.length;
    return;
  }
  mob.homeX += ((goal.x - mob.homeX) / d) * step;
  mob.homeY += ((goal.y - mob.homeY) / d) * step;
}

// ===== Lantern thief =====

export const THIEF_SPOTS_HERO_AT = 300;
/** How long the hero has to catch it. */
export const THIEF_ESCAPE_SEC = 24;
export const THIEF_SPEED = 200;
const THIEF_RUN_SEC = 3;
const THIEF_GIGGLE_SEC = 0.8;

/** It cannot help stopping to giggle, which is when slower heroes catch up. */
export function isThiefGiggling(fleeingForSec: number): boolean {
  return fleeingForSec % (THIEF_RUN_SEC + THIEF_GIGGLE_SEC) > THIEF_RUN_SEC;
}

/**
 * Picks the heading that gets it furthest from the hero, staying on course unless another way is clearly better.
 * `resolve` is the map's own collision, so it never runs at a wall it cannot pass.
 */
export function steerThief(at: Vec2, hero: Vec2, heading: number | null, resolve: (to: Vec2, from: Vec2) => Vec2): number {
  let best = heading ?? 0;
  let bestScore = -Infinity;
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    let p = at;
    for (let s = 0; s < 6; s++) p = resolve({ x: p.x + Math.cos(a) * 30, y: p.y + Math.sin(a) * 30 }, p);
    const turn = heading === null ? 0 : 1 - Math.cos(a - heading);
    const score = dist(p, hero) + dist(p, at) * 0.5 - turn * 22;
    if (score > bestScore) {
      bestScore = score;
      best = a;
    }
  }
  return best;
}

// ===== Loot =====

export type WildLootSource = 'champion' | 'named' | 'wanderer' | 'thief' | 'merchant' | 'burrow';

/** Better than a regular foe's, but epics stay a boss affair. */
export const WILD_LOOT: Record<WildLootSource, { dropChance: number; epic: number; rare: number }> = {
  champion: { dropChance: 0.2, epic: 0.006, rare: 0.35 },
  named: { dropChance: 1, epic: 0.015, rare: 0.45 },
  wanderer: { dropChance: 1, epic: 0.04, rare: 0.6 },
  thief: { dropChance: 1, epic: 0.02, rare: 0.7 },
  merchant: { dropChance: 1, epic: 0.01, rare: 0.55 },
  burrow: { dropChance: 0.6, epic: 0.01, rare: 0.35 },
};

/** Null when nothing drops. */
export function rollWildLoot(source: WildLootSource, magicFind: number, tier: WorldTier, rng: Rng): ItemRarity | null {
  const odds = WILD_LOOT[source];
  if (rng() >= odds.dropChance) return null;
  const luck = 1 + Math.max(0, magicFind) * 0.45;
  const epic = Math.min(0.25, odds.epic * luck * WORLD_TIERS[tier].epicChanceMult);
  const roll = rng();
  if (roll < epic) return 'epic';
  return roll < epic + Math.min(0.7, odds.rare * luck) ? 'rare' : 'uncommon';
}

// ===== Blessings =====

export function applyBlessing(stats: HeroComputedStats, blessing: BlessingId | null): HeroComputedStats {
  if (blessing === 'ember') return { ...stats, power: Math.round(stats.power * 1.2) };
  if (blessing === 'gale') return { ...stats, moveSpeedBonus: stats.moveSpeedBonus + 0.2, haste: stats.haste + 0.1 };
  if (blessing === 'fortune') return { ...stats, magicFind: stats.magicFind + 0.6 };
  return stats;
}

export function getBlessingXpMult(blessing: BlessingId | null): number {
  return blessing === 'insight' ? 1.3 : 1;
}

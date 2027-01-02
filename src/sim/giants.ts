import { ACT_HOMES } from './actHomes';
import { GIANT_EVENT, GIANT_MIN_LEVEL, GIANTS, type GiantDef } from '../data/giants';
import { ELITE_HP_GROWTH, getRegularMobHit } from './difficulty';
import { resolveAct2WorldPosition } from './act2World';
import { resolveAct3WorldPosition } from './act3World';
import { resolveWorldPosition } from './collision';
import { createRng, type Rng } from './rng';
import { type ActId, type MobEntity, type PersistentRpgState, type Vec2, type WorldTier } from './types';
import { WAYSTONES } from './waystones';
import { createCompanyFoe, getGroundAt, strollAround, WILD_SPOTS } from './wilds';

export interface GiantState {
  /** How many lay down so far. Also picks who walks next. */
  beaten: number;
  /** The day the last one did. The next sets out a day later, and then waits. */
  day: number;
}

export const createGiantState = (): GiantState => ({ beaten: 0, day: 0 });
export const isGiant = (mob: Pick<MobEntity, 'eventId'>): boolean => mob.eventId === GIANT_EVENT;

/** Who is out there today, if anybody. Only acts that are open count. */
export function getGiantOut(rpg: Pick<PersistentRpgState, 'giants' | 'level' | 'act1Completed' | 'act2Completed'>, today: number): GiantDef | null {
  const { beaten, day } = rpg.giants ?? createGiantState();
  if (rpg.level < GIANT_MIN_LEVEL || (beaten > 0 && today === day)) return null;
  const isOpen = { 1: true, 2: Boolean(rpg.act1Completed), 3: Boolean(rpg.act2Completed) };
  const open = GIANTS.filter((g) => isOpen[g.act]);
  return open[beaten % open.length];
}

/** Cozy heroes outgrow their foes, and something this big should not be over in ten seconds. */
const COZY_STAMINA = 2.4;

/** Nobody wants to travel somewhere and land under a foot. */
const KEEPS_FROM_STONES = 450;

const dist = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

const RESOLVE = { 1: resolveWorldPosition, 2: resolveAct2WorldPosition, 3: resolveAct3WorldPosition };
/** Whether something big gets straight from one place to the other, with no water, wall or rock in between. */
export function canStroll(act: ActId, from: Vec2, to: Vec2): boolean {
  const steps = Math.ceil(dist(from, to) / 20);
  for (let i = 0; i <= steps; i += 1) {
    const p = { x: from.x + ((to.x - from.x) * i) / Math.max(1, steps), y: from.y + ((to.y - from.y) * i) / Math.max(1, steps) };
    if (dist(RESOLVE[act](p, p, false), p) > 1) return false;
  }
  return true;
}

/** A camp is a place to rest, so no giant walks where it could see one. */
const KEEPS_FROM_CAMP = 780;
const leavesCampAlone = (act: ActId, p: Vec2): boolean => dist(ACT_HOMES[act].pos, p) > KEEPS_FROM_CAMP;

/** The surprises of a run take nearly all the good spots, so giants walk in between them. */
function getOpenGround(act: ActId): Vec2[] {
  const spots = WILD_SPOTS[act];
  const quiet = WAYSTONES.filter((w) => w.act === act).map((w) => w.pos);
  const between = spots.flatMap((a, i) => spots.slice(i + 1).flatMap((b) => [1 / 3, 1 / 2, 2 / 3].map((t) => ({ x: Math.round(a.x + (b.x - a.x) * t), y: Math.round(a.y + (b.y - a.y) * t) }))));
  return [...spots, ...between].filter((p) => canStroll(act, p, p) && leavesCampAlone(act, p) && quiet.every((q) => dist(q, p) > KEEPS_FROM_STONES));
}

/** Somewhere open, away from other strong foes, on ground the hero can hold. The same place for the whole run. */
export function createGiant(def: GiantDef, mobs: readonly MobEntity[], busy: readonly Vec2[], heroLevel: number, tier: WorldTier, seed: number): MobEntity {
  const rng = createRng((seed ^ 0x61a47) >>> 0);
  const strong = [...mobs.filter((m) => m.isElite && !m.isDummy).map((m) => ({ x: m.homeX, y: m.homeY })), ...busy];
  const roomiest = getOpenGround(def.act)
    .map((at) => ({ at, room: Math.min(...strong.map((s) => dist(s, at)), 2000) }))
    .sort((a, b) => b.room - a.room)
    .slice(0, 12)
    .map((s) => ({ at: s.at, level: getGroundAt(def.act, s.at).level }));
  const lowest = Math.min(...roomiest.map((s) => s.level));
  const fair = roomiest.filter((s) => s.level <= Math.max(heroLevel + 1, lowest + 1));
  const { at } = fair[Math.floor(rng() * fair.length)];
  const ground = getGroundAt(def.act, at);
  const hp = { 1: 20, 2: 30, 3: 34 }[def.act];
  // Giants keep up with the hero on every tier, or one in Act 1 would be over in a blink
  const level = Math.max(ground.level + 2, heroLevel);
  return createCompanyFoe(
    {
      id: `giant-${def.id}`,
      kind: def.kind,
      name: def.name,
      level,
      hp: ground.foeHp * hp * ELITE_HP_GROWTH ** (level - ground.level - 2) * (tier === 'cozy' ? COZY_STAMINA : 1),
      at,
      scale: 2.7,
      boss: true,
      extras: { wildRank: 'named', eventId: GIANT_EVENT, affix: 'Giant', patrol: { points: strollAround(def.act, at, 210, rng).filter((p) => canStroll(def.act, at, p) && leavesCampAlone(def.act, p)), next: 0 } },
    },
    heroLevel,
    tier,
  );
}

export interface GiantMove {
  name: string;
  spots: Array<Vec2 & { warnSec: number }>;
  radius: number;
  damage: number;
}

const FIRST_MOVE_SEC = 2;
const MOVE_EVERY_SEC = 4.6;
const MOVE_TIRED_SEC = 3.5;
/** As far as a giant can see over the trees. */
const GIANT_SIGHT = 520;

/** One move after the other, always in the same order, so that they can be learned. */
export function stepGiant(mob: MobEntity, hero: Vec2, dt: number, rng: Rng): GiantMove | null {
  mob.traitCooldown = (mob.traitCooldown ?? FIRST_MOVE_SEC) - dt;
  const d = dist(mob, hero);
  if (mob.traitCooldown > 0 || d > GIANT_SIGHT) return null;
  mob.traitCooldown = mob.hp < mob.maxHp / 2 ? MOVE_TIRED_SEC : MOVE_EVERY_SEC;
  const turn = (mob.giantMoves = (mob.giantMoves ?? 0) + 1);
  const hit = getRegularMobHit(mob.nativeLevel ?? mob.level);
  // Up close it stamps. Farther off it comes walking
  if (turn % 3 === 0) {
    const spots = [{ x: hero.x, y: hero.y, warnSec: 1.3 }];
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 + rng() * 0.6;
      const r = 95 + rng() * 130;
      spots.push({ x: hero.x + Math.cos(a) * r, y: hero.y + Math.sin(a) * r, warnSec: 1.3 + 0.12 * i });
    }
    return { name: 'Falling Rocks', spots, radius: 46, damage: hit * 1.3 };
  }
  if (d < 190) return { name: 'Giant Stomp', spots: [{ x: mob.x, y: mob.y, warnSec: 1.6 }], radius: 175, damage: hit * 1.7 };
  const a = Math.atan2(hero.y - mob.y, hero.x - mob.x);
  return { name: 'Heavy Footfalls', spots: Array.from({ length: 6 }, (_, i) => ({ x: mob.x + Math.cos(a) * (90 + i * 92), y: mob.y + Math.sin(a) * (90 + i * 92), warnSec: 0.9 + i * 0.2 })), radius: 60, damage: hit * 1.4 };
}

export function cleanGiants(raw: unknown): GiantState {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  return { beaten: count(src.beaten), day: count(src.day) };
}

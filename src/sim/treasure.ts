import { TREASURE_SPOTS, type TreasureSpot } from '../data/treasure';
import type { Rng } from './rng';
import { ACT_IDS, type ActId, type MobEntity, type Vec2, type WorldTier } from './types';
import { createCompanyFoe, getFoeHpAtLevel, getGroundAt } from './wilds';

/** How close the hero must be to start digging. */
export const DIG_RANGE = 78;
export const DIG_SEC = 1.3;
/** Somebody else was after it too, this often. */
export const RIVALS_CHANCE = 0.5;

export function getTreasureSpot(act: ActId, maps: Partial<Record<ActId, string>>): TreasureSpot | null {
  return TREASURE_SPOTS[act].find((s) => s.id === maps[act]) ?? null;
}

/** A new map leads somewhere the hero can handle. Null while one is still unsolved. */
export function dealTreasureMap(act: ActId, maps: Partial<Record<ActId, string>>, heroLevel: number, rng: Rng): TreasureSpot | null {
  if (getTreasureSpot(act, maps)) return null;
  const spots = TREASURE_SPOTS[act];
  const safe = spots.filter((s) => getGroundAt(act, s).level <= heroLevel + 1);
  const pool = safe.length > 0 ? safe : [...spots].sort((a, b) => getGroundAt(act, a).level - getGroundAt(act, b).level).slice(0, 2);
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

export function sanitizeTreasureMaps(raw: unknown): Partial<Record<ActId, string>> {
  if (typeof raw !== 'object' || raw === null) return {};
  const maps = raw as Record<string, unknown>;
  const out: Partial<Record<ActId, string>> = {};
  for (const act of ACT_IDS) if (TREASURE_SPOTS[act].some((s) => s.id === maps[act])) out[act] = maps[act] as string;
  return out;
}

const RIVALS = {
  1: { kind: 'mill_mouse', name: 'Mouse with a Spade' },
  2: { kind: 'ruin_sprite', name: 'Sprite with a Spade' },
  3: { kind: 'saltglass_gull', name: 'Gull with a Spade' },
} as const;

/** Two rivals who followed the smell of fresh digging. Part of a surprise, so they never count toward the run. */
export function createRivals(act: ActId, spot: Vec2 & { id: string }, heroLevel: number, tier: WorldTier): MobEntity[] {
  const { level } = getGroundAt(act, spot);
  const { kind, name } = RIVALS[act];
  return [-1, 1].map((side, i) =>
    createCompanyFoe(
      {
        id: `${spot.id}-rival-${i + 1}`,
        kind,
        name,
        level,
        hp: getFoeHpAtLevel(act, level),
        at: { x: spot.x + side * 190, y: spot.y - 60 },
        extras: { eventId: spot.id, isSummon: true, wildRank: 'helper', aggroTimer: 12 },
      },
      heroLevel,
      tier,
    ),
  );
}

/** How many maps turn up. Chests have their own odds. */
export function rollMapDrop(mob: Pick<MobEntity, 'wildRank' | 'kind'>, rng: Rng): boolean {
  if (mob.kind === 'lantern_thief') return rng() < 0.25;
  return mob.wildRank === 'named' && rng() < 0.07;
}

import {
  ACT1_ROAD_CURVES,
  ACT2_ROAD_CURVES,
  SNAIL_CAST_DISMOUNT_COOLDOWN_SEC,
  SNAIL_CROP_FEED_ORDER,
  SNAIL_DISMOUNT_COOLDOWN_SEC,
  SNAIL_DUST_TREAT_COST,
  SNAIL_FEED_LINES,
  SNAIL_FEEDINGS_REQUIRED,
  SNAIL_NAME,
  SNAIL_OFFROAD_SPEED_BONUS,
  SNAIL_ROAD_SPEED_BONUS,
  SNAIL_ROAD_THRESHOLD_PX,
  type OverworldRoadCurve,
} from '../data/mount';
import { ACT3_ROAD_CURVES, COASTAL_GUST_MOUNT_BONUS, isInCoastalGustLane } from './act3World';
import type { ActId, SeedId, Vec2 } from './types';

export interface SnailMountState {
  feedings: number;
  unlocked: boolean;
  mounted: boolean;
  dismountCooldownSec: number;
}

export interface FeedSnailOptions {
  harvests: Partial<Record<SeedId, number>>;
  hearthDust: number;
}

export interface FeedSnailResult {
  ok: boolean;
  state: SnailMountState;
  usedCrop?: SeedId;
  dustSpent: number;
  justUnlocked: boolean;
  message: string;
}

interface RoadSegment {
  a: Vec2;
  b: Vec2;
}

const CURVE_SUBDIVISIONS = 12;

function sampleCurveSegments(curves: readonly OverworldRoadCurve[]): readonly RoadSegment[] {
  const segments: RoadSegment[] = [];
  for (const c of curves) {
    let prev: Vec2 = c.from;
    for (let i = 1; i <= CURVE_SUBDIVISIONS; i++) {
      const t = i / CURVE_SUBDIVISIONS;
      const u = 1 - t;
      const next: Vec2 = {
        x: u * u * c.from.x + 2 * u * t * c.bend.x + t * t * c.to.x,
        y: u * u * c.from.y + 2 * u * t * c.bend.y + t * t * c.to.y,
      };
      segments.push({ a: prev, b: next });
      prev = next;
    }
  }
  return segments;
}

const ACT1_ROAD_SEGMENTS = sampleCurveSegments(ACT1_ROAD_CURVES);
const ACT2_ROAD_SEGMENTS = sampleCurveSegments(ACT2_ROAD_CURVES);
const ACT3_ROAD_SEGMENTS = sampleCurveSegments(ACT3_ROAD_CURVES);

function distPointToSegmentSq(p: Vec2, a: Vec2, b: Vec2): number {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const lenSq = abx * abx + aby * aby;
  if (lenSq <= 1e-6) {
    const dx = p.x - a.x;
    const dy = p.y - a.y;
    return dx * dx + dy * dy;
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / lenSq));
  const cx = a.x + abx * t;
  const cy = a.y + aby * t;
  const dx = p.x - cx;
  const dy = p.y - cy;
  return dx * dx + dy * dy;
}

export function createDefaultSnailMountState(): SnailMountState {
  return {
    feedings: 0,
    unlocked: false,
    mounted: false,
    dismountCooldownSec: 0,
  };
}

/** Sanitizes persisted snail mount progress; runtime mounted/cooldown flags reset cleanly on load. */
export function sanitizeSnailMountState(raw: unknown): SnailMountState {
  if (!raw || typeof raw !== 'object') return createDefaultSnailMountState();
  const rec = raw as Record<string, unknown>;
  const rawFeedings =
    typeof rec.feedings === 'number' && Number.isFinite(rec.feedings)
      ? Math.max(0, Math.min(SNAIL_FEEDINGS_REQUIRED, Math.floor(rec.feedings)))
      : 0;
  const unlocked = Boolean(rec.unlocked) || rawFeedings >= SNAIL_FEEDINGS_REQUIRED;
  return {
    feedings: unlocked ? SNAIL_FEEDINGS_REQUIRED : rawFeedings,
    unlocked,
    mounted: false,
    dismountCooldownSec: 0,
  };
}

/**
 * Feeds Mossback to build friendship (3 feedings unlock the riding mount).
 * Prefers consuming 1 garden harvest crop; falls back to a 12 Hearth Dust Moss-Treat.
 */
export function feedSnail(state: SnailMountState, options: FeedSnailOptions): FeedSnailResult {
  if (state.unlocked || state.feedings >= SNAIL_FEEDINGS_REQUIRED) {
    return {
      ok: false,
      state: { ...state, feedings: SNAIL_FEEDINGS_REQUIRED, unlocked: true },
      dustSpent: 0,
      justUnlocked: false,
      message: `${SNAIL_NAME} is already your loyal riding snail! Press [Z] on the overworld road to mount up.`,
    };
  }

  let usedCrop: SeedId | undefined;
  for (const seedId of SNAIL_CROP_FEED_ORDER) {
    const qty = options.harvests[seedId] ?? 0;
    if (Number.isFinite(qty) && qty >= 1) {
      usedCrop = seedId;
      break;
    }
  }

  let dustSpent = 0;
  if (!usedCrop) {
    if (!Number.isFinite(options.hearthDust) || options.hearthDust < SNAIL_DUST_TREAT_COST) {
      return {
        ok: false,
        state,
        dustSpent: 0,
        justUnlocked: false,
        message: `Bring 1 harvested garden crop or ${SNAIL_DUST_TREAT_COST} Hearth Dust for a Moss-Treat to feed ${SNAIL_NAME}.`,
      };
    }
    dustSpent = SNAIL_DUST_TREAT_COST;
  }

  const nextFeedings = Math.min(SNAIL_FEEDINGS_REQUIRED, Math.max(0, Math.floor(state.feedings)) + 1);
  const justUnlocked = nextFeedings >= SNAIL_FEEDINGS_REQUIRED;
  const nextState: SnailMountState = {
    ...state,
    feedings: nextFeedings,
    unlocked: state.unlocked || justUnlocked,
  };

  return {
    ok: true,
    state: nextState,
    usedCrop,
    dustSpent,
    justUnlocked,
    message: SNAIL_FEED_LINES.stages[nextFeedings - 1],
  };
}

/** Riding snails stretch out on open overworld trails only—never indoors or in arenas. */
export function canMountInArea(areaId: string): boolean {
  return areaId === 'overworld' || areaId === 'act2_overworld' || areaId === 'act3_overworld';
}

export function toggleSnailMount(
  state: SnailMountState,
  areaId: string,
): { ok: boolean; state: SnailMountState; message: string } {
  if (!state.unlocked) {
    return {
      ok: false,
      state,
      message: `Befriend ${SNAIL_NAME} at camp first (${state.feedings}/${SNAIL_FEEDINGS_REQUIRED} treats).`,
    };
  }

  if (state.mounted) {
    return {
      ok: true,
      state: { ...state, mounted: false },
      message: `Hopped off ${SNAIL_NAME}.`,
    };
  }

  if (!canMountInArea(areaId)) {
    return {
      ok: false,
      state,
      message: `${SNAIL_NAME} refuses to squeeze indoors—mount up out on the overworld!`,
    };
  }

  if (state.dismountCooldownSec > 0) {
    const secs = state.dismountCooldownSec.toFixed(1);
    return {
      ok: false,
      state,
      message: `${SNAIL_NAME} is still tucking its shell back out (${secs}s).`,
    };
  }

  return {
    ok: true,
    state: { ...state, mounted: true },
    message: `Mounted ${SNAIL_NAME}! Follow the road for +${Math.round(SNAIL_ROAD_SPEED_BONUS * 100)}% speed.`,
  };
}

export function dismountSnailOnHit(state: SnailMountState): { knockedOff: boolean; state: SnailMountState } {
  if (!state.mounted) return { knockedOff: false, state };
  return {
    knockedOff: true,
    state: {
      ...state,
      mounted: false,
      dismountCooldownSec: Math.max(state.dismountCooldownSec, SNAIL_DISMOUNT_COOLDOWN_SEC),
    },
  };
}

export function dismountSnailOnCast(state: SnailMountState): { dismounted: boolean; state: SnailMountState } {
  if (!state.mounted) return { dismounted: false, state };
  return {
    dismounted: true,
    state: {
      ...state,
      mounted: false,
      dismountCooldownSec: Math.max(state.dismountCooldownSec, SNAIL_CAST_DISMOUNT_COOLDOWN_SEC),
    },
  };
}

export function tickSnailMount(state: SnailMountState, dt: number): SnailMountState {
  if (!Number.isFinite(dt) || dt <= 0 || state.dismountCooldownSec <= 0) return state;
  const nextCd = Math.max(0, state.dismountCooldownSec - dt);
  return {
    ...state,
    dismountCooldownSec: nextCd < 1e-6 ? 0 : nextCd,
  };
}

/** True when `pos` lies within `75px` of any main Act 1, Act 2, or Act 3 overworld trail segment. */
export function isPointOnOverworldRoad(act: ActId, pos: Vec2): boolean {
  const segments = act === 3 ? ACT3_ROAD_SEGMENTS : act === 2 ? ACT2_ROAD_SEGMENTS : ACT1_ROAD_SEGMENTS;
  const maxDistSq = SNAIL_ROAD_THRESHOLD_PX * SNAIL_ROAD_THRESHOLD_PX;
  for (const seg of segments) {
    if (distPointToSegmentSq(pos, seg.a, seg.b) <= maxDistSq) return true;
  }
  return false;
}

export function getSnailSpeedBonus(
  state: SnailMountState,
  act: ActId,
  pos: Vec2,
): { bonus: number; onRoad: boolean; inGust?: boolean } {
  if (!state.mounted) return { bonus: 0, onRoad: false };
  const onRoad = isPointOnOverworldRoad(act, pos);
  const inGust = act === 3 && isInCoastalGustLane(pos);
  const base = onRoad ? SNAIL_ROAD_SPEED_BONUS : SNAIL_OFFROAD_SPEED_BONUS;
  return {
    bonus: inGust ? base + COASTAL_GUST_MOUNT_BONUS : base,
    onRoad: onRoad || inGust,
    ...(inGust ? { inGust } : {}),
  };
}

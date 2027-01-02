import { canDyeDropFromChest, DYE_MAP, DYES, STARTER_DYE_IDS } from '../data/dyes';
import type { Rng } from './rng';
import type { ChestKind, DyeChannel, DyeId, DyeState, PersistentRpgState } from './types';

export function createDefaultDyeState(): DyeState {
  return {
    unlocked: [...STARTER_DYE_IDS],
    applied: {},
  };
}

/** Grants veteran saves a couple welcome dyes alongside starters so players can experiment immediately. */
export function getWelcomeDyes(progress: Pick<PersistentRpgState, 'act1Completed' | 'act2Completed'>): DyeId[] {
  const set = new Set<DyeId>(STARTER_DYE_IDS);
  if (progress.act1Completed) set.add('lantern_teal');
  if (progress.act2Completed) set.add('starlight_gold');
  return [...set];
}

export function sanitizeDyeState(
  raw: unknown,
  progress?: Pick<PersistentRpgState, 'act1Completed' | 'act2Completed'>,
): DyeState {
  const baseUnlocked = progress ? getWelcomeDyes(progress) : [...STARTER_DYE_IDS];
  if (!raw || typeof raw !== 'object') {
    return { unlocked: baseUnlocked, applied: {} };
  }
  const obj = raw as Record<string, unknown>;
  const unlockedSet = new Set<DyeId>(baseUnlocked);
  if (Array.isArray(obj.unlocked)) {
    for (const id of obj.unlocked) {
      if (typeof id === 'string' && id in DYE_MAP) unlockedSet.add(id as DyeId);
    }
  }
  const applied: Partial<Record<DyeChannel, DyeId>> = {};
  if (obj.applied && typeof obj.applied === 'object') {
    const rawApp = obj.applied as Record<string, unknown>;
    for (const ch of ['cloak', 'weapon', 'helm'] as const) {
      const val = rawApp[ch];
      if (typeof val === 'string' && val in DYE_MAP && unlockedSet.has(val as DyeId)) {
        applied[ch] = val as DyeId;
      }
    }
  }
  return { unlocked: [...unlockedSet], applied };
}

/** Rolls an unowned dye from a chest; returns null if all eligible dyes are already collected. */
export function rollNewDyeDrop(unlocked: readonly DyeId[], kind: ChestKind, rng: Rng): DyeId | null {
  const owned = new Set(unlocked);
  const eligible = DYES.filter((d) => !owned.has(d.id) && canDyeDropFromChest(d, kind));
  if (eligible.length === 0) return null;
  // Royal chests prefer rarer dyes first when available
  const preferred =
    kind === 'royal'
      ? eligible.filter((d) => d.source === 'royal' || d.source === 'brass')
      : eligible;
  const pool = preferred.length > 0 ? preferred : eligible;
  return pool[Math.floor(rng() * pool.length) % pool.length].id;
}

export function unlockDye(state: DyeState, dyeId: DyeId): DyeState {
  if (state.unlocked.includes(dyeId)) return state;
  return { ...state, unlocked: [...state.unlocked, dyeId] };
}

export function applyDyeToChannel(state: DyeState, channel: DyeChannel, dyeId: DyeId | null): DyeState {
  if (dyeId !== null && !state.unlocked.includes(dyeId)) return state;
  const nextApplied = { ...state.applied };
  if (dyeId === null) delete nextApplied[channel];
  else nextApplied[channel] = dyeId;
  return { ...state, applied: nextApplied };
}

export function applyDyeToAll(state: DyeState, dyeId: DyeId | null): DyeState {
  if (dyeId !== null && !state.unlocked.includes(dyeId)) return state;
  if (dyeId === null) return { ...state, applied: {} };
  return {
    ...state,
    applied: { cloak: dyeId, weapon: dyeId, helm: dyeId },
  };
}

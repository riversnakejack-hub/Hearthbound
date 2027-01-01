import { createStarterWeapon } from '../data/items';
import { createDefaultCampUpgrades, createDefaultCodex, createInitialBounties } from './bounties';
import { sanitizeRunSnapshot } from './runSnapshot';
import type { PersistentRpgState } from './types';

const STORAGE_KEY = 'hearthbound.save.v2';

export function createDefaultSaveState(): PersistentRpgState {
  return {
    version: 2,
    classId: 'hearth_warden',
    worldTier: 'cozy',
    level: 1,
    xp: 0,
    hearthDust: 15,
    activeTea: 'pine_classic',
    equipped: {
      weapon: createStarterWeapon(),
      helm: null,
      chest: null,
      boots: null,
      trinket: null,
    },
    bag: [],
    stash: [],
    lockedItemIds: [],
    talents: {},
    talentsByClass: {
      hearth_warden: {},
      ember_pyromancer: {},
      ironbark_knight: {},
    },
    spellMorphs: {},
    campUpgrades: createDefaultCampUpgrades(),
    bounties: createInitialBounties(),
    bountyCycleSeq: 1,
    codex: createDefaultCodex(),
    totalKills: 0,
    bossKills: 0,
    runsCleared: 0,
    act1Completed: false,
    act1FinaleSeen: false,
  };
}

export function loadRpgState(): PersistentRpgState {
  if (typeof window === 'undefined') return createDefaultSaveState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSaveState();
    const parsed = JSON.parse(raw) as Partial<PersistentRpgState>;
    if (parsed.version !== 2 || !parsed.equipped) return createDefaultSaveState();
    const defaults = createDefaultSaveState();
    const classId =
      parsed.classId === 'ember_pyromancer' || parsed.classId === 'ironbark_knight'
        ? parsed.classId
        : 'hearth_warden';
    const migratedByClass = {
      hearth_warden: parsed.talentsByClass?.hearth_warden ?? (parsed.talents ?? {}),
      ember_pyromancer: parsed.talentsByClass?.ember_pyromancer ?? {},
      ironbark_knight: parsed.talentsByClass?.ironbark_knight ?? {},
    };
    const worldTier =
      parsed.worldTier === 'adventurer' || parsed.worldTier === 'heroic' ? parsed.worldTier : 'cozy';
    return {
      ...defaults,
      ...parsed,
      classId,
      worldTier,
      level: typeof parsed.level === 'number' && Number.isFinite(parsed.level) && parsed.level >= 1 ? Math.floor(parsed.level) : defaults.level,
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) && parsed.xp >= 0 ? Math.floor(parsed.xp) : defaults.xp,
      hearthDust: typeof parsed.hearthDust === 'number' && Number.isFinite(parsed.hearthDust) && parsed.hearthDust >= 0 ? Math.floor(parsed.hearthDust) : defaults.hearthDust,
      activeTea: parsed.activeTea ?? defaults.activeTea,
      equipped: {
        weapon: parsed.equipped.weapon ?? null,
        helm: parsed.equipped.helm ?? null,
        chest: parsed.equipped.chest ?? null,
        boots: parsed.equipped.boots ?? null,
        trinket: parsed.equipped.trinket ?? null,
      },
      bag: Array.isArray(parsed.bag) ? parsed.bag : [],
      stash: Array.isArray(parsed.stash) ? parsed.stash : [],
      lockedItemIds: Array.isArray(parsed.lockedItemIds)
        ? parsed.lockedItemIds.filter((id): id is string => typeof id === 'string')
        : [],
      talents: migratedByClass[classId] ?? {},
      talentsByClass: migratedByClass,
      spellMorphs: parsed.spellMorphs ?? {},
      campUpgrades: { ...defaults.campUpgrades, ...(parsed.campUpgrades ?? {}) },
      bounties: Array.isArray(parsed.bounties) && parsed.bounties.length > 0 ? parsed.bounties : defaults.bounties,
      bountyCycleSeq: typeof parsed.bountyCycleSeq === 'number' ? parsed.bountyCycleSeq : defaults.bountyCycleSeq,
      codex: {
        killsByKind: parsed.codex?.killsByKind ?? {},
        discoveredEpics: Array.isArray(parsed.codex?.discoveredEpics) ? parsed.codex.discoveredEpics : [],
      },
      runsCleared: typeof parsed.runsCleared === 'number' ? parsed.runsCleared : 0,
      act1Completed: Boolean(parsed.act1Completed),
      act1FinaleSeen: Boolean(parsed.act1FinaleSeen),
      run: sanitizeRunSnapshot(parsed.run, worldTier),
    };
  } catch {
    return createDefaultSaveState();
  }
}

export function saveRpgState(state: PersistentRpgState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function clearRpgState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

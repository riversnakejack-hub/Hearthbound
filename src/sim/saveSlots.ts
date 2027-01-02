import { CLASSES } from '../data/classes';
import { createStarterGear } from '../data/items';
import { clearRpgState, createDefaultSaveState, loadRpgState, saveRpgState } from './save';
import { parseRpgSaveWithZod } from './saveSchema';
import type { ActId, ClassId, PersistentRpgState, WorldTier } from './types';

export const SAVE_SLOTS_STORAGE_KEY = 'hearthbound.slots.v1';
export const MAX_SAVE_SLOTS = 20;

export interface SaveSettings {
  /** When true, progress auto-saves as you play. When false, only manual saves (and optional Act-Clear autosave) write to disk. */
  autosaveEnabled: boolean;
  /** When true, defeating Marcus (Act 1) or Bellkeeper Sentinel (Act 2) automatically writes a named milestone checkpoint. */
  autosaveOnActClear: boolean;
}

export interface SaveSlotSummary {
  id: string;
  name: string;
  classId: ClassId;
  level: number;
  worldTier: WorldTier;
  activeAct: ActId;
  act1Completed: boolean;
  act2Completed: boolean;
  hearthDust: number;
  kettleBestFloor: number;
  savedAtMs: number;
  isActMilestone?: boolean;
}

export interface SaveSlotRecord extends SaveSlotSummary {
  data: PersistentRpgState;
}

export interface SaveVault {
  version: 1;
  activeSlotId: string | null;
  settings: SaveSettings;
  slots: SaveSlotRecord[];
}

export const DEFAULT_SAVE_SETTINGS: SaveSettings = {
  autosaveEnabled: true,
  autosaveOnActClear: true,
};

function sanitizeSlotName(raw: string, fallback: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim().slice(0, 36);
  return cleaned.length > 0 ? cleaned : fallback;
}

function makeSlotId(): string {
  return `slot-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function buildSlotSummary(
  id: string,
  name: string,
  state: PersistentRpgState,
  savedAtMs: number,
  isActMilestone?: boolean,
): SaveSlotRecord {
  return {
    id,
    name: sanitizeSlotName(name, `${CLASSES[state.classId].name} Save`),
    classId: state.classId,
    level: state.level,
    worldTier: state.worldTier,
    activeAct: state.activeAct,
    act1Completed: state.act1Completed,
    act2Completed: state.act2Completed,
    hearthDust: state.hearthDust,
    kettleBestFloor: state.deepKettle?.bestFloor ?? 0,
    savedAtMs,
    isActMilestone: isActMilestone || undefined,
    data: state,
  };
}

function hasMeaningfulProgress(state: PersistentRpgState): boolean {
  return (
    state.level > 1 ||
    state.bag.length > 0 ||
    state.stash.length > 0 ||
    state.hearthDust > 15 ||
    state.totalKills > 0 ||
    state.act1Completed ||
    state.act2Completed
  );
}

export function createEmptyVault(): SaveVault {
  return {
    version: 1,
    activeSlotId: null,
    settings: { ...DEFAULT_SAVE_SETTINGS },
    slots: [],
  };
}

function parseVaultObject(raw: unknown): SaveVault | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (obj.version !== 1 || !Array.isArray(obj.slots)) return null;
  const rawSettings = (obj.settings && typeof obj.settings === 'object' ? obj.settings : {}) as Record<string, unknown>;
  const settings: SaveSettings = {
    autosaveEnabled: typeof rawSettings.autosaveEnabled === 'boolean' ? rawSettings.autosaveEnabled : true,
    autosaveOnActClear: typeof rawSettings.autosaveOnActClear === 'boolean' ? rawSettings.autosaveOnActClear : true,
  };
  const defaults = createDefaultSaveState();
  const slots: SaveSlotRecord[] = [];
  const seenIds = new Set<string>();
  for (const item of obj.slots) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const id = typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : makeSlotId();
    if (seenIds.has(id)) continue;
    const parsedData = parseRpgSaveWithZod(rec.data, defaults);
    if (!parsedData) continue;
    seenIds.add(id);
    const savedAtMs =
      typeof rec.savedAtMs === 'number' && Number.isFinite(rec.savedAtMs) && rec.savedAtMs > 0
        ? Math.floor(rec.savedAtMs)
        : Date.now();
    const name = typeof rec.name === 'string' ? rec.name : `${CLASSES[parsedData.classId].name} Save`;
    slots.push(buildSlotSummary(id, name, parsedData, savedAtMs, rec.isActMilestone === true));
  }
  const rawActive = typeof obj.activeSlotId === 'string' ? obj.activeSlotId : null;
  const activeSlotId = rawActive && slots.some((s) => s.id === rawActive) ? rawActive : slots[0]?.id ?? null;
  return {
    version: 1,
    activeSlotId,
    settings,
    slots: slots.slice(0, MAX_SAVE_SLOTS),
  };
}

export function loadSaveVault(): SaveVault {
  if (typeof window === 'undefined') return createEmptyVault();
  try {
    const raw = window.localStorage.getItem(SAVE_SLOTS_STORAGE_KEY);
    if (raw) {
      const parsed = parseVaultObject(JSON.parse(raw));
      if (parsed) return parsed;
    }
  } catch {
    // Fall through to legacy migration
  }
  // One-time seamless migration of an existing hearthbound.save.v2 save into Slot 1
  const legacy = loadRpgState();
  if (hasMeaningfulProgress(legacy)) {
    const migratedSlot = buildSlotSummary('slot-main', 'Main Expedition', legacy, Date.now());
    const vault: SaveVault = {
      version: 1,
      activeSlotId: migratedSlot.id,
      settings: { ...DEFAULT_SAVE_SETTINGS },
      slots: [migratedSlot],
    };
    saveSaveVault(vault);
    return vault;
  }
  return createEmptyVault();
}

export function saveSaveVault(vault: SaveVault): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVE_SLOTS_STORAGE_KEY, JSON.stringify(vault));
  } catch {
    // Ignore storage quota errors
  }
}

export function getActiveSaveSlot(vault: SaveVault): SaveSlotRecord | null {
  if (!vault.activeSlotId) return null;
  return vault.slots.find((s) => s.id === vault.activeSlotId) ?? null;
}

export function createFreshCharacterState(classId: ClassId, worldTier: WorldTier): PersistentRpgState {
  const fresh = createDefaultSaveState();
  fresh.classId = classId;
  fresh.equipped = createStarterGear(classId);
  fresh.worldTier = worldTier;
  return fresh;
}

/** Creates a brand-new Level 1 named character save slot, activates it, and mirrors to hearthbound.save.v2. */
export function createNewCharacterSlot(params: {
  name: string;
  classId: ClassId;
  worldTier: WorldTier;
  nowMs?: number;
}): { vault: SaveVault; slot: SaveSlotRecord } {
  const vault = loadSaveVault();
  const state = createFreshCharacterState(params.classId, params.worldTier);
  const defaultName = `${CLASSES[params.classId].name} (${params.worldTier[0].toUpperCase()}${params.worldTier.slice(1)})`;
  const slot = buildSlotSummary(makeSlotId(), sanitizeSlotName(params.name, defaultName), state, params.nowMs ?? Date.now());
  const nextSlots = [slot, ...vault.slots].slice(0, MAX_SAVE_SLOTS);
  const nextVault: SaveVault = {
    ...vault,
    activeSlotId: slot.id,
    slots: nextSlots,
  };
  saveSaveVault(nextVault);
  saveRpgState(state);
  return { vault: nextVault, slot };
}

/**
 * Saves the live game state to the active slot (and mirrors hearthbound.save.v2).
 * If `force` is false and `autosaveEnabled` is false, this is a no-op so manual-save players keep their checkpoint.
 */
export function saveToActiveSlot(
  state: PersistentRpgState,
  opts?: { force?: boolean; customName?: string; nowMs?: number },
): { saved: boolean; vault: SaveVault; slot: SaveSlotRecord | null } {
  const vault = loadSaveVault();
  const force = opts?.force === true;
  if (!force && !vault.settings.autosaveEnabled) {
    return { saved: false, vault, slot: getActiveSaveSlot(vault) };
  }
  const nowMs = opts?.nowMs ?? Date.now();
  const active = getActiveSaveSlot(vault);
  const id = active?.id ?? makeSlotId();
  const name = opts?.customName
    ? sanitizeSlotName(opts.customName, active?.name ?? `${CLASSES[state.classId].name} Save`)
    : active?.name ?? `${CLASSES[state.classId].name} Save`;
  const updated = buildSlotSummary(id, name, state, nowMs, active?.isActMilestone);
  const remaining = vault.slots.filter((s) => s.id !== id);
  const nextVault: SaveVault = {
    ...vault,
    activeSlotId: id,
    slots: [updated, ...remaining].slice(0, MAX_SAVE_SLOTS),
  };
  saveSaveVault(nextVault);
  saveRpgState(state);
  return { saved: true, vault: nextVault, slot: updated };
}

/** Saves a named checkpoint snapshot (e.g. "Before Heroic Marcus" or "Main · Act 1 Complete"). */
export function saveAsNamedSlot(
  state: PersistentRpgState,
  rawName: string,
  opts?: { isActMilestone?: boolean; makeActive?: boolean; nowMs?: number },
): { vault: SaveVault; slot: SaveSlotRecord } {
  const vault = loadSaveVault();
  const nowMs = opts?.nowMs ?? Date.now();
  const name = sanitizeSlotName(rawName, `${CLASSES[state.classId].name} Snapshot`);
  // If an Act Milestone with this exact name already exists, update it in place to prevent spam
  const existingMilestone = opts?.isActMilestone
    ? vault.slots.find((s) => s.isActMilestone && s.name === name)
    : undefined;
  const id = existingMilestone?.id ?? makeSlotId();
  const slot = buildSlotSummary(id, name, state, nowMs, opts?.isActMilestone);
  const others = vault.slots.filter((s) => s.id !== id);
  const nextVault: SaveVault = {
    ...vault,
    activeSlotId: opts?.makeActive ? id : vault.activeSlotId ?? id,
    slots: [slot, ...others].slice(0, MAX_SAVE_SLOTS),
  };
  saveSaveVault(nextVault);
  if (opts?.makeActive || !vault.activeSlotId) {
    saveRpgState(state);
  }
  return { vault: nextVault, slot };
}

/** Triggered right when Marcus (Act 1) or Bellkeeper Sentinel (Act 2) falls. */
export function autosaveActCompletion(
  state: PersistentRpgState,
  actNumber: ActId,
  nowMs?: number,
): { saved: boolean; vault: SaveVault; milestoneName: string | null } {
  const vault = loadSaveVault();
  if (!vault.settings.autosaveOnActClear) {
    return { saved: false, vault, milestoneName: null };
  }
  const active = getActiveSaveSlot(vault);
  const baseName = (active?.name ?? `${CLASSES[state.classId].name}`).replace(/\s*·\s*Act [12] Complete$/, '');
  const milestoneName = `${baseName} · Act ${actNumber} Complete`;
  // Always update the active slot AND create/refresh the named Act Complete milestone snapshot
  saveToActiveSlot(state, { force: true, nowMs });
  const { vault: nextVault } = saveAsNamedSlot(state, milestoneName, {
    isActMilestone: true,
    makeActive: false,
    nowMs,
  });
  return { saved: true, vault: nextVault, milestoneName };
}

/** Activates a chosen save slot and mirrors its data into hearthbound.save.v2 for the canvas to mount. */
export function loadSlotIntoActive(slotId: string): { vault: SaveVault; slot: SaveSlotRecord | null } {
  const vault = loadSaveVault();
  const slot = vault.slots.find((s) => s.id === slotId) ?? null;
  if (!slot) return { vault, slot: null };
  const nextVault: SaveVault = {
    ...vault,
    activeSlotId: slot.id,
  };
  saveSaveVault(nextVault);
  saveRpgState(slot.data);
  return { vault: nextVault, slot };
}

export function renameSaveSlot(slotId: string, newName: string): SaveVault {
  const vault = loadSaveVault();
  const nextSlots = vault.slots.map((s) =>
    s.id === slotId ? { ...s, name: sanitizeSlotName(newName, s.name) } : s,
  );
  const nextVault: SaveVault = { ...vault, slots: nextSlots };
  saveSaveVault(nextVault);
  return nextVault;
}

export function deleteSaveSlot(slotId: string): SaveVault {
  const vault = loadSaveVault();
  const nextSlots = vault.slots.filter((s) => s.id !== slotId);
  const nextActiveId =
    vault.activeSlotId === slotId ? nextSlots[0]?.id ?? null : vault.activeSlotId;
  const nextVault: SaveVault = {
    ...vault,
    activeSlotId: nextActiveId,
    slots: nextSlots,
  };
  saveSaveVault(nextVault);
  const nextActive = nextSlots.find((s) => s.id === nextActiveId);
  if (nextActive) saveRpgState(nextActive.data);
  else clearRpgState();
  return nextVault;
}

export function updateSaveSettings(patch: Partial<SaveSettings>): SaveVault {
  const vault = loadSaveVault();
  const nextVault: SaveVault = {
    ...vault,
    settings: {
      ...vault.settings,
      ...patch,
    },
  };
  saveSaveVault(nextVault);
  return nextVault;
}

export function formatSavedAgo(savedAtMs: number, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - savedAtMs) / 1000));
  if (diffSec < 15) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

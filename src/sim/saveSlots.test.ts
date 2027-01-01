import { beforeEach, describe, expect, it } from 'vitest';
import { createDefaultSaveState, loadRpgState, saveRpgState } from './save';
import {
  autosaveActCompletion,
  createNewCharacterSlot,
  deleteSaveSlot,
  formatSavedAgo,
  loadSaveVault,
  loadSlotIntoActive,
  renameSaveSlot,
  saveAsNamedSlot,
  saveToActiveSlot,
  updateSaveSettings,
} from './saveSlots';

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const mock = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
  };
  (globalThis as unknown as { window: { localStorage: typeof mock } }).window = { localStorage: mock };
  return store;
}

describe('Multi-Slot Named Save Manager & Autosave', () => {
  beforeEach(() => {
    installMemoryLocalStorage();
  });

  it('migrates an existing v2 save seamlessly into Slot 1 without losing progress', () => {
    const existing = createDefaultSaveState();
    existing.level = 20;
    existing.classId = 'ironbark_knight';
    existing.worldTier = 'adventurer';
    existing.hearthDust = 4506;
    saveRpgState(existing);

    const vault = loadSaveVault();
    expect(vault.slots).toHaveLength(1);
    expect(vault.slots[0].name).toBe('Main Expedition');
    expect(vault.slots[0].level).toBe(20);
    expect(vault.slots[0].classId).toBe('ironbark_knight');
    expect(vault.slots[0].hearthDust).toBe(4506);
    expect(vault.activeSlotId).toBe(vault.slots[0].id);
  });

  it('starts each new named character at Level 1 with its chosen class & starting World Tier without touching existing saves', () => {
    const main = createDefaultSaveState();
    main.level = 20;
    main.hearthDust = 3000;
    saveRpgState(main);
    const migrated = loadSaveVault();
    const mainId = migrated.slots[0].id;

    const { vault, slot } = createNewCharacterSlot({
      name: 'Adventurer Pyro',
      classId: 'ember_pyromancer',
      worldTier: 'adventurer',
    });

    expect(vault.slots).toHaveLength(2);
    expect(slot.name).toBe('Adventurer Pyro');
    expect(slot.level).toBe(1);
    expect(slot.classId).toBe('ember_pyromancer');
    expect(slot.worldTier).toBe('adventurer');
    expect(slot.hearthDust).toBe(15);
    expect(vault.activeSlotId).toBe(slot.id);

    // Original Lv 20 save stays completely intact and reloadable
    const reloaded = loadSlotIntoActive(mainId);
    expect(reloaded.slot?.level).toBe(20);
    expect(reloaded.slot?.hearthDust).toBe(3000);
  });

  it('honors manual-save mode when autosave is OFF and still allows forced manual save & Save As snapshots', () => {
    const { slot } = createNewCharacterSlot({
      name: 'Knight Run',
      classId: 'ironbark_knight',
      worldTier: 'heroic',
    });
    updateSaveSettings({ autosaveEnabled: false });

    const progressed = { ...slot.data, level: 4, hearthDust: 120 };
    const autoAttempt = saveToActiveSlot(progressed, { force: false });
    expect(autoAttempt.saved).toBe(false);
    expect(loadSaveVault().slots[0].level).toBe(1);

    const manualAttempt = saveToActiveSlot(progressed, { force: true });
    expect(manualAttempt.saved).toBe(true);
    expect(loadSaveVault().slots[0].level).toBe(4);

    const { vault: afterSnap, slot: snap } = saveAsNamedSlot(progressed, 'Before Marcus');
    expect(afterSnap.slots).toHaveLength(2);
    expect(snap.name).toBe('Before Marcus');

    const renamed = renameSaveSlot(snap.id, 'Pre-Marcus Checkpoint');
    expect(renamed.slots.find((s) => s.id === snap.id)?.name).toBe('Pre-Marcus Checkpoint');

    const afterDelete = deleteSaveSlot(snap.id);
    expect(afterDelete.slots).toHaveLength(1);
  });

  it('creates an Act Complete milestone autosave when autosaveOnActClear is ON and respects OFF', () => {
    const { slot } = createNewCharacterSlot({
      name: 'Warden Journey',
      classId: 'hearth_warden',
      worldTier: 'adventurer',
    });
    const cleared = { ...slot.data, level: 9, act1Completed: true };

    updateSaveSettings({ autosaveOnActClear: false });
    expect(autosaveActCompletion(cleared, 1).saved).toBe(false);

    updateSaveSettings({ autosaveOnActClear: true });
    const res = autosaveActCompletion(cleared, 1);
    expect(res.saved).toBe(true);
    expect(res.milestoneName).toBe('Warden Journey · Act 1 Complete');
    expect(res.vault.slots.some((s) => s.name === 'Warden Journey · Act 1 Complete' && s.isActMilestone)).toBe(true);
    expect(formatSavedAgo(1000, 1000)).toBe('Just now');
    expect(formatSavedAgo(1000, 126_000)).toBe('2m ago');
  });

  it('promotes the next slot when deleting the active slot and clears legacy v2 when deleting the last slot', () => {
    const first = createNewCharacterSlot({
      name: 'First Hero',
      classId: 'hearth_warden',
      worldTier: 'cozy',
    });
    const second = createNewCharacterSlot({
      name: 'Second Hero',
      classId: 'ember_pyromancer',
      worldTier: 'adventurer',
    });
    expect(second.vault.activeSlotId).toBe(second.slot.id);

    // Deleting the active second slot promotes First Hero and mirrors it to v2
    const afterDeleteActive = deleteSaveSlot(second.slot.id);
    expect(afterDeleteActive.slots).toHaveLength(1);
    expect(afterDeleteActive.activeSlotId).toBe(first.slot.id);
    expect(loadRpgState().classId).toBe('hearth_warden');

    // Deleting the last remaining slot leaves an empty vault and clears v2 cleanly
    const afterDeleteLast = deleteSaveSlot(first.slot.id);
    expect(afterDeleteLast.slots).toHaveLength(0);
    expect(afterDeleteLast.activeSlotId).toBeNull();
    expect(loadSaveVault().slots).toHaveLength(0);
    expect(loadRpgState().level).toBe(1);
  });
});

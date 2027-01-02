import { describe, expect, it } from 'vitest';
import { ALL_LOOKS, EXTRA_TRANSMOGS } from '../data/epicLooks';
import { ACT1_CHASE_EPICS } from '../data/items';
import { createDefaultSaveState } from './save';
import { parseRpgSaveWithZod } from './saveSchema';
import { getUnlockedTransmogs, resolveDisplayedLooks, sanitizeTransmog } from './transmog';

describe('Wardrobe & Transmog system', () => {
  it('unlocks Chase Epics from Codex plus class robes, heavy plate, crowns, and trails by level/acts', () => {
    const lv1 = createDefaultSaveState();
    expect(getUnlockedTransmogs(lv1)).toEqual([]);

    const lv20 = {
      ...lv1,
      level: 20,
      act1Completed: true,
      act2Completed: true,
      nightfallKills: 50,
      deepKettle: { bestFloor: 10, totalFloorsCleared: 10 },
      jokeLevel: { portalUnlocked: true, clears: 1, bestClearSec: 42 },
      classQuests: {
        hearth_warden: { accepted: true, stage: 3, progress: 0, completed: true },
        ember_pyromancer: { accepted: true, stage: 3, progress: 0, completed: true },
        ironbark_knight: { accepted: true, stage: 3, progress: 0, completed: true },
      },
      codex: { ...lv1.codex, discoveredEpics: [ACT1_CHASE_EPICS[0].name] },
    };
    const unlocked = getUnlockedTransmogs(lv20);
    expect(unlocked).toContain('bramble_echo');
    for (const id of Object.keys(EXTRA_TRANSMOGS)) {
      expect(unlocked, id).toContain(id);
    }
  });

  it('applies Wardrobe overrides over equipped gear and respects hide/none cleanly', () => {
    const base = createDefaultSaveState();
    const unlocked = getUnlockedTransmogs({ ...base, level: 20, act1Completed: true, act2Completed: true });

    const shown = resolveDisplayedLooks(
      base.equipped,
      { weapon: 'tmog_solaris_blade', chest: 'tmog_cinder_robes', helm: 'tmog_hearth_crown', boots: 'none' },
      unlocked,
      true,
    );
    expect(shown.weapon).toBe('tmog_solaris_blade');
    expect(shown.chest).toBe('tmog_cinder_robes');
    expect(shown.helm).toBe('tmog_hearth_crown');
    expect(shown.boots).toBeUndefined();

    expect(resolveDisplayedLooks(base.equipped, { chest: 'tmog_cinder_robes' }, unlocked, false)).toEqual({});
  });

  it('sanitizes transmog maps safely through Zod save migration', () => {
    expect(sanitizeTransmog({ chest: 'tmog_bulwark_plate', weapon: 'tmog_hearth_crown', helm: 'bad_id', boots: 'none' })).toEqual({
      chest: 'tmog_bulwark_plate',
      boots: 'none',
    });
    expect(Object.keys(ALL_LOOKS).length).toBeGreaterThanOrEqual(28);

    const saved = { ...createDefaultSaveState(), transmog: { chest: 'tmog_cinder_robes', helm: 'tmog_antler_greathelm' } };
    const parsed = parseRpgSaveWithZod(saved, createDefaultSaveState())!;
    expect(parsed.transmog).toEqual({ chest: 'tmog_cinder_robes', helm: 'tmog_antler_greathelm' });
  });
});

import { describe, expect, it } from 'vitest';
import { createStarterWeapon } from '../data/items';
import { createDefaultSaveState } from './save';
import { parseRpgSaveWithZod } from './saveSchema';

describe('Zod Save Validation & Act 2 Migration', () => {
  it('migrates legacy Act 1 v2 saves cleanly with Act 2 defaults intact', () => {
    const defaults = createDefaultSaveState();
    const legacyV2 = {
      version: 2,
      classId: 'ember_pyromancer',
      worldTier: 'heroic',
      level: 15,
      xp: 4948,
      hearthDust: 1711,
      equipped: {
        weapon: createStarterWeapon(),
        helm: null,
        chest: null,
        boots: null,
        trinket: null,
      },
      bag: [createStarterWeapon()],
      act1Completed: true,
    };

    const parsed = parseRpgSaveWithZod(legacyV2, defaults);
    expect(parsed).not.toBeNull();
    expect(parsed?.level).toBe(15);
    expect(parsed?.hearthDust).toBe(1711);
    expect(parsed?.classId).toBe('ember_pyromancer');
    expect(parsed?.worldTier).toBe('heroic');
    expect(parsed?.activeAct).toBe(1);
    expect(parsed?.sunkenBrass).toBe(0);
    expect(parsed?.act2Completed).toBe(false);
    expect(parsed?.stash).toEqual([]);
    expect(parsed?.bag).toHaveLength(1);
  });

  it('sanitizes invalid numbers, corrupt bag entries, and unknown classes without wiping progress', () => {
    const defaults = createDefaultSaveState();
    const messy = {
      version: 2,
      classId: 'bogus_class',
      worldTier: 'nightmare',
      level: -5,
      xp: null,
      hearthDust: Number.NaN,
      sunkenBrass: 42.9,
      equipped: {
        weapon: createStarterWeapon(),
        helm: { broken: true },
        chest: null,
        boots: null,
        trinket: null,
      },
      bag: [createStarterWeapon(), { corrupt: 'item' }],
      lockedItemIds: ['starter-hearth-blade', 123, null],
    };

    const parsed = parseRpgSaveWithZod(messy, defaults);
    expect(parsed).not.toBeNull();
    expect(parsed?.classId).toBe('hearth_warden');
    expect(parsed?.worldTier).toBe('cozy');
    expect(parsed?.level).toBe(1);
    expect(parsed?.xp).toBe(0);
    expect(parsed?.hearthDust).toBe(defaults.hearthDust);
    expect(parsed?.sunkenBrass).toBe(42);
    expect(parsed?.equipped.helm).toBeNull();
    expect(parsed?.bag).toHaveLength(1);
    expect(parsed?.lockedItemIds).toEqual(['starter-hearth-blade']);
  });

  it('returns null for wrong version or non-object payloads', () => {
    const defaults = createDefaultSaveState();
    expect(parseRpgSaveWithZod({ version: 1 }, defaults)).toBeNull();
    expect(parseRpgSaveWithZod('not-an-object', defaults)).toBeNull();
    expect(parseRpgSaveWithZod(null, defaults)).toBeNull();
  });
});

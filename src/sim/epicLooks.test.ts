import { describe, expect, it } from 'vitest';
import { EPIC_LOOKS } from '../data/epicLooks';
import { ALL_CHASE_EPICS } from '../data/items';
import { createDefaultSaveState } from './save';
import { parseRpgSaveWithZod } from './saveSchema';

describe('epics you can see', () => {
  it('gives every Chase Epic a look for the slot it is worn in', () => {
    for (const epic of ALL_CHASE_EPICS) {
      expect(EPIC_LOOKS[epic.passiveId], epic.name).toBeDefined();
      expect(EPIC_LOOKS[epic.passiveId].slot, epic.name).toBe(epic.slot);
    }
  });

  it('is on for saves from before it existed, and stays off once switched off', () => {
    const { showEpicLooks: _gone, ...old } = createDefaultSaveState();
    expect(parseRpgSaveWithZod(old, createDefaultSaveState())!.showEpicLooks).toBe(true);
    expect(parseRpgSaveWithZod({ ...old, showEpicLooks: false }, createDefaultSaveState())!.showEpicLooks).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { blendHeroSpriteTint, DYES, STARTER_DYE_IDS } from '../data/dyes';
import { createRng } from './rng';
import {
  applyDyeToAll,
  applyDyeToChannel,
  createDefaultDyeState,
  rollNewDyeDrop,
  sanitizeDyeState,
  unlockDye,
} from './dyes';

describe('Dyes at Orin’s Forge (Roadmap K)', () => {
  it('starts with starter dyes unlocked and grants veteran welcome dyes when migrating old saves', () => {
    const fresh = createDefaultDyeState();
    expect(fresh.unlocked).toEqual([...STARTER_DYE_IDS]);
    expect(fresh.applied).toEqual({});

    const migrated = sanitizeDyeState(undefined, { act1Completed: true, act2Completed: true });
    expect(migrated.unlocked).toContain('hearth_amber');
    expect(migrated.unlocked).toContain('pine_moss');
    expect(migrated.unlocked).toContain('lantern_teal');
    expect(migrated.unlocked).toContain('starlight_gold');
  });

  it('drops only unowned dyes eligible for the chest kind and returns null once all are collected', () => {
    const rng = createRng(42);
    let state = createDefaultDyeState();

    // Wooden chest drops a 'chest' tier unowned dye
    const drop1 = rollNewDyeDrop(state.unlocked, 'wooden', rng);
    expect(drop1).not.toBeNull();
    expect(state.unlocked).not.toContain(drop1);
    state = unlockDye(state, drop1!);

    // Royal chest prefers rare/brass dyes when available
    const drop2 = rollNewDyeDrop(state.unlocked, 'royal', rng);
    expect(drop2).not.toBeNull();
    expect(state.unlocked).not.toContain(drop2);

    // Once all 12 dyes are owned, no duplicate drop is rolled
    const allIds = DYES.map((d) => d.id);
    expect(rollNewDyeDrop(allIds, 'royal', rng)).toBeNull();
  });

  it('applies dyes per channel or across all channels only when unlocked and blends hero tint safely', () => {
    let state = createDefaultDyeState();
    // Locked dye cannot be applied
    const rejected = applyDyeToChannel(state, 'cloak', 'abyssal_amethyst');
    expect(rejected.applied.cloak).toBeUndefined();

    // Unlocked dye applies cleanly
    state = applyDyeToChannel(state, 'cloak', 'hearth_amber');
    expect(state.applied.cloak).toBe('hearth_amber');

    state = applyDyeToAll(state, 'pine_moss');
    expect(state.applied).toEqual({ cloak: 'pine_moss', weapon: 'pine_moss', helm: 'pine_moss' });

    state = applyDyeToAll(state, null);
    expect(state.applied).toEqual({});

    // Sprite tint blend keeps brightness readable (never crushes dark colors to black)
    const blended = blendHeroSpriteTint(0x525b6e, 0.48);
    expect((blended >> 16) & 0xff).toBeGreaterThan(150);
  });
});

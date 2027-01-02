import { describe, expect, it } from 'vitest';
import { DEEDS } from '../data/deeds';
import { getDeedCount, getFightDeeds, recordDeeds, sanitizeDeeds, wearTitle } from './deeds';
import { createDefaultSaveState } from './save';
import { parseRpgSaveWithZod } from './saveSchema';

const marcus = { kind: 'marcus_rattlesnake', tier: 'actboss' } as const;

describe('deeds and titles', () => {
  it('starts a new hero with none', () => {
    const save = createDefaultSaveState();
    expect(recordDeeds(save).fresh).toEqual([]);
    expect(recordDeeds(save).deeds).toBe(save.deeds);
  });

  it('can be won, every one of them', () => {
    const inFights = [
      ...getFightDeeds({ kind: 'grumble_bear', tier: 'miniboss' }, 'cozy', true),
      ...getFightDeeds(marcus, 'heroic', true, true),
      ...getFightDeeds({ kind: 'bellkeeper_sentinel', tier: 'actboss' }, 'heroic', true, true),
      ...getFightDeeds({ kind: 'old_barnacle_king', tier: 'actboss' }, 'heroic', true),
    ];
    for (const deed of DEEDS.filter((d) => !d.soon)) expect(inFights.includes(deed.id) || getDeedCount(createDefaultSaveState(), deed.id) !== null, deed.id).toBe(true);
  });

  it('asks for a clean win, and for more than Cozy against act bosses', () => {
    expect(getFightDeeds(marcus, 'cozy', true)).toEqual([]);
    expect(getFightDeeds(marcus, 'adventurer', true)).toEqual(['untouched_marcus']);
    expect(getFightDeeds(marcus, 'adventurer', false)).toEqual([]);
    expect(getFightDeeds(marcus, 'heroic', false)).toEqual(['heroic_marcus']);
    expect(getFightDeeds({ kind: 'bramble_boar', tier: 'miniboss', wildRank: 'named' }, 'heroic', true)).toEqual([]);
  });

  it('counts from the save, once', () => {
    const save = { ...createDefaultSaveState(), totalKills: 999 };
    expect(getDeedCount(save, 'broom')).toEqual({ have: 999, need: 1000 });
    save.totalKills = 1400;
    expect(getDeedCount(save, 'broom')).toEqual({ have: 1000, need: 1000 });
    const { deeds, fresh } = recordDeeds(save, ['nimble']);
    expect(fresh.map((d) => d.id)).toEqual(['nimble', 'broom']);
    expect(recordDeeds({ ...save, deeds }, ['nimble']).fresh).toEqual([]);
  });

  it('wears only what was earned, and takes it off again', () => {
    const deeds = { done: ['broom' as const], title: null };
    expect(wearTitle(deeds, 'nimble')).toBe(deeds);
    const worn = wearTitle(deeds, 'broom');
    expect(worn.title).toBe('broom');
    expect(wearTitle(worn, 'broom').title).toBeNull();
  });

  it('survives a reload, an older save and a broken one', () => {
    const defaults = createDefaultSaveState();
    const load = (save: object) => parseRpgSaveWithZod(JSON.parse(JSON.stringify(save)), defaults)!.deeds;
    expect(load({ ...defaults, deeds: { done: ['broom'], title: 'broom' } })).toEqual({ done: ['broom'], title: 'broom' });
    expect(load({ ...defaults, deeds: undefined })).toEqual({ done: [], title: null });
    expect(sanitizeDeeds({ done: ['made_up', 'broom', 3], title: 'nimble' })).toEqual({ done: ['broom'], title: null });
    expect(sanitizeDeeds({ done: 'broom' })).toEqual({ done: [], title: null });
  });
});

import { describe, expect, it } from 'vitest';
import { ALL_INTERIOR_SPECS } from '../render/areaRuntime';
import { createDefaultSaveState } from '../sim/save';
import { parseRpgSaveWithZod } from '../sim/saveSchema';
import { RUNE_SONGS } from '../data/relics';
import { getRuneSong } from '../sim/relics';
import { dressUp, HEROES, makeStartingSave, readPreset, STARTS, TIERS } from './startingPoints';

describe('starting points for tests', () => {
  it('reads name, tier, hero and speed from the address', () => {
    expect(readPreset('?preset=act1-boss-adventurer')).toMatchObject({ name: 'act1-boss-adventurer', tier: 'adventurer', classId: 'hearth_warden', speed: 1, start: { boss: 'marcus_rattlesnake' } });
    expect(readPreset('?preset=act2-entry-heroic&hero=knight&speed=2')).toMatchObject({ tier: 'heroic', classId: 'ironbark_knight', speed: 2, start: { act: 2, level: 9 } });
    expect(readPreset('?preset=king')).toMatchObject({ tier: 'cozy', start: { act: 3 } });
  });

  it('turns nonsense down', () => {
    for (const s of ['', '?preset=', '?preset=moon', '?preset=toString-heroic']) expect(readPreset(s)).toBeNull();
    expect(readPreset('?preset=king&speed=900&hero=constructor')).toMatchObject({ speed: 1, classId: 'hearth_warden' });
  });

  it('makes a save the game accepts for every start, hero and tier', () => {
    for (const start of Object.values(STARTS)) {
      if (start.area) expect(['overworld', 'act2_overworld', 'act3_overworld', ...Object.keys(ALL_INTERIOR_SPECS)]).toContain(start.area);
      for (const classId of Object.values(HEROES)) {
        for (const tier of TIERS) {
          const save = makeStartingSave(classId, tier, start);
          const read = parseRpgSaveWithZod(JSON.parse(JSON.stringify(save)), createDefaultSaveState());
          expect(read).toMatchObject({ classId, worldTier: tier, level: start.level, activeAct: start.act, talents: save.talents });
          if (start.level > 1) expect(Object.values(read!.equipped).every(Boolean)).toBe(true);
        }
      }
    }
  });

  it('can wear any song, pair, set and rare to try it out', () => {
    const fresh = () => makeStartingSave('ironbark_knight', 'cozy', { act: 3, level: 20, gearLevel: 26 });
    for (const song of RUNE_SONGS) {
      const save = fresh();
      expect(dressUp(save, `song:${song.id}`)).toBe(true);
      expect(getRuneSong(save.equipped)?.id).toBe(song.id);
    }
    const save = fresh();
    expect(dressUp(save, 'rare:knight_ebb_cleaver')).toBe(true);
    expect(save.equipped.weapon?.spellPower).toBe('knight_ebb_cleaver');
    expect(dressUp(save, 'rare:pyro_hot_coals')).toBe(false);
    expect(dressUp(save, 'song:no_such_song')).toBe(false);
  });
});

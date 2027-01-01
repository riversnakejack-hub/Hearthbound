import { describe, expect, it } from 'vitest';
import { EPIC_LOOKS } from '../data/epicLooks';
import {
  buildKettleFloorEncounter,
  canStartAtKettleFloor,
  getKettleFloorScaling,
  getUnlockedKettleCheckpoints,
  isKettleBossFloor,
  KETTLE_MUTATORS,
  sanitizeDeepKettle,
} from './deepKettle';
import { generateSmartLootItem, getBossPityBonus, rollItemRarity } from './loot';
import { createRng } from './rng';
import { createDefaultSaveState } from './save';
import { parseRpgSaveWithZod } from './saveSchema';

describe('The Deep Kettle (Endless Dungeon) + Boss Pity + 3 New Boss Epics', () => {
  it('scales floor toughness & rewards endlessly and spawns a traited Boss every 5th floor', () => {
    expect(KETTLE_MUTATORS.length).toBeGreaterThanOrEqual(5);
    expect(isKettleBossFloor(4)).toBe(false);
    expect(isKettleBossFloor(5)).toBe(true);
    expect(isKettleBossFloor(10)).toBe(true);

    const s1 = getKettleFloorScaling(1);
    const s10 = getKettleFloorScaling(10);
    expect(s10.hpMult).toBeGreaterThan(s1.hpMult);
    expect(s10.magicFindBonus).toBeGreaterThan(s1.magicFindBonus);
    expect(s10.grantsKeepsake).toBe(true);
    expect(s1.grantsKeepsake).toBe(false);

    const f1 = buildKettleFloorEncounter({ floor: 1, heroLevel: 15, worldTier: 'adventurer', seed: 42, actNumber: 1 });
    expect(f1.isBossFloor).toBe(false);
    expect(f1.mobs.length).toBeGreaterThanOrEqual(5);

    const f5 = buildKettleFloorEncounter({ floor: 5, heroLevel: 18, worldTier: 'heroic', seed: 42, actNumber: 2 });
    expect(f5.isBossFloor).toBe(true);
    expect(f5.mobs).toHaveLength(1);
    expect(f5.mobs[0].isElite).toBe(true);
    expect(f5.mobs[0].heroicAffix).toBeDefined();
    expect(f5.chests.length).toBeGreaterThanOrEqual(1);

    // Checkpoint floor starts unlock every 5 floors cleared
    expect(getUnlockedKettleCheckpoints(0)).toEqual([1]);
    expect(getUnlockedKettleCheckpoints(4)).toEqual([1]);
    expect(getUnlockedKettleCheckpoints(5)).toEqual([1, 5]);
    expect(getUnlockedKettleCheckpoints(12)).toEqual([1, 5, 10]);
    expect(canStartAtKettleFloor(5, 5)).toBe(true);
    expect(canStartAtKettleFloor(10, 5)).toBe(false);
  });

  it('persists deepKettle bestFloor & bossEpicPity cleanly through Zod save migration', () => {
    expect(sanitizeDeepKettle({ bestFloor: 12, totalFloorsCleared: 29 })).toEqual({ bestFloor: 12, totalFloorsCleared: 29 });
    expect(sanitizeDeepKettle(null)).toEqual({ bestFloor: 0, totalFloorsCleared: 0 });

    const saved = { ...createDefaultSaveState(), deepKettle: { bestFloor: 15, totalFloorsCleared: 40 }, bossEpicPity: 3 };
    const parsed = parseRpgSaveWithZod(saved, createDefaultSaveState())!;
    expect(parsed.deepKettle).toEqual({ bestFloor: 15, totalFloorsCleared: 40 });
    expect(parsed.bossEpicPity).toBe(3);
  });

  it('routes Baron, Marrowby & Admiral boss Chase Epics and boosts boss Epic odds with soft pity', () => {
    const baronEpic = generateSmartLootItem({
      itemLevel: 7,
      classId: 'hearth_warden',
      tier: 'miniboss',
      bossKind: 'mouse_baron',
      actNumber: 1,
      magicFind: 0,
      rng: createRng(1),
      idSeed: 'b',
      forcedRarity: 'epic',
    });
    expect(baronEpic.passiveId).toBe('crumb_crown');
    expect(EPIC_LOOKS.crumb_crown.slot).toBe('helm');

    const marrowbyEpic = generateSmartLootItem({
      itemLevel: 17,
      classId: 'ember_pyromancer',
      tier: 'miniboss',
      bossKind: 'prize_pumpkin',
      actNumber: 2,
      magicFind: 0,
      rng: createRng(2),
      idSeed: 'm',
      forcedRarity: 'epic',
    });
    expect(marrowbyEpic.passiveId).toBe('marrowby_roots');
    expect(EPIC_LOOKS.marrowby_roots.slot).toBe('boots');

    const admiralEpic = generateSmartLootItem({
      itemLevel: 19,
      classId: 'ironbark_knight',
      tier: 'miniboss',
      bossKind: 'admiral_pelican',
      actNumber: 2,
      magicFind: 0,
      rng: createRng(3),
      idSeed: 'a',
      forcedRarity: 'epic',
    });
    expect(admiralEpic.passiveId).toBe('admiral_tricorne');
    expect(EPIC_LOOKS.admiral_tricorne.slot).toBe('helm');

    // Boss bad-luck pity raises boss epic frequency noticeably without affecting normal mobs
    expect(getBossPityBonus(0)).toBe(0);
    expect(getBossPityBonus(5)).toBeCloseTo(0.2, 4);
    expect(getBossPityBonus(50)).toBeCloseTo(0.24, 4);

    let noPityEpics = 0;
    let pityEpics = 0;
    const r1 = createRng(77);
    const r2 = createRng(77);
    for (let i = 0; i < 600; i++) {
      if (rollItemRarity('miniboss', 0, r1, 1, 0) === 'epic') noPityEpics++;
      if (rollItemRarity('miniboss', 0, r2, 1, getBossPityBonus(5)) === 'epic') pityEpics++;
    }
    expect(pityEpics).toBeGreaterThan(noPityEpics + 60);
  });
});

import { describe, expect, it } from 'vitest';
import { GEAR_SETS, NAMED_RARES, RUNE_PAIRS } from '../data/relics';
import { salvageNonUpgrades } from './inventory';
import { generateSmartLootItem } from './loot';
import { getItemLook, getRunePairs, getSetProgress, rollSpecial, SPECIAL_MIN_LEVEL } from './relics';
import { createRng } from './rng';
import { computeHeroStats, computeItemDpsScore, evaluateItemUpgrade } from './stats';
import { ACT_IDS } from './types';
import type { ClassId, EquipmentMap, GearItem, GearSlot, RuneId, SetId } from './types';

const CLASS_IDS: readonly ClassId[] = ['hearth_warden', 'ember_pyromancer', 'ironbark_knight'];
const bare = (): EquipmentMap => ({ weapon: null, helm: null, chest: null, boots: null, trinket: null });
const gear = (slot: GearSlot, extras: Partial<GearItem> = {}): GearItem => ({ id: `${slot}-x`, name: 'Plain Thing', slot, rarity: 'rare', itemLevel: 8, icon: '', stats: { power: 10 }, ...extras });

function wear(setId: SetId, pieces: number): EquipmentMap {
  const out = bare();
  const set = GEAR_SETS.find((s) => s.id === setId)!;
  (Object.keys(set.pieces) as GearSlot[]).slice(0, pieces).forEach((slot) => (out[slot] = gear(slot, { setId })));
  return out;
}

describe('sets, named rares and rune pairs', () => {
  it('has two sets of four per act and four named rares per class, on fitting slots', () => {
    for (const act of ACT_IDS) expect(GEAR_SETS.filter((s) => s.act === act)).toHaveLength(2);
    for (const set of GEAR_SETS) expect(Object.keys(set.pieces)).toHaveLength(4);
    expect(NAMED_RARES).toHaveLength(18);
    for (const c of CLASS_IDS) for (const act of ACT_IDS) expect(NAMED_RARES.filter((n) => n.classId === c && n.act === act)).toHaveLength(2);
    const names = [...NAMED_RARES.map((n) => n.name), ...GEAR_SETS.flatMap((s) => Object.values(s.pieces))];
    expect(new Set(names).size).toBe(names.length);
    const ids: readonly RuneId[] = ['bellstrike', 'tideglass', 'mossguard', 'amberfang', 'lantern_eye', 'cinderheart'];
    const coast: readonly RuneId[] = ['sun_amber', 'saltglass', 'harbor_wind'];
    for (const id of ids) expect(RUNE_PAIRS.filter((p) => p.runes.includes(id) && !p.runes.some((r) => coast.includes(r)))).toHaveLength(2);
    for (const id of coast) expect(RUNE_PAIRS.filter((p) => p.runes.includes(id))).toHaveLength(1);
  });

  it('gives stats for two pieces and the power only for four', () => {
    const plain = computeHeroStats(8, 'hearth_warden', wear('night_watch', 1), {}, 0);
    const two = computeHeroStats(8, 'hearth_warden', wear('night_watch', 2), {}, 0);
    const three = computeHeroStats(8, 'hearth_warden', wear('night_watch', 3), {}, 0);
    const four = computeHeroStats(8, 'hearth_warden', wear('night_watch', 4), {}, 0);
    expect(two.haste).toBeCloseTo(plain.haste + 0.06);
    expect(three.haste).toBeCloseTo(two.haste);
    expect(three.setPowers.size).toBe(0);
    expect([...four.setPowers]).toEqual(['night_watch']);
    expect(getSetProgress(bare())).toEqual([]);
  });

  it('only wakes a named rare for its own class', () => {
    const equipped = { ...bare(), weapon: gear('weapon', { spellPower: 'knight_skillet' }) };
    expect(computeHeroStats(8, 'ironbark_knight', equipped, {}, 0).spellPowers.has('knight_skillet')).toBe(true);
    expect(computeHeroStats(8, 'hearth_warden', equipped, {}, 0).spellPowers.size).toBe(0);
    expect(computeItemDpsScore(equipped.weapon!, 'ironbark_knight') - computeItemDpsScore(equipped.weapon!, 'ember_pyromancer')).toBe(6);
  });

  it('pairs two worn runes, and shrugs at gear it does not know', () => {
    expect(getRunePairs(new Set<RuneId>(['bellstrike', 'tideglass'])).map((p) => p.id)).toEqual(['tidal_chime']);
    expect(getRunePairs(new Set<RuneId>(['bellstrike', 'tideglass', 'lantern_eye'])).map((p) => p.id)).toEqual(['tidal_chime', 'lucky_chime']);
    expect(getRunePairs(new Set<RuneId>(['bellstrike']))).toEqual([]);
    const odd = gear('helm', { setId: 'gone' as SetId, spellPower: 'gone' as never });
    expect(getItemLook(odd).label).toBe('Rare');
    expect(computeHeroStats(8, 'hearth_warden', { ...bare(), helm: odd }, {}, 0).spellPowers.size).toBe(0);
  });

  it('replaces rares and never adds a drop, and keeps name, slot and power together', () => {
    const rng = createRng(4);
    let sets = 0;
    let named = 0;
    for (let i = 0; i < 1500; i++) {
      const classId = CLASS_IDS[i % 3];
      const item = generateSmartLootItem({ itemLevel: 8, classId, tier: 'miniboss', magicFind: 0, rng, idSeed: `${i}`, forcedRarity: 'rare' });
      expect(Object.keys(item.stats)).toHaveLength(3);
      if (item.setId) {
        sets += 1;
        expect(GEAR_SETS.find((s) => s.id === item.setId)!.pieces[item.slot]).toBe(item.name);
      }
      if (item.spellPower) {
        named += 1;
        expect(NAMED_RARES.find((n) => n.id === item.spellPower)).toMatchObject({ slot: item.slot, name: item.name, classId, act: 1 });
      }
    }
    expect(sets / 1500).toBeGreaterThan(0.18);
    expect(sets / 1500).toBeLessThan(0.26);
    expect(named / 1500).toBeGreaterThan(0.1);
    expect(named / 1500).toBeLessThan(0.18);
  });

  it('keeps the asked slot, plain rares plain and the first levels simple', () => {
    const rng = createRng(9);
    for (let i = 0; i < 300; i++) {
      expect(generateSmartLootItem({ itemLevel: 15, classId: 'hearth_warden', tier: 'actboss', actNumber: 2, magicFind: 0, rng, idSeed: 's', forcedRarity: 'rare', forcedSlot: 'helm' }).slot).toBe('helm');
      const plain = generateSmartLootItem({ itemLevel: 15, classId: 'hearth_warden', tier: 'actboss', magicFind: 0, rng, idSeed: 'p', forcedRarity: 'rare', plain: true });
      expect(plain.setId ?? plain.spellPower).toBeUndefined();
      expect(rollSpecial({ tier: 'actboss', act: 1, classId: 'hearth_warden', itemLevel: SPECIAL_MIN_LEVEL - 1, owned: [], rng })).toBeNull();
    }
  });

  it('finds the missing pieces first, and lets outgrown ones drop again', () => {
    const rng = createRng(2);
    const all = GEAR_SETS.filter((s) => s.act === 1).flatMap((s) => (Object.entries(s.pieces) as Array<[GearSlot, string]>).map(([slot, name]) => gear(slot, { name, setId: s.id })));
    const owned = all.slice(1);
    const roll = (itemLevel: number, have: readonly GearItem[]) => rollSpecial({ tier: 'actboss', act: 1, classId: 'hearth_warden', itemLevel, owned: have, rng });
    for (let i = 0; i < 200; i++) {
      const got = roll(8, owned);
      if (got?.setId) expect(got.name).toBe(all[0].name);
    }
    expect(Array.from({ length: 200 }, () => roll(8, all)).some((r) => r?.setId)).toBe(false);
    expect(Array.from({ length: 200 }, () => roll(12, all)).some((r) => r?.setId)).toBe(true);
  });

  it('counts the set bonus when comparing, and never salvages pieces in bulk', () => {
    const three = wear('night_watch', 3);
    const last = gear('trinket', { id: 'last', setId: 'night_watch', stats: { power: 9 } });
    const equipped = { ...three, trinket: gear('trinket', { stats: { power: 12 } }) };
    expect(evaluateItemUpgrade(last, equipped.trinket, 'hearth_warden').verdict).toBe('downgrade');
    expect(evaluateItemUpgrade(last, equipped.trinket, 'hearth_warden', equipped).verdict).toBe('upgrade');
    const junk = gear('helm', { id: 'junk', stats: { power: 1 } });
    const piece = gear('helm', { id: 'piece', setId: 'honey_thief', stats: { power: 1 } });
    expect(salvageNonUpgrades([junk, piece], equipped, 'hearth_warden', []).kept.map((i) => i.id)).toEqual(['piece']);
  });
});

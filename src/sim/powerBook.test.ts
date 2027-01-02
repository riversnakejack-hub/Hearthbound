import { describe, expect, it } from 'vitest';
import { ALL_CHASE_EPICS } from '../data/items';
import { BOSS_EPICS, MARKS_FULL, WANDERING_EPICS } from '../data/powerBook';
import { RUNE_SONGS } from '../data/relics';
import { canDrink, cleanFlask, getFlask, soakWithShield } from './flask';
import { buildChaseEpic, generateSmartLootItem } from './loot';
import { shouldAutoSalvageDrop } from './loadouts';
import { addMarks, cleanPowerBook, createPowerBook, EPIC_PAGES, getEpicChoices, getWinsLeft, isOwnEpic, learnPower, spendMarks, wearPower } from './powerBook';
import { getRuneSong } from './relics';
import { createRng } from './rng';
import { computeHeroStats } from './stats';
import type { EquipmentMap, GearItem, GearSlot, MobKind, RuneId, WorldTier } from './types';

const KINDS = Object.keys(BOSS_EPICS) as MobKind[];
const epic = (key: string) => buildChaseEpic(ALL_CHASE_EPICS.find((e) => e.key === key)!, 10, key);
const bare = (): EquipmentMap => ({ weapon: null, helm: null, chest: null, boots: null, trinket: null });

describe('the Book of Powers', () => {
  it('keeps the power of a salvaged epic once, and only of an epic', () => {
    const item = epic('grumblepaw_helm');
    const first = learnPower(createPowerBook(), item);
    expect(first.learned).toBe(item.passiveId);
    expect(learnPower(first.book, item)).toEqual({ book: first.book, learned: null });
    expect(learnPower(createPowerBook(), { ...item, rarity: 'rare' }).learned).toBeNull();
  });

  it('lets the hero wear only what the book knows, on top of their gear', () => {
    const item = epic('boarhide_hearthcloak');
    expect(wearPower(createPowerBook(), item.passiveId!).worn).toBeNull();
    const book = wearPower(learnPower(createPowerBook(), item).book, item.passiveId!);
    expect(book.worn).toBe(item.passiveId);
    const stats = computeHeroStats(10, 'hearth_warden', bare(), {}, 0, undefined, undefined, undefined, undefined, book.worn);
    expect(stats.passives.has('boarhide_ward')).toBe(true);
  });

  it('gives every boss epics that exist, and every epic a page', () => {
    const keys = new Set(ALL_CHASE_EPICS.map((e) => e.key));
    for (const list of [...Object.values(BOSS_EPICS), ...Object.values(WANDERING_EPICS)]) for (const key of list) expect(keys.has(key), key).toBe(true);
    for (const kind of KINDS) expect(getEpicChoices(kind).length).toBeGreaterThan(0);
    // What no boss has must at least be on offer at the last boss of an act
    const onOffer = new Set(KINDS.flatMap((k) => getEpicChoices(k).map((e) => e.key)));
    for (const page of EPIC_PAGES) expect(onOffer.has(page.epic.key), page.epic.key).toBe(true);
  });

  it('drops only the boss’s own epics from a boss', () => {
    for (const kind of KINDS) {
      for (let i = 0; i < 12; i++) {
        const item = generateSmartLootItem({ itemLevel: 10, classId: 'hearth_warden', tier: 'miniboss', magicFind: 0, rng: createRng(i * 7 + 1), idSeed: `${kind}${i}`, bossKind: kind, forcedRarity: 'epic' });
        expect(isOwnEpic(kind, item), `${kind}: ${item.name}`).toBe(true);
      }
    }
  });

  it('fills a bar in 8, 6 or 4 wins, and a full bar buys exactly one epic', () => {
    for (const [tier, wins] of [['cozy', 8], ['adventurer', 6], ['heroic', 4]] as [WorldTier, number][]) {
      expect(getWinsLeft(0, tier)).toBe(wins);
      let book = createPowerBook();
      for (let i = 1; i <= wins; i++) {
        const res = addMarks(book, 'grumble_bear', tier, false);
        book = res.book;
        expect(res.isFullNow).toBe(i === wins);
      }
      expect(addMarks(book, 'grumble_bear', tier, false).isFullNow).toBe(false);
      const spent = spendMarks(book, 'grumble_bear', 'grumblepaw_helm')!;
      expect(spent.epic.key).toBe('grumblepaw_helm');
      expect(spendMarks(spent.book, 'grumble_bear', 'grumblepaw_helm')).toBeNull();
      expect(spendMarks(book, 'grumble_bear', 'marcus_fangblade')).toBeNull();
    }
    // The epic itself leaves the bar as it was: nothing is taken away
    const half = addMarks(createPowerBook(), 'grumble_bear', 'cozy', false).book;
    expect(addMarks(half, 'grumble_bear', 'cozy', true).book).toEqual(half);
  });

  it('reads any save without trusting it', () => {
    expect(cleanPowerBook(undefined)).toEqual(createPowerBook());
    expect(cleanPowerBook('x')).toEqual(createPowerBook());
    const book = cleanPowerBook({ known: ['boarhide_ward', 'boarhide_ward', 'nope', 4], worn: 'sunken_ward', marks: { grumble_bear: 999, honey_badger: -4, hollow_stalker: NaN, nobody: 5 }, songs: ['high_water', 3] });
    expect(book).toEqual({ known: ['boarhide_ward'], worn: null, marks: { grumble_bear: MARKS_FULL }, songs: ['high_water'] });
  });
});

describe('rune songs', () => {
  const wear = (runes: readonly RuneId[]): EquipmentMap => {
    const slots: GearSlot[] = ['weapon', 'chest', 'trinket'];
    const out = bare();
    slots.forEach((slot, i) => (out[slot] = { id: slot, name: slot, slot, rarity: 'rare', itemLevel: 5, icon: '', stats: {}, sourceLabel: '', runeId: runes[i] } as GearItem));
    return out;
  };
  it('sings only in the right order, and no two songs share one', () => {
    for (const song of RUNE_SONGS) {
      expect(getRuneSong(wear(song.runes))?.id).toBe(song.id);
      expect(getRuneSong(wear([...song.runes].reverse()))).toBeNull();
      expect([...computeHeroStats(10, 'hearth_warden', wear(song.runes), {}, 0).runeSongs]).toEqual([song.id]);
    }
    expect(new Set(RUNE_SONGS.map((s) => s.runes.join())).size).toBe(RUNE_SONGS.length);
    expect(getRuneSong(bare())).toBeNull();
  });
});

describe('the Flask Well', () => {
  it('takes damage off the shield first', () => {
    expect(soakWithShield(30, { left: 50, sec: 4 })).toEqual({ amount: 0, soaked: 30, shield: { left: 20, sec: 4 } });
    expect(soakWithShield(80, { left: 50, sec: 4 })).toEqual({ amount: 30, soaked: 50, shield: null });
    expect(soakWithShield(80, null)).toEqual({ amount: 80, soaked: 0, shield: null });
  });
  it('allows a shield at full health, but wastes no healing sip', () => {
    expect(canDrink(getFlask('amber'), 100, 100, false)).toBe(true);
    expect(canDrink(getFlask('sips'), 100, 100, false)).toBe(false);
    expect(canDrink(getFlask('sips'), 100, 100, true)).toBe(true);
  });
  it('falls back to three sips for an old or broken save', () => {
    for (const raw of [undefined, 'toString', 7, 'beer']) expect(cleanFlask(raw)).toBe('sips');
  });
});

describe('auto-dust', () => {
  it('can reach plain rares, but never an epic', () => {
    const weak = { ...epic('grumblepaw_helm'), rarity: 'rare', passiveId: undefined, stats: { vitality: 1 } } as GearItem;
    const worn = { ...bare(), helm: epic('grumblepaw_helm') };
    expect(shouldAutoSalvageDrop(weak, 'uncommon', worn, 'hearth_warden')).toBe(false);
    expect(shouldAutoSalvageDrop(weak, 'rare', worn, 'hearth_warden')).toBe(true);
    expect(shouldAutoSalvageDrop({ ...weak, rarity: 'epic' }, 'rare', worn, 'hearth_warden')).toBe(false);
  });
});

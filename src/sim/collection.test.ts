import { SCROLL_DUNGEONS } from '../data/mapScrolls';
import { POT_RECIPES } from '../data/potRecipes';
import { SIGHTS } from '../data/sights';
import { describe, expect, it } from 'vitest';
import { FOE_PAGES } from '../data/bestiary';
import { FISH } from '../data/camp';
import { FURNITURE_CATALOG, GARDEN_SEEDS } from '../data/housing';
import { PETS } from '../data/pets';
import { GEAR_SETS, NAMED_RARES } from '../data/relics';
import { STORY_QUESTS } from '../data/storyQuests';
import { SOUVENIRS } from '../data/trips';
import { DEEP_ELITES, NAMED_ELITES } from '../data/wilds';
import { ACTS } from '../data/acts';
import { ALL_CHASE_EPICS } from '../data/items';
import { runCampAction } from './campActions';
import { BOSS_MEDALS, BOSS_PAGES, cleanBossBook, countMedals, formatFightTime, getActBosses, getActFinds, getCollection, getCollectionGifts, getCollectionShare, noteBossWin, type BossWin } from './collection';
import { createDefaultSaveState } from './save';
import type { CodexState } from './types';

const win = (over: Partial<BossWin> = {}): BossWin => ({ kind: 'mouse_baron', tier: 'adventurer', sec: 40, isDry: false, isUnhurt: false, ...over });
const empty: CodexState = { killsByKind: {}, discoveredEpics: [] };

describe('boss medals', () => {
  it('stay for good, and each is won once', () => {
    const first = noteBossWin(empty, win({ isDry: true }));
    expect(first.fresh).toEqual(['dry']);
    expect(first.isBest).toBe(false);
    const second = noteBossWin(first.codex, win({ isDry: true, isUnhurt: true, sec: 60 }));
    expect(second.fresh).toEqual(['untouched']);
    expect(second.codex.bossBook?.mouse_baron).toEqual({ sec: 40, tier: 'adventurer', medals: ['dry', 'untouched'] });
    expect(countMedals(second.codex)).toBe(2);
  });

  it('keep the time of the hardest tier, and the best one there', () => {
    let { codex } = noteBossWin(empty, win({ sec: 20 }));
    const harder = noteBossWin(codex, win({ tier: 'heroic', sec: 70 }));
    expect(harder.codex.bossBook?.mouse_baron).toMatchObject({ sec: 70, tier: 'heroic', medals: ['heroic'] });
    ({ codex } = noteBossWin(harder.codex, win({ tier: 'cozy', sec: 5 })));
    expect(codex.bossBook?.mouse_baron).toMatchObject({ sec: 70, tier: 'heroic' });
    const faster = noteBossWin(codex, win({ tier: 'heroic', sec: 61.24 }));
    expect(faster.isBest).toBe(true);
    expect(faster.codex.bossBook?.mouse_baron?.sec).toBe(61.2);
  });

  it('are for bosses only, and come back from a save without nonsense', () => {
    expect(noteBossWin(empty, win({ kind: 'moss_slime' })).codex).toBe(empty);
    const good = { mouse_baron: { sec: 40, tier: 'heroic', medals: ['dry'] } };
    expect(cleanBossBook({ ...good, moss_slime: good.mouse_baron, honey_badger: { sec: 'x' }, marcus_rattlesnake: { sec: 3, tier: 'easy', medals: [] } })).toEqual(good);
    expect(cleanBossBook({ mouse_baron: { sec: 1, tier: 'cozy', medals: 'all' } })).toEqual({ mouse_baron: { sec: 1, tier: 'cozy', medals: [] } });
    expect(cleanBossBook('no')).toEqual({});
  });

  it('say a time the way people do', () => {
    expect([9.4, 59.6, 83.4].map(formatFightTime)).toEqual(['9 s', '60 s', '1:23']);
  });
});

describe('the collection', () => {
  it('starts near nothing and can be filled completely', () => {
    const save = createDefaultSaveState();
    expect(getCollectionShare(getCollection(save))).toBeLessThan(10);
    const full = {
      ...save,
      codex: {
        killsByKind: Object.fromEntries(FOE_PAGES.map((p) => [p.kind, p.need])),
        discoveredEpics: ALL_CHASE_EPICS.map((e) => e.name),
        namedElites: [...NAMED_ELITES, ...Object.values(DEEP_ELITES)].map((e) => e.id),
        foundRelics: [...GEAR_SETS.flatMap((s) => Object.values(s.pieces)), ...NAMED_RARES.map((n) => n.name)],
        bossBook: Object.fromEntries(BOSS_PAGES.map((p) => [p.kind, { sec: 1, tier: 'heroic' as const, medals: BOSS_MEDALS.map((m) => m.id) }])),
      },
      camp: { ...save.camp, bestCm: Object.fromEntries(FISH.map((f) => [f.id, 10])) },
      housing: { ...save.housing!, grown: Object.fromEntries(GARDEN_SEEDS.map((s) => [s.id, 1])), ownedFurniture: FURNITURE_CATALOG.map((f) => f.id) },
      trips: { ...save.trips!, souvenirs: SOUVENIRS.map((s) => s.id) },
      sights: SIGHTS.map((x) => x.id),
      potRecipes: POT_RECIPES.map((r) => r.id),
      mapScrolls: { held: [], seq: 10, done: 10, inked: SCROLL_DUNGEONS.map((d) => d.id) },
      pets: { ...save.pets!, friends: PETS.map((p) => p.id) },
      storyQuests: { ...save.storyQuests, done: STORY_QUESTS.map((q) => q.id) },
    };
    for (const p of getCollection(full)) expect(p.have, p.name).toBe(p.need);
    expect(getCollectionShare(getCollection(full))).toBe(100);

    // Ten thank-yous at once, and then no more
    expect(getCollectionGifts(full)).toBe(10);
    const res = runCampAction(full, { kind: 'collection' }, 0, 1);
    expect(res.patch.keepsakes).toBe(full.keepsakes + 20);
    expect(getCollectionGifts({ ...full, ...res.patch })).toBe(0);
    expect(runCampAction({ ...full, ...res.patch }, { kind: 'collection' }, 0, 1).ok).toBe(false);
  });
});

describe('the World Map', () => {
  it('knows every boss and epic it lists', () => {
    for (const act of ACTS.filter((a) => a.actNumber <= 3)) {
      for (const boss of getActBosses(act, empty)) expect(boss.kind, boss.text).not.toBeNull();
      for (const name of act.chaseEpics) expect(ALL_CHASE_EPICS.some((e) => e.name === name), name).toBe(true);
    }
  });

  it('counts the same finds as the whole collection, act by act', () => {
    const s = { ...createDefaultSaveState(), sights: ['stump_house'] };
    const acts = ([1, 2, 3] as const).map((a) => getActFinds(a, s));
    const sum = (id: string, key: 'have' | 'need') => acts.flat().filter((p) => p.id === id).reduce((n, p) => n + p[key], 0);
    for (const id of ['stories', 'sights', 'fish']) expect(sum(id, 'need'), id).toBe(getCollection(s).find((p) => p.id === id)!.need);
    expect(acts.map((a) => a.find((p) => p.id === 'sights')!.have)).toEqual([1, 0, 0]);
  });

  it('ticks off the beaten ones', () => {
    const bosses = getActBosses(ACTS[0], { ...empty, killsByKind: { honey_badger: 2 } });
    expect(bosses.filter((b) => b.isBeaten).map((b) => b.kind)).toEqual(['honey_badger']);
  });
});

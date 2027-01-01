import { describe, expect, it } from 'vitest';
import { ART_MANIFEST } from '../data/art-manifest';
import { BESTIARY_CHAPTERS, FOE_PAGES } from '../data/bestiary';
import { claimChapter, countClaimableChapters, findFoePage, findVictor, getChapterProgress, getPageJustFilled, getPageStage, knowsTip, learnFromFall, meetFoe } from './bestiary';
import { createDefaultCodex, recordCodexKill } from './bounties';
import { createDefaultSaveState } from './save';
import { parseRpgSaveWithZod } from './saveSchema';
import { createAct1WorldMobs } from './world';
import { createAct2WorldMobs } from './act2World';
import type { CodexState, MobKind } from './types';

const beat = (codex: CodexState, kind: MobKind, times: number) => Array.from({ length: times }).reduce<CodexState>((c) => recordCodexKill(c, kind), codex);

describe('the bestiary', () => {
  it('has one page, with a real drawing, for every foe of both worlds', () => {
    for (const mob of [...createAct1WorldMobs(), ...createAct2WorldMobs()]) {
      if (mob.isDummy) continue;
      expect(findFoePage(mob.kind), mob.kind).toBeDefined();
    }
    expect(new Set(FOE_PAGES.map((p) => p.kind)).size).toBe(FOE_PAGES.length);
    for (const page of FOE_PAGES) expect(ART_MANIFEST.sprites[page.art]).toBeTruthy();
  });

  it('opens a page on the first fight and fills it with wins', () => {
    const page = findFoePage('dusk_owl')!;
    const met = meetFoe(createDefaultCodex(), 'dusk_owl');
    expect(getPageStage(met, page)).toBe('met');
    expect(knowsTip(met, page)).toBe(false);
    expect(meetFoe(met, 'dusk_owl')).toBe(met);

    const almost = beat(met, 'dusk_owl', page.need - 1);
    expect(getPageStage(almost, page)).toBe('met');
    const full = beat(almost, 'dusk_owl', 1);
    expect(getPageStage(full, page)).toBe('full');
    expect(getPageJustFilled(full, 'dusk_owl')).toBe(page);
    expect(getPageJustFilled(beat(full, 'dusk_owl', 1), 'dusk_owl')).toBeNull();
  });

  it('gives the tip to a hero who lost, but not the page', () => {
    const page = findFoePage('marcus_rattlesnake')!;
    const fall = learnFromFall(createDefaultCodex(), 'rattling_hatchling');
    expect(fall.page).toBe(page);
    expect(knowsTip(fall.codex, page)).toBe(true);
    expect(getPageStage(fall.codex, page)).toBe('met');
    expect(learnFromFall(fall.codex, 'marcus_rattlesnake').page).toBeNull();
  });

  it('works out who won, also when only the name of a move is known', () => {
    const mobs = createAct1WorldMobs().filter((m) => !m.isDummy);
    expect(findVictor(mobs, mobs[3].name)?.kind).toBe(mobs[3].kind);
    const boss = { ...mobs[0], id: 'b', tier: 'actboss' as const, aggroTimer: 5 };
    expect(findVictor([...mobs, { ...mobs[1], tier: 'miniboss', aggroTimer: 5 }, boss], 'Some Ground Attack')).toBe(boss);
    expect(findVictor(mobs, 'Aqueduct Tidal Surge')).toBeUndefined();
  });

  it('pays a full chapter once', () => {
    let codex = createDefaultCodex();
    for (const page of FOE_PAGES.filter((p) => p.chapter === 'act1_foes')) {
      expect(claimChapter(codex, 'act1_foes').keepsakes).toBe(0);
      codex = beat(codex, page.kind, page.need);
    }
    expect(countClaimableChapters(codex)).toBe(1);
    const paid = claimChapter(codex, 'act1_foes');
    expect(paid.keepsakes).toBe(BESTIARY_CHAPTERS[0].keepsakes);
    expect(getChapterProgress(paid.codex, 'act1_foes')).toMatchObject({ claimed: true, claimable: false });
    expect(claimChapter(paid.codex, 'act1_foes').keepsakes).toBe(0);
  });

  it('reads older saves, and keeps what was learned through a reload', () => {
    const defaults = createDefaultSaveState();
    const old = { ...defaults, codex: { killsByKind: { moss_slime: 3 }, discoveredEpics: [] } };
    const loaded = parseRpgSaveWithZod(JSON.parse(JSON.stringify(old)), defaults)!;
    expect(getPageStage(loaded.codex, findFoePage('moss_slime')!)).toBe('met');

    const codex = { ...learnFromFall(meetFoe(loaded.codex, 'dusk_owl'), 'grumble_bear').codex, chaptersClaimed: ['tricksters'] };
    const again = parseRpgSaveWithZod(JSON.parse(JSON.stringify({ ...loaded, codex })), defaults)!;
    expect(again.codex).toMatchObject({ metFoes: ['dusk_owl'], lessons: ['grumble_bear'], chaptersClaimed: ['tricksters'] });

    const broken = parseRpgSaveWithZod(JSON.parse(JSON.stringify({ ...loaded, codex: { ...codex, metFoes: 7, lessons: [null, 'x'] } })), defaults)!;
    expect(broken.codex.metFoes).toEqual([]);
    expect(broken.codex.lessons).toEqual(['x']);
  });
});

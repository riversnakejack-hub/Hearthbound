import { BESTIARY_CHAPTERS, FOE_PAGES, type BestiaryChapterId, type FoePage } from '../data/bestiary';
import type { CodexState, MobEntity, MobKind } from './types';

/** Copies, pups and pieces belong on the page of whoever brought them. */
const SAME_PAGE: Partial<Record<MobKind, MobKind>> = {
  slimeling: 'elder_bramble_slime',
  rattling_hatchling: 'marcus_rattlesnake',
  honey_badger_kit: 'honey_badger',
  veyra_illusion: 'archivist_veyra',
  chime_pylon: 'bellkeeper_sentinel',
  chime_wisp: 'bellkeeper_sentinel',
  harbor_buoy: 'old_barnacle_king',
  kraken_tentacle: 'tideglass_kraken',
};

const PAGE_BY_KIND = new Map(FOE_PAGES.map((page) => [page.kind, page]));

export function findFoePage(kind: MobKind): FoePage | undefined {
  return PAGE_BY_KIND.get(SAME_PAGE[kind] ?? kind);
}

/** unknown: never fought. met: drawing and moves. full: beaten often enough. */
export type PageStage = 'unknown' | 'met' | 'full';

const countWins = (codex: CodexState, page: FoePage) => codex.killsByKind[page.kind] ?? 0;

export function getPageStage(codex: CodexState, page: FoePage): PageStage {
  const wins = countWins(codex, page);
  if (wins >= page.need) return 'full';
  return wins > 0 || codex.metFoes?.includes(page.kind) || codex.lessons?.includes(page.kind) ? 'met' : 'unknown';
}

/** A full page has the tip, and so does one of a foe that has beaten the hero. */
export function knowsTip(codex: CodexState, page: FoePage): boolean {
  return getPageStage(codex, page) === 'full' || codex.lessons?.includes(page.kind) === true;
}

/** The same codex when there is nothing new to write down. */
export function meetFoe(codex: CodexState, kind: MobKind): CodexState {
  const page = findFoePage(kind);
  if (!page || getPageStage(codex, page) !== 'unknown') return codex;
  return { ...codex, metFoes: [...(codex.metFoes ?? []), page.kind] };
}

/** Losing to a foe teaches its tip. The page is null when there was nothing left to learn. */
export function learnFromFall(codex: CodexState, kind: MobKind): { codex: CodexState; page: FoePage | null } {
  const page = findFoePage(kind);
  if (!page || knowsTip(codex, page)) return { codex, page: null };
  return { codex: { ...codex, lessons: [...(codex.lessons ?? []), page.kind] }, page };
}

/** Who to learn from: the foe that was named, or else the biggest one that was after the hero. */
export function findVictor(mobs: readonly MobEntity[], sourceName: string): MobEntity | undefined {
  const named = mobs.filter((m) => m.name === sourceName);
  if (named.length > 0) return named[0];
  const rank = { normal: 0, miniboss: 1, actboss: 2 };
  return mobs.filter((m) => m.alive && m.aggroTimer > 0 && m.tier !== 'normal').sort((a, b) => rank[b.tier] - rank[a.tier])[0];
}

/** The page this win just filled, if it did. Ask after counting the win. */
export function getPageJustFilled(codex: CodexState, kind: MobKind): FoePage | null {
  const page = PAGE_BY_KIND.get(kind);
  return page && countWins(codex, page) === page.need ? page : null;
}

export interface ChapterProgress {
  id: BestiaryChapterId;
  full: number;
  total: number;
  claimed: boolean;
  claimable: boolean;
}

export function getChapterProgress(codex: CodexState, id: BestiaryChapterId): ChapterProgress {
  const pages = FOE_PAGES.filter((p) => p.chapter === id);
  const full = pages.filter((p) => getPageStage(codex, p) === 'full').length;
  const claimed = codex.chaptersClaimed?.includes(id) === true;
  return { id, full, total: pages.length, claimed, claimable: !claimed && full === pages.length };
}

export function countClaimableChapters(codex: CodexState): number {
  return BESTIARY_CHAPTERS.filter((c) => getChapterProgress(codex, c.id).claimable).length;
}

/** `keepsakes` is 0 when the chapter is unfinished or was paid out before. */
export function claimChapter(codex: CodexState, id: BestiaryChapterId): { codex: CodexState; keepsakes: number } {
  const chapter = BESTIARY_CHAPTERS.find((c) => c.id === id);
  if (!chapter || !getChapterProgress(codex, id).claimable) return { codex, keepsakes: 0 };
  return { codex: { ...codex, chaptersClaimed: [...(codex.chaptersClaimed ?? []), id] }, keepsakes: chapter.keepsakes };
}

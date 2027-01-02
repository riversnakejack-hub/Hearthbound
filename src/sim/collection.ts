import type { ActDefinition } from '../data/acts';
import { ACT1_CHASE_EPICS, ACT2_CHASE_EPICS, ACT3_CHASE_EPICS } from '../data/items';
import { FOE_PAGES, type BestiaryChapterId } from '../data/bestiary';
import { FISH } from '../data/camp';
import { FURNITURE_CATALOG, GARDEN_SEEDS } from '../data/housing';
import { PETS } from '../data/pets';
import { GEAR_SETS, NAMED_RARES } from '../data/relics';
import { SCROLL_DUNGEONS } from '../data/mapScrolls';
import { POT_RECIPES } from '../data/potRecipes';
import { SIGHTS } from '../data/sights';
import { STORY_QUESTS } from '../data/storyQuests';
import { SOUVENIRS } from '../data/trips';
import { DEEP_ELITES, NAMED_ELITES } from '../data/wilds';
import { getPageStage } from './bestiary';
import { countSights } from './sights';
import { countGrownKinds } from './garden';
import type { ActId, BossMedal, BossRecord, CodexState, MobKind, PersistentRpgState, WorldTier } from './types';

export const BOSS_MEDALS: ReadonlyArray<{ id: BossMedal; icon: string; name: string; task: string }> = [
  { id: 'heroic', icon: '🔥', name: 'Heroic', task: 'Beat it on Heroic' },
  { id: 'dry', icon: '🧪', name: 'Not a Sip', task: 'Beat it without drinking from your flask' },
  { id: 'untouched', icon: '🪶', name: 'Untouched', task: 'Beat it without losing any health' },
];

const isBossChapter = (id: BestiaryChapterId) => id.endsWith('_bosses');
export const BOSS_PAGES = FOE_PAGES.filter((p) => isBossChapter(p.chapter));
/** The bosses of an act as the World Map lists them, and which are beaten. */
export function getActBosses(act: Pick<ActDefinition, 'miniBosses' | 'actBoss'>, codex: CodexState): Array<{ text: string; kind: MobKind | null; isBeaten: boolean }> {
  return [...act.miniBosses, act.actBoss].map((line) => {
    const text = line.replace(/^[★☠]\s*/u, '');
    const kind = BOSS_PAGES.find((p) => text.startsWith(p.name))?.kind ?? null;
    return { text, kind, isBeaten: kind !== null && (codex.killsByKind[kind] ?? 0) > 0 };
  });
}
const TIER_RANK: Record<WorldTier, number> = { cozy: 0, adventurer: 1, heroic: 2 };

export interface BossWin {
  kind: MobKind;
  tier: WorldTier;
  sec: number;
  /** No sip from the flask since it took notice. */
  isDry: boolean;
  /** Nothing hurt the hero since then. */
  isUnhurt: boolean;
}

/** Writes a win into the book. Medals stay for good, and the time kept is the best one on the hardest tier. */
export function noteBossWin(codex: CodexState, win: BossWin): { codex: CodexState; fresh: BossMedal[]; isBest: boolean } {
  if (!BOSS_PAGES.some((p) => p.kind === win.kind)) return { codex, fresh: [], isBest: false };
  const old = codex.bossBook?.[win.kind];
  const won: Record<BossMedal, boolean> = { heroic: win.tier === 'heroic', dry: win.isDry, untouched: win.isUnhurt };
  const fresh = BOSS_MEDALS.filter((m) => won[m.id] && !old?.medals.includes(m.id)).map((m) => m.id);
  const gap = old ? TIER_RANK[win.tier] - TIER_RANK[old.tier] : 1;
  const isBetter = gap > 0 || (gap === 0 && win.sec < old!.sec);
  const time = isBetter ? { sec: Math.round(win.sec * 10) / 10, tier: win.tier } : { sec: old!.sec, tier: old!.tier };
  const record: BossRecord = { ...time, medals: [...(old?.medals ?? []), ...fresh] };
  return { codex: { ...codex, bossBook: { ...codex.bossBook, [win.kind]: record } }, fresh, isBest: old !== undefined && gap === 0 && isBetter };
}

/** 83.4 becomes 1:23. */
export const formatFightTime = (sec: number): string => (sec < 60 ? `${Math.round(sec)} s` : `${Math.floor(Math.round(sec) / 60)}:${String(Math.round(sec) % 60).padStart(2, '0')}`);

export const countMedals = (codex: CodexState): number => BOSS_PAGES.reduce((sum, p) => sum + (codex.bossBook?.[p.kind]?.medals.length ?? 0), 0);

/** Keeps the records a save really can hold. */
export function cleanBossBook(raw: unknown): CodexState['bossBook'] {
  const book: NonNullable<CodexState['bossBook']> = {};
  if (typeof raw !== 'object' || raw === null) return book;
  for (const { kind } of BOSS_PAGES) {
    const r = (raw as Record<string, Partial<BossRecord> | undefined>)[kind];
    if (!r || typeof r.sec !== 'number' || !Number.isFinite(r.sec) || r.sec < 0 || !(String(r.tier) in TIER_RANK)) continue;
    book[kind] = { sec: r.sec, tier: r.tier!, medals: BOSS_MEDALS.map((m) => m.id).filter((id) => Array.isArray(r.medals) && r.medals.includes(id)) };
  }
  return book;
}

export type Collector = Pick<PersistentRpgState, 'codex' | 'camp' | 'housing' | 'trips' | 'pets' | 'storyQuests' | 'sights' | 'potRecipes' | 'mapScrolls'>;

export interface CollectionPart {
  id: string;
  icon: string;
  name: string;
  have: number;
  need: number;
  /** Where the missing ones come from. */
  where: string;
}

const EPICS = [...ACT1_CHASE_EPICS, ...ACT2_CHASE_EPICS, ...ACT3_CHASE_EPICS.filter((e) => !e.soon)];
const SET_PIECES = GEAR_SETS.flatMap((s) => Object.values(s.pieces));
const ELITES = [...NAMED_ELITES, ...Object.values(DEEP_ELITES)];
/** Holiday pieces stay out: nobody should have to wait for a date. */
const FURNITURE = FURNITURE_CATALOG.filter((f) => f.category !== 'holiday');

/** Everything there is to find, read off the save. */
export function getCollection(s: Collector): CollectionPart[] {
  const { codex } = s;
  const relics = new Set(codex.foundRelics);
  const owned = new Set(s.housing?.ownedFurniture);
  const count = <T>(list: readonly T[], has: (item: T) => boolean) => ({ have: list.filter(has).length, need: list.length });
  return [
    { id: 'foes', icon: '📖', name: 'Full bestiary pages', ...count(FOE_PAGES, (p) => getPageStage(codex, p) === 'full'), where: 'Foes. Beat a kind often enough' },
    {
      id: 'medals',
      icon: '🏅',
      name: 'Boss medals',
      have: countMedals(codex),
      need: BOSS_PAGES.length * BOSS_MEDALS.length,
      where: 'Foes. Three for every boss',
    },
    { id: 'elites', icon: '★', name: 'Named elites', ...count(ELITES, (e) => codex.namedElites?.includes(e.id) ?? false), where: 'New ones roam on every run' },
    { id: 'epics', icon: '💜', name: 'Chase epics', ...count(EPICS, (e) => codex.discoveredEpics.includes(e.name)), where: 'Bosses, or Boss Bars at Orin’s' },
    { id: 'sets', icon: '🧩', name: 'Set pieces', ...count(SET_PIECES, (n) => relics.has(n)), where: 'Any foe may drop one' },
    { id: 'rares', icon: '✦', name: 'Named rares', ...count(NAMED_RARES, (n) => relics.has(n.name)), where: 'Each class has its own' },
    { id: 'stories', icon: '📜', name: 'Stories finished', ...count(STORY_QUESTS, (q) => s.storyQuests.done.includes(q.id)), where: 'Rowan, Orin and the harbor folk' },
    { id: 'fish', icon: '🐟', name: 'Kinds of fish', ...count(FISH, (f) => (s.camp.bestCm[f.id] ?? 0) > 0), where: 'Hints are in Barnaby’s book' },
    { id: 'plants', icon: '🌱', name: 'Plants grown', have: Math.min(GARDEN_SEEDS.length, countGrownKinds(s.housing)), need: GARDEN_SEEDS.length, where: 'Some only come from two neighbors' },
    { id: 'furniture', icon: '🪑', name: 'Furniture', ...count(FURNITURE, (f) => owned.has(f.id)), where: 'Shop, bosses and friends. Holiday pieces are extra' },
    { id: 'souvenirs', icon: '🎐', name: 'Souvenirs', ...count(SOUVENIRS, (x) => s.trips?.souvenirs.includes(x.id) ?? false), where: 'Trips bring them home' },
    { id: 'sights', icon: '🖼️', name: 'Postcards', have: countSights(s.sights), need: SIGHTS.length, where: 'Odd places far from the roads, in every act' },
    { id: 'pot', icon: '🫕', name: 'Secrets of the Old Pot', have: s.potRecipes?.length ?? 0, need: POT_RECIPES.length, where: 'Three things in the pot at home. Read the riddles' },
    { id: 'scrolls', icon: '🧭', name: 'The redrawn map', have: s.mapScrolls?.inked.length ?? 0, need: SCROLL_DUNGEONS.length, where: 'Map scrolls from bosses, opened at the Deep Kettle' },
    { id: 'pets', icon: '🐾', name: 'Small friends', ...count(PETS, (p) => s.pets?.friends.includes(p.id) ?? false), where: 'Look for a “?” by the fire' },
  ];
}

/** What one act still keeps, for its card on the World Map. Bosses and epics have lines of their own there. */
export function getActFinds(act: ActId, s: Pick<Collector, 'codex' | 'camp' | 'storyQuests' | 'sights'>): CollectionPart[] {
  const pages = FOE_PAGES.filter((p) => p.chapter.startsWith(`act${act}_`));
  const stories = STORY_QUESTS.filter((q) => q.act === act);
  const fish = FISH.filter((f) => f.act === act);
  return [
    { id: 'stories', icon: '📜', name: 'Stories', have: stories.filter((q) => s.storyQuests.done.includes(q.id)).length, need: stories.length, where: 'Finished for Rowan, Orin and the others' },
    { id: 'sights', icon: '🖼️', name: 'Postcards', have: countSights(s.sights, act), need: SIGHTS.filter((x) => x.act === act).length, where: 'Odd places far from the roads' },
    { id: 'fish', icon: '🐟', name: 'Fish', have: fish.filter((f) => (s.camp.bestCm[f.id] ?? 0) > 0).length, need: fish.length, where: 'Kinds caught in the waters here' },
    { id: 'foes', icon: '📖', name: 'Full pages', have: pages.filter((p) => getPageStage(s.codex, p) === 'full').length, need: pages.length, where: 'Foes and bosses you know by heart, under Camp, Foes' },
  ];
}

/** Every part weighs the same, so a big one cannot hide the small ones. Full only when nothing is missing. */
export function getCollectionShare(parts: readonly CollectionPart[]): number {
  return Math.floor((parts.reduce((sum, p) => sum + p.have / p.need, 0) / parts.length) * 100 + 1e-9);
}

/** A thank-you for every ten percent. */
export const COLLECTION_STEP = { percent: 10, keepsakes: 2, dust: 80 } as const;
export const getCollectionGifts = (s: Collector): number => Math.max(0, Math.floor(getCollectionShare(getCollection(s)) / COLLECTION_STEP.percent) - (s.camp.collected ?? 0));

import { ALL_CHASE_EPICS, type ChaseEpicTemplate } from '../data/items';
import { BOSS_EPICS, MARKS_FULL, MARKS_PER_WIN, WANDERING_EPICS } from '../data/powerBook';
import type { ActId, ChasePassiveId, GearItem, MobKind, WorldTier } from './types';

/** Powers kept from epics, the one of them that is worn, and how close each boss is to giving in. */
export interface PowerBookState {
  known: ChasePassiveId[];
  worn: ChasePassiveId | null;
  marks: Partial<Record<MobKind, number>>;
  /** Rune songs heard at least once. */
  songs: string[];
}

export const createPowerBook = (): PowerBookState => ({ known: [], worn: null, marks: {}, songs: [] });

const EPICS = ALL_CHASE_EPICS.filter((e) => !e.soon);
const EPIC_BY_KEY = new Map(EPICS.map((e) => [e.key, e]));
const EPIC_BY_PASSIVE = new Map(EPICS.map((e) => [e.passiveId, e]));

export const getEpicOfPower = (id: ChasePassiveId): ChaseEpicTemplate | undefined => EPIC_BY_PASSIVE.get(id);

export function cleanPowerBook(raw: unknown): PowerBookState {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const known = [...new Set(Array.isArray(r.known) ? r.known : [])].filter((id): id is ChasePassiveId => EPIC_BY_PASSIVE.has(id as ChasePassiveId));
  const marks: PowerBookState['marks'] = {};
  if (r.marks && typeof r.marks === 'object') {
    for (const kind of Object.keys(BOSS_EPICS) as MobKind[]) {
      const n = (r.marks as Record<string, unknown>)[kind];
      if (typeof n === 'number' && Number.isFinite(n) && n > 0) marks[kind] = Math.min(MARKS_FULL, Math.floor(n));
    }
  }
  return {
    known,
    worn: known.find((id) => id === r.worn) ?? null,
    marks,
    songs: Array.isArray(r.songs) ? [...new Set(r.songs.filter((s): s is string => typeof s === 'string'))] : [],
  };
}

/** Salvaging an epic writes its power down for good. */
export function learnPower(book: PowerBookState, item: Pick<GearItem, 'rarity' | 'passiveId'>): { book: PowerBookState; learned: ChasePassiveId | null } {
  const id = item.passiveId;
  if (item.rarity !== 'epic' || !id || !EPIC_BY_PASSIVE.has(id) || book.known.includes(id)) return { book, learned: null };
  return { book: { ...book, known: [...book.known, id] }, learned: id };
}

export function wearPower(book: PowerBookState, id: ChasePassiveId | null): PowerBookState {
  return id === null || book.known.includes(id) ? { ...book, worn: id } : book;
}

/** One of this boss's own, not just any epic that fell. */
export const isOwnEpic = (kind: MobKind, item: Pick<GearItem, 'rarity' | 'passiveId'>): boolean =>
  item.rarity === 'epic' && (BOSS_EPICS[kind] ?? []).some((key) => EPIC_BY_KEY.get(key)?.passiveId === item.passiveId);

/** A win without that boss's own epic brings the hero closer. With it, the bar stays as it is. */
export function addMarks(book: PowerBookState, kind: MobKind, tier: WorldTier, gotEpic: boolean): { book: PowerBookState; isFullNow: boolean } {
  const before = book.marks[kind] ?? 0;
  if (!BOSS_EPICS[kind] || gotEpic || before >= MARKS_FULL) return { book, isFullNow: false };
  const after = Math.min(MARKS_FULL, before + MARKS_PER_WIN[tier]);
  return { book: { ...book, marks: { ...book.marks, [kind]: after } }, isFullNow: after >= MARKS_FULL };
}

export const getWinsLeft = (marks: number, tier: WorldTier): number => Math.ceil((MARKS_FULL - Math.min(MARKS_FULL, marks)) / MARKS_PER_WIN[tier]);

/** What a full bar of this boss can be spent on. */
export function getEpicChoices(kind: MobKind): ChaseEpicTemplate[] {
  return [...(BOSS_EPICS[kind] ?? []), ...(WANDERING_EPICS[kind] ?? [])].flatMap((key) => EPIC_BY_KEY.get(key) ?? []);
}

/** Empties the bar. Null when it is not full, or when this boss has no such epic. */
export function spendMarks(book: PowerBookState, kind: MobKind, key: string): { book: PowerBookState; epic: ChaseEpicTemplate } | null {
  const epic = getEpicChoices(kind).find((e) => e.key === key);
  if (!epic || (book.marks[kind] ?? 0) < MARKS_FULL) return null;
  return { book: { ...book, marks: { ...book.marks, [kind]: 0 } }, epic };
}

const getEpicAct = (e: ChaseEpicTemplate): ActId => (e.sourceLabel.startsWith('Act 3') ? 3 : e.sourceLabel.startsWith('Act 2') ? 2 : 1);

export interface EpicPage {
  epic: ChaseEpicTemplate;
  act: ActId;
  /** Null: any foe of the act may have it. */
  boss: MobKind | null;
}

export const EPIC_PAGES: readonly EpicPage[] = EPICS.map((epic) => ({
  epic,
  act: getEpicAct(epic),
  boss: (Object.keys(BOSS_EPICS) as MobKind[]).find((kind) => BOSS_EPICS[kind]!.includes(epic.key)) ?? null,
}));

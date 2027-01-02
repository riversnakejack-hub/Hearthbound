import { STORY_QUEST_MAP, STORY_QUESTS, type QuestCast, type QuestStep, type StoryQuest } from '../data/storyQuests';
import { xpForLevel } from './combat';
import { generateSmartLootItem } from './loot';
import { createRng } from './rng';
import type {
  ActId,
  ActiveStoryQuest,
  ClassId,
  GearItem,
  MobEntity,
  StoryQuestId,
  StoryQuestState,
  Vec2,
  WorldTier,
} from './types';
import { createCompanyFoe, describeTraits, getFoeHpAtLevel, HELPERS_BY_TIER, MERCHANT_PRICE, rollTraits, TRAITS_BY_TIER } from './wilds';

// ===== Where a story stands =====

export type StoryQuestStatus = 'locked' | 'offered' | 'active' | 'ready' | 'done';

/** A hero may take on a quest from this many levels below it. */
const EARLY_LEVELS = 2;
const ACTS: readonly ActId[] = [1, 2, 3];

export function createStoryQuestState(): StoryQuestState {
  return { active: {}, done: [], gifts: {} };
}

/** The quest the act's story is at, or null once it has all been told. */
export function getCurrentQuest(state: StoryQuestState, act: ActId): StoryQuest | null {
  return STORY_QUESTS.find((q) => q.act === act && !state.done.includes(q.id)) ?? null;
}

export function getRequiredLevel(quest: StoryQuest): number {
  return Math.max(1, quest.level - EARLY_LEVELS);
}

export function getQuestStatus(state: StoryQuestState, quest: StoryQuest, heroLevel: number): StoryQuestStatus {
  if (state.done.includes(quest.id)) return 'done';
  const active = state.active[quest.act];
  if (active?.id === quest.id) return active.step >= quest.steps.length ? 'ready' : 'active';
  return getCurrentQuest(state, quest.act) === quest && heroLevel >= getRequiredLevel(quest) ? 'offered' : 'locked';
}

export function getActiveStep(state: StoryQuestState, act: ActId): { quest: StoryQuest; step: QuestStep; marks: readonly number[] } | null {
  const active = state.active[act];
  const quest = active && STORY_QUEST_MAP[active.id];
  const step = quest?.steps[active!.step];
  return quest && step ? { quest, step, marks: active!.marks } : null;
}

export function acceptQuest(state: StoryQuestState, act: ActId, heroLevel: number): StoryQuestState {
  const quest = getCurrentQuest(state, act);
  if (!quest || getQuestStatus(state, quest, heroLevel) !== 'offered') return state;
  return { ...state, active: { ...state.active, [act]: { id: quest.id, step: 0, marks: [] } } };
}

/** How many things a step asks for: posts to light, pages to find. */
export function getStepGoal(step: QuestStep): number {
  // A race is run in one go, so nothing of it is kept
  return step.kind === 'light' || step.kind === 'recover' || step.kind === 'search' ? step.spots.length : 1;
}

/** Ends the current step, whatever is left of it. */
export function finishStep(state: StoryQuestState, act: ActId): StoryQuestState {
  const active = state.active[act];
  if (!active || !getActiveStep(state, act)) return state;
  return { ...state, active: { ...state.active, [act]: { ...active, step: active.step + 1, marks: [] } } };
}

/** Ticks off one spot (or one beaten ambush on a walk home). The last spot ends the step. */
export function markSpot(state: StoryQuestState, act: ActId, index: number): StoryQuestState {
  const active = state.active[act];
  const at = getActiveStep(state, act);
  if (!active || !at || active.marks.includes(index)) return state;
  const marks = [...active.marks, index];
  const marked = { ...state, active: { ...state.active, [act]: { ...active, marks } } };
  return at.step.kind !== 'escort' && marks.length >= getStepGoal(at.step) ? finishStep(marked, act) : marked;
}

/** Hands a finished quest in. Returns null when it is not ready, or a gift still has to be chosen. */
export function completeQuest(state: StoryQuestState, act: ActId, giftId?: string): StoryQuestState | null {
  const active = state.active[act];
  if (!active || active.step < STORY_QUEST_MAP[active.id].steps.length) return null;
  const quest = STORY_QUEST_MAP[active.id];
  if (quest.gifts && !quest.gifts.some((g) => g.id === giftId)) return null;
  const { [act]: _finished, ...others } = state.active;
  return {
    active: others,
    done: [...state.done, quest.id],
    gifts: quest.gifts ? { ...state.gifts, [quest.id]: giftId! } : state.gifts,
  };
}

/** One line for the tracker. */
export function describeObjective(state: StoryQuestState, act: ActId): string | null {
  const at = getActiveStep(state, act);
  if (!at) return null;
  const goal = getStepGoal(at.step);
  return goal > 1 ? `${at.step.objective} (${at.marks.length}/${goal})` : at.step.objective;
}

/** The old keeper's hatch stays open once it has been found. */
export function isCellarOpen(state: StoryQuestState): boolean {
  const active = state.active[1];
  return state.done.includes('a1_cellar') || (active?.id === 'a1_cellar' && active.step > 0);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Keeps whatever still makes sense. Saves from before the quests simply start the stories. */
export function sanitizeStoryQuests(raw: unknown): StoryQuestState {
  const clean = createStoryQuestState();
  if (!isRecord(raw)) return clean;
  const done = Array.isArray(raw.done) ? raw.done : [];
  for (const act of ACTS) {
    // A story is told in order, so a gap means everything after it is not done
    for (const quest of STORY_QUESTS.filter((q) => q.act === act)) {
      if (!done.includes(quest.id)) break;
      clean.done.push(quest.id);
    }
  }
  const gifts = isRecord(raw.gifts) ? raw.gifts : {};
  for (const quest of STORY_QUESTS) {
    const gift = quest.gifts?.find((g) => g.id === gifts[quest.id]);
    if (gift && clean.done.includes(quest.id)) clean.gifts[quest.id] = gift.id;
  }
  const active = isRecord(raw.active) ? raw.active : {};
  for (const act of ACTS) {
    const entry = active[act];
    const quest = getCurrentQuest(clean, act);
    if (!isRecord(entry) || !quest || entry.id !== quest.id) continue;
    const step = Number.isInteger(entry.step) ? Math.min(quest.steps.length, Math.max(0, entry.step as number)) : 0;
    const spec = quest.steps[step];
    const limit = !spec ? 0 : spec.kind === 'escort' ? spec.ambushes.length : getStepGoal(spec);
    const marks = (Array.isArray(entry.marks) ? entry.marks : []).filter(
      (m, i, all): m is number => Number.isInteger(m) && (m as number) >= 0 && (m as number) < limit && all.indexOf(m) === i,
    );
    const kept: ActiveStoryQuest = { id: quest.id, step, marks: spec?.kind === 'escort' || marks.length < limit ? marks : [] };
    clean.active[act] = kept;
  }
  return clean;
}

// ===== Rewards =====

const LAST_ITEM_LEVEL: Record<ActId, number> = { 1: 8, 2: 20, 3: 30 };
/** Of the XP that the quest's own level asks for. */
/** Heroes reach the coast well below its levels, and its stories help them catch up. */
const ACT3_XP_SHARE = 0.65;
const XP_SHARE = 0.1;

export interface QuestPurse {
  dust: number;
  brass: number;
  rune: boolean;
}

export type QuestReward = { kind: 'item'; item: GearItem } | { kind: 'purse'; purse: QuestPurse };

export function getQuestXp(quest: StoryQuest): number {
  return Math.round(xpForLevel(quest.level) * (quest.act === 3 ? ACT3_XP_SHARE : XP_SHARE));
}

/** Three to pick one from. The same hero is always shown the same three, so closing the panel rolls nothing. */
export function createQuestRewards(quest: StoryQuest, classId: ClassId, heroLevel: number): QuestReward[] {
  const itemLevel = Math.max(quest.level + 1, Math.min(heroLevel, LAST_ITEM_LEVEL[quest.act]));
  const seed = [...`${quest.id}:${classId}:${itemLevel}`].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
  const rng = createRng(seed);
  const items = quest.rewardSlots.map(
    (slot): QuestReward => ({
      kind: 'item',
      item: generateSmartLootItem({
        itemLevel,
        classId,
        tier: 'miniboss',
        actNumber: quest.act,
        magicFind: 0,
        rng,
        idSeed: `quest-${quest.id}-${slot}`,
        forcedRarity: 'rare',
        plain: true,
        forcedSlot: slot,
        sourceLabel: `Quest · ${quest.title}`,
      }),
    }),
  );
  const purse = quest.act === 1 ? { dust: 30 + quest.level * 3, brass: 0, rune: false } : { dust: 40 + quest.level * 2, brass: 8, rune: true };
  return [...items, { kind: 'purse', purse }];
}

export interface GiftPerks {
  xpMult: number;
  relicPrice: number;
  blessingMult: number;
  moveSpeed: number;
  bossBrass: number;
  chestRunes: boolean;
  flaskMult: number;
  magicFind: number;
  takenMult: number;
}

/** What the lanterns given away do for the hero. */
export function getGiftPerks({ gifts }: Pick<StoryQuestState, 'gifts'>): GiftPerks {
  return {
    xpMult: gifts.a1_last === 'rowan' ? 1.03 : 1,
    relicPrice: gifts.a1_last === 'pemberton' ? 20 : MERCHANT_PRICE,
    blessingMult: gifts.a1_last === 'hollow' ? 1.5 : 1,
    moveSpeed: gifts.a2_watch === 'road' ? 0.05 : 0,
    bossBrass: gifts.a2_watch === 'orin' ? 3 : 0,
    chestRunes: gifts.a2_watch === 'wren',
    flaskMult: gifts.a3_lamp === 'maren' ? 1.15 : 1,
    magicFind: gifts.a3_lamp === 'boats' ? 0.08 : 0,
    takenMult: gifts.a3_lamp === 'king' ? 0.97 : 1,
  };
}

// ===== Foes that belong to a quest =====

/** Marks a foe as the quest's own: it never counts toward clearing the act, and goes when the scene does. */
export const QUEST_EVENT_PREFIX = 'quest-';
export const isQuestFoe = (mob: Pick<MobEntity, 'eventId'>) => mob.eventId?.startsWith(QUEST_EVENT_PREFIX) === true;
export const isSnuffer = (mob: Pick<MobEntity, 'name'>) => mob.name === 'Snuffer';

/** They come in waves, so each is lighter than the foes that live there. Act 2 foes are sturdy to begin with. */
const COMPANY_HP: Record<ActId, number> = { 1: 0.85, 2: 0.55, 3: 0.55 };
const HUNTED_HP: Record<ActId, number> = { 1: 7, 2: 11, 3: 11 };

export function createQuestFoes(
  quest: StoryQuest,
  key: string,
  cast: QuestCast,
  places: readonly Vec2[],
  heroLevel: number,
  tier: WorldTier,
): MobEntity[] {
  const foeHp = getFoeHpAtLevel(quest.act, quest.level);
  return cast.map(([kind, name], i) =>
    createCompanyFoe(
      {
        id: `${QUEST_EVENT_PREFIX}${quest.id}-${key}-${i + 1}`,
        kind,
        name,
        level: quest.level,
        hp: foeHp * COMPANY_HP[quest.act],
        at: places[i % places.length],
        extras: { eventId: `${QUEST_EVENT_PREFIX}${quest.id}`, isSummon: true, wildRank: 'helper' },
      },
      heroLevel,
      tier,
    ),
  );
}

export function createHuntedFoes(quest: StoryQuest, step: Extract<QuestStep, { kind: 'hunt' }>, heroLevel: number, tier: WorldTier): MobEntity[] {
  const { foe, at } = step;
  const traits = rollTraits(foe.trait, TRAITS_BY_TIER[tier], createRng(quest.level * 977));
  const foeHp = getFoeHpAtLevel(quest.act, quest.level);
  const id = `${QUEST_EVENT_PREFIX}${quest.id}-leader`;
  const leader = createCompanyFoe(
    {
      id,
      kind: foe.kind,
      name: foe.name,
      level: quest.level + 1,
      hp: foeHp * HUNTED_HP[quest.act],
      at,
      scale: 1.45,
      boss: true,
      extras: { eventId: `${QUEST_EVENT_PREFIX}${quest.id}`, isSummon: true, wildRank: 'named', traits, affix: describeTraits(traits) },
    },
    heroLevel,
    tier,
  );
  const cast = Array.from({ length: HELPERS_BY_TIER[tier] }, () => [foe.kind, foe.helper] as const);
  return [leader, ...createQuestFoes(quest, 'helper', cast, ringPlaces(at, cast.length, 90), heroLevel, tier)];
}

/** Evenly round a point, a little flattened like everything else on the ground. */
export function ringPlaces(at: Vec2, count: number, radius: number): Vec2[] {
  return Array.from({ length: count }, (_, i) => {
    const a = Math.PI * 0.25 + (i * Math.PI * 2) / count;
    return { x: at.x + Math.cos(a) * radius, y: at.y + Math.sin(a) * radius * 0.78 };
  });
}

// ===== Walking somebody home =====

export const ESCORT_SPEED = 118;
/** They stop and wait for a hero who gets further ahead or behind than this. */
export const ESCORT_KEEPS_UP = 320;

export interface Walker extends Vec2 {
  /** The point on the path they are heading for. */
  next: number;
}

/** Starts at the last ambush already beaten, so a fall never means walking it all again. */
export function createWalker(step: Extract<QuestStep, { kind: 'escort' }>, marks: readonly number[]): Walker {
  const from = marks.reduce((far, m) => Math.max(far, step.ambushes[m]?.at ?? 0), 0);
  return { ...step.path[from], next: from + 1 };
}

/** Moves along the path and returns the point just reached, if any. */
export function stepWalker(walker: Walker, path: readonly Vec2[], dt: number): number | null {
  const to = path[walker.next];
  if (!to) return null;
  const gap = Math.hypot(to.x - walker.x, to.y - walker.y);
  const stride = ESCORT_SPEED * dt;
  if (gap > stride) {
    walker.x += ((to.x - walker.x) / gap) * stride;
    walker.y += ((to.y - walker.y) / gap) * stride;
    return null;
  }
  walker.x = to.x;
  walker.y = to.y;
  walker.next += 1;
  return walker.next - 1;
}

// ===== Keeping a light burning =====

export const SNUFF_RANGE = 96;
export const SNUFFER_WALK_SPEED = 84;
/** Light lost a second to each snuffer at the flame, out of 100. */
export const SNUFF_PER_SEC: Record<WorldTier, number> = { cozy: 2.5, adventurer: 4.5, heroic: 7 };
/** Won back for every wave seen off. */
export const WAVE_RELIGHT = 15;

export function stepLight(light: number, snuffers: number, tier: WorldTier, dt: number): number {
  return Math.max(0, light - snuffers * SNUFF_PER_SEC[tier] * dt);
}

// ===== Looking for something hidden =====

export const FOUND_WITHIN = 58;

export type Warmth = 'cold' | 'cool' | 'warm' | 'hot';

export function getWarmth(distance: number, radius: number): Warmth {
  if (distance > radius * 1.5) return 'cold';
  if (distance > radius * 0.8) return 'cool';
  return distance > radius * 0.45 ? 'warm' : 'hot';
}

export const STORY_QUEST_IDS: readonly StoryQuestId[] = STORY_QUESTS.map((q) => q.id);

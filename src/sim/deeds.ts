import { FISH } from '../data/camp';
import { FOE_PAGES } from '../data/bestiary';
import { DEEDS, type Deed, type DeedId } from '../data/deeds';
import { COMFORT_LEVELS, HOME_SETS, type HomeSetId } from '../data/homeSets';
import { GEAR_SETS } from '../data/relics';
import { STORY_QUESTS } from '../data/storyQuests';
import { getPageStage } from './bestiary';
import { CAMP_UPGRADES } from './bounties';
import { countCompletedClassQuests } from './classQuests';
import { getComfort, getSetProgress } from './comfort';
import type { DeedState, MobEntity, PersistentRpgState, WorldTier } from './types';

export const createDeedState = (): DeedState => ({ done: [], title: null });

export const DEED_MAP = Object.fromEntries(DEEDS.map((d) => [d.id, d])) as Record<DeedId, Deed>;

interface Count {
  have: number;
  need: number;
}

type Countable = Pick<
  PersistentRpgState,
  'level' | 'codex' | 'camp' | 'campUpgrades' | 'storyQuests' | 'classQuests' | 'totalKills' | 'runsCleared' | 'deepKettle' | 'nightfallKills' | 'starsCaught' | 'bossRushBests' | 'housing' | 'snailMount' | 'jokeLevel' | 'act3Completed' | 'driftBottlesOpened'
>;

/** One deed for every furniture set that stands complete in the house. */
const SET_COUNTS = Object.fromEntries(
  HOME_SETS.map((set) => [set.id, (s: Countable): Count => getSetProgress(s.housing ?? { placed: [] }, set)]),
) as Record<HomeSetId, (s: Countable) => Count>;

/** Deeds that can be read off the save. The others are won in the moment: see getFightDeeds. */
const COUNTS: Partial<Record<DeedId, (s: Countable) => Count>> = {
  badger_friend: (s) => ({ have: s.codex.killsByKind.honey_badger ?? 0, need: 5 }),
  cheese_inspector: (s) => ({ have: s.codex.killsByKind.mouse_baron ?? 0, need: 3 }),
  hard_lessons: (s) => ({ have: s.codex.lessons?.length ?? 0, need: 5 }),
  mimic_hunter: (s) => ({ have: s.codex.killsByKind.chest_mimic ?? 0, need: 3 }),
  giggle_catcher: (s) => ({ have: s.codex.killsByKind.lantern_thief ?? 0, need: 3 }),
  wild_hunter: (s) => ({ have: s.codex.namedElites?.length ?? 0, need: 15 }),
  naturalist: (s) => ({ have: FOE_PAGES.filter((p) => getPageStage(s.codex, p) === 'full').length, need: FOE_PAGES.length }),
  dressed_up: (s) => ({
    have: Math.max(...GEAR_SETS.map((set) => Object.values(set.pieces).filter((n) => s.codex.foundRelics?.includes(n)).length)),
    need: 4,
  }),
  treasure_nose: (s) => ({ have: s.codex.discoveredEpics.length, need: 8 }),
  angler: (s) => ({ have: FISH.filter((f) => (s.camp.bestCm[f.id] ?? 0) > 0).length, need: FISH.length }),
  home_maker: (s) => ({ have: CAMP_UPGRADES.filter((u) => (s.campUpgrades[u.id] ?? 0) >= u.maxRank).length, need: 5 }),
  camp_friend: (s) => ({ have: s.storyQuests.done.length, need: STORY_QUESTS.length }),
  broom: (s) => ({ have: s.totalKills, need: 1000 }),
  once_more: (s) => ({ have: s.runsCleared, need: 5 }),
  old_hand: (s) => ({ have: s.level, need: 20 }),
  night_walker: (s) => ({ have: s.nightfallKills ?? 0, need: 50 }),
  kettle_delver: (s) => ({ have: s.deepKettle?.bestFloor ?? 0, need: 5 }),
  abyssal_brewer: (s) => ({ have: s.deepKettle?.bestFloor ?? 0, need: 10 }),
  class_historian: (s) => ({ have: countCompletedClassQuests(s.classQuests), need: 3 }),
  star_catcher: (s) => ({ have: s.starsCaught ?? 0, need: 3 }),
  ...SET_COUNTS,
  splendid_home: (s) => ({ have: getComfort(s.housing ?? { placed: [] }).points, need: COMFORT_LEVELS[COMFORT_LEVELS.length - 1].points }),
  good_host: (s) => ({ have: s.housing?.visits ?? 0, need: 10 }),
  gauntlet_champion: (s) => ({ have: Object.keys(s.bossRushBests ?? {}).length, need: 1 }),
  snail_whisperer: (s) => ({ have: s.snailMount?.feedings ?? 0, need: 3 }),
  tea_party_crasher: (s) => ({ have: s.jokeLevel?.clears ?? 0, need: 1 }),
  tidecoast_explorer: (s) => ({ have: s.act3Completed ? 1 : 0, need: 1 }),
  bottle_collector: (s) => ({ have: s.driftBottlesOpened?.length ?? 0, need: 4 }),
};

/** How far along a deed is, or null for one that is won in a single fight. */
export function getDeedCount(state: Countable, id: DeedId): Count | null {
  const count = COUNTS[id]?.(state);
  return count ? { have: Math.min(count.have, count.need), need: count.need } : null;
}

/** Deeds this win earns by how it was won. `unhurt`: nothing at all hurt the hero since this foe took notice. */
export function getFightDeeds(
  mob: Pick<MobEntity, 'kind' | 'tier' | 'wildRank'>,
  tier: WorldTier,
  unhurt: boolean,
  nightfallActive = false,
): DeedId[] {
  const won: DeedId[] = [];
  if (unhurt && mob.tier === 'miniboss' && !mob.wildRank) won.push('nimble');
  const name =
    mob.kind === 'marcus_rattlesnake'
      ? 'marcus'
      : mob.kind === 'bellkeeper_sentinel'
        ? 'bellkeeper'
        : mob.kind === 'old_barnacle_king'
          ? 'barnacle_king'
          : null;
  if (name && unhurt && tier !== 'cozy') won.push(`untouched_${name}`);
  if (name && tier === 'heroic') won.push(`heroic_${name}`);
  if (name && nightfallActive) won.push('night_boss_slayer');
  return won;
}

/** Adds what was just won and whatever the save now shows. The same object when nothing is new. */
export function recordDeeds(state: Countable & { deeds: DeedState }, won: readonly DeedId[] = []): { deeds: DeedState; fresh: Deed[] } {
  const fresh = DEEDS.filter((d) => {
    if (state.deeds.done.includes(d.id)) return false;
    const count = getDeedCount(state, d.id);
    return won.includes(d.id) || (count !== null && count.have >= count.need);
  });
  return fresh.length === 0 ? { deeds: state.deeds, fresh } : { deeds: { ...state.deeds, done: [...state.deeds.done, ...fresh.map((d) => d.id)] }, fresh };
}

/** Only a title the hero has earned can be worn. Choosing the worn one takes it off. */
export function wearTitle(deeds: DeedState, id: DeedId): DeedState {
  if (!deeds.done.includes(id)) return deeds;
  return { ...deeds, title: deeds.title === id ? null : id };
}

export function sanitizeDeeds(raw: unknown): DeedState {
  if (typeof raw !== 'object' || raw === null) return createDeedState();
  const { done, title } = raw as { done?: unknown; title?: unknown };
  const known = DEEDS.map((d) => d.id).filter((id) => Array.isArray(done) && done.includes(id));
  return { done: known, title: known.find((id) => id === title) ?? null };
}

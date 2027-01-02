import { SCROLL_DUNGEONS } from '../data/mapScrolls';
import { POT_RECIPES } from '../data/potRecipes';
import { SIGHTS } from '../data/sights';
import { getBestEverywhere } from './vows';
import { VOW_SHELF } from '../data/vows';
import { FISH } from '../data/camp';
import { FOE_PAGES } from '../data/bestiary';
import { DEEDS, type Deed, type DeedId } from '../data/deeds';
import { COMFORT_LEVELS, HOME_SETS, type HomeSetId } from '../data/homeSets';
import { FAVORS } from '../data/favors';
import { MAX_FISHING_SKILL } from '../data/fishing';
import { GARDEN_SEEDS } from '../data/housing';
import { HARBOR } from '../data/harbor';
import { HEART_IDS, MOST_HEARTS } from '../data/hearts';
import { PETS } from '../data/pets';
import { SOUVENIRS } from '../data/trips';
import { GEAR_SETS } from '../data/relics';
import { STORY_QUESTS } from '../data/storyQuests';
import { getPageStage } from './bestiary';
import { STANDING_STEPS } from '../data/standing';
import { CAMP_UPGRADES } from './bounties';
import { countMedals, getCollection, getCollectionShare } from './collection';
import { countCompletedClassQuests } from './classQuests';
import { countHelped } from './favors';
import { countGrownKinds } from './garden';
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
  'level' | 'codex' | 'camp' | 'campUpgrades' | 'storyQuests' | 'classQuests' | 'totalKills' | 'runsCleared' | 'deepKettle' | 'nightfallKills' | 'starsCaught' | 'bossRushBests' | 'housing' | 'snailMount' | 'jokeLevel' | 'act3Completed' | 'driftBottlesOpened' | 'favors' | 'trips' | 'harbor' | 'pets' | 'vows' | 'stall' | 'giants' | 'sights' | 'potRecipes' | 'mapScrolls'
>;

/** One deed for every furniture set that stands complete in the house. */
const SET_COUNTS = Object.fromEntries(
  HOME_SETS.map((set) => [set.id, (s: Countable): Count => getSetProgress(s.housing ?? { placed: [] }, set)]),
) as Record<HomeSetId, (s: Countable) => Count>;

const countCaught = (s: Countable): number => FISH.filter((f) => (s.camp.bestCm[f.id] ?? 0) > 0).length;

/** Deeds that can be read off the save. The others are won in the moment: see getFightDeeds. */
const COUNTS: Partial<Record<DeedId, (s: Countable) => Count>> = {
  badger_friend: (s) => ({ have: s.codex.killsByKind.honey_badger ?? 0, need: 5 }),
  cheese_inspector: (s) => ({ have: s.codex.killsByKind.mouse_baron ?? 0, need: 3 }),
  hard_lessons: (s) => ({ have: s.codex.lessons?.length ?? 0, need: 5 }),
  mimic_hunter: (s) => ({ have: s.codex.killsByKind.chest_mimic ?? 0, need: 3 }),
  giggle_catcher: (s) => ({ have: s.codex.killsByKind.lantern_thief ?? 0, need: 3 }),
  wild_hunter: (s) => ({ have: s.codex.namedElites?.length ?? 0, need: 15 }),
  naturalist: (s) => ({ have: FOE_PAGES.filter((p) => getPageStage(s.codex, p) === 'full').length, need: FOE_PAGES.length }),
  medal_chest: (s) => ({ have: countMedals(s.codex), need: 24 }),
  curator: (s) => ({ have: getCollectionShare(getCollection(s)), need: 50 }),
  completionist: (s) => ({ have: getCollectionShare(getCollection(s)), need: 100 }),
  dressed_up: (s) => ({
    have: Math.max(...GEAR_SETS.map((set) => Object.values(set.pieces).filter((n) => s.codex.foundRelics?.includes(n)).length)),
    need: 4,
  }),
  treasure_nose: (s) => ({ have: s.codex.discoveredEpics.length, need: 8 }),
  angler: (s) => ({ have: countCaught(s), need: 6 }),
  full_net: (s) => ({ have: countCaught(s), need: FISH.length }),
  fish_legends: (s) => ({ have: FISH.filter((f) => f.legend && s.camp.bestCm[f.id]).length, need: FISH.filter((f) => f.legend).length }),
  master_angler: (s) => ({ have: s.camp.angler.skill, need: MAX_FISHING_SKILL }),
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
  road_friend: (s) => ({ have: Object.keys(s.favors?.helped ?? {}).length, need: FAVORS.length }),
  postcards: (s) => ({ have: s.trips?.done ?? 0, need: 15 }),
  shelf_of_wonders: (s) => ({ have: s.trips?.souvenirs.length ?? 0, need: SOUVENIRS.length }),
  harbor_master: (s) => ({ have: s.harbor?.fixed.length ?? 0, need: HARBOR.length }),
  small_friends: (s) => ({ have: s.pets?.friends.length ?? 0, need: PETS.length }),
  heart_of_camp: (s) => ({ have: HEART_IDS.filter((id) => (s.camp.hearts?.[id] ?? 0) >= MOST_HEARTS).length, need: HEART_IDS.length }),
  pillar_of_camp: (s) => ({ have: s.camp.standing ?? 0, need: STANDING_STEPS[STANDING_STEPS.length - 1].need }),
  master_hunter: (s) => ({ have: s.camp.hunted ?? 0, need: 15 }),
  many_hands: (s) => ({ have: countHelped(s.favors ?? { helped: {} }), need: 25 }),
  vow_keeper: (s) => ({ have: Math.max(...getBestEverywhere(s.vows)), need: 3 }),
  vow_bearer: (s) => ({ have: Math.max(...getBestEverywhere(s.vows)), need: 8 }),
  vow_everywhere: (s) => ({ have: getBestEverywhere(s.vows).filter((n) => n >= 5).length, need: 3 }),
  shelf_cleared: (s) => ({ have: s.vows?.shelf.length ?? 0, need: VOW_SHELF.length }),
  shopkeeper: (s) => ({ have: s.stall?.sold ?? 0, need: 25 }),
  giant_hunter: (s) => ({ have: s.giants?.beaten ?? 0, need: 6 }),
  pot_whisperer: (s) => ({ have: s.potRecipes?.length ?? 0, need: POT_RECIPES.length }),
  mapmaker: (s) => ({ have: s.mapScrolls?.inked.length ?? 0, need: SCROLL_DUNGEONS.length }),
  sightseer: (s) => ({ have: s.sights?.length ?? 0, need: SIGHTS.length }),
  ...SET_COUNTS,
  splendid_home: (s) => ({ have: getComfort(s.housing ?? { placed: [] }).points, need: COMFORT_LEVELS[COMFORT_LEVELS.length - 1].points }),
  good_host: (s) => ({ have: s.housing?.visits ?? 0, need: 10 }),
  gauntlet_champion: (s) => ({ have: Object.keys(s.bossRushBests ?? {}).length, need: 1 }),
  snail_whisperer: (s) => ({ have: s.snailMount?.feedings ?? 0, need: 3 }),
  tea_party_crasher: (s) => ({ have: s.jokeLevel?.clears ?? 0, need: 1 }),
  tidecoast_explorer: (s) => ({ have: s.act3Completed ? 1 : 0, need: 1 }),
  green_thumb: (s) => ({ have: countGrownKinds(s.housing), need: GARDEN_SEEDS.length }),
  market_gardener: (s) => ({ have: s.housing?.ordersDone ?? 0, need: 15 }),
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

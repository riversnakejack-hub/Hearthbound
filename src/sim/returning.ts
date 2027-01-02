import { isSold } from './stall';
import { DEEDS } from '../data/deeds';
import { FOE_PAGES } from '../data/bestiary';
import { SEED_MAP } from '../data/housing';
import { PETS, TREATS_NEEDED } from '../data/pets';
import { STANDING_STEPS } from '../data/standing';
import { TRIP_FOLK } from '../data/trips';
import { getPageStage } from './bestiary';
import { getDeedCount } from './deeds';
import { countFillableOrders } from './garden';
import { getPlotProgress } from './housing';
import { countRelatives } from './pets';
import { xpForLevel } from './combat';
import { isHome } from './trips';
import type { NearGoal, PersistentRpgState } from './types';

/** Shorter breaks get no card. */
export const AWAY_HOURS = 1;
export const NEAR_GOALS = 3;
/** Anything less far along than this is not "nearly there". */
const NEAR_FROM = 0.4;

const list = (names: readonly string[]): string =>
  names.length <= 1 ? (names[0] ?? '') : names.length > 3 ? `${names.slice(0, 3).join(', ')} and ${names.length - 3} more` : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

/** What happened while nobody was playing. Good news only, and nothing when there is none. */
export function getAwayNews(s: Pick<PersistentRpgState, 'housing' | 'trips' | 'daily' | 'level' | 'stall'>, awayHours: number, nowMs: number): string[] {
  if (awayHours < AWAY_HOURS) return [];
  const news: string[] = [];
  const ripe = s.housing?.plots.filter((p) => p.seedId && getPlotProgress(p, nowMs).ready) ?? [];
  if (ripe.length > 0) news.push(`🌾 Ripe in the garden: ${list([...new Set(ripe.map((p) => SEED_MAP[p.seedId!].cropName))])}.`);
  const back = s.trips?.away.filter((run) => isHome(run, nowMs)).map((run) => TRIP_FOLK.find((f) => f.id === run.who)?.name ?? 'a friend') ?? [];
  if (back.length > 0) news.push(`🗺️ Back from the road: ${list(back)}.`);
  const sold = s.stall?.goods.filter((g) => isSold(g, nowMs)).length ?? 0;
  if (sold > 0) news.push(`🪙 Sold at your stall: ${sold === 1 ? 'one piece' : `${sold} pieces`}. The Dust is in the till.`);
  const orders = s.housing ? countFillableOrders(s.housing) : 0;
  if (orders > 0) news.push(`🧺 ${orders === 1 ? 'An order' : `${orders} orders`} at the garden gate can be filled right away.`);
  if (s.housing?.visitor) news.push('🫖 Somebody is sitting in your house, waiting to say hello.');
  const parcels = s.level >= 2 ? (s.daily?.parcels ?? 0) : 0;
  if (parcels > 0) news.push(`🎁 ${parcels === 1 ? 'A parcel is' : `${parcels} parcels are`} waiting by the fire.`);
  if ((s.daily?.rest ?? 0) >= 0.1) news.push('😴 You are well rested: foes give half again as much experience for a while.');
  return news;
}

type Striver = Parameters<typeof getDeedCount>[0] & Pick<PersistentRpgState, 'xp' | 'deeds'>;

/** The few things the hero is closest to, one of each sort, so there is always something to finish. */
export function getNearGoals(s: Striver, nowMs: number): NearGoal[] {
  const goals: Array<NearGoal & { sort: string }> = [];
  const add = (sort: string, icon: string, name: string, how: string, have: number, need: number) => {
    if (have < need && have / need >= NEAR_FROM) goals.push({ sort, icon, name, how, have: Math.floor(have), need });
  };
  const xpNeeded = xpForLevel(s.level);
  if (xpNeeded > 0) add('level', '⭐', `Level ${s.level + 1}`, 'Beat foes and finish jobs', Math.round((s.xp / xpNeeded) * 100), 100);
  for (const d of DEEDS) {
    const count = s.deeds.done.includes(d.id) ? null : getDeedCount(s, d.id);
    // One of one is no way along
    if (count && count.need > 1) add('deed', '🏆', d.title, d.task, count.have, count.need);
  }
  const standing = s.camp.standing ?? 0;
  const step = STANDING_STEPS.find((x) => standing < x.need);
  if (step) add('standing', '🏕️', step.name, step.text, standing, step.need);
  for (const page of FOE_PAGES) {
    if (getPageStage(s.codex, page) !== 'full') add('page', '📖', `The page on ${page.name}`, 'Beat a few more', s.codex.killsByKind[page.kind] ?? 0, page.need);
  }
  for (const pet of PETS) {
    if (s.pets?.friends.includes(pet.id)) continue;
    const fed = s.pets?.fed[pet.id] ?? 0;
    if (fed > 0) add('pet', pet.icon, pet.kind, 'Bring it another treat', fed, TREATS_NEEDED);
    else add('pet', '🐾', 'Somebody small is watching', `Beat more of ${pet.after.who}`, countRelatives(pet, s.codex), pet.after.count);
  }
  const growing = s.housing?.plots.filter((p) => p.seedId && !getPlotProgress(p, nowMs).ready) ?? [];
  for (const plot of growing) add('plot', SEED_MAP[plot.seedId!].icon, SEED_MAP[plot.seedId!].cropName, 'Growing in your garden', getPlotProgress(plot, nowMs).progress * 100, 100);

  goals.sort((a, b) => b.have / b.need - a.have / a.need);
  const seen = new Set<string>();
  return goals
    .filter((g) => !seen.has(g.sort) && seen.add(g.sort))
    .slice(0, NEAR_GOALS)
    .map(({ sort: _sort, ...goal }) => goal);
}

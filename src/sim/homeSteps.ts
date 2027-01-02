import { FISH } from '../data/camp';
import { LEGENDS, MAX_FISHING_SKILL, RODS } from '../data/fishing';
import { GARDEN_RECIPES, GARDEN_SEEDS } from '../data/housing';
import { getComfort } from './comfort';
import { countFillableOrders, hasTool } from './garden';
import { canCookGardenRecipe, countReadyGardenPlots } from './housing';
import { countTripsHome, getTripFolk, getTripOffers, getTripSlots, isAway, type TripWorld } from './trips';
import type { ActId, AnglerState, CampState, HousingState, TripState } from './types';

/** The one thing worth doing next, in plain words, and the page of the cottage window where it is done. */
export interface HomeStep {
  icon: string;
  text: string;
  tab: 'garden' | 'orders' | 'trips' | 'cook' | 'decorate';
}

const some = (n: number, one: string, more: string): string => (n === 1 ? `One ${one}` : `${n} ${more}`);

/** Everything at home that is ready to be taken: ripe beds, orders that can be filled and friends back from a trip. */
export const countWaitingAtHome = (housing: HousingState, trips: TripState, nowMs: number): number =>
  countReadyGardenPlots(housing, nowMs) + countFillableOrders(housing) + countTripsHome(trips, nowMs);

/** What is ready to take comes first, then what helps on the next run, then what grows by itself once started. */
export function getHomeStep(housing: HousingState, trips: TripState, world: TripWorld, dust: number, nowMs: number): HomeStep | null {
  const ripe = countReadyGardenPlots(housing, nowMs);
  if (ripe > 0) return { icon: '🌾', text: `${some(ripe, 'bed is', 'beds are')} ready to harvest.`, tab: 'garden' };

  const orders = countFillableOrders(housing);
  if (orders > 0) return { icon: '📋', text: `You have what ${orders === 1 ? 'somebody' : 'some people'} ordered. Hand it over for Dust.`, tab: 'orders' };

  const back = countTripsHome(trips, nowMs);
  if (back > 0) return { icon: '🎒', text: `${some(back, 'friend is', 'friends are')} back from a trip, with things to unpack.`, tab: 'trips' };

  if ((housing.lunchbox ?? []).length === 0 && !housing.activeBuff) {
    const dish = GARDEN_RECIPES.find((r) => canCookGardenRecipe(r.id, housing));
    if (dish) return { icon: '🍱', text: `You can make ${dish.name}. Pack it for your next run.`, tab: 'cook' };
  }

  const empty = housing.plots.filter((p) => !p.seedId).length;
  const hasSeeds = Object.values(housing.seeds).some((n) => (n ?? 0) > 0);
  const cheapest = GARDEN_SEEDS.filter((s) => s.dustCost > 0).reduce((a, b) => (b.dustCost < a.dustCost ? b : a));
  if (empty > 0 && hasSeeds) return { icon: '🌱', text: `${some(empty, 'bed lies', 'beds lie')} empty, and you have seeds.`, tab: 'garden' };
  if (empty > 0 && dust >= cheapest.dustCost) return { icon: '🌱', text: `${some(empty, 'bed lies', 'beds lie')} empty. ${cheapest.name} cost ${cheapest.dustCost} Dust each.`, tab: 'garden' };

  const dry = hasTool(housing, 'sprinkler') ? 0 : housing.plots.filter((p) => p.seedId && !p.watered && !(p.giant && p.index % 2 === 1)).length;
  if (dry > 0) return { icon: '💧', text: dry === 1 ? 'Water one bed, and it grows faster.' : `Water ${dry} beds, and they grow faster.`, tab: 'garden' };

  const idle = getTripFolk(world).some((f) => !isAway(trips, f.id));
  if (idle && trips.away.length < getTripSlots(trips.done) && getTripOffers(trips, world).length > 0) return { icon: '🗺️', text: 'Somebody is itching to travel. Send them on a trip.', tab: 'trips' };

  const { points, next } = getComfort(housing);
  if (next) return { icon: '🛋️', text: `Put up ${next.points - points} more different ${next.points - points === 1 ? 'piece' : 'pieces'} for a ${next.name} home. Dishes last longer then.`, tab: 'decorate' };
  return null;
}

/** What to go for next at the water. Something to buy or use first, then a fish that is still missing here. */
export function getFishingStep(angler: AnglerState, camp: Pick<CampState, 'bestCm'>, act: ActId, dust: number): string {
  const rod = RODS.find((r) => angler.skill >= r.skill && !angler.rods.includes(r.id));
  if (rod && dust >= rod.price) return `You are good enough for the ${rod.name}, and you can pay for it.`;
  const missing = FISH.filter((f) => f.act === act && !camp.bestCm[f.id] && !f.legend);
  const plain = missing.filter((f) => !f.when);
  if (plain.length > 0) return `${some(plain.length, 'fish', 'kinds of fish')} you have never caught ${plain.length === 1 ? 'bites' : 'bite'} here at any hour.`;
  const picky = missing[0];
  if (picky) return picky.when === 'night' ? 'One you have never caught bites here only at night.' : `One you have never caught bites here only at ${picky.when}.`;
  const legend = FISH.find((f) => f.act === act && f.legend);
  if (legend && !camp.bestCm[legend.id]) {
    const { skill } = LEGENDS[act];
    return angler.skill >= skill ? 'Only the big one is left here, and it has noticed you.' : `Only the big one is left here. It shows itself from skill ${skill}.`;
  }
  if (rod) return `You are good enough for the ${rod.name}. It costs ${rod.price} Dust.`;
  return angler.skill < MAX_FISHING_SKILL ? 'You know every fish in this act. The next act’s water teaches you more.' : 'You know every fish here, and they know you.';
}


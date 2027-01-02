import { collectSales, createStallState, fitsWish, getPrice, getWish, getWishPrice, putOnStall, takeBack } from './stall';
import { POT_FOUND_GIFT, type PotThing } from '../data/potRecipes';
import { HEARTH_RUNE_MAP, rollRandomRune } from './forging';
import { countBelonging, countThing, describeGoods, matchRecipe, takeThings } from './potRecipes';
import { createRng } from './rng';
import { BAG_MAX_SLOTS } from './inventory';
import { ASK_MAP, type AskId } from '../data/stall';
import { COLLECTION_STEP, getCollectionGifts } from './collection';
import { FISH_MAP, RESIDENT_MAP } from '../data/camp';
import { HEART_DUST, HEARTS, MOST_HEARTS } from '../data/hearts';
import { HARBOR_MAP, MATERIALS } from '../data/harbor';
import { PET_MAP } from '../data/pets';
import { SEED_MAP } from '../data/housing';
import { SOUVENIR_MAP, TRIP_FOLK, TRIP_MAP } from '../data/trips';
import type { ParcelKind } from '../data/daily';
import { addSeeds } from './garden';
import { createHarborState, getTripPace, repair, sellSpareFish } from './harbor';
import { createDefaultHousingState } from './housing';
import { createPetState, feedPet, walkWith } from './pets';
import { createTripState, sendOnTrip, welcomeHome, type TripWorld } from './trips';
import { getResidents } from './campLife';
import { createFavorState } from './favors';
import type { CampState, FishId, HarborId, HeartId, PersistentRpgState, PetId, SeedId, TripFolkId, TripHaul, TripId } from './types';

export type CampAction =
  | { kind: 'send'; tripId: TripId; who: TripFolkId }
  | { kind: 'welcome'; runId: number }
  | { kind: 'repair'; id: HarborId }
  | { kind: 'sell_fish' }
  | { kind: 'feed'; id: PetId }
  /** Somebody's favorite crop, once a run. */
  | { kind: 'gift'; id: HeartId }
  | { kind: 'walk'; id: PetId | null }
  | { kind: 'stall_put'; itemId: string; ask: AskId }
  | { kind: 'stall_back'; itemId: string }
  | { kind: 'stall_collect' }
  /** Gives somebody exactly what they came for. */
  | { kind: 'stall_wish'; itemId: string }
  /** Three things into the Old Pot. */
  | { kind: 'stir'; things: PotThing[] }
  /** A thank-you for every ten percent found. */
  | { kind: 'collection' };

export interface CampResult {
  /** Only what changed. */
  patch: Partial<PersistentRpgState>;
  ok: boolean;
  message: string;
  /** Worth more than a line at the bottom. */
  banner?: { title: string; subtitle: string };
}

export const getTripWorld = (rpg: Pick<PersistentRpgState, 'codex' | 'favors' | 'act1Completed' | 'act2Completed'>): TripWorld => ({
  residents: getResidents(rpg.codex),
  favors: rpg.favors ?? createFavorState(),
  codex: rpg.codex,
  act2Open: Boolean(rpg.act1Completed),
  act3Open: Boolean(rpg.act2Completed),
});

/** Said as a list: what somebody brought home. */
export function describeHaul(haul: TripHaul): string[] {
  return [
    `✨ ${haul.dust} Dust`,
    ...(haul.seeds ? [`${SEED_MAP[haul.seeds.id].icon} ${haul.seeds.count} ${SEED_MAP[haul.seeds.id].name}`] : []),
    ...(haul.fish ? [`${FISH_MAP[haul.fish.id].icon} ${haul.fish.count} ${FISH_MAP[haul.fish.id].name}`] : []),
    ...(haul.timber ? [`${MATERIALS.timber.icon} ${haul.timber} Timber`] : []),
    ...(haul.amber ? [`${MATERIALS.amber.icon} ${haul.amber} Sun-Amber`] : []),
    ...(haul.bait ? [`🪱 Bait for ${haul.bait} casts`] : []),
    ...(haul.key ? ['🗝️ A brass key'] : []),
    ...(haul.souvenir ? [`${SOUVENIR_MAP[haul.souvenir].icon} ${SOUVENIR_MAP[haul.souvenir].name}`] : []),
  ];
}

type Goods = Omit<TripHaul, 'went' | 'dust' | 'souvenir'> & { dust?: number };

/** Puts everything where it belongs. */
export function putAway(rpg: PersistentRpgState, goods: Goods): Partial<PersistentRpgState> {
  const { seeds, fish, timber, amber, bait, key, dust } = goods;
  const harbor = rpg.harbor ?? createHarborState();
  return {
    ...(dust ? { hearthDust: rpg.hearthDust + dust } : {}),
    ...(seeds ? { housing: addSeeds(rpg.housing ?? createDefaultHousingState(), seeds.id, seeds.count) } : {}),
    ...(fish || bait
      ? {
          camp: {
            ...rpg.camp,
            fish: fish ? { ...rpg.camp.fish, [fish.id]: (rpg.camp.fish[fish.id] ?? 0) + fish.count } : rpg.camp.fish,
            angler: { ...rpg.camp.angler, bait: rpg.camp.angler.bait + (bait ?? 0) },
          },
        }
      : {}),
    ...(timber ? { harbor: { ...harbor, timber: harbor.timber + timber } } : {}),
    ...(amber ? { sunAmber: (rpg.sunAmber ?? 0) + amber } : {}),
    ...(key ? { chestKeys: { ...rpg.chestKeys, brass: rpg.chestKeys.brass + 1 } } : {}),
  };
}

/** A parcel's contents. Maps are dealt by whoever opens it. */
export function packParcel(kind: ParcelKind, seed: SeedId): { goods: Goods; text: string } {
  switch (kind) {
    case 'seeds':
      return { goods: { seeds: { id: seed, count: 2 } }, text: `${SEED_MAP[seed].icon} 2 ${SEED_MAP[seed].name}` };
    case 'bait':
      return { goods: { bait: 8 }, text: '🪱 Bait for 8 casts' };
    case 'key':
      return { goods: { key: true }, text: '🗝️ A brass key' };
    case 'timber':
      return { goods: { timber: 2 }, text: '🪵 2 Timber' };
    case 'amber':
      return { goods: { amber: 1 }, text: '🔶 1 Sun-Amber' };
    default:
      return { goods: { dust: 25 }, text: '✨ 25 Dust' };
  }
}

export const isBestFriend = (camp: Pick<CampState, 'hearts'>, who: TripFolkId): boolean => (camp.hearts[who as HeartId] ?? 0) >= MOST_HEARTS;

const no = (message: string): CampResult => ({ patch: {}, ok: false, message });

/** Everything the story board, the harbor and the pets can ask for. */
export function runCampAction(rpg: PersistentRpgState, action: CampAction, nowMs: number, seed: number): CampResult {
  const harbor = rpg.harbor ?? createHarborState();
  const pets = rpg.pets ?? createPetState();
  const trips = rpg.trips ?? createTripState();
  const stall = rpg.stall ?? createStallState();
  switch (action.kind) {
    case 'send': {
      const next = sendOnTrip(trips, getTripWorld(rpg), action.tripId, action.who, nowMs, seed, getTripPace(harbor), isBestFriend(rpg.camp, action.who));
      if (!next) return no('🗺️ Not right now. Somebody has to come home first.');
      const folk = TRIP_FOLK.find((f) => f.id === action.who)!;
      return { patch: { trips: next }, ok: true, message: `${folk.icon} ${folk.name}: ${folk.off}` };
    }
    case 'welcome': {
      const back = welcomeHome(trips, action.runId, nowMs);
      if (!back) return no('🗺️ Not home yet.');
      const { haul, tripId, who } = back.run;
      const folk = TRIP_FOLK.find((f) => f.id === who)!;
      return {
        patch: { ...putAway(rpg, haul), trips: back.trips },
        ok: true,
        message: `${folk.icon} ${back.story} ${describeHaul(haul).join(' · ')}`,
        ...(haul.souvenir ? { banner: { title: `${SOUVENIR_MAP[haul.souvenir].icon} ${SOUVENIR_MAP[haul.souvenir].name}`, subtitle: `${folk.name} brought it from ${TRIP_MAP[tripId].name}` } } : {}),
      };
    }
    case 'repair': {
      const def = HARBOR_MAP[action.id];
      const done = repair(harbor, action.id, { timber: harbor.timber, amber: rpg.sunAmber ?? 0, dust: rpg.hearthDust });
      if (!done) return no(`${def.icon} That takes ${def.cost.timber} Timber, ${def.cost.amber} Sun-Amber and ${def.cost.dust} Dust.`);
      return {
        patch: { harbor: done.harbor, sunAmber: done.purse.amber, hearthDust: done.purse.dust },
        ok: true,
        message: `${def.icon} ${def.after}`,
        banner: { title: `${def.icon} ${def.name} stands again`, subtitle: def.perk },
      };
    }
    case 'stir': {
      const { things } = action;
      if (new Set(things).size !== 3 || things.some((t) => countThing(rpg, t) < 1)) return no('🫕 The pot wants three different things you have.');
      const found = rpg.potRecipes ?? [];
      const recipe = matchRecipe(things);
      // Nothing is lost by trying
      if (!recipe) return no(countBelonging(things, found) === 2 ? '🫕 Hummm. Two of those belong together! You fish everything out again.' : '🫕 It burps. You fish everything out again.');
      const { rune, ...goods } = recipe.goods;
      const isNew = !found.includes(recipe.id);
      const runeId = rune ? rollRandomRune(createRng(seed), rpg.act2Completed ? 3 : 1) : null;
      const spent = { ...rpg, ...takeThings(rpg, things), hearthDust: rpg.hearthDust + (isNew ? POT_FOUND_GIFT.dust : 0) };
      const got = runeId ? `${HEARTH_RUNE_MAP[runeId].icon} ${HEARTH_RUNE_MAP[runeId].name}` : describeGoods(goods);
      return {
        patch: {
          housing: spent.housing,
          camp: spent.camp,
          harbor: spent.harbor,
          sunAmber: spent.sunAmber,
          hearthDust: spent.hearthDust,
          ...putAway(spent, goods),
          ...(runeId ? { runesOwned: { ...rpg.runesOwned, [runeId]: (rpg.runesOwned[runeId] ?? 0) + 1 } } : {}),
          ...(isNew ? { potRecipes: [...found, recipe.id], keepsakes: rpg.keepsakes + POT_FOUND_GIFT.keepsakes } : {}),
        },
        ok: true,
        message: `${recipe.icon} ${recipe.name}: ${got}${isNew ? ` · for the secret: 🎗️ ${POT_FOUND_GIFT.keepsakes} · ✨ ${POT_FOUND_GIFT.dust}` : ''}`,
        ...(isNew ? { banner: { title: `${recipe.icon} ${recipe.name}`, subtitle: `A secret of the Old Pot: ${got}` } } : {}),
      };
    }
    case 'collection': {
      const gifts = getCollectionGifts(rpg);
      if (gifts === 0) return no('📚 Nothing to collect yet.');
      const keepsakes = gifts * COLLECTION_STEP.keepsakes;
      const dust = gifts * COLLECTION_STEP.dust;
      return {
        patch: { keepsakes: rpg.keepsakes + keepsakes, hearthDust: rpg.hearthDust + dust, camp: { ...rpg.camp, collected: (rpg.camp.collected ?? 0) + gifts } },
        ok: true,
        message: `📚 For a shelf that keeps filling up: 🎗️ ${keepsakes} Keepsakes and ✨ ${dust} Dust.`,
      };
    }
    case 'stall_put': {
      const item = rpg.bag.find((i) => i.id === action.itemId);
      const next = item && !rpg.lockedItemIds.includes(item.id) ? putOnStall(stall, item, action.ask, nowMs) : null;
      if (!item || !next) return no('🪙 That one cannot go on the stall.');
      return { patch: { bag: rpg.bag.filter((i) => i !== item), stall: next }, ok: true, message: `${ASK_MAP[action.ask].icon} ${item.name} is out for ${getPrice(item, action.ask)} Dust. Foes you beat spread the word.` };
    }
    case 'stall_back': {
      const back = rpg.bag.length < BAG_MAX_SLOTS ? takeBack(stall, action.itemId, nowMs) : null;
      if (!back) return no('🪙 Too late, or your bag is full.');
      return { patch: { bag: [...rpg.bag, back.item], stall: back.stall }, ok: true, message: `🪙 ${back.item.name} is back in your bag.` };
    }
    case 'stall_collect': {
      const sales = collectSales(stall, nowMs);
      if (!sales) return no('🪙 Nobody has paid yet.');
      return { patch: { hearthDust: rpg.hearthDust + sales.dust, stall: sales.stall }, ok: true, message: `🪙 +${sales.dust} Dust. ${sales.stories.join(' ')}` };
    }
    case 'stall_wish': {
      const wish = getWish(stall);
      const item = rpg.bag.find((i) => i.id === action.itemId);
      if (!item || rpg.lockedItemIds.includes(item.id) || !fitsWish(wish, item)) return no(`🪙 ${wish.who} shakes their head.`);
      const gift = packParcel((['seeds', 'timber', 'bait', 'amber'] as const)[stall.wish % 4], 'sunpetal');
      const dust = getWishPrice(item);
      return {
        patch: { ...putAway({ ...rpg, hearthDust: rpg.hearthDust + dust }, gift.goods), hearthDust: rpg.hearthDust + dust, bag: rpg.bag.filter((i) => i !== item), stall: { ...stall, wish: stall.wish + 1, sold: stall.sold + 1 } },
        ok: true,
        message: `🪙 ${wish.who} beams. +${dust} Dust and ${gift.text}.`,
      };
    }
    case 'sell_fish': {
      if (!harbor.fixed.includes('fish_stall')) return no('🐟 The stall is still in the sea.');
      const sold = sellSpareFish(rpg.camp);
      if (sold.count === 0) return no('🐟 “Keep those. You’ll want supper.”');
      return { patch: { camp: sold.camp, hearthDust: rpg.hearthDust + sold.dust }, ok: true, message: `🐟 Sold ${sold.count} spare fish for ${sold.dust} Dust.` };
    }
    case 'feed': {
      const def = PET_MAP[action.id];
      const { treat } = def;
      if (pets.friends.includes(action.id)) return no(`${def.icon} ${def.name} is full.`);
      const housing = rpg.housing ?? createDefaultHousingState();
      const have = 'fish' in treat ? (rpg.camp.fish[treat.fish] ?? 0) : (housing.harvests[treat.crop] ?? 0);
      if (have < 1) return no(`${def.icon} ${def.shy} It would like a ${nameTreat(treat)}.`);
      const fed = feedPet(pets, action.id);
      const paid: Partial<PersistentRpgState> =
        'fish' in treat ? { camp: { ...rpg.camp, fish: { ...rpg.camp.fish, [treat.fish]: have - 1 } } } : { housing: { ...housing, harvests: { ...housing.harvests, [treat.crop]: have - 1 } } };
      return {
        patch: { ...paid, pets: fed.pets },
        ok: true,
        message: fed.isFriend ? `${def.icon} ${def.friend}` : `${def.icon} Gone in one bite. It looks at you, then at your bag.`,
        ...(fed.isFriend ? { banner: { title: `${def.icon} ${def.name} wants to stay`, subtitle: 'A new friend! Pick who comes along in 🏡 Cottage' } } : {}),
      };
    }
    case 'gift': {
      const { likes, stories } = HEARTS[action.id];
      const housing = rpg.housing ?? createDefaultHousingState();
      const have = housing.harvests[likes] ?? 0;
      const hearts = rpg.camp.hearts[action.id] ?? 0;
      if (have < 1 || hearts >= MOST_HEARTS || rpg.camp.treated.includes(action.id)) return no('💛 Another time.');
      return {
        patch: {
          hearthDust: rpg.hearthDust + HEART_DUST,
          housing: { ...housing, harvests: { ...housing.harvests, [likes]: have - 1 } },
          camp: { ...rpg.camp, hearts: { ...rpg.camp.hearts, [action.id]: hearts + 1 }, treated: [...rpg.camp.treated, action.id] },
        },
        ok: true,
        message: `💛 ${stories[hearts]} +${HEART_DUST} Dust`,
        ...(hearts + 1 === MOST_HEARTS ? { banner: { title: `💛 ${RESIDENT_MAP[action.id].name} is a best friend`, subtitle: 'Their trips can’t go wrong anymore, and bring home more' } } : {}),
      };
    }
    case 'walk': {
      const next = walkWith(pets, action.id);
      return { patch: { pets: next }, ok: true, message: next.with ? `${PET_MAP[next.with].icon} ${PET_MAP[next.with].name} comes along.` : '🐾 Everybody stays home today.' };
    }
  }
}

export const nameTreat = (treat: { fish: FishId } | { crop: SeedId }): string => ('fish' in treat ? `${FISH_MAP[treat.fish].icon} ${FISH_MAP[treat.fish].name}` : `${SEED_MAP[treat.crop].icon} ${SEED_MAP[treat.crop].cropName}`);

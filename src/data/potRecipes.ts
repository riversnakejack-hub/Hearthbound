import type { ActId, FishId, SeedId } from '../sim/types';

/** What can go into the pot: a crop, a fish, or something for the harbor. */
export type PotThing = `crop:${SeedId}` | `fish:${FishId}` | 'timber' | 'amber';
export type PotRecipeId =
  | 'locksmiths_jelly'
  | 'anglers_paste'
  | 'stardust_syrup'
  | 'humming_pebble'
  | 'clockwork_marmalade'
  | 'sleepy_compost'
  | 'glass_lemonade'
  | 'shipwrights_glue'
  | 'bottled_noon'
  | 'captains_apology';

export interface PotGoods {
  dust?: number;
  bait?: number;
  timber?: number;
  amber?: number;
  key?: true;
  seeds?: { id: SeedId; count: number };
  rune?: boolean;
}

export interface PotRecipe {
  id: PotRecipeId;
  /** Its riddle is shown from this act on. It works at any time. */
  act: ActId;
  icon: string;
  name: string;
  things: readonly [PotThing, PotThing, PotThing];
  /** The only clue there is. */
  riddle: string;
  goods: PotGoods;
}

/** Three things each, one of a kind. Nobody tells the player which: the riddles do, and the pot hums when two belong together. */
export const POT_RECIPES: readonly PotRecipe[] = [
  { id: 'locksmiths_jelly', act: 1, icon: '🗝️', name: 'Locksmith’s Jelly', things: ['crop:iron_root', 'crop:star_berry', 'fish:puddle_minnow'], riddle: '“A root as hard as iron, a berry that fell from the sky, and the smallest fish there is. Any lock will do.”', goods: { key: true } },
  { id: 'anglers_paste', act: 1, icon: '🪱', name: 'Angler’s Paste', things: ['crop:sunpetal', 'crop:ember_pepper', 'fish:speckled_trout'], riddle: '“Something sunny, something hot, and a fish with freckles. Barnaby calls it breakfast. It is not.”', goods: { bait: 14 } },
  { id: 'stardust_syrup', act: 1, icon: '✨', name: 'Stardust Syrup', things: ['crop:moon_mint', 'crop:star_berry', 'fish:moonback_carp'], riddle: '“Two things named for the moon, one for the stars. Stir at night, or think about the night.”', goods: { dust: 55 } },
  { id: 'humming_pebble', act: 1, icon: '🪨', name: 'The Humming Pebble', things: ['crop:golden_truffle', 'crop:iron_root', 'fish:pine_trout'], riddle: '“Two things from under the ground, and one that swims beneath the pines. The pebble was not there before.”', goods: { rune: true } },
  { id: 'clockwork_marmalade', act: 2, icon: '⚙️', name: 'Clockwork Marmalade', things: ['crop:ember_pepper', 'fish:clockwork_bream', 'fish:lantern_perch'], riddle: '“One fish that ticks, one fish that glows, and something to warm them both up.”', goods: { rune: true } },
  { id: 'sleepy_compost', act: 2, icon: '🌺', name: 'Sleepy Compost', things: ['crop:moon_mint', 'crop:golden_truffle', 'fish:lantern_perch'], riddle: '“Cool leaves, a pig’s favorite, and a fish that brought its own lamp. Leave it in the dark, and flowers of the dark come up.”', goods: { seeds: { id: 'night_lily', count: 3 } } },
  { id: 'glass_lemonade', act: 2, icon: '🍋', name: 'Glass Lemonade', things: ['crop:sunpetal', 'crop:star_berry', 'fish:glass_eel'], riddle: '“Sunshine and starshine, poured through somebody you can see right through.”', goods: { dust: 70 } },
  { id: 'shipwrights_glue', act: 3, icon: '🪵', name: 'Shipwright’s Glue', things: ['crop:sea_kelp', 'fish:harbor_mackerel', 'timber'], riddle: '“What grows in the sea, what lives in the harbor, and one plank to show them how it is done.”', goods: { timber: 4 } },
  { id: 'bottled_noon', act: 3, icon: '🔶', name: 'Bottled Noon', things: ['crop:sun_fig', 'crop:amber_lotus', 'fish:amber_snapper'], riddle: '“A fruit of the sun, and two that carry amber in their names. Cork it quickly.”', goods: { amber: 3 } },
  { id: 'captains_apology', act: 3, icon: '🍈', name: 'The Captain’s Apology', things: ['crop:sun_fig', 'crop:sea_kelp', 'fish:tide_ray'], riddle: '“He sent sweet fruit, something salty to go with it, and a fish as flat as his excuses.”', goods: { seeds: { id: 'salt_melon', count: 3 } } },
];
export const POT_RECIPE_MAP = Object.fromEntries(POT_RECIPES.map((r) => [r.id, r])) as Record<PotRecipeId, PotRecipe>;

/** For working one out. */
export const POT_FOUND_GIFT = { keepsakes: 1, dust: 30 };

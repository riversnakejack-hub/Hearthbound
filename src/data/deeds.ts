import type { HomeSetId } from './homeSets';

export type DeedId =
  | 'nimble'
  | 'untouched_marcus'
  | 'untouched_bellkeeper'
  | 'heroic_marcus'
  | 'heroic_bellkeeper'
  | 'badger_friend'
  | 'cheese_inspector'
  | 'hard_lessons'
  | 'mimic_hunter'
  | 'giggle_catcher'
  | 'wild_hunter'
  | 'naturalist'
  | 'dressed_up'
  | 'treasure_nose'
  | 'angler'
  | 'home_maker'
  | 'camp_friend'
  | 'broom'
  | 'once_more'
  | 'old_hand'
  | 'night_walker'
  | 'night_boss_slayer'
  | 'kettle_delver'
  | 'abyssal_brewer'
  | 'class_historian'
  | 'star_catcher'
  | 'gauntlet_champion'
  | HomeSetId
  | 'splendid_home'
  | 'good_host'
  | 'snail_whisperer'
  | 'tea_party_crasher'
  | 'untouched_barnacle_king'
  | 'heroic_barnacle_king'
  | 'tidecoast_explorer'
  | 'bottle_collector';

export interface Deed {
  id: DeedId;
  /** Worn under the hero's name. */
  title: string;
  /** What to do for it. */
  task: string;
  /** Cannot be done yet, and says when it will be. */
  soon?: string;
}

/** Only for show: no deed makes the hero stronger. */
export const DEEDS: readonly Deed[] = [
  { id: 'nimble', title: 'Light on Their Feet', task: 'Beat any mini-boss without being hurt once' },
  { id: 'untouched_marcus', title: 'Never Touched by Marcus', task: 'Beat Marcus on Adventurer or Heroic without being hurt once' },
  { id: 'untouched_bellkeeper', title: 'Saved by the Bell', task: 'Beat the Bellkeeper on Adventurer or Heroic without being hurt once' },
  { id: 'heroic_marcus', title: 'The Rattler Rattled', task: 'Beat Marcus on Heroic' },
  { id: 'heroic_bellkeeper', title: 'Bell-Breaker', task: 'Beat the Bellkeeper on Heroic' },
  { id: 'badger_friend', title: 'Badger’s Friend', task: 'Beat the Honey Badger 5 times. She likes you now' },
  { id: 'cheese_inspector', title: 'Cheese Inspector', task: 'Beat Baron von Crumb 3 times' },
  { id: 'hard_lessons', title: 'Learned It the Hard Way', task: 'Lose to 5 different foes' },
  { id: 'mimic_hunter', title: 'Still Has Ten Fingers', task: 'Beat 3 Peckish Chests' },
  { id: 'giggle_catcher', title: 'Quicker Than a Giggle', task: 'Catch 3 Lantern Thieves' },
  { id: 'wild_hunter', title: 'Talk of the Wilds', task: 'Beat 15 different named foes' },
  { id: 'naturalist', title: 'Knows Every Critter', task: 'Fill every page of the bestiary' },
  { id: 'dressed_up', title: 'Dressed for the Occasion', task: 'Find all four pieces of any set' },
  { id: 'treasure_nose', title: 'Nose for Treasure', task: 'Find 8 different Chase Epics' },
  { id: 'angler', title: 'Patient Angler', task: 'Catch every kind of fish' },
  { id: 'home_maker', title: 'Lord of the Kettle', task: 'Bring 5 camp upgrades to their top rank' },
  { id: 'camp_friend', title: 'Friend of the Camp', task: 'Finish all twelve quests' },
  { id: 'broom', title: 'Broom of the Pinewood', task: 'Beat 1000 foes' },
  { id: 'once_more', title: 'Once More Around', task: 'Clear an act completely 5 times' },
  { id: 'old_hand', title: 'Old Hand', task: 'Reach level 20' },
  { id: 'night_walker', title: 'Lantern in the Dark', task: 'Defeat 50 foes during Nightfall' },
  { id: 'night_boss_slayer', title: 'Moonlit Victor', task: 'Defeat Marcus or the Bellkeeper during Nightfall' },
  { id: 'kettle_delver', title: 'Kettle Delver', task: 'Clear Floor 5 of The Deep Kettle' },
  { id: 'abyssal_brewer', title: 'Abyssal Brewer', task: 'Clear Floor 10 of The Deep Kettle' },
  { id: 'class_historian', title: 'Keeper of Three Oaths', task: 'Finish all three Class Origin Quests' },
  { id: 'star_catcher', title: 'Faster Than Starlight', task: 'Reach 3 Falling Stars before a rival elite claims them' },
  { id: 'gauntlet_champion', title: 'Gauntlet Champion', task: 'Finish any Boss Rush Gauntlet' },
  { id: 'reading_home', title: 'Curled Up with a Book', task: 'Put the whole Reading Corner in your house' },
  { id: 'lair_home_1', title: 'Keeper of the Pinewood Lair', task: 'Put every Act 1 boss piece in your house at once' },
  { id: 'lair_home_2', title: 'Keeper of the Sunken Lair', task: 'Put every Act 2 boss piece in your house at once' },
  { id: 'winter_home', title: 'Spirit of the Season', task: 'Put the whole Christmas set in your house' },
  { id: 'egg_home', title: 'Found Every Last One', task: 'Put the whole Easter set in your house' },
  { id: 'spooky_home', title: 'Friend of Small Ghosts', task: 'Put the whole Halloween set in your house' },
  { id: 'splendid_home', title: 'Splendidly Settled', task: 'Make your house Splendid with 30 different pieces' },
  { id: 'good_host', title: 'Good Host', task: 'Grant ten visitors a wish' },
  { id: 'snail_whisperer', title: 'Snail Whisperer', task: 'Befriend Mossback the Giant Snail by feeding it 3 treats' },
  { id: 'tea_party_crasher', title: 'Guest of Honor', task: 'Defeat The Sovereign of Steeped Tea inside The Steeped Pasture' },
  { id: 'untouched_barnacle_king', title: 'Dry-Footed Monarch', task: 'Beat Old Barnacle King on Adventurer or Heroic without being hurt once' },
  { id: 'heroic_barnacle_king', title: 'Keeper of the Amber Beacon', task: 'Beat Old Barnacle King on Heroic' },
  { id: 'tidecoast_explorer', title: 'Tidecoast Wayfarer', task: 'Give the Great Lighthouse its light back' },
  { id: 'bottle_collector', title: 'Beachcomber', task: 'Find all 4 Low-Tide Messages in a Bottle along Amber Tidecoast' },
];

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
  | 'curator'
  | 'completionist'
  | 'medal_chest'
  | 'dressed_up'
  | 'treasure_nose'
  | 'angler'
  | 'full_net'
  | 'fish_legends'
  | 'master_angler'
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
  | 'bottle_collector'
  | 'green_thumb'
  | 'market_gardener'
  | 'road_friend'
  | 'postcards'
  | 'shelf_of_wonders'
  | 'harbor_master'
  | 'small_friends'
  | 'heart_of_camp'
  | 'pillar_of_camp'
  | 'master_hunter'
  | 'many_hands'
  | 'vow_keeper'
  | 'vow_bearer'
  | 'vow_everywhere'
  | 'shelf_cleared'
  | 'shopkeeper'
  | 'giant_hunter'
  | 'sightseer'
  | 'pot_whisperer'
  | 'mapmaker';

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
  { id: 'medal_chest', title: 'Heavy With Medals', task: 'Win 24 boss medals' },
  { id: 'curator', title: 'Curator', task: 'Find half of everything in the codex' },
  { id: 'completionist', title: 'Nothing Left to Find', task: 'Find everything in the codex' },
  { id: 'dressed_up', title: 'Dressed for the Occasion', task: 'Find all four pieces of any set' },
  { id: 'treasure_nose', title: 'Nose for Treasure', task: 'Find 8 different Chase Epics' },
  { id: 'angler', title: 'Patient Angler', task: 'Catch 6 kinds of fish' },
  { id: 'full_net', title: 'Friend of Everything with Fins', task: 'Catch every kind of fish' },
  { id: 'fish_legends', title: 'The One That Didn’t Get Away', task: 'Catch all three fish that have a name of their own' },
  { id: 'master_angler', title: 'Old Friend of the Water', task: 'Reach fishing skill 300' },
  { id: 'home_maker', title: 'Lord of the Kettle', task: 'Bring 5 camp upgrades to their top rank' },
  { id: 'camp_friend', title: 'Friend of the Camp', task: 'Finish every quest in all three acts' },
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
  { id: 'lair_home_3', title: 'Keeper of the Tidecoast Lair', task: 'Put every Act 3 boss piece in your house at once' },
  { id: 'coast_home', title: 'Smells of Salt', task: 'Put the whole House by the Sea set in your house at once' },
  { id: 'green_thumb', title: 'Green Thumb', task: 'Grow every crop there is' },
  { id: 'market_gardener', title: 'Friend of Hungry People', task: 'Fill 15 garden orders' },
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
  { id: 'road_friend', title: 'Friend of the Road', task: 'Help every traveler on the road at least once' },
  { id: 'postcards', title: 'Keeper of Postcards', task: 'Welcome friends home from 15 trips' },
  { id: 'shelf_of_wonders', title: 'Curator of Odd Things', task: 'Bring home all 12 souvenirs' },
  { id: 'harbor_master', title: 'Harbor Master', task: 'Mend everything in Lanternkeep Harbor' },
  { id: 'small_friends', title: 'Followed by Everybody', task: 'Make friends with all 8 small ones' },
  { id: 'heart_of_camp', title: 'Heart of the Camp', task: 'Become best friends with Hattie, Barnaby and Pemberton' },
  { id: 'pillar_of_camp', title: 'Talk of Three Acts', task: 'Be known by everybody at camp (200 kindnesses)' },
  { id: 'master_hunter', title: 'Master Hunter', task: 'Beat 15 Wanted elites' },
  { id: 'many_hands', title: 'Somebody to Count On', task: 'Do 25 small favors' },
  { id: 'vow_keeper', title: 'Keeper of a Promise', task: 'Beat an act’s final boss with 3 vow lanterns burning' },
  { id: 'vow_bearer', title: 'Bright Against the Dark', task: 'Beat an act’s final boss with 8 vow lanterns burning' },
  { id: 'vow_everywhere', title: 'True to Their Word', task: 'Beat all 3 final bosses with at least 5 vow lanterns burning' },
  { id: 'shelf_cleared', title: 'Nothing Left to Prove', task: 'Do all 6 challenges on the shrine’s shelf' },
  { id: 'shopkeeper', title: 'Honest Trader', task: 'Sell 25 pieces at your market stall' },
  { id: 'giant_hunter', title: 'Taller Than They Look', task: 'Find and beat 6 giants' },
  { id: 'sightseer', title: 'Wish You Were Here', task: 'Bring home every postcard' },
  { id: 'pot_whisperer', title: 'Stirs Clockwise', task: 'Work out every secret of the Old Pot' },
  { id: 'mapmaker', title: 'Mapmaker', task: 'Finish a map scroll in every one of the ten dungeons' },
];

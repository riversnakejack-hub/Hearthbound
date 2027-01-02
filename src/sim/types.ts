import type { PotRecipeId } from '../data/potRecipes';
import type { MapScrollState } from './mapScrolls';
import type { GiantState } from './giants';
import type { VowState } from './vows';
import type { StallState } from './stall';
import type { SipInfo } from './kettleSips';
import type { PowerBookState } from './powerBook';
import type { DeedId } from '../data/deeds';
import type { TwistId } from '../data/twists';
import type { JokeLevelState } from './jokeLevel';
import type { BuildLoadout, LootFilterMode } from './loadouts';
import type { DamageShare } from './inventory';
import type { SnailMountState } from './mount';
export type { BuildLoadout, JokeLevelState, LootFilterMode, SnailMountState };
export interface Vec2 {
  x: number;
  y: number;
}

export type ClassId = 'hearth_warden' | 'ember_pyromancer' | 'ironbark_knight';

export type GearSlot = 'weapon' | 'helm' | 'chest' | 'boots' | 'trinket';

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic';

export type StatKey = 'power' | 'vitality' | 'critChance' | 'haste' | 'moveSpeed' | 'magicFind';

export type StatBlock = Partial<Record<StatKey, number>>;

export type ChasePassiveId =
  | 'bramble_echo'
  | 'lantern_siphon'
  | 'boarhide_ward'
  | 'rattle_shockwave'
  | 'venom_fang'
  | 'eclipse_decoy'
  | 'grumble_crush'
  | 'badger_erupt'
  | 'chimebell_echo'
  | 'sunken_ward'
  | 'clockwork_overdrive'
  | 'mirehopper_leap'
  | 'veyra_mirror'
  | 'bellkeeper_toll'
  | 'dredge_shell'
  | 'tideglass_haste'
  | 'crumb_crown'
  | 'marrowby_roots'
  | 'admiral_tricorne'
  | 'tideglass_surge'
  | 'harborlight_glide'
  | 'clackclaw_snare'
  | 'lighthouse_prism'
  | 'kraken_undertow'
  | 'barnacle_king_crown';

export type ExtraTransmogId =
  | 'tmog_solaris_blade'
  | 'tmog_astral_edge'
  | 'tmog_admiral_anchor'
  | 'tmog_hearth_crown'
  | 'tmog_antler_greathelm'
  | 'tmog_clockmaker_hat'
  | 'tmog_choir_halo'
  | 'tmog_cinder_robes'
  | 'tmog_bulwark_plate'
  | 'tmog_starlight_cloak'
  | 'tmog_phoenix_stride'
  | 'tmog_astral_walk'
  | 'tmog_midnight_mantle'
  | 'tmog_soot_crown'
  | 'tmog_boilerplate_mantle'
  | 'tmog_warden_oathblade'
  | 'tmog_pyro_hearthstaff'
  | 'tmog_knight_worldhammer'
  | 'tmog_teacosy_crown';

export type LookId = ChasePassiveId | ExtraTransmogId;
export type TransmogMap = Partial<Record<GearSlot, LookId | 'none'>>;

export type DyeId =
  | 'hearth_amber'
  | 'pine_moss'
  | 'cinder_crimson'
  | 'lantern_teal'
  | 'moonmoss_violet'
  | 'sunken_cobalt'
  | 'honey_ochre'
  | 'rose_thorn'
  | 'frost_silver'
  | 'obsidian_soot'
  | 'starlight_gold'
  | 'abyssal_amethyst'
  | 'amber_sunburst'
  | 'seafoam_glass'
  | 'deep_kelp';

export type DyeChannel = 'cloak' | 'weapon' | 'helm';

export interface DyeState {
  unlocked: DyeId[];
  applied: Partial<Record<DyeChannel, DyeId>>;
}

export type FurnitureId =
  | 'hearth_rug'
  | 'oak_table'
  | 'lantern_stand'
  | 'flower_vase'
  | 'armchair'
  | 'cat_cushion'
  | 'potted_pine'
  | 'tea_kettle_set'
  | 'bookshelf'
  | 'alchemy_rack'
  | 'grand_banner'
  | 'weapon_rack'
  | 'marcus_trophy'
  | 'bellkeeper_chime'
  | 'sovereign_kettle_trophy'
  | 'barnacle_king_trophy'
  | 'lighthouse_lantern'
  | 'coral_armchair'
  | 'bear_rocker'
  | 'bottled_slimeling'
  | 'bristle_rug'
  | 'cheese_table'
  | 'honey_barrel'
  | 'morel_lamp'
  | 'mossy_clock'
  | 'frog_tub'
  | 'floating_lectern'
  | 'pearl_shell'
  | 'pumpkin_pouffe'
  | 'ship_bottle'
  | 'helmet_aquarium'
  | 'punch_clock_box'
  | 'patchwork_bed'
  | 'guest_book'
  | 'wall_painting'
  | 'wall_antlers'
  | 'wall_shelf'
  | 'wall_lantern'
  | 'wall_clock'
  | 'wall_window'
  | 'serpent_crest'
  | 'bell_crest'
  | 'keepsake_string'
  | 'clackclaw_trophy'
  | 'wisp_trophy'
  | 'kraken_trophy'
  | 'seashell_rug'
  | 'driftwood_bench'
  | 'porthole_window'
  | 'little_lighthouse'
  | 'aquarium'
  | 'story_board'
  | 'camp_banner'
  | 'whiskers_plaque'
  | 'bell_fish_plaque'
  | 'regret_plaque'
  | 'xmas_tree'
  | 'xmas_presents'
  | 'xmas_snowglobe'
  | 'xmas_stocking'
  | 'xmas_lights'
  | 'xmas_garland'
  | 'xmas_wreath'
  | 'easter_basket'
  | 'easter_bunny'
  | 'easter_egg_1'
  | 'easter_egg_2'
  | 'easter_egg_3'
  | 'easter_egg_4'
  | 'easter_egg_5'
  | 'easter_egg_6'
  | 'halloween_pumpkin'
  | 'halloween_ghost'
  | 'halloween_cauldron'
  | 'halloween_bats';

export type HolidayId = 'christmas' | 'easter' | 'halloween';

/** Rooms that have to be built first. The main room is always there. */
export type BuiltRoomId = 'loft' | 'sunroom' | 'cellar' | 'hall' | 'balcony';
/** The garden is a view of its own, but nothing can be put down in it. */
export type HomeRoomId = 'main' | 'garden' | BuiltRoomId;
export type FurnishedRoomId = Exclude<HomeRoomId, 'garden'>;

export type VisitorId = 'hattie' | 'barnaby' | 'pemberton' | 'rowan' | 'orin' | 'wren';

/** Who keeps the hero company at the cottage. */
export type HomeCompanionId = 'pip' | 'owl';

export type SeedId =
  | 'sunpetal'
  | 'ember_pepper'
  | 'moon_mint'
  | 'iron_root'
  | 'star_berry'
  | 'golden_truffle'
  | 'sea_kelp'
  | 'sun_fig'
  | 'amber_lotus'
  | 'amber_corn'
  | 'lantern_gourd'
  | 'night_lily'
  | 'tide_kelp'
  | 'salt_melon';

export type GardenBuffId =
  | 'sunpetal_broth'
  | 'ember_chili'
  | 'moon_tart'
  | 'iron_pie'
  | 'starberry_glaze'
  | 'hearth_feast'
  | 'tidecoast_chowder'
  | 'amber_fig_tart'
  | 'lighthouse_elixir'
  | 'harvest_stew'
  | 'moonlight_tea'
  | 'melon_cooler';

export interface PlacedFurniture {
  uid: string;
  furnitureId: FurnitureId;
  x: number;
  y: number;
  /** Each piece has its own color, so two chairs can differ. */
  dye?: DyeId;
  /** Left out for the ground floor. */
  room?: BuiltRoomId;
  /** Turned to face the other way. */
  flip?: true;
  /** Steps of 30 degrees, 1 to 11. Furniture on feet has only 3 and 9, which show it from the side. */
  turn?: number;
  /** A lamp somebody has put out. */
  off?: true;
}

export interface GardenPlotState {
  index: number;
  seedId: SeedId | null;
  plantedAtMs: number;
  /** Seconds shaved off by watering or defeating foes out in the wilds. */
  bonusSec: number;
  watered: boolean;
  /** One huge crop across this bed and the one beside it. */
  giant?: true;
}

export interface PackedMeal {
  id: GardenBuffId;
  /** Made with a golden crop: lasts longer. */
  golden?: true;
}

export type VisitorWish = { kind: 'crop'; seedId: SeedId; count: number } | { kind: 'furniture'; id: FurnitureId };

export interface VisitorState {
  who: VisitorId;
  wish: VisitorWish;
}

export interface ActiveGardenBuff {
  id: GardenBuffId;
  remainingSec: number;
  totalSec: number;
}

export interface HousingState {
  ownedFurniture: FurnitureId[];
  placed: PlacedFurniture[];
  seeds: Partial<Record<SeedId, number>>;
  harvests: Partial<Record<SeedId, number>>;
  plots: GardenPlotState[];
  activeBuff: ActiveGardenBuff | null;
  /** Wins in a row over a boss that kept its furniture to itself. Each one makes the next more likely. */
  dryWins?: Partial<Record<FurnitureId, number>>;
  /** The holidays the hero has celebrated, such as `christmas-2026`. One charm each on the keepsake string. */
  keepsakes?: string[];
  /** What the carpenter has built so far. */
  rooms?: BuiltRoomId[];
  /** How many of the `harvests` are golden. */
  golden?: Partial<Record<SeedId, number>>;
  soilRank?: number;
  lunchbox?: PackedMeal[];
  visitor?: VisitorState | null;
  /** Foes beaten since somebody last came by. */
  visitorKills?: number;
  /** Wishes granted. */
  visits?: number;
  /** Has been told where the garden is. */
  gardenShown?: boolean;
  /** How many beds of each crop were ever harvested. */
  grown?: Partial<Record<SeedId, number>>;
  /** Harvests beside the right neighbour that left no new seed. */
  crossTries?: number;
  tools?: ('sprinkler' | 'scarecrow')[];
  /** What E plants. */
  pickedSeed?: SeedId;
  /** What camp folk have asked for on the garden board. */
  orders?: GardenOrder[];
  orderSeq?: number;
  /** When the next one arrives, while there is room for it. */
  nextOrderAtMs?: number;
  ordersDone?: number;
}

export interface GardenOrder {
  id: number;
  who: VisitorId;
  seedId: SeedId;
  count: number;
  dust: number;
  /** Comes with two of these as well. */
  seed?: SeedId;
  /** Which of their lines is on the note. */
  line: number;
}

export type TeaId = 'pine_classic' | 'misty_mint' | 'spiced_cider' | 'starlight_chamomile';

export type WorldTier = 'cozy' | 'adventurer' | 'heroic';

export type ActId = 1 | 2 | 3;
export const ACT_IDS: readonly ActId[] = [1, 2, 3];

export type RuneId =
  | 'bellstrike'
  | 'tideglass'
  | 'mossguard'
  | 'amberfang'
  | 'lantern_eye'
  | 'cinderheart'
  | 'sun_amber'
  | 'saltglass'
  | 'harbor_wind';

/** Four pieces each. Two worn give stats, four give a power. */
export type SetId = 'night_watch' | 'honey_thief' | 'sunday_best' | 'drowned_choir' | 'harbor_watch' | 'amber_tidecaller';

/** The named rares, each changing one spell of one class. */
export type SpellPowerId =
  | 'warden_twice_told'
  | 'warden_thorn_garden'
  | 'warden_slow_kettle'
  | 'warden_long_goodbye'
  | 'pyro_matches'
  | 'pyro_singed_nightcap'
  | 'pyro_egg_cosy'
  | 'pyro_sensible_retreat'
  | 'knight_skillet'
  | 'knight_spinning_top'
  | 'knight_welcome_mat'
  | 'knight_breadbasket'
  | 'warden_last_lamp'
  | 'warden_star_chart'
  | 'pyro_far_harbor'
  | 'pyro_hot_coals'
  | 'knight_ebb_cleaver'
  | 'knight_dropped_anchor';

/** Three runes in the right order: weapon, chest, trinket. */
export type RuneSongId = 'lamplighters_round' | 'hold_the_door' | 'long_night' | 'high_water';

/** People met on the road, each with one small problem. */
export type FavorId = 'kite' | 'egg' | 'riddle' | 'fireflies' | 'bird' | 'pinecones' | 'quarrel';

export interface FavorState {
  /** How often each of them was helped. */
  helped: Partial<Record<FavorId, number>>;
}

export type HarborId = 'fish_stall' | 'bakery' | 'boathouse' | 'pier_lamp' | 'harbor_bell';
export type MaterialId = 'timber' | 'amber';
/** Lanternkeep Harbor after the storm. Amber is kept as `sunAmber`. */
export interface HarborState {
  fixed: HarborId[];
  timber: number;
  /** Piles already taken on this run of an act. */
  gathered: Partial<Record<ActId, { seed: number; taken: number[] }>>;
}

export type PetId = 'slimeling' | 'lantern_wisp' | 'badger_kit' | 'hatchling' | 'mill_mouse' | 'tidepool_jelly' | 'hermit_crab' | 'saltglass_gull';
export interface PetState {
  friends: PetId[];
  /** Treats given to the ones still making up their mind. */
  fed: Partial<Record<PetId, number>>;
  /** Who comes along. */
  with: PetId | null;
  /** Foes beaten together since it last found something. */
  kills: number;
}

export interface DailyState {
  /** The last day a parcel was counted for. */
  day: number;
  parcels: number;
  opened: number;
  /** Stored rest, in levels. */
  rest: number;
  seenMs: number;
}

export type TripSkill = 'forage' | 'water' | 'trade' | 'climb' | 'night' | 'brave';
export type TripFolkId = 'cook' | 'fisher' | 'peddler' | FavorId;
export type TripId =
  | 'mushroom_round' | 'creek_stones' | 'owl_post' | 'fallen_pines' | 'marcus_attic' | 'baron_cellar'
  | 'roof_tiles' | 'lily_market' | 'lamp_rounds' | 'clock_parts' | 'library_fines' | 'bell_dive'
  | 'beachcombing' | 'night_boat' | 'cliff_nests' | 'dredge_wreck' | 'lighthouse_stairs';
export type SouvenirId =
  | 'left_sock' | 'very_flat_stone' | 'rattle_rattle' | 'owl_reply'
  | 'frog_coin' | 'late_ticket' | 'gear_of_nothing' | 'tiny_umbrella'
  | 'gull_medal' | 'ship_in_cork' | 'kings_spoon' | 'warm_shell';

export interface TripHaul {
  went: 'splendid' | 'well' | 'odd';
  dust: number;
  seeds?: { id: SeedId; count: number };
  fish?: { id: FishId; count: number };
  timber?: number;
  amber?: number;
  bait?: number;
  key?: true;
  souvenir?: SouvenirId;
}

export interface TripRun {
  id: number;
  tripId: TripId;
  who: TripFolkId;
  startedMs: number;
  endsMs: number;
  /** Settled when they set off. */
  haul: TripHaul;
}

/** The story board: who is out, and what came of it so far. */
export interface TripState {
  away: TripRun[];
  done: number;
  /** Counts departures. The offers on the board follow from it. */
  seq: number;
  souvenirs: SouvenirId[];
}

/** What the well at camp put in the Hearth Flask. */
export type FlaskId = 'sips' | 'gulp' | 'amber';

export type RunePairId =
  | 'tidal_chime'
  | 'still_water'
  | 'hot_stones'
  | 'kindling'
  | 'hunters_eye'
  | 'lucky_chime'
  | 'solar_prism'
  | 'trade_winds';

/** Chests that need a key, and the keys that open them. */
export type ChestKey = 'brass' | 'royal';
export type ChestKind = 'wooden' | ChestKey | 'treasure';

export type AreaId =
  | 'overworld'
  | 'mossy_burrow'
  | 'thornback_hollow'
  | 'mill_cellar'
  | 'keepers_cellar'
  | 'marcus_sanctum'
  | 'act2_overworld'
  | 'clockwork_cistern'
  | 'mire_grotto'
  | 'drowned_scriptorium'
  | 'barnacle_vault'
  | 'tangled_conservatory'
  | 'sunken_belfry'
  | 'rootway_deep'
  | 'engine_deeps'
  | 'sunken_stacks'
  | 'deep_kettle'
  | 'boss_rush'
  | 'map_scroll'
  | 'player_cottage'
  | 'steeped_pasture'
  | 'act3_overworld'
  | 'seaglass_grotto'
  | 'signal_tower'
  | 'barnacle_drydock'
  | 'great_lighthouse';

export interface PortalDef {
  id: string;
  label: string;
  subtitle: string;
  x: number;
  y: number;
  targetArea: AreaId;
  targetX: number;
  targetY: number;
  color: number;
  requiresGateUnsealed?: boolean;
  /** Stays shut until this foe has fallen. */
  requiresSlain?: string;
}

export interface SporeTrap {
  id: string;
  x: number;
  y: number;
  radius: number;
  cycleSec: number;
  phaseOffset: number;
  damage: number;
}

export interface GearItem {
  id: string;
  name: string;
  slot: GearSlot;
  rarity: ItemRarity;
  itemLevel: number;
  icon: string;
  stats: StatBlock;
  enchanted?: boolean;
  enchantLabel?: string;
  forgeRank?: number;
  masterworkBonus?: StatBlock;
  masterworkLabel?: string;
  runeId?: RuneId;
  reforgeCount?: number;
  passiveId?: ChasePassiveId;
  passiveText?: string;
  sourceLabel?: string;
  setId?: SetId;
  spellPower?: SpellPowerId;
}

export type EquipmentMap = Record<GearSlot, GearItem | null>;

export type SpellId =
  | 'ember_strike'
  | 'hearthbolt'
  | 'briar_nova'
  | 'warmth_mend'
  | 'starlight_lance'
  | 'cinder_dart'
  | 'kindle_ring'
  | 'soothe_flame'
  | 'phoenix_mortar'
  | 'oak_cleave'
  | 'shield_bash'
  | 'thorn_whirlwind'
  | 'hearth_rally'
  | 'bastion_slam'
  | 'astral_hearthstorm'
  | 'supernova_cataclysm'
  | 'worldtree_titan';

export type SpellMorphSlot = 'slot2' | 'slot3' | 'slot5' | 'slot6';
export type SpellMorphChoice = 'a' | 'b' | 'c';
export type SpellMorphSelections = Partial<Record<SpellMorphSlot, SpellMorphChoice>>;

export type SpellRank = 1 | 2 | 3 | 4 | 5;
export type SpellTargetMode = 'enemy' | 'aoe_self' | 'aoe_target' | 'line_pierce' | 'self';

export interface SpellRankSpec {
  rank: SpellRank;
  unlockLevel: number;
  minValue: number;
  maxValue: number;
  cooldownSec: number;
  bonusText: string;
}

export interface SpellDefinition {
  id: SpellId;
  hotkey: '1' | '2' | '3' | '4' | '5' | '6';
  name: string;
  school: 'ember' | 'nature' | 'hearth';
  targetMode: SpellTargetMode;
  range: number;
  radius: number;
  castTimeSec: number;
  icon: string;
  summary: string;
  isUltimate?: boolean;
  durationSec?: number;
  unlockLevel?: number;
  ranks: Record<SpellRank, SpellRankSpec>;
}

export type TalentBranch =
  | 'ember'
  | 'briar'
  | 'lantern'
  | 'wildfire'
  | 'mortar'
  | 'hearth'
  | 'oakblade'
  | 'thorns'
  | 'bulwark';

export type TalentId =
  | 'ember_kindling'
  | 'ember_searing_edge'
  | 'ember_hearthfire_fury'
  | 'briar_swift_roots'
  | 'briar_overgrowth'
  | 'briar_bloom_surge'
  | 'lantern_warm_cloak'
  | 'lantern_treasure_sense'
  | 'lantern_hearth_grace'
  | 'pyro_spark_focus'
  | 'pyro_ember_crit'
  | 'pyro_wildfire_crown'
  | 'pyro_quick_cast'
  | 'pyro_wide_mortar'
  | 'pyro_scorched_earth'
  | 'pyro_warm_mantle'
  | 'pyro_ash_scavenger'
  | 'pyro_soothing_ember'
  | 'knight_heavy_oak'
  | 'knight_crushing_blows'
  | 'knight_oak_champion'
  | 'knight_briar_tempo'
  | 'knight_whirl_reach'
  | 'knight_iron_tempest'
  | 'knight_hearty_plate'
  | 'knight_relic_hunter'
  | 'knight_unyielding_bulwark'
  | 'warden_capstone_hearthlord'
  | 'pyro_capstone_solar_bell'
  | 'knight_capstone_aegis_titan'
  | 'ember_echoing_embers'
  | 'briar_clinging_roots'
  | 'lantern_lingering_light'
  | 'warden_capstone_briarheart'
  | 'warden_capstone_last_light'
  | 'pyro_ember_trail'
  | 'pyro_lingering_coals'
  | 'pyro_ashen_step'
  | 'pyro_capstone_twin_phoenix'
  | 'pyro_capstone_phoenix_heart'
  | 'knight_hammer_rhythm'
  | 'knight_dragging_briars'
  | 'knight_guarded_stance'
  | 'knight_capstone_endless_whirl'
  | 'knight_capstone_unbroken_oath'
  | TwistId;

/** Ways a talent changes how a spell plays. Each is a plain number per rank; 0 means the hero lacks it. */
export type TalentEffectKey =
  /** Slot 1 takes this long off slot 2's cooldown. */
  | 'boltRefundSec'
  /** Slot 1 takes this long off slot 5's cooldown. */
  | 'finisherRefundSec'
  /** Slot 4 takes this long off slot 5's cooldown. */
  | 'healRefundSec'
  /** Slot 3 holds regular foes still. */
  | 'rootSec'
  /** Slot 3 pulls regular foes toward the hero at this speed. */
  | 'pullSpeed'
  /** Slot 3 goes off a second time for this share of its damage. */
  | 'aoeEchoPct'
  | 'markExtendSec'
  | 'patchExtraSec'
  /** Per tick, as a share of Power. */
  | 'hopBurnPct'
  | 'twinMortarPct'
  /** Slot 4 burns nearby foes for this share of Power. */
  | 'healBurstPct'
  /** Share of max HP restored on dropping low, once a minute. */
  | 'lastLightHealPct'
  | 'bashWardSec'
  | 'wardExtraSec';

export type TalentEffects = Record<TalentEffectKey, number>;

export interface TalentDefinition {
  id: TalentId;
  classId: ClassId;
  branch: TalentBranch;
  tier: 1 | 2 | 3 | 4 | 5;
  name: string;
  maxRank: number;
  requires?: TalentId;
  icon: string;
  summary: (rank: number) => string;
  perRankStats?: StatBlock;
  perRankEffects?: Partial<TalentEffects>;
  specialTag?: string;
}

export type TalentAllocations = Partial<Record<TalentId, number>>;

export type CampUpgradeId = 'lantern_owl' | 'wider_kettle' | 'reforged_anvil' | 'swift_trailboots' | 'flask_rack' | 'long_candles' | 'glow_jar' | 'tackle_box' | 'second_shelf';
export type CampUpgradeRanks = Record<CampUpgradeId, number>;

export type BountyKind =
  | 'slay_mobs'
  | 'gather_herbs'
  | 'open_chest'
  | 'defeat_miniboss'
  | 'defeat_marcus'
  | 'defeat_bellkeeper'
  | 'defeat_king'
  | 'clear_run'
  | 'help_travelers'
  | 'gather_piles'
  | 'catch_fish'
  | 'beat_named'
  | 'perfect_hops'
  | 'dry_boss';

export interface BountyEntry {
  id: string;
  kind: BountyKind;
  title: string;
  progress: number;
  goal: number;
  dustReward: number;
  xpReward: number;
  grantsLootCache: boolean;
  claimed: boolean;
  /** ★ More work, and worth it. */
  hard?: boolean;
}

export interface CodexState {
  killsByKind: Partial<Record<MobKind, number>>;
  discoveredEpics: string[];
  /** Ids of named elites beaten at least once. */
  namedElites?: string[];
  /** Names of set pieces and named rares found so far. */
  foundRelics?: string[];
  /** Foes fought at least once, by bestiary page. */
  metFoes?: string[];
  /** Foes that beat the hero and so gave their tip away. */
  lessons?: string[];
  /** Bestiary chapters already paid out. */
  chaptersClaimed?: string[];
  /** Best time and medals for every boss beaten. */
  bossBook?: Partial<Record<MobKind, BossRecord>>;
  /** The move that last brought the hero down, by boss, until that boss is beaten. */
  fellTo?: Partial<Record<MobKind, string>>;
}

export type BossMedal = 'heroic' | 'dry' | 'untouched';
export interface BossRecord {
  sec: number;
  /** The hardest tier it was beaten on, which the time belongs to. */
  tier: WorldTier;
  medals: BossMedal[];
}

export interface HeroComputedStats {
  maxHp: number;
  power: number;
  vitality: number;
  critChance: number;
  haste: number;
  moveSpeedBonus: number;
  magicFind: number;
  xpBonusPct: number;
  emberBonusPct: number;
  briarRadiusBonus: number;
  mortarPatchBonusPct: number;
  mendBonusPct: number;
  damageTakenMult: number;
  owlRank: number;
  hopCooldownMult: number;
  talentEffects: TalentEffects;
  passives: Set<ChasePassiveId>;
  runes: Set<RuneId>;
  /** Sets worn with all four pieces. */
  setPowers: Set<SetId>;
  /** Named rares worn by the class they are for. */
  spellPowers: Set<SpellPowerId>;
  /** Learned talents that change how a spell plays. */
  twists: Set<TwistId>;
  runePairs: Set<RunePairId>;
  runeSongs: Set<RuneSongId>;
}

export type MobKind =
  | 'moss_slime'
  | 'lantern_wisp'
  | 'bramble_boar'
  | 'pine_viper'
  | 'rattling_hatchling'
  | 'elder_bramble_slime'
  | 'thornback_matriarch'
  | 'hollow_stalker'
  | 'honey_badger'
  | 'honey_badger_kit'
  | 'admiral_pelican'
  | 'deck_gull'
  | 'grumble_bear'
  | 'slimeling'
  | 'marcus_rattlesnake'
  | 'target_dummy'
  | 'moss_golem'
  | 'ruin_sprite'
  | 'amber_bog_toad'
  | 'lantern_leech'
  | 'tide_clock_automaton'
  | 'clockwork_mosskeeper'
  | 'mire_lantern_frog'
  | 'archivist_veyra'
  | 'veyra_illusion'
  | 'gilded_dredge_crab'
  | 'bellkeeper_sentinel'
  | 'chime_pylon'
  | 'chime_wisp'
  | 'lantern_thief'
  | 'spore_puffcap'
  | 'dusk_owl'
  | 'thistle_hedgehog'
  | 'mill_mouse'
  | 'mouse_baron'
  | 'snapping_teapot'
  | 'mirror_moth'
  | 'diving_knight'
  | 'prize_pumpkin'
  | 'chest_mimic'
  | 'marching_teapot'
  | 'turnip_knight'
  | 'bouncing_cheese'
  | 'sovereign_kettle'
  | 'coral_hermit_crab'
  | 'tidepool_jelly'
  | 'driftwood_shade'
  | 'saltglass_gull'
  | 'kelp_automaton'
  | 'captain_clackclaw'
  | 'lighthouse_wisp'
  | 'tideglass_kraken'
  | 'old_barnacle_king'
  | 'harbor_buoy'
  | 'kraken_tentacle';

export type MobTier = 'normal' | 'miniboss' | 'actboss';

export type EliteTrait =
  | 'swift'
  | 'venomous'
  | 'ember_ringed'
  | 'stoneskin'
  | 'frostbitten'
  | 'stormkissed'
  | 'lanternfed'
  | 'warded'
  | 'moonstep';

/** Champions are sturdier pack foes, named elites lead helpers of their own. */
export type WildRank = 'champion' | 'named' | 'helper';

export type BlessingId = 'ember' | 'gale' | 'fortune' | 'insight' | 'mending';

export type WildEventKind = 'merchant' | 'thief' | 'burrow' | 'wanderer' | 'shrine';

/** A surprise waiting somewhere in an act's overworld. Rebuilt from the run's seed; only `done` is saved. */
export interface WildEvent {
  id: string;
  kind: WildEventKind;
  act: ActId;
  x: number;
  y: number;
  /** Level and health of the regular foes around it, which its own foes are built from. */
  level: number;
  foeHp: number;
  stage: 'waiting' | 'active' | 'done';
  mobIds: string[];
  blessing?: BlessingId;
  /** Mystery relics a rescued merchant still has to sell. */
  wares?: number;
}

export interface MobEntity {
  id: string;
  kind: MobKind;
  tier: MobTier;
  name: string;
  affix?: string;
  level: number;
  /** Level before World Tier scaling; boss damage is authored at this level. */
  nativeLevel?: number;
  isElite: boolean;
  /** Picked at the hunt board: tougher, and pays extra. */
  wanted?: boolean;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  hitFlash: number;
  /** How heavy the last hit was, 0 to 3 (see `combatFeel.ts`). */
  hitLevel?: 0 | 1 | 2 | 3;
  knockVx: number;
  knockVy: number;
  wanderPhase: number;
  scale: number;
  attackCooldown: number;
  specialCooldown: number;
  aggroTimer: number;
  rattlingTimer?: number;
  staggerTimer?: number;
  /** A boss whose move was just broken: staggers do nothing until this runs out. */
  braceTimer?: number;
  /** Marcus only: which of his three phases he is in. */
  bossPhase?: 1 | 2 | 3;
  /** Cooldown for the signature move of Marcus's current phase. */
  phaseMoveCooldown?: number;
  charge?: MobCharge;
  /** Drawing back for a bite. */
  bite?: MobBite;
  /** Just bit at nothing: takes more damage for this long. */
  openTimer?: number;
  /** Charges still to follow the current one without a pause. */
  chainedCharges?: number;
  /** Waiting underground: hidden and untouchable until something wakes it. */
  dormant?: boolean;
  enraged?: boolean;
  /** Visible but harmless until the hero comes too close or hits it. */
  asleep?: boolean;
  /** Times the Elder Slime has burst apart so far. */
  splits?: number;
  /** Burst into pieces: untouchable until they are all popped or home again. */
  scattered?: boolean;
  /** Pieces absorbed since the last split. */
  absorbed?: number;
  /** Knocked silly by its own mistake: staggered, and takes extra damage. */
  dazed?: boolean;
  /** Alternates a boss between its two special moves: true when the second one is next. */
  rushNext?: boolean;
  /** Baron von Crumb: how often he has called his guards. */
  guardCalls?: number;
  /** Diving-bell knights: the way the shield points, in radians. */
  shieldFacing?: number;
  /** Lord Marrowby: how many times he has swollen up this fight. */
  swells?: number;
  /** Act 2 boss mechanics */
  plated?: boolean;
  overheatedTimer?: number;
  shellTimer?: number;
  veyraSplits?: number;
  /** Veyra's casts so far. */
  pageCasts?: number;
  bellPeals?: number;
  shieldHp?: number;
  heroicAffix?: 'swift' | 'venomous' | 'ember_ringed';
  wildRank?: WildRank;
  /** Traits on top of any heroicAffix. */
  traits?: EliteTrait[];
  traitCooldown?: number;
  /** Helpers follow this foe's home around at `homeOffset`. */
  leaderId?: string;
  homeOffset?: Vec2;
  /** Strolls between these points while nobody bothers it. */
  patrol?: { points: Vec2[]; next: number };
  /** Moves a giant has made, so that they come in order. */
  giantMoves?: number;
  /** Belongs to a surprise event: never counts toward clearing the act. */
  eventId?: string;
  lanternMarkTimer?: number;
  poisonBurnTimer?: number;
  poisonBurnTick?: number;
  teaOnly?: TeaId;
  isDummy?: boolean;
  /** Summoned mid-run (ambush, shrine wave, hatchling); never counts toward opening the Serpent Gate. */
  isSummon?: boolean;
  /** Called up mid-run in Act 2 (shrine waves, mirror images, pylons). Pays like any foe, but never counts toward the run. */
  isWave?: boolean;
}

/** A telegraphed dash: hold still for the windup, then lunge to `to`. */
export interface MobCharge {
  from: Vec2;
  to: Vec2;
  elapsedSec: number;
  windupSec: number;
  dashSec: number;
  /** Travels underground: shown as a dirt mound and cannot be hit. */
  burrow?: boolean;
  /** Runs down whoever stands in the way, and may end against a pillar. */
  rush?: { crashes: boolean; struck: boolean; damage: number; label: string };
  /** Travels through the air. */
  leap?: boolean;
}

/** Barrier across a dungeon that opens once enough of its regular foes are defeated. */
export interface BossSeal {
  bossId: string;
  x: number;
  requiredKills: number;
  label: string;
  /** Must also be beaten before the seal opens. */
  guardianId?: string;
}

export interface PoisonDebuff {
  stacks: number;
  remainingSec: number;
  tickAccumSec: number;
  sourceName: string;
}

export interface HerbNode {
  id: string;
  x: number;
  y: number;
  available: boolean;
  respawnTimer: number;
}

export interface ChestNode {
  id: string;
  x: number;
  y: number;
  opened: boolean;
  respawnTimer: number;
  cursed?: boolean;
  /** A plain wooden chest unless it says otherwise. */
  kind?: ChestKind;
}

export interface GroundLootEntity {
  id: string;
  item: GearItem;
  x: number;
  y: number;
  /** Seconds since it landed. Below zero it is still inside the chest. */
  age: number;
  /** The chest it hops out of. */
  from?: Vec2;
}

export interface BossTelegraph {
  id: string;
  sourceMobId: string;
  x: number;
  y: number;
  radius: number;
  elapsed: number;
  duration: number;
  /** Stays hidden until this much of its time has passed. */
  appearsAtSec?: number;
  damage: number;
  maxHpPctDamage?: number;
  followSource?: boolean;
  isRattleEnrage?: boolean;
  /** Hobbles the hero for this long if it lands. */
  slowSec?: number;
  /** Follows the hero until this many seconds have elapsed, then locks in place. */
  trackUntilSec?: number;
  label: string;
  color: number;
}

export interface CollisionCircle {
  x: number;
  y: number;
  radius: number;
}

export interface BridgeRect {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export interface RoadLantern {
  id: string;
  x: number;
  y: number;
  lit: boolean;
}

export interface Act1QuestState {
  step: 1 | 2 | 3 | 4; // 4 = Act 1 Completed!
  waystoneLit: boolean;
  miniBossesSlain: number;
  miniBossesRequired: number;
  gateUnsealed: boolean;
  /** Shards and foe count are done; only whatever sleeps under the gate remains. */
  gateReady: boolean;
  gateKills: number;
  gateKillsRequired: number;
  marcusDefeated: boolean;
  title: string;
  objective: string;
}

/** A place on the travel list. */
export interface TravelStop {
  id: string;
  name: string;
  levelLabel: string;
  lit: boolean;
}

/** A bite on its way, aimed when the boss drew back. */
export interface MobBite {
  angle: number;
  reach: number;
  /** Until it lands. */
  sec: number;
  ofSec: number;
}

export interface MinimapBlip {
  x: number;
  y: number;
  kind: 'hero' | 'campfire' | 'waystone' | 'shrine' | 'portal' | 'mob' | 'champion' | 'miniboss' | 'actboss' | 'event' | 'loot' | 'herb' | 'chest' | 'quest' | 'door' | 'treasure' | 'fish' | 'wanted';
  /** Somewhere in this circle, in world units. */
  radius?: number;
}

/** Compact record of an Expedition in progress. Foes are rebuilt from `seed`, so only changes are stored. */
export interface RunSnapshot {
  version: 1;
  seed: number;
  heroLevel: number;
  worldTier: WorldTier;
  waystoneLit: boolean;
  shrineCleared: boolean;
  clearRewarded: boolean;
  litLanternIds: string[];
  slainMobIds: string[];
  openedChestIds: string[];
  gatheredHerbIds: string[];
  groundLoot: Array<{ areaId: AreaId; item: GearItem; x: number; y: number }>;
  /** Missing on runs saved before Act 2 progress was stored. */
  act2?: Act2RunProgress;
  /** Missing on runs saved before Act 3 could be visited. */
  act3?: Act3RunProgress;
  /** Surprises already played out, in any act. */
  doneEventIds?: string[];
  /** Doors opened on the second floors. */
  openedDoorIds?: string[];
  /** Only a fall puts the Glow out, not a closed window. */
  lanternGlow?: number;
  /** Where the hero was, so coming back resumes at that dungeon's entrance. */
  areaId?: AreaId;
}

export interface Act3RunProgress {
  seed: number;
  heroLevel: number;
  waystoneLit: boolean;
  shrineCleared: boolean;
  clearRewarded: boolean;
}

export interface Act2RunProgress {
  waystoneLit: boolean;
  shrineCleared: boolean;
  clearRewarded: boolean;
  openedFloodgateIds: string[];
  /** Act 2's own run. Missing on older runs, whose two acts shared one seed. */
  seed?: number;
  heroLevel?: number;
}

export type StoryQuestId =
  | 'a1_round'
  | 'a1_flames'
  | 'a1_pip'
  | 'a1_owl'
  | 'a1_cellar'
  | 'a1_last'
  | 'a2_beacons'
  | 'a2_tools'
  | 'a2_pages'
  | 'a2_toll'
  | 'a2_wren'
  | 'a2_watch'
  | 'a3_buns'
  | 'a3_log'
  | 'a3_hat'
  | 'a3_bells'
  | 'a3_maren'
  | 'a3_lamp';

export interface ActiveStoryQuest {
  id: StoryQuestId;
  /** Equal to the number of steps once everything is done and only the thanks are left. */
  step: number;
  /** Spots of the current step already done, or ambushes beaten on a walk home. */
  marks: number[];
}

/** Each act tells its own story, one quest at a time. Kept across runs. */
export interface DeedState {
  done: DeedId[];
  /** The title worn under the hero's name. */
  title: DeedId | null;
}

export interface StoryQuestState {
  active: Partial<Record<ActId, ActiveStoryQuest>>;
  done: StoryQuestId[];
  /** Who was given the lantern at the end of each story. */
  gifts: Partial<Record<StoryQuestId, string>>;
}

/** What the player picks on the card that closes an act: the other act, a fresh run, or this run as it stands. */
export type ActEnding = 'travel' | 'farm' | 'stay';

export type FinaleBeatId =
  | 'silenced'
  | 'fade'
  | 'lanterns'
  | 'rowan_thanks'
  | 'rowan_worry'
  | 'bell'
  | 'rowan_bell'
  | 'orin_quiet'
  | 'rowan_clock'
  | 'lighthouse'
  | 'orin_light'
  | 'card';

/** Roadmap Item H: Per-class origin story quest state. */
export interface ClassQuestProgress {
  accepted: boolean;
  stage: number;
  progress: number;
  completed: boolean;
}

export type ClassQuestState = Partial<Record<ClassId, ClassQuestProgress>>;

export interface PersistentRpgState {
  version: 2;
  activeAct: ActId;
  classId: ClassId;
  worldTier: WorldTier;
  level: number;
  xp: number;
  hearthDust: number;
  sunkenBrass: number;
  /** Act 3 coastal crafting shards dropped in Amber Tidecoast. */
  sunAmber?: number;
  /** Low-tide Message-in-a-Bottle IDs discovered in Act 3. */
  driftBottlesOpened?: string[];
  /** Left behind by mini-bosses and act bosses. Pays for camp upgrades and nothing else. */
  keepsakes: number;
  runesOwned: Partial<Record<RuneId, number>>;
  activeTea: TeaId;
  equipped: EquipmentMap;
  bag: GearItem[];
  stash: GearItem[];
  lockedItemIds: string[];
  /** For brass and royal chests. Kept across runs. */
  chestKeys: Record<ChestKey, number>;
  /** One map per act at a time, naming the spot it leads to. */
  treasureMaps: Partial<Record<ActId, string>>;
  /** Worn epics change how the hero looks. */
  showEpicLooks: boolean;
  /** Optional per-slot Wardrobe transmog overrides (purely cosmetic). */
  transmog?: TransmogMap;
  /** Roadmap Item K: Unlocked chest dyes & currently dyed channels at Orin's Forge. */
  dyes?: DyeState;
  /** Roadmap Item N: Personal cottage furniture layout, 6-bed garden, harvests & active buff. */
  housing?: HousingState;
  /** Roadmap Item J: Giant Moss-Snail mount befriending & riding state. */
  snailMount?: SnailMountState;
  /** Roadmap Item M: The Steeped Pasture secret joke level unlock & clear stats. */
  jokeLevel?: JokeLevelState;
  /** Cozy Loot Filter: auto-salvage non-upgrade Common/Uncommon drops on pickup. */
  lootFilter?: LootFilterMode;
  /** Up to 3 saved build presets per class (Gear + Talents + Morphs + Transmog). */
  loadouts?: BuildLoadout[];
  /** Endless Deep Kettle progression (best floor reached & total floors cleared). */
  deepKettle?: {
    bestFloor: number;
    totalFloorsCleared: number;
  };
  /** Soft bad-luck protection: boss kills without an Epic add +4% Epic chance (resets on Epic drop). */
  bossEpicPity?: number;
  /** Powers kept from salvaged epics, and the bars that fill with boss wins. */
  powerBook?: PowerBookState;
  /** What the well at camp put in the flask. */
  flask?: FlaskId;
  favors?: FavorState;
  trips?: TripState;
  harbor?: HarborState;
  pets?: PetState;
  daily?: DailyState;
  vows?: VowState;
  stall?: StallState;
  giants?: GiantState;
  /** Postcards: sights the hero has been to. */
  sights?: string[];
  /** Secrets of the Old Pot that were worked out. */
  potRecipes?: PotRecipeId[];
  /** Scrolls that open a known dungeon with rules of its own. */
  mapScrolls?: MapScrollState;
  /** Roadmap Item G: Nightfall twilight/night expedition mode. */
  nightfallMode?: boolean;
  /** Total foes slain while Nightfall mode is active (tracks Nightfall deeds). */
  nightfallKills?: number;
  /** Falling Stars reached before roaming elites (tracks Star Catcher deed). */
  starsCaught?: number;
  /** Best Boss Rush completion times keyed by mode:classId:worldTier (seconds). */
  bossRushBests?: Record<string, number>;
  /** First-time hints: switched on or not, and which were already shown. */
  hints: HintState;
  /** Fish, tonight's meal, the hunt board and Pemberton's stall. */
  camp: CampState;
  talents: TalentAllocations;
  talentsByClass?: Partial<Record<ClassId, TalentAllocations>>;
  spellMorphs: SpellMorphSelections;
  campUpgrades: CampUpgradeRanks;
  bounties: BountyEntry[];
  bountyCycleSeq: number;
  codex: CodexState;
  deeds: DeedState;
  totalKills: number;
  bossKills: number;
  runsCleared: number;
  act1Completed: boolean;
  act1FinaleSeen: boolean;
  act2Completed: boolean;
  /** Act 1, 2 and 3 waystones that stay lit across runs. */
  foundWaystones: string[];
  storyQuests: StoryQuestState;
  classQuests?: ClassQuestState;
  act2FinaleSeen: boolean;
  act3Completed?: boolean;
  act3FinaleSeen?: boolean;
  /** Set on load when an old talent tree was handed back; the game tells the player once and clears it. */
  talentsRefunded?: boolean;
  /** Expedition in progress; absent on older saves. */
  run?: RunSnapshot;
}

export type ResidentId = 'cook' | 'fisher' | 'peddler' | 'board';
export type FishId =
  | 'puddle_minnow'
  | 'speckled_trout'
  | 'moonback_carp'
  | 'pine_trout'
  | 'old_whiskers'
  | 'lantern_perch'
  | 'clockwork_bream'
  | 'glass_eel'
  | 'lantern_carp'
  | 'the_drowned_bell'
  | 'sunny_sardine'
  | 'harbor_mackerel'
  | 'amber_snapper'
  | 'tide_ray'
  | 'lamp_angler'
  | 'captains_regret';
export type RodId = 'bamboo' | 'brass' | 'amber';

/** Fishing as a trade of its own: it grows by fishing and by nothing else. */
export interface AnglerState {
  skill: number;
  rod: RodId;
  rods: RodId[];
  /** Casts left with bait on the hook. */
  bait: number;
  /** Catches since the fish with a name last showed itself, per act. */
  sinceLegend: Partial<Record<ActId, number>>;
  /** Notes in bottles read so far. */
  notes: number;
}
export type MealId = 'minnow_soup' | 'trout_supper' | 'moonback_pie' | 'perch_skewers' | 'bream_stew' | 'eel_noodles' | 'sardine_toast' | 'snapper_grill' | 'ray_chowder';

/** The camp folk who love something from the garden. */
export type HeartId = 'cook' | 'fisher' | 'peddler';

export interface CampState {
  /** How many gifts each of them took to heart. */
  hearts: Partial<Record<HeartId, number>>;
  /** Who already had one since the last New Run. */
  treated: HeartId[];
  /** Residents whose arrival was already announced. */
  met: ResidentId[];
  fish: Partial<Record<FishId, number>>;
  bestCm: Partial<Record<FishId, number>>;
  angler: AnglerState;
  /** Lasts until the next New Run. */
  meal: MealId | null;
  /** Bites used up at each fishing spot on this run. */
  fished: Record<string, number>;
  /** `count` is how many posters this run has used up. */
  hunts: Partial<Record<ActId, { mobId: string; done: boolean; count?: number }>>;
  /** What the camp thinks of the hero, in kindnesses. */
  standing: number;
  /** Wanted elites beaten, ever. */
  hunted: number;
  /** Thank-yous already taken for the collection. */
  collected?: number;
  /** What was already bought at the stall on this run. */
  bought: string[];
}

export interface HuntOffer {
  id: string;
  name: string;
  level: number;
  tricks: string;
  where: string;
}

export interface HintState {
  on: boolean;
  seen: string[];
}

/** What can be done with several marked pieces at once. */
export type BagDeed = 'salvage' | 'lock' | 'vault';

/** Something the hero has almost finished. */
export interface NearGoal {
  icon: string;
  name: string;
  how: string;
  have: number;
  need: number;
}

export interface HeroHudSnapshot {
  /** What happened while nobody was playing, until it is read. */
  awayNews: readonly string[];
  nearGoals: readonly NearGoal[];
  /** For heroes who have seen the last act through. */
  eveningPlans: ReadonlyArray<{ icon: string; name: string; how: string }>;
  /** How far and how wide each spell reaches right now. */
  spellReach: Partial<Record<SpellId, { range: number; radius: number }>>;
  /** What one cast really does for this hero. */
  spellNumbers: Partial<Record<SpellId, { min: number; max: number; nextPct: number }>>;
  /** The first-time hint on screen, if any. */
  hint: { id: string; icon: string; title: string; text: string } | null;
  hintsOn: boolean;
  keepsakes: number;
  showEpicLooks: boolean;
  transmog: TransmogMap;
  unlockedTransmogs: LookId[];
  dyes: DyeState;
  housing: HousingState;
  placingFurnitureId: FurnitureId | null;
  /** The piece in hand that the game is asking about: really delete it? */
  deletingFurniture: { id: FurnitureId; loss: 'copy' | 'free' | 'gone' } | null;
  /** The floor of the cottage the hero is on. */
  cottageRoom: HomeRoomId;
  residents: ResidentId[];
  camp: CampState;
  trips: TripState;
  harbor: HarborState;
  vows: VowState;
  /** Lanterns burning where the hero stands. None inside the Kettle or at home. */
  lanternsLit: number;
  stall: StallState;
  pets: PetState;
  sights: string[];
  potRecipes: PotRecipeId[];
  mapScrolls: MapScrollState;
  favors: FavorState;
  sunAmber: number;
  /** Share of a level that foes still pay half again for. */
  rest: number;
  hunt: { offers: HuntOffer[]; wanted: HuntOffer | null; done: boolean; dust: number };
  /** Empty until Pemberton has his stall. */
  peddlerWares: GearItem[];
  hintsSeen: number;
  name: string;
  classId: ClassId;
  worldTier: WorldTier;
  currentArea: AreaId;
  areaName: string;
  areaWidth: number;
  areaHeight: number;
  actNumber: ActId;
  actName: string;
  subZoneName: string;
  activeTea: TeaId;
  level: number;
  xp: number;
  xpToNext: number;
  hp: number;
  maxHp: number;
  flaskCharges: number;
  flaskMaxCharges: number;
  flaskKillsTowardNext: number;
  hearthDust: number;
  sunkenBrass: number;
  /** Letters read from drift bottles in Act 3. */
  driftBottlesOpened: string[];
  /** The letter being read right now. */
  openLetter: { title: string; text: string; read: number; total: number } | null;
  runesOwned: Partial<Record<RuneId, number>>;
  floodgatesOpened: number;
  lanternGlowStacks: number;
  magicFindPct: number;
  unspentTalents: number;
  claimableBounties: number;
  chestKeys: Record<ChestKey, number>;
  /** Where the maps in the hero's pocket lead. */
  treasureHints: Array<{ act: ActId; hint: string }>;
  bagCount: number;
  bagMax: number;
  equipped: EquipmentMap;
  bag: GearItem[];
  stash: GearItem[];
  stashMax: number;
  lockedItemIds: string[];
  dpsMeter: {
    dps: number;
    totalDamage: number;
    peakHit: number;
    elapsedSec: number;
    bySpell: DamageShare[];
  } | null;
  talents: TalentAllocations;
  spellMorphs: SpellMorphSelections;
  campUpgrades: CampUpgradeRanks;
  bounties: BountyEntry[];
  codex: CodexState;
  totalKills: number;
  runsCleared: number;
  deeds: DeedState;
  runProgress: {
    slain: number;
    total: number;
    marcusAlive: boolean;
    cleared: boolean;
  };
  quest: Act1QuestState;
  shrineActive: { wave: number; totalWaves: number } | null;
  act1Completed: boolean;
  act2Completed: boolean;
  travelStops: TravelStop[];
  storyQuests: StoryQuestState;
  classQuests: ClassQuestState;
  /** How the current step is going, such as the wave and the light left. */
  storyQuestNote: string | null;
  /** The small favor being done right now. */
  favorNote: { title: string; line: string } | null;
  /** Standing close enough to this act's quest giver to take or hand in a quest. */
  atQuestGiver: boolean;
  act2FinaleSeen: boolean;
  act3Completed: boolean;
  act3FinaleSeen: boolean;
  tideState: {
    phase: 'low' | 'rising' | 'high' | 'falling';
    level: number;
    isLowTide: boolean;
    isHighTide: boolean;
    label: string;
    secondsToChange: number;
  } | null;
  interactPrompt: {
    keyLabel: string;
    title: string;
    subtitle: string;
    kind: 'rowan' | 'portal' | 'stash' | 'gate' | 'orin' | 'floodgate' | 'skiff' | 'bell_shrine' | 'merchant' | 'waystone' | 'hatch' | 'dig' | 'fish' | 'resident' | 'kettle_hatch' | 'kettle_descend' | 'kettle_exit' | 'cottage_gate' | 'cottage_exit' | 'cottage_workbench' | 'garden_plot' | 'orders_board' | 'garden_door' | 'home_companion' | 'cottage_door' | 'visitor' | 'furniture' | 'snail_npc' | 'strange_portal' | 'chest' | 'flask_well' | 'vow_shrine' | 'market_stall' | 'favor' | 'pile' | 'harbor' | 'parcel' | 'pet' | 'story_board' | 'joke_exit' | 'drift_bottle' | 'quest_light' | 'star' | 'harbor_skiff' | 'foghorn_shrine';
    portalId?: string;
    targetId?: string;
  } | null;
  areaBanner: {
    title: string;
    subtitle: string;
    timestamp: number;
    slam?: boolean;
    /** Stays up until the hero walks away from here. For news nobody should miss. */
    until?: Vec2;
  } | null;
  activeBossBar: {
    mobId: string;
    name: string;
    subtitle: string;
    hp: number;
    maxHp: number;
    phase: 1 | 2 | 3;
  } | null;
  lastGambledItem: GearItem | null;
  poisonDebuff: {
    stacks: number;
    remainingSec: number;
    sourceName: string;
  } | null;
  offBalance: {
    stacks: number;
    bonusPct: number;
    remainingSec: number;
  } | null;
  ironbarkWardSec: number;
  slowRemainingSec: number;
  hopCooldown: number;
  hopCooldownMax: number;
  blessing: { id: BlessingId; remainingSec: number } | null;
  bossWarning: {
    title: string;
    subtitle: string;
    remainingSec: number;
    totalSec: number;
  } | null;
  minimapBlips: MinimapBlip[];
  stats: {
    power: number;
    vitality: number;
    critPct: number;
    hastePct: number;
    /** Stats that cannot grow any further. */
    full: StatKey[];
    moveSpeedPct: number;
    magicFindPct: number;
  };
  unlockedSpellRank: SpellRank;
  gcdRemaining: number;
  gcdTotal: number;
  cooldowns: Partial<Record<SpellId, number>>;
  activeUltimate: {
    spellId: SpellId;
    name: string;
    remainingSec: number;
    totalSec: number;
    color: string;
  } | null;
  target: {
    id: string;
    name: string;
    affix?: string;
    level: number;
    isElite: boolean;
    tier: MobTier;
    hp: number;
    maxHp: number;
    distance: number;
    marked?: boolean;
  } | null;
  recentLootBanner: {
    item: GearItem;
    timestamp: number;
  } | null;
  finale: {
    act: ActId;
    beat: FinaleBeatId;
    /** True once the scene takes over the screen and the normal HUD hides. */
    locked: boolean;
    /** How the boss fell, when that was on this visit. */
    win: { sec: number; isBest: boolean; medals: readonly BossMedal[] } | null;
    /** A later win, which shows the closing card alone. */
    again: boolean;
    totalKills: number;
    epicsFound: number;
    epicsTotal: number;
  } | null;
  deepKettle: {
    active: boolean;
    floor: number;
    bestFloor: number;
    totalFloorsCleared: number;
    isBossFloor: boolean;
    floorCleared: boolean;
    mutatorName: string;
    mutatorIcon: string;
    mutatorText: string;
    /** Three to choose from, or none. */
    sipOffer: readonly SipInfo[];
    sipsWaiting: number;
    sips: ReadonlyArray<SipInfo & { count: number }>;
    foesLeft: number;
  };
  nightfall: {
    active: boolean;
    inLanternLight: boolean;
    canToggleHere: boolean;
    nightfallKills: number;
  };
  classProc: {
    name: string;
    icon: string;
    stacks: number;
    maxStacks: number;
    readySec: number;
    empoweredSpells: readonly SpellId[];
    shortTip: string;
  };
  momentum: {
    activeSec: number;
    streakCount: number;
  };
  fallingStar: {
    active: boolean;
    remainingSec: number;
    rivalName: string | null;
    starlightBuffSec: number;
  };
  bossRush: {
    active: boolean;
    mode: 'act1' | 'grand' | 'coast' | null;
    stageIndex: number;
    totalStages: number;
    bossName: string;
    elapsedSec: number;
    bests: Record<string, number>;
  };
  pendingReforge: {
    slot: GearSlot;
    itemId: string;
    statKey: StatKey;
    oldValue: number;
    newKey: StatKey;
    newValue: number;
  } | null;
  snailMount: {
    feedings: number;
    unlocked: boolean;
    mounted: boolean;
    onRoad: boolean;
    speedBonusPct: number;
    dismountCooldownSec: number;
  };
  jokeLevel: {
    portalUnlocked: boolean;
    active: boolean;
    clears: number;
    bestClearSec: number | null;
    foesLeft: number;
    elapsedSec: number;
  };
  lootFilter: LootFilterMode;
  powerBook: PowerBookState;
  flask: FlaskId;
  /** What is left of the amber shield, in health. */
  flaskShield: number;
  loadouts: BuildLoadout[];
  combatWarning: string | null;
  statusMessage: string | null;
}

export interface SpellRollResult {
  amount: number;
  isCrit: boolean;
  isHeal: boolean;
}

import { findFallLesson, forgetFall, HurtLog, noteFall } from '../sim/fallLesson';
import { compareStats, getFormMult, getSpellNumbers, type ChangeLine } from '../sim/spellFacts';
import { STARTER_BUILDS } from '../data/starterBuilds';
import { SIGHT_GIFT, SIGHTS, SIGHTS_ALL_GIFT } from '../data/sights';
import { countSights, findNewSight, hasSeenAll } from '../sim/sights';
import { GIANT_GIFT, GIANTS } from '../data/giants';
import { createGiant, getGiantOut, isGiant } from '../sim/giants';
import { drawMarketStall, drawVowShrine } from './campFixtures';
import { VOW_SHELF, type VowRanks } from '../data/vows';
import { applyVows, countLanterns, createVowState, describeVows, getVowHpMult, getVowSips, isShrineAwake, lightVows, winWithVows, type VowState } from '../sim/vows';
import { createStallState, countStallKill, isSold } from '../sim/stall';
import type { BestiaryChapterId } from '../data/bestiary';
import type { DeedId } from '../data/deeds';
import { getFightDeeds, recordDeeds, wearTitle } from '../sim/deeds';
import { claimChapter, findVictor, getChapterProgress, getPageJustFilled, learnFromFall, meetFoe } from '../sim/bestiary';
import { BOSS_MEDALS, formatFightTime, noteBossWin } from '../sim/collection';
import { ADMIRAL_ID } from '../sim/admiral';
import { useEffect, useRef } from 'react';
import { Application, Assets, Container, Graphics, Sprite, Texture } from 'pixi.js';
import { ShockwaveFilter } from 'pixi-filters';
import type { Place } from '../audio/placeSounds';
import { cozyAudio } from '../audio/sfx';
import { ART_MANIFEST } from '../data/art-manifest';
import { CLASSES } from '../data/classes';
import { getClassSpell, getSpellsForClass, SPELL_MAP } from '../data/spells';
import {
  ACT2_BOSS_DAMAGE,
  getBossMelee,
  applyBellkeeperHit,
  applyVeyraHit,
  BELLKEEPER_OVERHEAT_MULT,
  BELLKEEPER_PYLON_DR_MULT,
  computeTonguePullPosition,
  createBellChimeWisps,
  createBellTollWaves,
  createChimePylons,
  createVeyraIllusions,
  DREDGE_SHELL_DR_MULT,
  isMobOverActiveValve,
  MOSSKEEPER_OVERHEAT_MULT,
  MOSSKEEPER_OVERHEAT_SEC,
  MOSSKEEPER_PLATED_MULT,
  VEYRA_ILLUSION_DAZE_SEC,
} from '../sim/act2Bosses';
import { applyBarnacleKingHit } from '../sim/act3Bosses';
import { isAct3Boss, isAct3Helper, isAct3Piece } from '../sim/act3Moves';
import { BELFRY_REQUIRED_KILLS, computeAct2QuestState } from '../sim/act2Quest';
import {
  ACT2_FLOODGATES,
  ACT2_CLEARINGS,
  ACT2_HEIGHT,
  ACT2_WIDTH,
  ACT2_TIDAL_LANES,
  ACT2_WATER_POOLS,
  ACT2_OBSTACLES,
  ACT2_WAYSTONE_POS,
  BELFRY_GATE_X,
  BELFRY_GATE_Y,
  BELL_SHRINE_POS,
  createAct2BellShrineWave,
  createAct2RoadLanterns,
  DRY_PIER_POS,
  getAct2SubZoneName,
  isInShallowWater,
  resolveAct2WorldPosition,
} from '../sim/act2World';
import { computeAct3QuestState } from '../sim/act3Quest';
import { isOnMainland } from '../sim/act3Shore';
import {
  ACT3_OBSTACLES,
  ACT3_WAYSTONE_POS,
  FOGHORN_SHRINE_POS,
  getAct3SubZoneName,
  getSecToLowTide,
  HARBOR_POS,
  LIGHTHOUSE_GATE_X,
  LIGHTHOUSE_GATE_Y,
  resolveAct3WorldPosition,
  ACT3_HEIGHT,
  ACT3_WIDTH,
} from '../sim/act3World';
import { ACT_HOMES } from '../sim/actHomes';
import { makeEverydayGear } from '../sim/testGear';
import { ACT_IDS } from '../sim/types';
import {
  applyHearthForge,
  canForgeItem,
  getForgeCost,
  HEARTH_RUNE_MAP,
  isSocketableSlot,
  rollRandomRune,
  socketRuneOnItem,
} from '../sim/forging';
import {
  BEAR_DAZED_DAMAGE_MULT,
  BEAR_MOVE_COOLDOWN_SEC,
  BEAR_SLAM,
  BEAR_WAKE_RADIUS,
  createSlamWaves,
  getBearPace,
  isInRushPath,
  planBearRush,
  isHoppingOver,
  stepShockwave,
  type Shockwave,
} from '../sim/bear';
import {
  absorbSlimeling,
  addPuddle,
  applySlimeHit,
  crawlHome,
  findPuddleUnder,
  getSlimeBounce,
  getSlimelingSpots,
  getSlimePace,
  getSlimeSize,
  GOO_DAMAGE,
  GOO_TICK_SEC,
  SLIME_WOBBLE_SEC,
  stepPuddles,
  type GooPuddle,
} from '../sim/slime';
import {
  AMBUSH_DIG,
  BADGER_RAGE,
  getAmbushSpots,
  getBadgerBurrow,
  HONEY_BADGER_ID,
  isBadgerEnraged,
  isBurrowed,
  isUnshakeable,
} from '../sim/badger';
import {
  applyMarcusHit,
  applyVenomStack,
  computeMarcusRattleSlamDamage,
  MARCUS_LUNGE,
  MARCUS_PHASES,
  stepVenomDebuff,
  VENOM_WARD_SEC,
} from '../sim/boss';
import { resolveWorldPosition } from '../sim/collision';
import { BLESSINGS, ELITE_TRAITS } from '../data/wilds';
import {
  applyBlessing,
  getBlessingXpMult,
  getFoeHit,
  getGroundAt,
  getTraitDamageTakenMult,
  hasTrait,
  LANTERNFED_HEAL_PCT,
  rollWildLoot,
} from '../sim/wilds';
import {
  getNewHeroMercy,
  getOffBalanceMult,
  computeWardMitigationMult,
  getOffBalanceHealMult,
  OFF_BALANCE_SEC,
  VOLLEY_SEC,
  getVolleyShare,
  PLAIN_HIT_GAP_SEC,
  computeBossDamage,
  getStaggerSec,
  getRelicCost,
  rollMysteryRelic,
  capHit,
  SPIT_TEMPO,
  isBigHit,
  isReeling,
  softenWhileReeling,
  scaleMobForWorldTier,
  WORLD_TIERS,
} from '../sim/difficulty';
import { createBaronGuards, createMarcusHatchlings, createSlimelings, INTERIOR_AREAS, resolveInteriorPosition } from '../sim/dungeons';
import {
  aimCharge,
  getChargeSpec,
  getMobMovement, ignoresBeginner,
  getOpenerDelays,
  givesUpChase,
  getSealProgress,
  getSeparationPush,
  HERO_SLOW_MULT,
  PACK_LINK_RADIUS,
  RETURN_HOME_SPEED,
  stepCharge,
  type ChargeSpec,
} from '../sim/encounters';
import {
  continueFinale,
  countLightSweeps,
  countBellTolls,
  getFinaleBeat,
  getFinaleCameraFocus,
  getFinaleLitLanterns,
  isActEndedHere,
  isFinaleLocked,
  canChooseEnding,
  skipFinaleToCard,
  startFinale,
  startFinaleLate,
  stepFinale,
  type FinaleState,
} from '../sim/finale';
import { computeAct1QuestState, describeGateNeeds, GATE_REQUIRED_KILLS, isPartOfRun } from '../sim/quest';
import {
  BAG_MAX_SLOTS,
  moveBagToStash,
  moveStashToBag,
  salvageNonUpgrades,
  sortGearItems,
  STASH_MAX_SLOTS,
  toggleItemLock,
  type DamageEvent,
} from '../sim/inventory';
import {
  advanceBounties,
  CAMP_UPGRADE_MAP,
  canBuyCampUpgrade,
  countClaimableBounties,
  getFinishedJobs,
  getJobNote,
  getCampUpgradeCost,
  getKeepsakes,
  recordCodexEpic,
  recordCodexKill,
  recordNamedElite,
  fillBoard,
  replaceClaimedBounty,
  swapBounty,
  type JobSeeker,
  recordRelic,
} from '../sim/bounties';
import {
  applyHasteToCooldown,
  awardExperience,
  computeHeal,
  distance,
  getSpellRankSpec,
  getUnlockedSpellRank,
  getKillXp,
  GLOBAL_COOLDOWN_SEC,
  CRIT_MULTIPLIER,
  isWithinSpellRange,
  pointToSegmentDistance,
  rollSpellEffect,
  selectNextTabTarget,
  xpForLevel,
} from '../sim/combat';
import {
  applyCampfireEnchant,
  ENCHANT_DUST_COST,
  generateSmartLootItem,
  getBossPityBonus,
  buildChaseEpic,
  getSalvageDustValue,
  shouldMobDropLoot,
} from '../sim/loot';
import {
  buildKettleFloorEncounter,
  canStartAtKettleFloor,
  DEEP_KETTLE_SPEC,
  getKettleFloorScaling,
  isKettleBossFloor,
  KETTLE_DESCEND_POS,
  KETTLE_HATCH_ACT1_POS,
  KETTLE_HATCH_ACT2_POS,
  KETTLE_MUTATORS,
  type KettleMutator,
} from '../sim/deepKettle';
import { SCROLL_DUNGEON_MAP, SCROLL_DUNGEONS, SCROLL_NUMBERS, SCROLL_RULE_MAP } from '../data/mapScrolls';
import { applyScrollRules, createMapScrollState, describeScrollReward, dropScroll, findScroll, finishScroll, rollScrollDrop, rollScrollGear, type MapScroll } from '../sim/mapScrolls';
import { applySips, countSips, describeSips, getStartingSips, givesSip, offerSips, takeSip, type SipId, type Sips } from '../sim/kettleSips';
import {
  canToggleNightfall,
  getNightfallMobDamageMult,
  getNightfallStatsDelta,
  isHeroInLanternLight,
  isNightfallSupportedArea,
  NIGHTFALL_MODIFIERS,
  type NightLightSource,
} from '../sim/nightfall';
import {
  acceptClassQuest as acceptClassOriginQuest,
  claimClassQuestReward,
  recordClassQuestEvent,
} from '../sim/classQuests';
import { CLASS_ORIGIN_QUESTS } from '../data/classQuests';
import { createHintState } from '../sim/hints';
import { addKey, CHESTS, rollKeyDrop } from '../sim/chests';
import { getItemLook, getRuneSong, isCollectible, PAIR_POWER, RUNE_POWER, SET_MAP } from '../sim/relics';
import type { TreasureSpot } from '../data/treasure';
import { FISH, HUNT, MEAL_MAP } from '../data/camp';
import { BAIT, ROD_MAP } from '../data/fishing';
import { buyRod, holdRod } from '../sim/fishing';
import {
  applyMeal,
  cookMeal,
  dealStall,
  canTakeHunt,
  finishHunt,
  takeHunt,
  getHuntOffers,
  getMealFlaskMult,
  getResidents,
  getStallKeyId,
  getStallPrice,
  getStallSaleId,
  markWanted,
  STALL_KEY_PRICE,
  startCampRun,
} from '../sim/campLife';
import { dealTreasureMap, getTreasureSpot, rollMapDrop } from '../sim/treasure';
import { createRng } from '../sim/rng';
import { applyRunSnapshot, captureRunSnapshot } from '../sim/runSnapshot';
import { STORY_QUEST_MAP, STORY_QUESTS } from '../data/storyQuests';
import { SPELL_MORPHS_BY_CLASS } from '../data/morphs';
import { canPickMorph, getActiveMorph, getLeechPerFoe, getNewMorphs, getWaitingMorphs } from '../sim/morphs';
import { acceptQuest, completeQuest, createQuestRewards, getCurrentQuest, getGiftPerks, getQuestXp } from '../sim/storyQuests';
import { getSolarNovaDamage, getStarfallDamage, getTitanPulseDamage, getUltimateDamageMult, getUltimateForm, type UltimateForm, type UltimateId } from '../sim/ultimates';
import {
  canFireQueuedSpell,
  exportSaveBackupJson,
  getHitLevel,
  getHurtLevel,
  getUsualHit,
  type HitLevel,
  HIT_STOP_BOSS_DEFEAT_SEC,
  HIT_STOP_ULTIMATE_SEC,
  parseSaveBackupJson,
  canQueueSpell,
  queueSpellInput,
  stepHitStop,
  stepSpellQueue,
  type QueuedSpell,
} from '../sim/combatFeel';
import { DYE_MAP } from '../data/dyes';
import { nextDropCard } from '../sim/dropNotice';
import { getEveningPlans } from '../sim/evening';
import { fitStarterGear } from '../data/items';
import { canDrink, getFlask, soakWithShield, type FlaskShield } from '../sim/flask';
import { addMarks, createPowerBook, getEpicOfPower, isOwnEpic, learnPower, spendMarks, wearPower } from '../sim/powerBook';
import { drawFlaskWell } from './flaskWell';
import { addSeeds, formatGrowTime, getNextSeed, refreshOrders, rollWildSeed } from '../sim/garden';
import { runGardenAction, type GardenAction } from '../sim/gardenActions';
import { FURNITURE_MAP, GARDEN_PLOT_SPOTS, GARDEN_STEPS, HOME_COMPANION_MAP, ROOM_MAP, SEED_MAP } from '../data/housing';
import { HOLIDAY_MAP } from '../data/holidays';
import { VISITOR_MAP, VISITOR_POS } from '../data/visitors';
import { applyDyeToAll, applyDyeToChannel, createDefaultDyeState, rollNewDyeDrop, unlockDye } from '../sim/dyes';
import {
  advanceGardenOnKill,
  applyGardenBuff,
  buildRoom,
  hasRoom,
  buyFurniture,
  buySeeds,
  buySoil,
  clearAllPlacedFurniture,
  cookGardenRecipe,
  countReadyGardenPlots,
  createDefaultHousingState,
  deleteFurniture,
  dyeFurniture,
  eatPackedMeal,
  flipFurniture,
  getDeleteLoss,
  getPlotProgress,
  getWelcomeBack,
  harvestAllReadyPlots,
  harvestPlot,
  packGardenRecipe,
  placeFurniture,
  plantSeedInPlot,
  PLAYER_COTTAGE_SPEC,
  removePlacedFurniture,
  rollFurnitureFind,
  tickGardenBuff,
  turnFurniture,
  waterPlot,
  getNewPlaques,
} from '../sim/housing';
import { getHomeCompanions } from '../sim/cottageLife';
import { getFieldZoom, getHomeView } from '../sim/homeView';
import { findLair, type Lair } from '../sim/lairs';
import { canTurn, findFloorSpot, getFacing, getGardenStep, walkInCottage } from '../sim/cottageRoom';
import { getHoliday, rollHolidayGift } from '../sim/holidays';
import { countVisitorKill, describeWish, grantWish, inviteVisitor } from '../sim/visitors';
import { getRoomLight, getUse, pickShakeLine, toggleLamp } from '../sim/furnitureUse';
import { HousingSceneController } from './housingRenderer';
import { drawLanternOwl } from './homeCompanions';
import { loadRpgState } from '../sim/save';
import { autosaveActCompletion, saveAsNamedSlot, saveToActiveSlot } from '../sim/saveSlots';
import { computeHeroStats, evaluateItemUpgrade, MAX_LANTERN_GLOW_STACKS } from '../sim/stats';
import { allocateTalentPoint, takeBackTalentPoint, followBuild, getSpentTalentPoints, getUnspentTalentPoints, levelGrantsTalentPoint } from '../sim/talents';
import type {
  ActEnding,
  ActId,
  BountyKind,
  AreaId,
  BossTelegraph,
  CampUpgradeId,
  ChestKey,
  ClassId,
  DyeChannel,
  DyeId,
  FinaleBeatId,
  FurnitureId,
  GardenBuffId,
  GearItem,
  GearSlot,
  GroundLootEntity,
  HerbNode,
  HomeCompanionId,
  BuiltRoomId,
  HomeRoomId,
  PlacedFurniture,
  HeroComputedStats,
  HeroHudSnapshot,
  LookId,
  ChasePassiveId,
  FlaskId,
  LootFilterMode,
  MobKind,
  MealId,
  MobEntity,
  PersistentRpgState,
  PoisonDebuff,
  PortalDef,
  ResidentId,
  RodId,
  RuneId,
  SeedId,
  SpellDefinition,
  SpellId,
  SpellMorphChoice,
  SpellMorphSlot,
  StatKey,
  TalentId,
  TeaId,
  Vec2,
  WorldTier,
} from '../sim/types';
import {
  BRAZIER_SHRINE_POS,
  CAMPFIRE_POS,
  CAMPFIRE_TEAS,
  createAct1RoadLanterns,
  createBadgerKits,
  createCursedChestAmbushMobs,
  createShrineWaveMobs,
  CREEK_CENTER_X,
  ACT1_CLEARINGS,
  ACT1_OBSTACLES,
  getSubZoneName,
  SERPENT_GATE_X,
  SERPENT_GATE_Y,
  WAYSTONE_POS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../sim/world';
import {
  ALL_INTERIOR_SPECS,
  openScrollArea,
  createActRun,
  getActRunMobs,
  getAllRunMobs,
  getAreaBannerInfo,
  getAreaDimensions,
  getActOfArea,
  stretchHealth,
  isOverworldArea,
  type AreaRuntimeState,
  type AreasMap,
} from './areaRuntime';
import { CoastFights } from './coastFights';
import { CoastRuntime } from './coastRuntime';
import { FightMeter } from './fightMeter';
import { getFrogFlop, PAGE_BITE, PAGE_SPEED, planPages, planScuttle, type GroundSpot } from '../sim/act2Moves';
import { buildAct2World, type Act2WorldVisuals } from './act2WorldBuilder';
import { buildInteriorArea, type InteriorVisuals } from './dungeonBuilder';
import { createFrontierLanterns } from '../sim/act2Frontier';
import { createSouthlandLanterns } from '../sim/southlands';
import { HEDGEHOG_CURLED_TAKEN_MULT, isCurled } from '../sim/southFoes';
import { getTravelStops, LASTING_WAYSTONES, lightWaystone, WAYSTONES } from '../sim/waystones';
import { drawBite, drawRushLane, drawShockwave } from './bearHazards';
import { Act3Fights } from './act3Fights';
import type { Act3FightsHost } from './act3FightKit';
import { AdmiralFight } from './admiralFight';
import { RaidMoves } from './raidMoves';
import { DeepFloors } from './deepFloors';
import { FrontierFights } from './frontierFights';
import { SouthFights } from './southFights';
import { ChestRuntime } from './chestRuntime';
import { GearPowers, type CastReport } from './gearPowers';
import { pushAway, SpellTwists } from './spellTwists';
import { ALL_LOOKS } from '../data/epicLooks';
import { getUnlockedTransmogs, resolveDisplayedLooks } from '../sim/transmog';
import { HeroRig } from './heroRig';
import { drawBolt, SPARK_COLOR, SpellLooks } from './spellLooks';
import { THIRD_FORMS } from '../data/twists';
import { getFanEnds, getSpellReach, type SpellReach } from '../sim/twists';
import { MimicFight } from './mimicFight';
import { TreasureHunt } from './treasureHunt';
import { CampLife } from './campLife';
import { FishingRuntime } from './fishingRuntime';
import { HintRuntime } from './hintRuntime';
import { collectHintMoments, collectHintSpots } from './hintSources';
import type { WaystoneVisual } from './southlandsBuilder';
import { drawPuddle } from './slimeGoo';
import { createDirtMound } from './dirtMound';
import { createFleeingMob, stepFleeingMobs, type FleeingMob } from './fleeingMobs';
import { QuestRuntime } from './questRuntime';
import { BITE, isInBite, startBite } from '../sim/bite';
import type { BagDeed, MobBite } from '../sim/types';
import { FAVOR_MAP } from '../data/favors';
import { getAwayNews, getNearGoals } from '../sim/returning';
import { countDays, createDailyState, getDay, openParcel, restUp, spendRest } from '../sim/daily';
import { applyHarbor, createHarborState, getRoadSpeed } from '../sim/harbor';
import { countPetKill, createPetState } from '../sim/pets';
import { countTripsHome, createTripState, hasTripBoard } from '../sim/trips';
import { getTripWorld, packParcel, putAway, runCampAction, type CampAction } from '../sim/campActions';
import { addStanding, getHuntDust, getJobDustMult } from '../sim/standing';
import type { Kindness } from '../data/standing';
import { getScreenSettings } from './screenSettings';
import { HarborRuntime } from './harborRuntime';
import { PetRuntime } from './petRuntime';
import { WILD_SEEDS } from '../data/garden';
import { createEggSniffers, createFavorState, dealFavors, type Favor } from '../sim/favors';
import { FavorRuntime } from './favorRuntime';
import { WildsRuntime, type WildsHost } from './wildsRuntime';
import { createDevConsoleController, type DevTuningState } from './devConsole';
import type { PresetRequest } from '../dev/startingPoints';
import {
  createGroundLootVisual,
  createHerbVisual,
  createMobVisualEntry,
  type MobVisualEntry,
  type SpriteTextures,
} from './entityVisuals';
import { OffscreenCuller } from './offscreen';
import { VfxManager } from './vfxManager';
import { findFreeRow, getReadSec, guessLabelWidth, isBannerUp, stackAbove, type LabelBox } from './labelSpots';
import { CozyWeatherOverlay } from './weather';
import { NightfallOverlay } from './nightfallOverlay';
import {
  advanceClassProc,
  CLASS_PROC_META,
  consumeClassProc,
  createClassProcState,
  isSpellEmpoweredByProc,
  stepClassProc,
  type ClassProcState,
} from '../sim/classProcs';
import {
  createMomentumState,
  isPerfectHopTiming,
  MOMENTUM_SPEED_BONUS,
  PERFECT_HOP_INTERNAL_CD_SEC,
  PERFECT_HOP_SLOT5_REFUND_SEC,
  recordMomentumKill,
  stepMomentum,
} from '../sim/perfectHop';
import { drawClassProcAura } from './procVisuals';
import { CombatJuiceLayer, computeHitRecoilScale, HIT_FLASH_SEC } from './combatJuice';
import { HitFeel } from './hitFeel';
import { drawLootRarityBeam } from './lootBeams';
import { FallingStarVisual } from './fallingStarsVisuals';
import {
  applyReforgeChoice,
  canReforgeItem,
  getReforgeCost,
  rollReforgeCandidate,
} from '../sim/reforge';
import {
  createFallingStarEvent,
  FALLING_STAR_CONFIG,
  stepFallingStar,
  type FallingStarEvent,
} from '../sim/fallingStars';
import {
  BOSS_RUSH_ROSTER,
  BOSS_RUSH_PRIZE,
  BOSS_RUSH_SPEC,
  BOSS_RUSH_START_FLASK_CHARGES,
  buildBossRushMob,
  formatRushTime,
  recordBossRushTime,
  shouldRefillRushFlask,
  type BossRushMode,
} from '../sim/bossRush';
import { buildAct1World, type WorldDynamicVisuals } from './worldBuilder';
import { buildExitStairs, buildKettleStairs, type KettleInteriorControls } from './kettleVisuals';
import {
  SNAIL_CAMP_POS,
  SNAIL_FEEDINGS_REQUIRED,
  SNAIL_NAME,
} from '../data/mount';
import {
  canMountInArea,
  createDefaultSnailMountState,
  dismountSnailOnCast,
  dismountSnailOnHit,
  feedSnail,
  getSnailSpeedBonus,
  tickSnailMount,
  toggleSnailMount,
} from '../sim/mount';
import {
  STRANGE_PORTAL_CAMP_POS,
} from '../data/jokeLevel';
import {
  buildJokeLevelEncounter,
  canUnlockStrangePortal,
  createDefaultJokeLevelState,
  recordJokeLevelClear,
  STEEPED_PASTURE_SPEC,
  unlockStrangePortal,
} from '../sim/jokeLevel';
import { createCampSnailProp, SnailMountVisual, type CampSnailProp } from './snailMount';
import { buildJokeLevelProps, createStrangePortalProp, type StrangePortalProp } from './jokeLevelBuilder';
import {
  applyBuildLoadout,
  deleteBuildLoadout,
  isJunk,
  saveBuildLoadout,
  shouldAutoSalvageDrop,
} from '../sim/loadouts';
import { executeInteraction, findNearestInteractablePrompt } from './interactController';
import { attachHeroInputController, type HeroInputController } from './heroInputController';
import { buildHudSnapshot, formatQueuedFindBanner } from './hudSnapshotBuilder';
import { stepMobSpecialMove } from './bossAiController';

export interface GameBridge {
  castSpell: (spellId: SpellId) => void;
  tabTarget: () => void;
  useFlask: () => void;
  interact: () => void;
  brewTea: (teaId: TeaId) => void;
  switchClass: (classId: ClassId) => void;
  setWorldTier: (tier: WorldTier) => void;
  gambleSlot: (slot: GearSlot) => void;
  hearthstone: () => void;
  toggleSnailMount: () => void;
  teleportWaystone: (stopId: string) => void;
  resetRun: () => void;
  claimBounty: (bountyId: string) => void;
  swapBounty: (bountyId: string) => void;
  claimBestiaryChapter: (id: BestiaryChapterId) => void;
  wearTitle: (id: DeedId) => void;
  acceptStoryQuest: () => void;
  /** Hands the finished quest in, taking one of its three rewards. */
  finishStoryQuest: (rewardIndex: number, giftId?: string) => void;
  acceptClassQuest: () => void;
  claimClassQuest: () => void;
  buyCampUpgrade: (upgradeId: CampUpgradeId) => void;
  equipFromBag: (itemId: string) => void;
  salvageItem: (itemId: string) => void;
  /** The same for every marked piece. Locked ones are never salvaged. */
  handleMany: (what: BagDeed, itemIds: readonly string[]) => void;
  salvageJunk: () => void;
  salvageDowngrades: () => void;
  toggleLock: (itemId: string) => void;
  depositToStash: (itemId: string) => void;
  withdrawFromStash: (itemId: string) => void;
  sortStash: () => void;
  resetDpsMeter: () => void;
  enchantSlot: (slot: GearSlot) => void;
  forgeSlot: (slot: GearSlot) => void;
  socketRune: (slot: GearSlot, runeId: RuneId) => void;
  rollReforgeSlot: (slot: GearSlot, statKey: StatKey) => void;
  resolveReforge: (keepNew: boolean) => void;
  startBossRush: (mode: BossRushMode) => void;
  cookMeal: (mealId: MealId) => void;
  takeHunt: (mobId: string) => void;
  buyFromStall: (pick: number | 'key') => void;
  buyRod: (id: RodId) => void;
  holdRod: (id: RodId) => void;
  buyBait: () => void;
  travelToAct: (act: ActId) => void;
  allocateTalent: (talentId: TalentId) => void;
  resetTalents: () => void;
  takeBackTalent: (id: TalentId) => void;
  /** What one more point here would change, in spells and health. */
  previewTalent: (id: TalentId) => ChangeLine[];
  followBuild: (buildId: string) => void;
  findLair: (kind: MobKind) => Lair | null;
  /** What a spell would do in this form: its hit, and how wide it is in pixels (0 for one foe). */
  previewForm: (hotkey: string, choice: SpellMorphChoice) => { min: number; max: number; radius: number } | null;
  selectMorph: (slot: SpellMorphSlot, choice: SpellMorphChoice) => void;
  saveGameNow: () => { ok: boolean; slotName: string };
  saveGameAs: (name: string) => { ok: boolean; slotName: string };
  toggleNightfall: () => void;
  enterDeepKettle: (startFloor?: number) => void;
  openMapScroll: (id: number) => void;
  dropMapScroll: (id: number) => void;
  exportSaveJson: () => string;
  importSaveJson: (rawText: string) => { ok: boolean; message: string };
  setHints: (on: boolean) => void;
  setEpicLooks: (on: boolean) => void;
  setTransmog: (slot: GearSlot, lookId: LookId | 'none' | null) => void;
  clearAllTransmog: () => void;
  setLootFilter: (mode: LootFilterMode) => void;
  setFlask: (id: FlaskId) => void;
  wearPower: (id: ChasePassiveId | null) => void;
  claimEpic: (boss: MobKind, key: string) => void;
  saveLoadout: (slotIndex: number, name: string) => void;
  applyLoadout: (loadoutId: string) => void;
  deleteLoadout: (loadoutId: string) => void;
  applyDye: (channel: DyeChannel, dyeId: DyeId | null) => void;
  applyDyeAll: (dyeId: DyeId | null) => void;
  enterCottage: () => void;
  exitCottage: () => void;
  buyFurniture: (id: FurnitureId) => void;
  setPlacingFurniture: (id: FurnitureId | null) => void;
  placeFurnitureAtHero: (id: FurnitureId) => void;
  removePlacedFurniture: (uid: string) => void;
  clearPlacedFurniture: () => void;
  dyeFurniture: (uid: string, dyeId: DyeId | null) => void;
  /** Points out one placed piece in the cottage. */
  markFurniture: (uid: string | null) => void;
  flipFurniture: (uid: string) => void;
  turnFurniture: (uid: string) => void;
  askDeleteFurniture: (uid: string) => void;
  answerDeleteFurniture: (yes: boolean) => void;
  buildRoom: (id: BuiltRoomId) => void;
  visitRoom: (id: HomeRoomId) => void;
  gardenAction: (action: GardenAction) => void;
  campAction: (action: CampAction) => void;
  buySoil: () => void;
  packGardenBuff: (buffId: GardenBuffId) => void;
  eatPackedMeal: (index?: number) => void;
  buySeeds: (seedId: SeedId) => void;
  plantPlot: (plotIndex: number, seedId: SeedId) => void;
  waterPlot: (plotIndex: number) => void;
  harvestPlot: (plotIndex: number) => void;
  harvestAllPlots: () => void;
  cookGardenBuff: (buffId: GardenBuffId) => void;
  restartHints: () => void;
  dismissHint: () => void;
  closeLetter: () => void;
  closeNews: () => void;
  takeSip: (id: SipId) => void;
  /** None at all puts them out. */
  lightVows: (ranks: VowRanks) => void;
  continueFinale: () => void;
  skipFinale: () => void;
  chooseEnding: (next: ActEnding) => void;
}

interface HearthboundCanvasProps {
  onHudUpdate: (snapshot: HeroHudSnapshot) => void;
  bridgeRef: React.MutableRefObject<GameBridge | null>;
  /** Freezes the whole world: nothing moves, ticks down or reacts to keys. */
  paused: boolean;
  /** The cottage panel covers the right of the screen, so the view moves over. */
  isHomePanelOpen: boolean;
  /** The title screen is up, with the world running behind it. */
  onTitle: boolean;
  /** A window is open. */
  isReading: boolean;
  /** Esc, outside of cutscenes. */
  onEscape: () => void;
  onToggleDrawer: (drawer: 'character' | 'talents' | 'acts' | 'camp' | 'rowan' | 'stash' | 'orin' | 'travel' | 'quests' | 'housing' | 'map' | ResidentId | null) => void;
  onOpenKettleModal?: () => void;
  onOpenBossRushModal?: () => void;
  onOpenFlaskWell?: () => void;
  onOpenCampWindow?: (which: 'vows' | 'stall') => void;
}

const BAG_MAX = BAG_MAX_SLOTS;
const STASH_MAX = STASH_MAX_SLOTS;
/** Where the hero sits for the end of each act. */
const FINALE_SEATS: Record<ActId, Vec2> = {
  1: { x: CAMPFIRE_POS.x + 62, y: CAMPFIRE_POS.y + 26 },
  2: { x: DRY_PIER_POS.x + 64, y: DRY_PIER_POS.y + 24 },
  3: { x: HARBOR_POS.x + 64, y: HARBOR_POS.y + 24 },
};

/** Every other sprite is drawn looking right, or straight ahead. */
const LEFT_FACING_ART: ReadonlySet<MobEntity['kind']> = new Set<MobEntity['kind']>([
  'bramble_boar',
  'thornback_matriarch',
  'honey_badger',
  'honey_badger_kit',
  'grumble_bear',
]);

/** Mostly white with a hint of the colour, so a tinted sprite keeps its own paint. */
const softTint = (color: number) =>
  [16, 8, 0].reduce((sum, shift) => sum | (Math.round(255 - (255 - ((color >> shift) & 255)) * 0.42) << shift), 0);

const createRunSeed = () => Date.now() & 0x7fffffff;

interface ProjectileVfx {
  graphic: Graphics;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  lifeSec?: number;
  targetMobId?: string;
  targetHero?: boolean;
  speed: number;
  amount: number;
  isCrit: boolean;
  spellId?: SpellId;
  appliesVenom?: boolean;
  /** The bolt of the cast itself, not an extra one. */
  isMainBolt?: boolean;
  /** Whoever fired it, when its traits ride along. */
  shooter?: MobEntity;
  sourceName?: string;
}

interface MortarArcVfx {
  graphic: Graphics;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  age: number;
  duration: number;
  radius: number;
  amount: number;
  isCrit: boolean;
  /** Phoenix Mortar unless set. */
  spellId?: SpellId;
  leavesNoPatch?: boolean;
}

const MAP_PANEL_WIDTH = 250;
/** By the weight of a hit (see `combatFeel.ts`): its number, and how far it pushes. */
const HIT_TEXT_SIZE: Record<HitLevel, number> = { 0: 14, 1: 18, 2: 23, 3: 30 };
const HIT_PUSH: Record<HitLevel, number> = { 0: 45, 1: 100, 2: 155, 3: 220 };
/** How far away a target stays a target. Nothing reaches this far. */
const DUMMY_RANGE = 460;
const TARGET_RANGE = 1300;
/** As wide as `.hb-housing-drawer`, with a gap on both sides. */
const getHomePanelWidth = (screenWidth: number) => Math.max(380, Math.min(470, screenWidth * 0.31)) + 28;
const MORPH_SLOT: Partial<Record<string, SpellMorphSlot>> = { 2: 'slot2', 3: 'slot3', 5: 'slot5' };

interface GroundHazardVfx {
  graphic: Graphics;
  x: number;
  y: number;
  radius: number;
  remainingSec: number;
  tickAccum: number;
  tickDamage: number;
  spellId?: SpellId;
  look?: 'thorns';
  isCinderheart?: true;
}

interface DelayedPulse {
  delay: number;
  x: number;
  y: number;
  radius: number;
  mult: number;
  /** Rolled and credited as this spell. */
  spellId: SpellId;
}

/** Keeper of the Last Light: saves a hero who drops under this share of max HP, at most this often. */
const LAST_LIGHT_BELOW = 0.3;
const LAST_LIGHT_COOLDOWN_SEC = 60;

export function HearthboundCanvas({ onHudUpdate, bridgeRef, paused, isHomePanelOpen, onTitle, isReading, onEscape, onToggleDrawer, onOpenKettleModal, onOpenBossRushModal, onOpenFlaskWell, onOpenCampWindow }: HearthboundCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const hudCallbackRef = useRef(onHudUpdate);
  const toggleDrawerRef = useRef(onToggleDrawer);
  const openKettleModalRef = useRef(onOpenKettleModal);
  const openBossRushModalRef = useRef(onOpenBossRushModal);
  const openFlaskWellRef = useRef(onOpenFlaskWell);
  const openCampWindowRef = useRef(onOpenCampWindow);
  const pausedRef = useRef(paused);
  const isHomePanelOpenRef = useRef(isHomePanelOpen);
  const onTitleRef = useRef(onTitle);
  const isReadingRef = useRef(isReading);
  const escapeRef = useRef(onEscape);
  hudCallbackRef.current = onHudUpdate;
  pausedRef.current = paused;
  isHomePanelOpenRef.current = isHomePanelOpen;
  onTitleRef.current = onTitle;
  isReadingRef.current = isReading;
  escapeRef.current = onEscape;
  toggleDrawerRef.current = onToggleDrawer;
  openKettleModalRef.current = onOpenKettleModal;
  openBossRushModalRef.current = onOpenBossRushModal;
  openFlaskWellRef.current = onOpenFlaskWell;
  openCampWindowRef.current = onOpenCampWindow;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let app: Application | null = null;
    const cleanupListeners: Array<() => void> = [];

    async function boot() {
      if (!host) return;
      const pixiApp = new Application();
      await pixiApp.init({
        background: '#14201b',
        resizeTo: host,
        antialias: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        autoDensity: true,
      });

      if (cancelled) {
        pixiApp.destroy(true);
        return;
      }

      app = pixiApp;
      host.innerHTML = '';
      host.appendChild(pixiApp.canvas);

      const loadSafe = async (url: string): Promise<Texture | null> => {
        try {
          return await Assets.load<Texture>(url);
        } catch {
          return null;
        }
      };

      const [
        wardenBody,
        wardenSword,
        pyroBody,
        pyroStaff,
        knightBody,
        knightHammer,
        knightShield,
        slimeTex,
        boarTex,
        wispTex,
        viperTex,
        matriarchTex,
        bearTex,
        bearAsleepTex,
        badgerTex,
        badgerKitTex,
        admiralTex,
        gullTex,
        lanternThiefTex,
        puffcapTex,
        owlTex,
        hedgehogTex,
        hedgehogBallTex,
        mouseTex,
        baronTex,
        teapotTex,
        mothTex,
        diverTex,
        pumpkinTex,
        mimicTex,
        merchantTex,
        cookTex,
        fisherTex,
        pipTex,
        pipAsleepTex,
        wrenTex,
        marcusTex,
        elderTex,
        orinTex,
        mossGolemTex,
        ruinSpriteTex,
        bogToadTex,
        lanternLeechTex,
        tideClockTex,
        clockworkMosskeeperTex,
        mireFrogTex,
        archivistVeyraTex,
        dredgeCrabTex,
        bellkeeperTex,
        snailBodyTex,
        snailShellTex,
        marchingTeapotTex,
        turnipKnightTex,
        bouncingCheeseTex,
        sovereignKettleTex,
        coralCrabTex,
        tideJellyTex,
        driftShadeTex,
        saltGullTex,
        kelpAutomatonTex,
        clackclawTex,
        lighthouseWispTex,
        krakenTex,
        barnacleKingTex,
      ] = await Promise.all([
        loadSafe(ART_MANIFEST.sprites.heroWardenBody),
        loadSafe(ART_MANIFEST.sprites.heroWardenSword),
        loadSafe(ART_MANIFEST.sprites.heroPyromancerBody),
        loadSafe(ART_MANIFEST.sprites.heroPyromancerStaff),
        loadSafe(ART_MANIFEST.sprites.heroKnightBody),
        loadSafe(ART_MANIFEST.sprites.heroKnightHammer),
        loadSafe(ART_MANIFEST.sprites.heroKnightShield),
        loadSafe(ART_MANIFEST.sprites.mobMossSlime),
        loadSafe(ART_MANIFEST.sprites.mobBrambleBoar),
        loadSafe(ART_MANIFEST.sprites.mobLanternWisp),
        loadSafe(ART_MANIFEST.sprites.mobPineViper),
        loadSafe(ART_MANIFEST.sprites.mobThornbackMatriarch),
        loadSafe(ART_MANIFEST.sprites.mobGrumbleBear),
        loadSafe(ART_MANIFEST.sprites.mobGrumbleBearAsleep),
        loadSafe(ART_MANIFEST.sprites.mobHoneyBadger),
        loadSafe(ART_MANIFEST.sprites.mobHoneyBadgerKit),
        loadSafe(ART_MANIFEST.sprites.bossAdmiralPelican),
        loadSafe(ART_MANIFEST.sprites.mobDeckGull),
        loadSafe(ART_MANIFEST.sprites.mobLanternThief),
        loadSafe(ART_MANIFEST.sprites.mobSporePuffcap),
        loadSafe(ART_MANIFEST.sprites.mobDuskOwl),
        loadSafe(ART_MANIFEST.sprites.mobThistleHedgehog),
        loadSafe(ART_MANIFEST.sprites.mobHedgehogBall),
        loadSafe(ART_MANIFEST.sprites.mobMillMouse),
        loadSafe(ART_MANIFEST.sprites.bossMouseBaron),
        loadSafe(ART_MANIFEST.sprites.mobSnappingTeapot),
        loadSafe(ART_MANIFEST.sprites.mobMirrorMoth),
        loadSafe(ART_MANIFEST.sprites.mobDivingKnight),
        loadSafe(ART_MANIFEST.sprites.bossPrizePumpkin),
        loadSafe(ART_MANIFEST.sprites.mobChestMimic),
        loadSafe(ART_MANIFEST.sprites.npcMerchant),
        loadSafe(ART_MANIFEST.sprites.npcCook),
        loadSafe(ART_MANIFEST.sprites.npcFisher),
        loadSafe(ART_MANIFEST.sprites.npcPip),
        loadSafe(ART_MANIFEST.sprites.npcPipAsleep),
        loadSafe(ART_MANIFEST.sprites.npcWren),
        loadSafe(ART_MANIFEST.sprites.bossMarcusRattlesnake),
        loadSafe(ART_MANIFEST.sprites.npcCampfireElder),
        loadSafe(ART_MANIFEST.sprites.npcTinkerOrin),
        loadSafe(ART_MANIFEST.sprites.mobMossGolem),
        loadSafe(ART_MANIFEST.sprites.mobRuinSprite),
        loadSafe(ART_MANIFEST.sprites.mobAmberBogToad),
        loadSafe(ART_MANIFEST.sprites.mobLanternLeech),
        loadSafe(ART_MANIFEST.sprites.mobTideClock),
        loadSafe(ART_MANIFEST.sprites.bossClockworkMosskeeper),
        loadSafe(ART_MANIFEST.sprites.bossMireFrog),
        loadSafe(ART_MANIFEST.sprites.bossArchivistVeyra),
        loadSafe(ART_MANIFEST.sprites.bossDredgeCrab),
        loadSafe(ART_MANIFEST.sprites.bossBellkeeperSentinel),
        loadSafe(ART_MANIFEST.sprites.mountSnailBody),
        loadSafe(ART_MANIFEST.sprites.mountSnailShell),
        loadSafe(ART_MANIFEST.sprites.mobMarchingTeapot),
        loadSafe(ART_MANIFEST.sprites.mobTurnipKnight),
        loadSafe(ART_MANIFEST.sprites.mobBouncingCheese),
        loadSafe(ART_MANIFEST.sprites.bossSovereignKettle),
        loadSafe(ART_MANIFEST.sprites.mobCoralHermitCrab),
        loadSafe(ART_MANIFEST.sprites.mobTidepoolJelly),
        loadSafe(ART_MANIFEST.sprites.mobDriftwoodShade),
        loadSafe(ART_MANIFEST.sprites.mobSaltglassGull),
        loadSafe(ART_MANIFEST.sprites.mobKelpAutomaton),
        loadSafe(ART_MANIFEST.sprites.bossCaptainClackclaw),
        loadSafe(ART_MANIFEST.sprites.bossLighthouseWisp),
        loadSafe(ART_MANIFEST.sprites.bossTideglassKraken),
        loadSafe(ART_MANIFEST.sprites.bossOldBarnacleKing),
      ]);

      if (cancelled) return;

      const world = new Container();
      const groundLayer = new Container();
      const hazardLayer = new Container();
      const telegraphLayer = new Container();
      const shadowLayer = new Container();
      const interactLayer = new Container();
      const lootLayer = new Container();
      const entityLayer = new Container();
      const vfxLayer = new Container();
      const offscreen = new OffscreenCuller([shadowLayer, interactLayer, lootLayer, entityLayer]);
      // Redrawn every frame and never cleared with the scene
      const bossHazards = new Graphics();
      const tetherGraphics = new Graphics();
      const grottoVignette = new Graphics();
      grottoVignette.visible = false;

      world.addChild(
        groundLayer,
        hazardLayer,
        telegraphLayer,
        bossHazards,
        shadowLayer,
        interactLayer,
        lootLayer,
        entityLayer,
        tetherGraphics,
        vfxLayer,
      );

      const weather = new CozyWeatherOverlay(pixiApp.screen.width, pixiApp.screen.height);
      const nightfallOverlay = new NightfallOverlay(pixiApp.screen.width, pixiApp.screen.height);
      pixiApp.stage.addChild(world, nightfallOverlay.container, grottoVignette, weather.container);

      // Persistent RPG state
      let rpg: PersistentRpgState = loadRpgState();
      const awayHours = rpg.daily?.seenMs ? (Date.now() - rpg.daily.seenMs) / 3_600_000 : 0;
      rpg.daily = restUp(countDays(rpg.daily ?? createDailyState(), getDay(new Date())), Date.now());
      weather.setTea(rpg.activeTea);

      const rng = createRng((Date.now() & 0xffffff) ^ 16001);
      const roadLanterns = [...createAct1RoadLanterns(), ...createSouthlandLanterns()];
      const act2RoadLanterns = [...createAct2RoadLanterns(), ...createFrontierLanterns()];
      // Foes are rebuilt from the run's seed, so a saved run comes back with the same levels and affixes
      const savedRun = rpg.run;
      const startRun = () => ({ seed: createRunSeed(), heroLevel: rpg.level });
      // Older runs had one seed for both acts
      const savedAct1 = savedRun && { seed: savedRun.seed, heroLevel: savedRun.heroLevel };
      const savedAct2 =
        savedRun?.act2?.seed !== undefined && savedRun.act2.heroLevel !== undefined
          ? { seed: savedRun.act2.seed, heroLevel: savedRun.act2.heroLevel }
          : savedAct1;
      const actRuns = {
        1: savedAct1 ?? startRun(),
        2: savedAct2 ?? startRun(),
        3: savedRun?.act3 ? { seed: savedRun.act3.seed, heroLevel: savedRun.act3.heroLevel } : startRun(),
      };
      const buildActRun = (act: ActId) => {
        const built = createActRun(act, actRuns[act].heroLevel, rpg.worldTier, actRuns[act].seed);
        stretchHealth(Object.values(built.areas), getVowHpMult(rpg.vows?.lit[act]));
        return built;
      };
      const builtActs = { 1: buildActRun(1), 2: buildActRun(2), 3: buildActRun(3) };
      const areas = { ...builtActs[1].areas, ...builtActs[2].areas, ...builtActs[3].areas } as AreasMap;
      const wildEvents = { 1: builtActs[1].events, 2: builtActs[2].events, 3: builtActs[3].events };
      const dealActFavors = (act: ActId) => {
        const strong = areas[ACT_HOMES[act].area].mobs.filter((m) => m.isElite && !m.isDummy).map((m) => ({ x: m.homeX, y: m.homeY }));
        return dealFavors(act, actRuns[act].seed, [...strong, ...wildEvents[act].filter((e) => e.kind !== 'shrine')]);
      };
      const favorsOut: Record<ActId, Favor[]> = { 1: dealActFavors(1), 2: dealActFavors(2), 3: dealActFavors(3) };
      /** Favors done and guests met on this run. Saved with the surprises. */
      const doneFavors = new Set((savedRun?.doneEventIds ?? []).filter((id) => /^(favor|guest)-/.test(id)));
      const countFavorsDone = (act: ActId) => favorsOut[act].filter((f) => doneFavors.has(f.key)).length;
      for (const event of ACT_IDS.flatMap((act) => wildEvents[act])) {
        if (savedRun?.doneEventIds?.includes(event.id)) event.stage = 'done';
      }
      const coast = new CoastRuntime(
        {
          getHero: () => heroState,
          getRpg: () => rpg,
          getMobs: () => activeArea.mobs,
          addWaveMob: (raw) => addSceneMob(scaleMobForWorldTier(raw, rpg.level, rpg.worldTier, rng)),
          dropShrineLoot: (at, i) =>
            spawnGroundLoot(
              rollGear({
                itemLevel: Math.max(ACT_HOMES[3].gearFrom.cursed, rpg.level + 1),
                classId: rpg.classId,
                tier: 'miniboss',
                actNumber: 3,
                magicFind: getStats().magicFind,
                epicChanceMult: getTierCfg().epicChanceMult,
                rng,
                idSeed: `foghorn-${Date.now()}-${lootSeq++}`,
                sourceLabel: '📯 Foghorn Shrine · Act 3',
              }),
              at.x - 34 + i * 68,
              at.y + 48,
            ),
          grantXp,
          grantRune: grantRandomRune,
          greetZone: (zones) => greetZone(zones),
          ring: spawnRing,
          text: spawnFloatingText,
          status: setStatus,
          save: () => persist(),
        },
        savedRun?.act3,
      );
      const allLanterns = [...roadLanterns, ...act2RoadLanterns, ...coast.lanterns];
      if (savedRun) applyRunSnapshot(areas, allLanterns, savedRun);
      else rpg.camp = startCampRun(rpg.camp, ACT_IDS);
      const getOutdoors = (act: ActId) => areas[ACT_HOMES[act].area];
      for (const act of ACT_IDS) {
        const hunt = rpg.camp.hunts[act];
        if (hunt && !hunt.done) markWanted(getOutdoors(act).mobs, hunt.mobId);
      }
      let activeAct: ActId = rpg.activeAct ?? 1;
      let currentArea: AreaId = ACT_HOMES[activeAct].area;
      let activeArea: AreaRuntimeState = areas[currentArea];
      let worldVisuals: WorldDynamicVisuals | null = null;
      let act2WorldVisuals: Act2WorldVisuals | null = null;
      let interiorVisuals: InteriorVisuals | null = null;

      let lootSeq = 1;
      let runClearRewarded = savedRun?.clearRewarded ?? false;
      let act2RunClearRewarded = savedRun?.act2?.clearRewarded ?? false;
      let waystoneLit = rpg.act1Completed || (savedRun?.waystoneLit ?? false);
      let act2WaystoneLit = rpg.act2Completed || (savedRun?.act2?.waystoneLit ?? false);
      let gateUnsealNotified = false;
      let act2GateUnsealNotified = false;
      let act3GateUnsealNotified = false;
      const gateReadyNotified: Record<ActId, boolean> = { 1: false, 2: false, 3: false };
      let snoreTimer = 0;
      let gateBlockToastCd = 0;
      let shrineState: 'idle' | 'wave1' | 'wave2' | 'done' = savedRun?.shrineCleared ? 'done' : 'idle';
      let shrineWaveMobIds: string[] = [];
      let act2ShrineState: 'idle' | 'wave1' | 'wave2' | 'done' = savedRun?.act2?.shrineCleared ? 'done' : 'idle';
      let act2ShrineWaveMobIds: string[] = [];
      const openedFloodgates = new Set<string>(savedRun?.act2?.openedFloodgateIds);
      const tidalBursted = new Map<string, number>();
      let overdriveTimer = 0;
      let crumbBuffTimer = 0;
      let classProc: ClassProcState = createClassProcState(rpg.classId);
      let momentum = createMomentumState();
      let perfectHopCd = 0;
      const combatJuice = new CombatJuiceLayer();
      const hitFeel = new HitFeel(vfxLayer);
      pixiApp.stage.addChildAt(hitFeel.getEdge(), pixiApp.stage.getChildIndex(weather.container));
      let pendingReforge: HeroHudSnapshot['pendingReforge'] = null;
      const fightMeter = new FightMeter();
      let fallingStar: FallingStarEvent | null = null;
      let fallingStarCooldown = 90;
      let starlightBuffSec = 0;
      const fallingStarVis = new FallingStarVisual();
      let bossRushState: { mode: BossRushMode; stageIndex: number; elapsedSec: number; returnAct: ActId; finished: boolean } | null = null;
      let kettleFloor = 0;
      let sips: Sips = {};
      let sipsWaiting = 0;
      let kettleSeed = createRunSeed();
      let kettleMutator: KettleMutator = KETTLE_MUTATORS[0];
      let kettleFloorCleared = false;
      let kettleReturnAct: ActId = activeAct;
      /** The scroll whose dungeon the hero is in. */
      let openScroll: MapScroll | null = null;
      let scrollReturnAct: ActId = activeAct;
      /** Said once the banners of the boss's loot are gone. */
      let scrollNews: string | null = null;
      const getMapScrolls = () => rpg.mapScrolls ?? createMapScrollState();
      /** A scroll's dungeon belongs to the act it was drawn in. */
      const getLootAct = (): ActId => (currentArea === 'map_scroll' && openScroll ? SCROLL_DUNGEON_MAP[openScroll.dungeon].act : getActOfArea(currentArea));
      let kettleControls: KettleInteriorControls | null = null;
      let housingScene: HousingSceneController | null = null;
      let cottageReturnAct: ActId = activeAct;
      let placingFurnitureId: FurnitureId | null = null;
      /** Set while moving a piece. It stays in the house, and in the save, until it is put down elsewhere. */
      let liftedPiece: PlacedFurniture | null = null;
      let placingFlip = false;
      let placingTurn = 0;
      let placingSnap = false;
      /** The piece the delete question is about. Without a uid it is a new one, still in hand. */
      let askedDelete: { id: FurnitureId; uid: string | null } | null = null;
      /** Where the hero sits, and where they stood before. */
      let seat: { uid: string; from: Vec2 } | null = null;
      let lastShakeLine: string | null = null;
      /** Follows the lamps a little behind, so the dusk creeps in. */
      let homeDimness = 0;
      /** Picked from the list in the Arrange tab. */
      let markedUid: string | null = null;
      let cottageRoom: HomeRoomId = 'main';
      const stopPlacing = () => {
        placingFlip = false;
        placingTurn = 0;
        askedDelete = null;
        liftedPiece = null;
        placingFurnitureId = null;
      };
      const standUp = () => {
        if (!seat) return;
        heroState.x = seat.from.x;
        heroState.y = seat.from.y;
        seat = null;
        heroRig.setSeated(false);
      };
      const useFurniture = (uid: string) => {
        if (seat) {
          standUp();
          return;
        }
        const piece = getHousing().placed.find((p) => p.uid === uid);
        const use = piece && getUse(piece);
        if (!piece || !use) return;
        if (use.kind === 'sit') {
          seat = { uid, from: { x: heroState.x, y: heroState.y } };
          heroState.x = piece.x;
          heroState.y = piece.y;
          heroState.moveTarget = null;
          moveMarker.visible = false;
          heroRig.setSeated(true);
          housingScene?.callCompanions();
          cozyAudio.playSit();
          setStatus(`${FURNITURE_MAP[piece.furnitureId].icon} ${use.line}`);
        } else if (use.kind === 'lamp') {
          rpg.housing = toggleLamp(getHousing(), uid);
          if (piece.off) cozyAudio.playLanternIgnite();
          else cozyAudio.playLampOut();
          const { dimness } = getRoomLight(getHousing().placed, cottageRoom, heroState);
          setStatus(piece.off ? (dimness > 0 ? '🏮 That is better. One more corner to see by.' : '🏮 Every lamp is lit. Good morning, house.') : dimness < 1 ? '🌙 One light less. The others get a little warmer.' : '🌙 The last lamp is out. Good night, house.');
          persist();
        } else if (use.kind === 'shake') {
          housingScene?.shake(uid);
          cozyAudio.playShake();
          lastShakeLine = pickShakeLine(use.lines, lastShakeLine, furnitureRng);
          setStatus(`${FURNITURE_MAP[piece.furnitureId].icon} ${lastShakeLine}`);
        }
        pushHud();
      };
      const petAtHome = (id: HomeCompanionId) => {
        const line = housingScene?.petCompanion(id);
        if (!line) return;
        cozyAudio.playHint();
        setStatus(`${HOME_COMPANION_MAP[id].icon} ${line}`);
      };
      /** A find worth a banner, waiting for its turn: a beaten boss has plenty to say already. */
      let newFinds: Array<{ id: FurnitureId; note: string }> = [];
      const furnitureRng = createRng((Date.now() & 0xffffff) ^ 50423);
      let lastWorldMouse: Vec2 | null = null;
      let inputCtrl: HeroInputController | null = null;
      const getDyes = () => (rpg.dyes ??= createDefaultDyeState());
      const getHousing = () => (rpg.housing ??= createDefaultHousingState());
      const getSnailMount = () => (rpg.snailMount ??= createDefaultSnailMountState());
      const getJokeLevel = () => (rpg.jokeLevel ??= createDefaultJokeLevelState());
      let campSnailProp: CampSnailProp | null = null;
      let strangePortalProp: StrangePortalProp | null = null;
      let jokeExitRing: Graphics | null = null;
      let jokeStartElapsed = 0;
      let jokeMoveIdx = 0;
      let queuedSpell: QueuedSpell | null = null;
      let hitStopSec = 0;
      let lastHitStopAt = -1;
      let ultimateState: {
        spellId: UltimateId;
        form: UltimateForm;
        name: string;
        remainingSec: number;
        totalSec: number;
        pulseAccum: number;
        color: string;
      } | null = null;
      let frogPullTimer = 0;
      let frogPullMobId: string | null = null;
      let activeShockwaveFilter: ShockwaveFilter | null = null;
      let activeShockwaveTime = 0;
      let dustPuffAccum = 0;
      const sporeTrapBursted = new Map<string, number>();
      let elapsed = 0;
      /** Time that stands still while paused. */
      const gameMs = () => elapsed * 1000;
      let damageLog: DamageEvent[] = [];
      let finale: FinaleState | null = null;
      let lastActWin: NonNullable<HeroHudSnapshot['finale']>['win'] = null;
      let bossJustFell = false;
      const fleeingMobs: FleeingMob[] = [];
      const isSceneLocked = () => finale !== null && isFinaleLocked(finale);

      /** The vows that count where the hero stands. None in the Kettle, in Boss Rush or at home. */
      function getVowRanks() {
        return ['deep_kettle', 'boss_rush', 'map_scroll', 'player_cottage', 'steeped_pasture'].includes(currentArea) ? undefined : rpg.vows?.lit[activeAct];
      }
      function getMaxSips() {
        return getVowSips(getFlask(rpg.flask).charges, getVowRanks());
      }

      const heroState = {
        x: CAMPFIRE_POS.x + 88,
        y: CAMPFIRE_POS.y + 18,
        hp: 160,
        flaskCharges: getMaxSips(),
        flaskKillsTowardNext: 0,
        facing: 1,
        walkBob: 0,
        hopTimer: 0,
        hopCooldown: 0,
        slowTimer: 0,
        venomWardTimer: 0,
        vx: 0,
        vy: 0,
        castLunge: 0,
        hurtFlash: 0,
        ironbarkWardTimer: 0,
        screenShake: 0,
        campfireHealAccum: 0,
        lanternGlowStacks: savedRun?.lanternGlow ?? 0,
        owlPeckCooldown: 2.5,
        poisonDebuff: null as PoisonDebuff | null,
        blessing: null as HeroHudSnapshot['blessing'],
        gcdRemaining: 0,
        gcdTotal: GLOBAL_COOLDOWN_SEC,
        cooldowns: {} as Partial<Record<SpellId, number>>,
        moveTarget: null as { x: number; y: number } | null,
        selectedMobId: null as string | null,
        recentLootBanner: null as { item: GearItem; timestamp: number } | null,
        areaBanner: null as HeroHudSnapshot['areaBanner'],
        /** Why the hero woke up at home. No other news may cover it. */
        fallBanner: null as HeroHudSnapshot['areaBanner'],
        lastGambledItem: null as GearItem | null,
        statusMessage:
          (rpg.talentsRefunded
            ? 'Talents have changed, so your points were handed back. Press N to spend them again!'
            : getWelcomeBack(getHousing(), Date.now())
            ? getWelcomeBack(getHousing(), Date.now())
            : activeAct === 3
            ? 'Light the Driftwood Piers waystone to the northeast · Watch the tide: it turns every minute!'
            : activeAct === 2
            ? 'Forge with Orin (O) · Claim 3 Bell Seals to open The Sunken Belfry · Q Hearth Flask!'
            : rpg.level === 1
            ? 'Kettle-Keeper Rowan waves at you from the other side of the fire.'
            : 'Misty Pinewood. The gold box on the right says where to go next.') as
            | string
            | null,
        statusTimer: rpg.talentsRefunded ? 12 : 6,
        combatWarning: null as string | null,
        combatWarningTimer: 0,
      };

      const camera = { x: heroState.x, y: heroState.y, zoom: 1, room: null as HomeRoomId | null };

      const getActiveNightLights = (): NightLightSource[] => {
        const out: NightLightSource[] = [{ x: heroState.x, y: heroState.y - 24, radius: 165 }];
        if (currentArea === 'overworld') {
          out.push({ x: CAMPFIRE_POS.x, y: CAMPFIRE_POS.y, radius: 335 });
          out.push({ x: KETTLE_HATCH_ACT1_POS.x, y: KETTLE_HATCH_ACT1_POS.y, radius: 115 });
          if (waystoneLit) out.push({ x: WAYSTONE_POS.x, y: WAYSTONE_POS.y, radius: 155 });
          for (const lan of roadLanterns) {
            if (lan.lit) out.push({ x: lan.x, y: lan.y, radius: NIGHTFALL_MODIFIERS.lanternLightRadius });
          }
          for (const w of LASTING_WAYSTONES) {
            if (w.act === 1 && rpg.foundWaystones.includes(w.id)) out.push({ x: w.pos.x, y: w.pos.y, radius: 155 });
          }
        } else if (currentArea === 'act2_overworld') {
          out.push({ x: DRY_PIER_POS.x, y: DRY_PIER_POS.y, radius: 350 });
          out.push({ x: KETTLE_HATCH_ACT2_POS.x, y: KETTLE_HATCH_ACT2_POS.y, radius: 115 });
          if (act2WaystoneLit) out.push({ x: ACT2_WAYSTONE_POS.x, y: ACT2_WAYSTONE_POS.y, radius: 155 });
          for (const lan of act2RoadLanterns) {
            if (lan.lit) out.push({ x: lan.x, y: lan.y, radius: NIGHTFALL_MODIFIERS.lanternLightRadius });
          }
          for (const w of LASTING_WAYSTONES) {
            if (w.act === 2 && rpg.foundWaystones.includes(w.id)) out.push({ x: w.pos.x, y: w.pos.y, radius: 155 });
          }
        } else if (currentArea === 'act3_overworld') {
          const { pos, kettleHatch } = ACT_HOMES[3];
          out.push({ ...pos, radius: 350 }, { ...kettleHatch, radius: 115 });
          if (coast.waystoneLit) out.push({ ...ACT3_WAYSTONE_POS, radius: 155 });
          for (const lan of coast.lanterns) if (lan.lit) out.push({ x: lan.x, y: lan.y, radius: NIGHTFALL_MODIFIERS.lanternLightRadius });
        }
        return out;
      };

      const isNightfallHere = () => Boolean(rpg.nightfallMode) && isNightfallSupportedArea(currentArea);

      const getStats = (talents = rpg.talents) => {
        const vows = getVowRanks();
        const isCold = Boolean(vows?.cold);
        const sober = applyHarbor(applyGardenBuff(
          applyMeal(
            applyBlessing(
              computeHeroStats(
                rpg.level,
                rpg.classId,
                rpg.equipped,
                talents,
                heroState.lanternGlowStacks,
                isCold ? undefined : rpg.activeTea,
                rpg.campUpgrades,
                rpg.codex,
                rpg.worldTier,
                rpg.powerBook?.worn ?? null,
              ),
              heroState.blessing?.id ?? null,
            ),
            isCold ? null : rpg.camp.meal,
          ),
          isCold ? null : getHousing().activeBuff,
        ), rpg.harbor);
        const base = currentArea === 'deep_kettle' ? applySips(sober, sips) : currentArea === 'map_scroll' ? applyScrollRules(sober, openScroll) : applyVows(sober, vows);
        let haste = base.haste;
        let magicFind = base.magicFind + getGiftPerks(rpg.storyQuests).magicFind;
        if (currentArea === 'deep_kettle' && kettleFloor > 0) {
          const kScale = getKettleFloorScaling(kettleFloor);
          haste = Math.min(0.65, haste + kettleMutator.bonusHaste);
          magicFind += kScale.magicFindBonus;
        }
        if (isNightfallHere()) {
          const worldLights = getActiveNightLights().slice(1);
          const inLight = isHeroInLanternLight(heroState, worldLights);
          const nf = getNightfallStatsDelta(true, inLight);
          haste = Math.min(0.65, haste + nf.hasteBonus);
          magicFind += nf.magicFindBonus;
        }
        let power = base.power;
        if (starlightBuffSec > 0) {
          power = Math.round(power * (1 + FALLING_STAR_CONFIG.starlightPowerBonusPct));
          haste = Math.min(0.65, haste + FALLING_STAR_CONFIG.starlightHasteBonus);
        }
        return power === base.power && haste === base.haste && magicFind === base.magicFind
          ? base
          : { ...base, power, haste, magicFind };
      };
      const getSipOffer = () => (sipsWaiting > 0 ? offerSips(sips, rpg.classId, getStats(), kettleSeed, countSips(sips)) : []);

      const getTierCfg = () => WORLD_TIERS[rpg.worldTier];
      heroState.hp = getStats().maxHp;
      /** Shown once the message before it has been read. */
      let deedNote: string | null = null;
      let jobNews: { text: string; at: number } | null = null;
      const noteDeeds = (won: readonly DeedId[] = []) => {
        const { deeds, fresh } = recordDeeds(rpg, won);
        if (fresh.length === 0) return;
        rpg.deeds = deeds;
        deedNote =
          fresh.length === 1
            ? `🏅 Deed done: “${fresh[0].title}”. Wear the title at the campfire (B).`
            : `🏅 ${fresh.length} deeds done! Pick a title to wear at the campfire (B).`;
      };
      /** When each boss took notice of the hero, and when the hero was last hurt. */
      const fightSince = new Map<string, number>();
      let lastHurtAt = -1;
      let lastSipAt = -1;
      const captureStateSnapshot = () => {
        noteDeeds();
        rpg.run = captureRunSnapshot(areas, allLanterns, {
          ...actRuns[1],
          areaId: currentArea,
          worldTier: rpg.worldTier,
          lanternGlow: heroState.lanternGlowStacks,
          waystoneLit,
          shrineCleared: shrineState === 'done',
          clearRewarded: runClearRewarded,
          doneEventIds: ACT_IDS.flatMap((act) => wildEvents[act]).filter((e) => e.stage === 'done').map((e) => e.id).concat([...doneFavors]),
          act2: {
            ...actRuns[2],
            waystoneLit: act2WaystoneLit,
            shrineCleared: act2ShrineState === 'done',
            clearRewarded: act2RunClearRewarded,
            openedFloodgateIds: [...openedFloodgates],
          },
          act3: {
            ...actRuns[3],
            waystoneLit: coast.waystoneLit,
            shrineCleared: coast.shrine === 'done',
            clearRewarded: coast.clearRewarded,
          },
        });
      };

      const persist = (opts?: { force?: boolean }) => {
        captureStateSnapshot();
        rpg.daily = { ...(rpg.daily ?? createDailyState()), seenMs: Date.now() };
        saveToActiveSlot(rpg, { force: opts?.force === true });
      };

      // Persistent hero & UI graphics (re-attached cleanly across area transitions)
      const moveMarker = new Graphics();
      moveMarker.visible = false;

      const targetRing = new Graphics();
      targetRing.visible = false;

      const ultimateAuraG = new Graphics();
      ultimateAuraG.visible = false;

      const procAuraG = new Graphics();

      const heroShadow = new Graphics();
      heroShadow.ellipse(0, 0, 26, 11).fill({ color: 0x0b120e, alpha: 0.5 });

      const heroContainer = new Container();
      heroContainer.sortableChildren = true;
      const heroRig = new HeroRig({
        hearth_warden: { body: wardenBody, weapon: wardenSword },
        ember_pyromancer: { body: pyroBody, weapon: pyroStaff },
        ironbark_knight: { body: knightBody, weapon: knightHammer, shield: knightShield },
      });
      heroRig.setClass(rpg.classId);
      heroRig.container.zIndex = 1;
      const snailMountVis = new SnailMountVisual(snailBodyTex, snailShellTex);
      heroContainer.addChild(snailMountVis.container, heroRig.container);

      // Orbiting Lantern Owl Companion
      const owlContainer = new Container();
      const owlG = new Graphics();
      drawLanternOwl(owlG);
      owlContainer.addChild(owlG);
      owlContainer.visible = false;

      // Active-area visual maps & transient VFX lists
      const spriteTextures: SpriteTextures = {
        slimeTex,
        boarTex,
        wispTex,
        viperTex,
        matriarchTex,
        badgerTex,
        badgerKitTex,
        admiralTex,
        gullTex,
        bearTex,
        bearAsleepTex,
        marcusTex,
        mossGolemTex,
        ruinSpriteTex,
        bogToadTex,
        lanternLeechTex,
        tideClockTex,
        clockworkMosskeeperTex,
        mireFrogTex,
        archivistVeyraTex,
        dredgeCrabTex,
        bellkeeperTex,
        lanternThiefTex,
        puffcapTex,
        owlTex,
        hedgehogTex,
        mouseTex,
        baronTex,
        teapotTex,
        mothTex,
        diverTex,
        pumpkinTex,
        mimicTex,
        marchingTeapotTex,
        turnipKnightTex,
        bouncingCheeseTex,
        sovereignKettleTex,
        coralCrabTex,
        tideJellyTex,
        driftShadeTex,
        saltGullTex,
        kelpAutomatonTex,
        clackclawTex,
        lighthouseWispTex,
        krakenTex,
        barnacleKingTex,
      };
      const vfx = new VfxManager(vfxLayer, shadowLayer, rng);
      const devTuning: DevTuningState = { damageMult: 1, speedMult: 1, godMode: false };
      const herbVisuals = new Map<string, Container>();
      const mobVisuals = new Map<string, MobVisualEntry>();
      const groundLoots: Array<{ entity: GroundLootEntity; container: Container; beam: Graphics; better: Container }> = [];
      const telegraphs: Array<{ data: BossTelegraph; graphic: Graphics }> = [];
      const delayedPulses: DelayedPulse[] = [];
      const projectiles: ProjectileVfx[] = [];
      const mortarArcs: MortarArcVfx[] = [];
      const groundHazards: GroundHazardVfx[] = [];

      const isMobActiveForTea = (mob: MobEntity) => !mob.dormant && (!mob.teaOnly || mob.teaOnly === rpg.activeTea);
      const isTargetable = (mob: MobEntity) => isMobActiveForTea(mob) && !mob.scattered && !isBystander(mob) && deepFloors.canSee(mob);
      /** The secret boss by the first road: a newcomer has to mean it, a spark that flies wide does not count. */
      const isLeftInPeace = (mob: MobEntity) => ignoresBeginner(mob.kind, rpg.level) && mob.aggroTimer <= 0 && heroState.selectedMobId !== mob.id;
      const isWorthTargeting = (mob: MobEntity) => isTargetable(mob) && !isLeftInPeace(mob);
      /** The sleeping badger still counts toward the run, so the total does not jump when she wakes. */
      const countsForRun = (mob: MobEntity) =>
        isPartOfRun(mob) && (mob.dormant || isMobActiveForTea(mob));

      const getAct2QuestState = () =>
        computeAct2QuestState({
          waystoneLit: act2WaystoneLit,
          mobs: getActRunMobs(areas, 2),
          act2AlreadyCompleted: rpg.act2Completed,
          favorsDone: countFavorsDone(2),
          floodgatesOpened: openedFloodgates.size,
        });
      const getAct3QuestState = () =>
        computeAct3QuestState({
          waystoneLit: coast.waystoneLit,
          mobs: getActRunMobs(areas, 3),
          act3AlreadyCompleted: rpg.act3Completed ?? false,
          favorsDone: countFavorsDone(3),
          bottlesOpened: rpg.driftBottlesOpened?.length ?? 0,
        });
      const getQuestState = () =>
        activeAct === 3
          ? getAct3QuestState()
          : activeAct === 2
          ? getAct2QuestState()
          : computeAct1QuestState({
              waystoneLit,
              mobs: getAllRunMobs(areas),
              act1AlreadyCompleted: rpg.act1Completed, favorsDone: countFavorsDone(1),
            });
      gateUnsealNotified = computeAct1QuestState({
        waystoneLit,
        mobs: getAllRunMobs(areas),
        act1AlreadyCompleted: rpg.act1Completed, favorsDone: countFavorsDone(1),
      }).gateUnsealed;
      gateReadyNotified[1] = computeAct1QuestState({
        waystoneLit,
        mobs: getAllRunMobs(areas),
        act1AlreadyCompleted: rpg.act1Completed, favorsDone: countFavorsDone(1),
      }).gateReady;
      // Already open when the run was saved, so the reward is not paid again
      act2GateUnsealNotified = getAct2QuestState().gateUnsealed;
      gateReadyNotified[2] = getAct2QuestState().gateReady;
      act3GateUnsealNotified = getAct3QuestState().gateUnsealed;

      function setStatus(msg: string) {
        heroState.statusMessage = msg;
        heroState.statusTimer = getReadSec(msg, 2.6, 7);
      }

      function setCombatWarning(msg: string) {
        heroState.combatWarning = msg;
        heroState.combatWarningTimer = 1.8;
      }

      function spawnFloatingText(x: number, y: number, textValue: string, color: string, isCrit: boolean, fontSize?: number) {
        vfx.spawnFloatingText(x, y, textValue, color, isCrit, fontSize);
      }

      function spawnRing(x: number, y: number, maxRadius: number, color: number, duration = 0.42) {
        vfx.spawnRing(x, y, maxRadius, color, duration);
      }

      function spawnDustPuff(x: number, y: number) {
        vfx.spawnDustPuff(x, y, currentArea === 'overworld' ? 0xc2b28f : 0x7e8a7d);
      }

      function attachHerbVisual(herb: HerbNode) {
        const c = createHerbVisual(herb, () => {
          if (herb.available && distance(heroState, herb) < 130) gatherHerb(herb.id);
        });
        interactLayer.addChild(c);
        herbVisuals.set(herb.id, c);
      }

      function attachMobVisual(mob: MobEntity) {
        const entry = createMobVisualEntry(mob, spriteTextures, () => {
          if (mob.alive && isTargetable(mob)) {
            heroState.selectedMobId = mob.id;
            cozyAudio.playTargetSelect();
            pushHud();
          }
        });
        shadowLayer.addChild(entry.shadow);
        entityLayer.addChild(entry.container);
        mobVisuals.set(mob.id, entry);
      }

      function attachGroundLootVisual(entity: GroundLootEntity) {
        const { container, beam, better } = createGroundLootVisual(entity, () => {
          if (!entity.from) pickupGroundLoot(entity.id);
        });
        if (entity.from) container.visible = false;
        lootLayer.addChild(container);
        groundLoots.push({ entity, container, beam, better });
        lootJudgedFor = null;
      }

      /** What the arrows on the ground were last judged against. */
      let lootJudgedFor: PersistentRpgState['equipped'] | null = null;
      /** A green arrow on every piece that beats what is worn. */
      function markBetterLoot() {
        if (lootJudgedFor === rpg.equipped) return;
        lootJudgedFor = rpg.equipped;
        for (const { entity, better } of groundLoots) {
          better.visible = evaluateItemUpgrade(entity.item, rpg.equipped[entity.item.slot], rpg.classId, rpg.equipped).verdict === 'upgrade';
        }
      }

      function clearLayerExcept(layer: Container, keep: Set<Container>) {
        const children = [...layer.children];
        for (const child of children) {
          layer.removeChild(child);
          if (!keep.has(child as Container)) {
            child.destroy({ children: true });
          }
        }
      }

      function takeRandomRune(): RuneId {
        const runeId = rollRandomRune(rng, activeAct);
        rpg.runesOwned = { ...rpg.runesOwned, [runeId]: (rpg.runesOwned[runeId] ?? 0) + 1 };
        return runeId;
      }

      function grantRandomRune(labelPrefix = 'Found Rune') {
        announceRune(takeRandomRune(), labelPrefix);
      }

      function announceRune(runeId: RuneId, labelPrefix: string, at: Vec2 = { x: heroState.x, y: heroState.y - 118 }) {
        const def = HEARTH_RUNE_MAP[runeId];
        spawnFloatingText(at.x, at.y, `${def.icon} ${def.name}!`, def.color, true);
        setStatus(`${labelPrefix}: ${def.icon} ${def.name} — Visit Orin (O) to socket!`);
      }

      function triggerBellkeeperShockwave(worldX: number, worldY: number) {
        if (getScreenSettings().calmScreen) return;
        try {
          const sx = worldX * camera.zoom + world.x;
          const sy = worldY * camera.zoom + world.y;
          const filter = new ShockwaveFilter({
            center: { x: sx, y: sy },
            amplitude: 28,
            wavelength: 140,
            brightness: 1.18,
            speed: 420,
            radius: 680,
          });
          filter.time = 0;
          activeShockwaveFilter = filter;
          activeShockwaveTime = 0;
          world.filters = [filter];
        } catch {
          activeShockwaveFilter = null;
        }
      }

      function toggleFloodgate(id: string) {
        const fg = ACT2_FLOODGATES.find((f) => f.id === id);
        if (!fg) return;
        if (openedFloodgates.has(id)) {
          setStatus(`⚙️ ${fg.label} is already cranked open.`);
          pushHud();
          return;
        }
        if (distance(heroState, fg) > 155) {
          heroState.moveTarget = { x: fg.x, y: fg.y + 34 };
          setStatus(`Walking to ${fg.label}... (press E when near)`);
          pushHud();
          return;
        }
        openedFloodgates.add(id);
        rpg.sunkenBrass += 4;
        cozyAudio.playGateUnseal();
        heroState.screenShake = Math.max(heroState.screenShake, 8);
        spawnRing(fg.x, fg.y, 120, 0x6ff5dd, 0.55);
        spawnFloatingText(fg.x, fg.y - 60, `⚙️ Floodgate Open! +4 Brass`, '#6ff5dd', true);
        if (openedFloodgates.size >= 2) {
          setStatus('🔓 Both Floodgates drained! Secret Dungeon: The Barnacle Vault (SE Amber Mire) is now open!');
        } else {
          setStatus(`⚙️ ${fg.label} drained! (${openedFloodgates.size}/2 Floodgates open)`);
        }
        persist();
        pushHud();
      }

      function travelToAct(targetAct: ActId) {
        if (targetAct === 2 && !rpg.act1Completed && rpg.level < 10) {
          setStatus('🔒 Defeat Marcus De Rattlesnake in Act 1 (or reach Lv 10) to sail to Act 2!');
          pushHud();
          return;
        }
        if (targetAct === 3 && !rpg.act2Completed) {
          setStatus('🔒 Silence the Bellkeeper in Act 2 to sail to the Amber Tidecoast!');
          pushHud();
          return;
        }
        activeAct = targetAct;
        rpg.activeAct = targetAct;
        persist();
        if (targetAct === 3) {
          enterArea('act3_overworld', HARBOR_POS.x + 84, HARBOR_POS.y + 18);
          setStatus('⛵ Sailed to Act 3: Amber Tidecoast! The harbor and the beaches are open. The dungeons come later.');
        } else if (targetAct === 2) {
          enterArea('act2_overworld', DRY_PIER_POS.x + 84, DRY_PIER_POS.y + 18);
          setStatus('⛵ Sailed to Act 2: Sunken Lantern Ruins! Visit Tinker-Smith Orin (O) on The Dry Pier.');
        } else {
          enterArea('overworld', CAMPFIRE_POS.x + 88, CAMPFIRE_POS.y + 18);
          setStatus('⛵ Returned to Act 1: Misty Pinewood Campfire Sanctuary.');
        }
      }

      const openFlaskWell = () => {
        const at = ACT_HOMES[activeAct].flaskWell;
        if (distance(heroState, at) < 190) openFlaskWellRef.current?.();
        else heroState.moveTarget = { x: at.x, y: at.y + 40 };
      };
      /** Somewhere odd, off the road: a postcard, the first time. */
      function lookForSights() {
        const sight = findNewSight(rpg.sights, activeAct, heroState);
        if (!sight) return;
        rpg.sights = [...(rpg.sights ?? []), sight.id];
        rpg.hearthDust += SIGHT_GIFT.dust;
        grantXp(Math.round(xpForLevel(rpg.level) * SIGHT_GIFT.xpShare));
        showBanner(`🖼️ ${sight.name}`, sight.line);
        spawnFloatingText(heroState.x, heroState.y - 120, `New postcard! +${SIGHT_GIFT.dust} ✨`, '#ffe7ad', true);
        cozyAudio.playWaystoneLight();
        const need = SIGHTS.filter((s) => s.act === activeAct).length;
        if (hasSeenAll(rpg.sights, activeAct)) {
          rpg.keepsakes += SIGHTS_ALL_GIFT.keepsakes;
          rpg.hearthDust += SIGHTS_ALL_GIFT.dust;
          setStatus(`🖼️ That is every sight in ${ACT_HOMES[activeAct].actName}! +${SIGHTS_ALL_GIFT.keepsakes} 🎗️ · +${SIGHTS_ALL_GIFT.dust} ✨`);
        } else setStatus(`🖼️ Postcard ${countSights(rpg.sights, activeAct)} of ${need} in ${ACT_HOMES[activeAct].actName}. They hang in the Codex at camp.`);
        noteDeeds();
        persist();
      }

      /** Out on the open map only, and only if nobody has beaten it today. */
      function welcomeGiant() {
        if (!isOverworldArea(currentArea)) return;
        const def = getGiantOut(rpg, getDay(new Date()));
        if (!def || def.act !== activeAct || activeArea.mobs.some((m) => isGiant(m) && m.alive)) return;
        const busy = wildEvents[activeAct].map((e) => ({ x: e.x, y: e.y }));
        activeArea.mobs = activeArea.mobs.filter((m) => !isGiant(m));
        const giant = createGiant(def, activeArea.mobs, busy, rpg.level, rpg.worldTier, actRuns[activeAct].seed);
        activeArea.mobs.push(giant);
        setTimeout(() => activeArea.mobs.includes(giant) && giant.alive && giant.aggroTimer <= 0 && setStatus('🌋 Somewhere out there the ground is shaking. Something very big is taking a walk.'), 9000);
      }

      const openCampWindow = (which: 'vows' | 'stall') => {
        const at = ACT_HOMES[activeAct][which === 'vows' ? 'vowShrine' : 'marketStall'];
        if (distance(heroState, at) < 190) openCampWindowRef.current?.(which);
        else heroState.moveTarget = { x: at.x, y: at.y + 40 };
      };
      let arrivedAt = -9;
      /** Foes need a moment to notice somebody who has just come in, unless they walk right up. */
      /** How long the hero has been standing on one spot. */
      let stillSec = 0;
      let stoodAt = { x: 0, y: 0 };
      /** Reading a window out in the wild: nobody new comes over, as long as the hero stays put. */
      const isReadingInPeace = () => isReadingRef.current && stillSec > 0.4;
      const isSettlingIn = () => elapsed - arrivedAt < 3 && !isOverworldArea(currentArea) && currentArea !== 'boss_rush' && distance(heroState, arrivedPos) < 110;
      const arrivedPos = { x: 0, y: 0 };
      function enterArea(targetArea: AreaId, spawnX: number, spawnY: number, opts?: { silent?: boolean }) {
        arrivedAt = elapsed;
        Object.assign(arrivedPos, { x: spawnX, y: spawnY });
        standUp();
        homeDimness = 0;
        cozyAudio.stopMarcusRattle();

        // Clear active transient combat arrays
        projectiles.length = 0;
        mortarArcs.length = 0;
        groundHazards.length = 0;
        vfx.clear();
        telegraphs.length = 0;
        shockwaves = [];
        puddles = [];
        southFights.clear();
        frontierFights.clear();
        coastFights.clear();
        act3Fights.clear();
        raidMoves.clear();
        admiralFight.clear();
        deepFloors.clear();
        bossMusicTimer = 0;
        frogPullTimer = 0;
        frogPullMobId = null;
        activeShockwaveFilter = null;
        world.filters = [];
        tetherGraphics.clear();
        grottoVignette.visible = false;
        delayedPulses.length = 0;
        groundLoots.length = 0;
        fleeingMobs.length = 0;
        combatJuice.clear();
        hitFeel.clear();
        mobVisuals.clear();
        herbVisuals.clear();
        gearPowers.clear();
        spellTwists.clear();
        spellLooks.clear();
        mimicFight.clear();
        sporeTrapBursted.clear();
        tidalBursted.clear();

        // Preserve persistent hero graphics while wiping scene layers cleanly
        const keepSet = new Set<Container>([heroContainer, heroShadow, targetRing, ultimateAuraG, procAuraG, moveMarker, owlContainer, fallingStarVis.container]);
        clearLayerExcept(groundLayer, keepSet);
        clearLayerExcept(hazardLayer, keepSet);
        clearLayerExcept(telegraphLayer, keepSet);
        clearLayerExcept(shadowLayer, keepSet);
        clearLayerExcept(interactLayer, keepSet);
        clearLayerExcept(lootLayer, keepSet);
        clearLayerExcept(entityLayer, keepSet);
        clearLayerExcept(vfxLayer, keepSet);

        // Re-attach persistent hero visuals
        shadowLayer.addChild(targetRing, ultimateAuraG, heroShadow);
        entityLayer.addChild(heroContainer);
        vfxLayer.addChild(moveMarker, owlContainer, procAuraG, fallingStarVis.container);

        quests.clearScene();
        restoreBosses(activeArea);
        heroState.slowTimer = 0;
        currentArea = targetArea;
        if (targetArea !== 'map_scroll') openScroll = null;
        activeAct =
          targetArea === 'deep_kettle'
            ? kettleReturnAct
            : targetArea === 'map_scroll'
            ? scrollReturnAct
            : targetArea === 'boss_rush'
              ? (bossRushState?.returnAct ?? activeAct)
              : targetArea === 'player_cottage'
                ? cottageReturnAct
                : targetArea === 'steeped_pasture'
                  ? 1
                  : getActOfArea(targetArea);
        rpg.activeAct = activeAct;
        activeArea = areas[targetArea];
        worldVisuals = null;
        act2WorldVisuals = null;
        coast.leave();
        interiorVisuals = null;
        kettleControls = null;
        housingScene = null;
        campSnailProp = null;
        strangePortalProp = null;
        jokeExitRing = null;
        if (!canMountInArea(targetArea) && getSnailMount().mounted) {
          rpg.snailMount = { ...getSnailMount(), mounted: false };
        }
        if (targetArea !== 'player_cottage') stopPlacing();

        if (targetArea === 'overworld') {
          worldVisuals = buildAct1World(
            groundLayer,
            entityLayer,
            roadLanterns,
            elderTex,
            () => toggleDrawerRef.current('rowan'),
            () => toggleDrawerRef.current('stash'),
            (portal) => tryUsePortal(portal),
            touchGate,
            enterDeepKettle,
            rpg.deepKettle?.bestFloor ?? 0,
            enterCottage,
            countReadyGardenPlots(getHousing()),
          );
          campSnailProp = createCampSnailProp(
            SNAIL_CAMP_POS[1],
            snailBodyTex,
            snailShellTex,
            getSnailMount(),
            getDyes(),
            () => interactCampSnail(),
          );
          entityLayer.addChild(campSnailProp.container);
          const portalCheck = canUnlockStrangePortal(
            { act1Completed: rpg.act1Completed, level: rpg.level, ownedFurniture: getHousing().ownedFurniture },
            rpg.hearthDust,
            getJokeLevel(),
          );
          strangePortalProp = createStrangePortalProp(
            STRANGE_PORTAL_CAMP_POS,
            getJokeLevel().portalUnlocked,
            portalCheck.ok,
            () => interactStrangePortal(),
          );
          entityLayer.addChild(strangePortalProp.container);
          weather.container.visible = true;
        } else if (targetArea === 'act2_overworld') {
          act2WorldVisuals = buildAct2World(
            groundLayer,
            entityLayer,
            act2RoadLanterns,
            elderTex,
            orinTex,
            {
              onClickRowan: () => toggleDrawerRef.current('rowan'),
              onClickOrin: () => toggleDrawerRef.current('orin'),
              onClickStash: () => toggleDrawerRef.current('stash'),
              onClickSkiff: () => travelToAct(1),
              onClickFloodgate: (id) => toggleFloodgate(id),
              onClickPortal: (portal) => tryUsePortal(portal),
              onClickGate: touchGate,
              onClickKettle: enterDeepKettle,
              kettleBestFloor: rpg.deepKettle?.bestFloor ?? 0,
              onClickCottage: enterCottage,
              gardenReadyCount: countReadyGardenPlots(getHousing()),
            },
          );
          if (getSnailMount().unlocked) {
            campSnailProp = createCampSnailProp(
              SNAIL_CAMP_POS[2],
              snailBodyTex,
              snailShellTex,
              getSnailMount(),
              getDyes(),
              () => interactCampSnail(),
            );
            entityLayer.addChild(campSnailProp.container);
          }
          weather.container.visible = true;
        } else if (targetArea === 'act3_overworld') {
          coast.build(groundLayer, entityLayer, elderTex, orinTex, {
            onClickRowan: () => toggleDrawerRef.current('rowan'),
            onClickOrin: () => toggleDrawerRef.current('orin'),
            onClickStash: () => toggleDrawerRef.current('stash'),
            onClickSkiff: () => travelToAct(2),
            onClickPortal: (portal) => tryUsePortal(portal),
            onClickGate: touchGate,
            onClickKettle: enterDeepKettle,
            onClickCottage: enterCottage,
            kettleBestFloor: rpg.deepKettle?.bestFloor ?? 0,
            gardenReadyCount: countReadyGardenPlots(getHousing()),
          });
          if (getSnailMount().unlocked) {
            campSnailProp = createCampSnailProp(SNAIL_CAMP_POS[3], snailBodyTex, snailShellTex, getSnailMount(), getDyes(), () => interactCampSnail());
            entityLayer.addChild(campSnailProp.container);
          }
          weather.container.visible = true;
        } else if (targetArea === 'player_cottage') {
          housingScene = new HousingSceneController(groundLayer, entityLayer, {
            onExit: exitCottage,
            onOpenPanel: () => toggleDrawerRef.current('housing'),
            onClickFloor: (pos) => {
              if (!placingFurnitureId || cottageRoom === 'garden') return;
              const rest = liftedPiece ? removePlacedFurniture(getHousing(), liftedPiece.uid) : getHousing();
              const res = placeFurniture(rest, placingFurnitureId, pos, { uid: liftedPiece?.uid, dye: liftedPiece?.dye, off: liftedPiece?.off, room: cottageRoom, flip: placingFlip, turn: placingTurn });
              if (res.ok) {
                rpg.housing = res.housing;
                // A piece that was moved is down now. New ones can go on being placed
                if (liftedPiece) placingFurnitureId = null;
                liftedPiece = null;
                cozyAudio.playChestOpen();
                spawnRing(pos.x, pos.y, 44, 0x9cf5b8, 0.35);
                setStatus(res.message);
                persist();
                pushHud();
              } else {
                setStatus(res.message);
              }
            },
            onBadSpot: (why) => {
              if (!placingFurnitureId) return;
              const { name } = FURNITURE_MAP[placingFurnitureId];
              setStatus(why === 'needs_wall' ? `🖼️ ${name} hangs on the wall. Click the back wall.` : why === 'needs_floor' ? `🪑 ${name} stands on the floor. Click the floor.` : `🪑 ${name}: there is already one right here.`);
              pushHud();
            },
            onClickPlacedFurniture: (piece) => {
              placingFurnitureId = piece.furnitureId;
              liftedPiece = piece;
              placingFlip = piece.flip === true;
              placingTurn = piece.turn ?? 0;
              setStatus(`🪑 Picked up ${FURNITURE_MAP[piece.furnitureId].name}. Click to put it down · ${canTurn(piece.furnitureId) ? 'Scroll turns it · ' : ''}R flips it · Shift lines it up · Delete gets rid of it · Esc leaves it where it was.`);
              pushHud();
            },
            onClickGardenPlot: (plotIndex) => handleGardenPlotInteract(plotIndex),
            onOpenOrders: openOrders,
            onPet: petAtHome,
            onGardenDoor: (to) => visitRoom(to),
            onDoor: useDoor,
            onTalkToVisitor: talkToVisitor,
          }, { pip: pipTex, pipAsleep: pipAsleepTex }, { hattie: cookTex, barnaby: fisherTex, pemberton: merchantTex, rowan: elderTex, orin: orinTex, wren: wrenTex }, furnitureRng, cottageRoom);
          weather.container.visible = false;
        } else {
          interiorVisuals = buildInteriorArea(
            ALL_INTERIOR_SPECS[targetArea],
            groundLayer,
            entityLayer,
            (portal) => tryUsePortal(portal),
          );
          if (targetArea === 'deep_kettle') {
            kettleControls = buildKettleStairs(entityLayer, Math.max(1, kettleFloor), exitDeepKettle, descendKettle);
          } else if (targetArea === 'steeped_pasture') {
            jokeExitRing = buildJokeLevelProps(groundLayer, entityLayer, exitJokeLevel).exitRing;
          } else if (targetArea === 'boss_rush') {
            buildExitStairs(entityLayer, () => {
              const backAct = bossRushState?.returnAct ?? activeAct;
              bossRushState = null;
              const { area, pos } = ACT_HOMES[backAct];
              enterArea(area, pos.x + 84, pos.y + 18);
              setStatus('🏆 Left the Boss Rush arena.');
            });
          }
          weather.container.visible = false;
        }
        deepFloors.enterArea();

        // Re-attach persistent entities for the active area
        for (const herb of activeArea.herbs) attachHerbVisual(herb);
        chests.enterArea();
        treasureHunt.enterArea();
        campLife.enterArea();
        fishing.enterArea();
        harbor.enterArea();
        pets.enterArea();
        if (isOverworldArea(currentArea)) entityLayer.addChild(drawFlaskWell(ACT_HOMES[activeAct].flaskWell, () => rpg.flask ?? 'sips', openFlaskWell));
        if (isOverworldArea(currentArea)) {
          const { vowShrine, marketStall } = ACT_HOMES[activeAct];
          entityLayer.addChild(
            drawVowShrine(vowShrine, () => countLanterns(rpg.vows?.lit[activeAct]), () => isShrineAwake(rpg, activeAct), () => openCampWindow('vows')),
            drawMarketStall(marketStall, () => Boolean(rpg.stall?.goods.some((g) => isSold(g, Date.now()))), () => openCampWindow('stall')),
          );
        }
        hints.enterArea();
        welcomeGiant();
        for (const mob of activeArea.mobs) attachMobVisual(mob);
        for (const loot of activeArea.groundLootEntities) attachGroundLootVisual(loot);

        wilds.enterArea();
        quests.enterArea();
        favors.enterArea();

        heroState.x = spawnX;
        heroState.y = spawnY;
        heroState.moveTarget = null;
        heroState.selectedMobId = null;
        moveMarker.visible = false;
        camera.x = spawnX;
        camera.y = spawnY;

        if (!opts?.silent) {
          cozyAudio.playPortalEnter();
          heroState.areaBanner = { ...getAreaBannerInfo(targetArea), timestamp: gameMs() };
          spawnRing(heroState.x, heroState.y - 16, 86, isOverworldArea(targetArea) ? 0xffe082 : 0x7ef5e3, 0.5);
        }
        persist();

        pushHud();
      }

      function startKettleFloor(floor: number) {
        const enc = buildKettleFloorEncounter({
          floor,
          heroLevel: rpg.level,
          worldTier: rpg.worldTier,
          seed: kettleSeed,
          actNumber: kettleReturnAct,
        });
        kettleFloor = floor;
        kettleMutator = enc.mutator;
        kettleFloorCleared = false;
        areas.deep_kettle.mobs = enc.mobs;
        areas.deep_kettle.chests = enc.chests;
        areas.deep_kettle.herbs = DEEP_KETTLE_SPEC.createHerbs();
        areas.deep_kettle.groundLootEntities = [];
        enterArea('deep_kettle', DEEP_KETTLE_SPEC.spawnPos.x, DEEP_KETTLE_SPEC.spawnPos.y, { silent: true });
        cozyAudio.playPortalEnter();
        heroState.areaBanner = {
          title: enc.isBossFloor ? `☠ Deep Kettle · Floor ${floor} (Boss)` : `🪜 Deep Kettle · Floor ${floor}`,
          subtitle: `${enc.mutator.icon} ${enc.mutator.name}: ${enc.mutator.text}`,
          timestamp: gameMs(),
          slam: enc.isBossFloor,
        };
        setStatus(
          enc.isBossFloor
            ? `☠ Deep Kettle Floor ${floor} Boss Floor! (${enc.mutator.icon} ${enc.mutator.name})`
            : `🪜 Deep Kettle Floor ${floor} · ${enc.mutator.icon} ${enc.mutator.name} — clear all foes to descend!`,
        );
        pushHud();
      }

      let roomAsked: { id: BuiltRoomId; at: number } | null = null;

      function toggleMount() {
        const res = toggleSnailMount(getSnailMount(), currentArea);
        rpg.snailMount = res.state;
        if (res.ok) {
          if (res.state.mounted) {
            cozyAudio.playSnailMount();
            spawnRing(heroState.x, heroState.y - 8, 54, 0x9cf5b8, 0.35);
          } else {
            cozyAudio.playSnailDismount();
            spawnRing(heroState.x, heroState.y - 8, 38, 0xdff2d8, 0.28);
          }
          persist();
        }
        setStatus(`🐌 ${res.message}`);
        pushHud();
      }

      let snailAskedAt = -Infinity;
      function interactCampSnail() {
        const cur = getSnailMount();
        if (cur.unlocked) {
          toggleMount();
          return;
        }
        const housing = getHousing();
        const res = feedSnail(cur, { harvests: housing.harvests, hearthDust: rpg.hearthDust });
        // Dust is for the hero to spend, not for a stray press of E
        if (res.ok && res.dustSpent > 0 && elapsed - snailAskedAt > 5) {
          snailAskedAt = elapsed;
          setStatus(`🐌 A snack for ${SNAIL_NAME} costs ${res.dustSpent} Dust. Press E again to give it. After ${SNAIL_FEEDINGS_REQUIRED} snacks you can ride along.`);
          pushHud();
          return;
        }
        if (!res.ok) {
          setStatus(`🐌 ${res.message}`);
          pushHud();
          return;
        }
        rpg.snailMount = res.state;
        if (res.usedCrop) {
          const nextHarvests = { ...housing.harvests };
          nextHarvests[res.usedCrop] = Math.max(0, (nextHarvests[res.usedCrop] ?? 1) - 1);
          rpg.housing = { ...housing, harvests: nextHarvests };
        } else if (res.dustSpent > 0) {
          rpg.hearthDust = Math.max(0, rpg.hearthDust - res.dustSpent);
        }
        const pos = SNAIL_CAMP_POS[activeAct];
        if (res.justUnlocked) {
          cozyAudio.playLevelUp();
          spawnRing(pos.x, pos.y - 14, 110, 0x9cf5b8, 0.65);
          spawnFloatingText(pos.x, pos.y - 68, `🐌 ${SNAIL_NAME} Befriended! Press [Z] to Ride!`, '#b5ffd0', true);
          noteDeeds();
        } else {
          cozyAudio.playSnailMount();
          spawnRing(pos.x, pos.y - 12, 62, 0xffe484, 0.42);
          spawnFloatingText(pos.x, pos.y - 62, `♥ ${SNAIL_NAME} (${res.state.feedings}/${SNAIL_FEEDINGS_REQUIRED})`, '#ffe484', false);
        }
        setStatus(`🐌 ${res.message}`);
        persist();
        pushHud();
      }

      function enterJokeLevel() {
        const enc = buildJokeLevelEncounter({
          heroLevel: rpg.level,
          worldTier: rpg.worldTier,
          seed: createRunSeed(),
        });
        areas.steeped_pasture.mobs = enc.mobs;
        areas.steeped_pasture.chests = enc.chests;
        areas.steeped_pasture.groundLootEntities = [];
        jokeStartElapsed = elapsed;
        jokeMoveIdx = 0;
        enterArea('steeped_pasture', STEEPED_PASTURE_SPEC.spawnPos.x, STEEPED_PASTURE_SPEC.spawnPos.y);
        cozyAudio.playTeapotWhistle();
        setStatus('🫖 Welcome to The Steeped Pasture! Defeat The Sovereign of Steeped Tea!');
        pushHud();
      }

      function exitJokeLevel() {
        enterArea('overworld', STRANGE_PORTAL_CAMP_POS.x + 56, STRANGE_PORTAL_CAMP_POS.y + 42);
        setStatus('🌀 Stepped back into Campfire Sanctuary from The Steeped Pasture.');
        pushHud();
      }

      function interactStrangePortal() {
        const jState = getJokeLevel();
        if (jState.portalUnlocked) {
          enterJokeLevel();
          return;
        }
        const check = canUnlockStrangePortal(
          { act1Completed: rpg.act1Completed, level: rpg.level, ownedFurniture: getHousing().ownedFurniture },
          rpg.hearthDust,
          jState,
        );
        if (!check.ok) {
          setStatus(`🫖 ${check.reason ?? 'The Suspicious Kettle Stone refuses to budge.'}`);
          pushHud();
          return;
        }
        rpg.hearthDust = Math.max(0, rpg.hearthDust - check.dustCost);
        rpg.jokeLevel = unlockStrangePortal(jState);
        cozyAudio.playTeapotWhistle();
        spawnRing(STRANGE_PORTAL_CAMP_POS.x, STRANGE_PORTAL_CAMP_POS.y - 12, 125, 0xf7d26b, 0.7);
        spawnFloatingText(STRANGE_PORTAL_CAMP_POS.x, STRANGE_PORTAL_CAMP_POS.y - 68, '🌀 STRANGE PORTAL AWAKENED!', '#ffe484', true);
        setStatus(
          check.dustCost === 0
            ? '🌀 Your tea-party decor resonates! The Strange Portal swirls open for free — press E again to step inside!'
            : `🌀 Steeped ${check.dustCost} Hearth Dust into the stone — The Strange Portal swirls open! Press E again to enter.`,
        );
        persist();
        pushHud();
      }

      function enterCottage() {
        cottageReturnAct = activeAct;
        cottageRoom = 'main';
        rpg.housing = refreshOrders(inviteVisitor(getHousing(), rpg, furnitureRng), rpg, Date.now(), furnitureRng);
        enterArea('player_cottage', PLAYER_COTTAGE_SPEC.spawnPos.x, PLAYER_COTTAGE_SPEC.spawnPos.y, { silent: true });
        cozyAudio.playPortalEnter();
        heroState.areaBanner = {
          title: '🏡 Hearthside Cottage & Garden',
          subtitle: 'Decorate freely · Grow crops for Hattie’s combat & XP buffs',
          timestamp: gameMs(),
        };
        const { visitor, gardenShown } = getHousing();
        if (!gardenShown) {
          rpg.housing = { ...getHousing(), gardenShown: true };
          heroState.areaBanner = { title: '🌱 Your garden is next door', subtitle: 'Go out through the door on the right, by the 🌱 sign. Six beds are waiting for seeds', timestamp: gameMs() };
          persist();
        }
        setStatus(
          visitor
            ? `${VISITOR_MAP[visitor.who].icon} ${VISITOR_MAP[visitor.who].name} came to visit. Say hello!`
            : !gardenShown
              ? '🏡 Welcome home! Decorate at the hearth (E). The garden is through the door on the right →'
              : '🏡 Welcome home! Decorate at the hearth, or step out to the garden on the right.',
        );
        pushHud();
      }

      function buyRoom(id: BuiltRoomId) {
        const { name, icon, blurb } = ROOM_MAP[id];
        const res = buildRoom(getHousing(), id, rpg.hearthDust, rpg);
        if (res.ok) {
          rpg.hearthDust -= res.dustSpent;
          rpg.housing = res.housing;
          cozyAudio.playGateUnseal();
          heroState.areaBanner = { title: `${icon} The ${name} is finished!`, subtitle: blurb, timestamp: gameMs() };
          persist();
        }
        setStatus(res.message);
        pushHud();
      }

      function visitRoom(to: HomeRoomId) {
        if (currentArea !== 'player_cottage' || to === cottageRoom || (to !== 'main' && to !== 'garden' && !hasRoom(getHousing(), to))) return;
        stopPlacing();
        // Back in the main room the hero comes out of the door they went in by
        const at =
          to === 'garden'
            ? GARDEN_STEPS.out
            : to !== 'main'
              ? ROOM_MAP[to].enterAt
              : cottageRoom === 'garden'
                ? GARDEN_STEPS.back
                : cottageRoom !== 'main'
                  ? ROOM_MAP[cottageRoom].returnAt
                  : PLAYER_COTTAGE_SPEC.spawnPos;
        cottageRoom = to;
        enterArea('player_cottage', at.x, at.y, { silent: true });
        cozyAudio.playHop();
        setStatus(to === 'garden' ? '🌱 Out in the garden. The cottage door leads back inside.' : to === 'main' ? '🏡 Back in the main room.' : `${ROOM_MAP[to].icon} The ${ROOM_MAP[to].name}. ${ROOM_MAP[to].blurb}.`);
        pushHud();
      }

      function useDoor(id: BuiltRoomId) {
        if (hasRoom(getHousing(), id)) {
          visitRoom(cottageRoom === 'main' ? id : 'main');
          return;
        }
        // Asks first: it is a lot of dust for one click
        const isSure = roomAsked?.id === id && gameMs() - roomAsked.at < 4000;
        if (!isSure && buildRoom(getHousing(), id, rpg.hearthDust, rpg).ok) {
          roomAsked = { id, at: gameMs() };
          setStatus(`${ROOM_MAP[id].icon} Build the ${ROOM_MAP[id].name} for ${ROOM_MAP[id].cost} Hearth Dust? Press E again to say yes.`);
          pushHud();
          return;
        }
        roomAsked = null;
        buyRoom(id);
      }

      function talkToVisitor() {
        const { visitor } = getHousing();
        if (!visitor) return;
        const who = VISITOR_MAP[visitor.who];
        const res = grantWish(getHousing(), furnitureRng);
        if (!res) {
          cozyAudio.playHint();
          setStatus(`${who.icon} ${who.hello} ${describeWish(visitor.wish)}.`);
          pushHud();
          return;
        }
        rpg.housing = res.housing;
        rpg.hearthDust += res.dust;
        cozyAudio.playHearthstone();
        spawnRing(VISITOR_POS.x, VISITOR_POS.y - 20, 80, 0xffe48a, 0.6);
        spawnFloatingText(VISITOR_POS.x, VISITOR_POS.y - 120, `+${res.dust} Dust${res.seeds ? ` · +${res.seeds.count} ${SEED_MAP[res.seeds.id].icon} seeds` : ''}`, '#ffe48a', true);
        if (res.guestBook) newFinds.push({ id: 'guest_book', note: 'Three visitors have signed it already.' });
        setStatus(`${who.icon} ${res.thanks}`);
        persist();
        pushHud();
      }

      function eatSupper(index = 0) {
        const res = eatPackedMeal(getHousing(), index);
        if (res.ok) {
          rpg.housing = res.housing;
          cozyAudio.playHerbPick();
          spawnFloatingText(heroState.x, heroState.y - 122, '🍱 Yum!', '#a8ffbc', true);
          persist();
        }
        setStatus(res.message);
        pushHud();
      }

      function exitCottage() {
        stopPlacing();
        const { area, cottageGate, name } = ACT_HOMES[cottageReturnAct];
        enterArea(area, cottageGate.x + 56, cottageGate.y + 16);
        setStatus(`🌲 Returned to ${name}.`);
      }

      function openOrders() {
        rpg.housing = refreshOrders(getHousing(), rpg, Date.now(), furnitureRng);
        persist();
        pushHud();
        toggleDrawerRef.current('housing');
      }

      function handleGardenPlotInteract(plotIndex: number) {
        const housing = getHousing();
        const plot = housing.plots[plotIndex];
        if (!plot) return;
        const spot = GARDEN_PLOT_SPOTS[plotIndex];
        if (!plot.seedId) {
          const firstAvailable = getNextSeed(housing);
          if (firstAvailable) {
            const res = plantSeedInPlot(housing, plotIndex, firstAvailable, Date.now(), furnitureRng);
            if (res.ok) {
              rpg.housing = res.housing;
              cozyAudio.playPlanting();
              spawnRing(spot.x, spot.y, 44, SEED_MAP[firstAvailable].color, 0.35);
              setStatus(res.message);
              persist();
              pushHud();
              return;
            }
          }
          toggleDrawerRef.current('housing');
          return;
        }
        const prog = getPlotProgress(plot);
        if (prog.ready) {
          const res = harvestPlot(housing, plotIndex, Date.now(), furnitureRng);
          if (res.ok) {
            rpg.housing = res.housing;
            cozyAudio.playChestOpen();
            spawnRing(spot.x, spot.y, 56, 0xffe484, 0.45);
            spawnFloatingText(spot.x, spot.y - 36, `+${res.count} ${res.cropName}${res.golden ? ' ✨ Golden!' : ''}`, res.golden ? '#ffe484' : '#a8ffbc', true);
            if (res.crossed) {
              cozyAudio.playHearthstone();
              spawnFloatingText(spot.x, spot.y - 74, `🌱 New seeds: ${SEED_MAP[res.crossed].icon} ${SEED_MAP[res.crossed].cropName}!`, '#ffe484', true);
            }
            setStatus(res.message);
            persist();
            pushHud();
          }
          return;
        }
        if (!plot.watered) {
          const res = waterPlot(housing, plotIndex);
          if (res.ok) {
            rpg.housing = res.housing;
            cozyAudio.playWatering();
            spawnRing(spot.x, spot.y, 46, 0x6ff5dd, 0.38);
            spawnFloatingText(spot.x, spot.y - 32, '💧 Watered!', '#8ce8ff', false);
            setStatus(res.message);
            persist();
            pushHud();
          }
        } else {
          setStatus(`🌱 ${SEED_MAP[plot.seedId].cropName} is growing (${formatGrowTime(prog.remainingSec)} left — wild kills speed it up!).`);
        }
      }

      function enterDeepKettle(startFloor?: number) {
        const best = rpg.deepKettle?.bestFloor ?? 0;
        if (startFloor === undefined && (best >= 5 || getMapScrolls().held.length > 0) && openKettleModalRef.current) {
          openKettleModalRef.current();
          return;
        }
        const chosen = startFloor !== undefined && canStartAtKettleFloor(startFloor, best) ? startFloor : 1;
        kettleReturnAct = activeAct;
        kettleSeed = createRunSeed();
        sips = {};
        sipsWaiting = getStartingSips(chosen);
        startKettleFloor(chosen);
      }

      function startMapScroll(id: number) {
        const scroll = getMapScrolls().held.find((s) => s.id === id);
        if (!scroll || isSceneLocked()) return;
        scrollReturnAct = activeAct;
        openScroll = scroll;
        const spec = openScrollArea(areas, scroll, scrollReturnAct, rpg.level, rpg.worldTier);
        enterArea('map_scroll', spec.spawnPos.x, spec.spawnPos.y, { silent: true });
        cozyAudio.playPortalEnter();
        heroState.hp = getStats().maxHp;
        heroState.areaBanner = { title: `🧭 ${spec.name}`, subtitle: spec.subtitle, timestamp: gameMs(), slam: true };
        setStatus(`🧭 ${scroll.rules.map((r) => SCROLL_RULE_MAP[r].text).join(' ')} Beat ${SCROLL_DUNGEON_MAP[scroll.dungeon].bossName} to finish the scroll.`);
        pushHud();
      }

      function giveScroll(at: Vec2) {
        const found = findScroll(getMapScrolls(), rpg.codex, furnitureRng);
        if (!found) return;
        rpg.mapScrolls = found.state;
        cozyAudio.playChestOpen();
        spawnFloatingText(at.x, at.y - 224, '🧭 Map Scroll!', '#ffd980', true);
        setStatus(`🧭 A map scroll: ${SCROLL_DUNGEON_MAP[found.scroll.dungeon].name}, drawn all wrong. Hold it over the Deep Kettle at camp to go there.`);
      }

      function completeScroll(scroll: MapScroll, at: Vec2) {
        const win = finishScroll(getMapScrolls(), scroll.id);
        if (!win) return;
        rpg.mapScrolls = win.state;
        rpg.hearthDust += win.dust;
        rpg.sunkenBrass += win.brass;
        rpg.keepsakes += win.keepsakes;
        Object.assign(rpg, putAway(rpg, win.goods));
        for (let i = 0; i < win.runes; i++) grantRandomRune('Scroll Rune');
        for (let i = 0; i < (win.gear?.count ?? 0); i++) {
          const item = rollScrollGear({ scroll, slot: win.gear!.slot, hero: rpg, magicFind: getStats().magicFind, rng, idSeed: `scroll-${scroll.id}-${Date.now()}-${lootSeq++}`, owned: getOwnedGear() });
          spawnGroundLoot(item, at.x - 60 + i * 120, at.y + 50);
        }
        noteDeeds();
        cozyAudio.playLevelUp();
        spawnRing(at.x, at.y - 18, 170, 0xffe48a, 0.85);
        scrollNews = `${describeScrollReward(scroll)}${win.isNew ? ` · On your map: ${win.state.inked.length} of ${SCROLL_DUNGEONS.length}` : ''}`;
        setStatus('🧭 The ink dries, and the scroll is done. The gate in the east leads back to camp.');
      }

      function exitDeepKettle() {
        const { area, pos } = ACT_HOMES[kettleReturnAct];
        enterArea(area, pos.x - 70, pos.y + 72);
        sips = {};
        sipsWaiting = 0;
        heroState.hp = Math.min(heroState.hp, getStats().maxHp);
        setStatus(`🪜 Climbed out of The Deep Kettle (Best Floor: F${rpg.deepKettle?.bestFloor ?? 0}).`);
      }

      function descendKettle() {
        if (!kettleFloorCleared) {
          cozyAudio.playTelegraphWarn();
          setStatus(`🔒 Clear all remaining foes on Floor ${kettleFloor} before descending!`);
          pushHud();
          return;
        }
        startKettleFloor(kettleFloor + 1);
      }

      function spawnBossRushStage(stageIdx: number) {
        if (!bossRushState) return;
        const roster = BOSS_RUSH_ROSTER[bossRushState.mode];
        const stage = roster[stageIdx];
        if (!stage) return;
        const bossMob = buildBossRushMob(stage, rpg.level, rpg.worldTier, rng);
        // Takes the drawing of the beaten boss along, which nothing would hide any more
        for (const old of areas.boss_rush.mobs) removeSceneMob(old);
        areas.boss_rush.mobs = [bossMob];
        attachMobVisual(bossMob);
        spawnRing(bossMob.x, bossMob.y - 20, 140, 0xffe27a, 0.65);
        cozyAudio.playDistantBell();
        heroState.areaBanner = {
          title: `🏆 Boss Rush · ${stageIdx + 1} / ${roster.length}`,
          subtitle: `☠ ${stage.name} (${stage.affix})`,
          timestamp: gameMs(),
          slam: true,
        };
        setStatus(`🏆 Boss Rush Stage ${stageIdx + 1}/${roster.length}: ☠ ${stage.name} enters the arena!`);
      }

      function startBossRush(mode: BossRushMode) {
        const roster = BOSS_RUSH_ROSTER[mode];
        bossRushState = { mode, stageIndex: 0, elapsedSec: 0, returnAct: activeAct, finished: false };
        heroState.flaskCharges = Math.min(getMaxSips(), BOSS_RUSH_START_FLASK_CHARGES);
        heroState.flaskKillsTowardNext = 0;
        heroState.hp = getStats().maxHp;
        areas.boss_rush.mobs = [];
        areas.boss_rush.groundLootEntities = [];
        enterArea('boss_rush', BOSS_RUSH_SPEC.spawnPos.x, BOSS_RUSH_SPEC.spawnPos.y, { silent: true });
        spawnBossRushStage(0);
        setStatus(`🏆 ${BOSS_RUSH_PRIZE[mode].name} Boss Rush started! ${roster.length} bosses · 1 Hearth Flask (+1 every 3 kills)!`);
        pushHud();
      }

      function triggerFallingStarNow(manual = false) {
        if (!isOverworldArea(currentArea)) {
          if (manual) {
            setStatus('🌠 Falling Stars only land outdoors!');
            pushHud();
          }
          return;
        }
        const ev = createFallingStarEvent(activeAct, heroState, activeArea.mobs, rng);
        if (!ev) return;
        fallingStar = ev;
        cozyAudio.playPortalEnter();
        spawnRing(ev.x, ev.y, 120, 0xffe48a, 0.7);
        heroState.areaBanner = {
          title: '🌠 A Falling Star Streaked Across the Sky!',
          subtitle: ev.rivalMobId
            ? 'Race the rival elite to the pulsing star on your Minimap!'
            : 'Sprint to the pulsing star on your Minimap to claim Starlight Cache!',
          timestamp: gameMs(),
        };
        setStatus('🌠 Falling Star landed! Follow the pulsing ★ marker on your Minimap before a rival elite claims it!');
        pushHud();
      }

      /** The foe who still keeps this portal shut, if any. */
      const getPortalKeeper = (portal: PortalDef) =>
        portal.requiresSlain ? activeArea.mobs.find((m) => m.id === portal.requiresSlain && m.alive) : undefined;

      function tryUsePortal(portal: PortalDef, viaKey = false) {
        const quest = getQuestState();
        if (portal.id === 'portal-to-vault' && openedFloodgates.size < 2) {
          cozyAudio.playTelegraphWarn();
          setStatus(`🔒 The Barnacle Vault is flooded! Crank open both Brass Floodgates (${openedFloodgates.size}/2) first.`);
          spawnRing(portal.x, portal.y, 70, 0x6ff5dd, 0.4);
          pushHud();
          return;
        }
        if (portal.requiresGateUnsealed && !quest.gateUnsealed) {
          cozyAudio.playTelegraphWarn();
          setStatus(
            `🔒 ${portal.label} is sealed! To open it, ${describeGateNeeds(quest, activeAct)}.`,
          );
          spawnRing(portal.x, portal.y, 70, 0xff6b42, 0.4);
          pushHud();
          return;
        }

        const keeper = getPortalKeeper(portal);
        if (keeper) {
          cozyAudio.playTelegraphWarn();
          setStatus(`🔒 ${portal.label}: ${keeper.name} is in the way. Beat them first.`);
          spawnRing(portal.x, portal.y, 70, 0xff6b42, 0.4);
          pushHud();
          return;
        }

        const dist = distance(heroState, portal);
        if (!viaKey && dist > 165) {
          heroState.moveTarget = { x: portal.x, y: portal.y + 18 };
          moveMarker.clear();
          moveMarker.circle(0, 0, 10).stroke({ color: 0x7ef5e3, width: 2, alpha: 0.9 });
          moveMarker.x = heroState.moveTarget.x;
          moveMarker.y = heroState.moveTarget.y;
          moveMarker.visible = true;
          setStatus(`Walking to ${portal.label}... (press E when near)`);
          pushHud();
          return;
        }

        enterArea(portal.targetArea, portal.targetX, portal.targetY);
      }

      function grantXp(baseXp: number) {
        const xpGain = Math.round(baseXp * getBlessingXpMult(heroState.blessing?.id ?? null) * getGiftPerks(rpg.storyQuests).xpMult);
        const next = awardExperience(rpg.level, rpg.xp, xpGain);
        let earnedPoint = false;
        for (let l = rpg.level + 1; l <= next.level; l++) earnedPoint ||= levelGrantsTalentPoint(l);
        const newMorphs = getNewMorphs(rpg.classId, rpg.level, next.level).filter((g) => rpg.spellMorphs[g.slot] === undefined);
        rpg.level = next.level;
        rpg.xp = next.xp;
        spawnFloatingText(heroState.x, heroState.y - 102, `+${xpGain} XP`, '#a7e3ff', false);
        if (next.leveledUp) {
          const newStats = getStats();
          heroState.hp = newStats.maxHp;
          heroState.flaskCharges = getMaxSips();
          spawnRing(heroState.x, heroState.y - 20, 128, 0xffe082, 0.75);
          spawnFloatingText(heroState.x, heroState.y - 128, `Level ${rpg.level}!`, '#ffe082', true);
          cozyAudio.playLevelUp();
          setStatus(`Level ${rpg.level}! You feel stronger.${earnedPoint ? ' +1 Talent Point (press N)' : ''}`);
          if (newMorphs.length > 0) {
            const spells = newMorphs.map((g) => g.spellLabel.replace(' Morph', '')).join(' and ');
            showBanner('✦ Spell Morph ready', `${spells} can take a new form. Press N to choose`);
          }
        }
      }

      function gatherHerb(herbId: string) {
        const herb = activeArea.herbs.find((h) => h.id === herbId);
        if (!herb || !herb.available) return;
        herb.available = false;
        const stats = getStats();
        const heal = Math.round(stats.maxHp * 0.22);
        heroState.hp = Math.min(stats.maxHp, heroState.hp + heal);
        rpg.hearthDust += 2;
        countJob('gather_herbs');
        cozyAudio.playHerbPick();
        spawnRing(herb.x, herb.y, 44, 0x6ef096, 0.35);
        spawnFloatingText(herb.x, herb.y - 26, `+${heal} HP · +2 Dust`, '#85f2a6', false);
        setStatus('Gathered Dewleaf Herb (+2 Hearth Dust & soothing heal)');
        persist();
        pushHud();
      }

      const rollGear = (params: Omit<Parameters<typeof generateSmartLootItem>[0], 'owned'>) =>
        generateSmartLootItem({ ...params, owned: getOwnedGear() });

      function getOwnedGear(): GearItem[] {
        return [...Object.values(rpg.equipped).filter((i): i is GearItem => i !== null), ...rpg.bag, ...rpg.stash];
      }

      function announceKey(key: ChestKey, at: Vec2) {
        cozyAudio.playKeyJingle();
        spawnFloatingText(at.x, at.y - 108, key === 'royal' ? '👑 Royal Chest Key!' : '🔑 Brass Chest Key!', key === 'royal' ? '#ffe9a0' : '#ffd069', true);
      }

      function giveKey(key: ChestKey, at: Vec2) {
        rpg.chestKeys = addKey(rpg.chestKeys, key);
        announceKey(key, at);
      }

      /** One map for each act at a time. With one already in the pocket it turns into a little Dust. */
      function takeTreasureMap(): TreasureSpot | null {
        const spot = dealTreasureMap(activeAct, rpg.treasureMaps, rpg.level, rng);
        if (spot) rpg.treasureMaps = { ...rpg.treasureMaps, [activeAct]: spot.id };
        else rpg.hearthDust += 10;
        return spot;
      }

      function announceMap(spot: TreasureSpot, at: Vec2) {
        spawnFloatingText(at.x, at.y - 128, '🗺️ Treasure Map!', '#ffd980', true);
        setStatus(`🗺️ “${spot.hint}” There is a red X on your map now.`);
        treasureHunt.redraw();
      }

      function giveMap(at: Vec2) {
        const spot = takeTreasureMap();
        if (spot) announceMap(spot, at);
      }

      /** Moves a new drop up or down a row, so its name does not cover another one's. */
      function clearLootLabel(drop: GroundLootEntity) {
        const toBox = (l: GroundLootEntity) => ({ x: l.x, y: l.y, width: guessLabelWidth(l.item.name, 11.5) + 26 });
        const stones = isOverworldArea(currentArea) ? WAYSTONES.filter((w) => w.act === activeAct && !w.home) : [];
        const taken = [
          ...activeArea.groundLootEntities.map(toBox),
          // The name over a waystone is long, and a drop under it is easily walked past
          ...stones.flatMap((w) => [-96, -75].map((up) => ({ x: w.pos.x, y: w.pos.y + up + 26, width: 250 }))),
        ];
        drop.y = findFreeRow(toBox(drop), taken, 21);
      }

      function spawnGroundLoot(item: GearItem, x: number, y: number) {
        const look = getItemLook(item);
        const entity: GroundLootEntity = {
          id: `loot-${lootSeq++}`,
          item,
          x: x + (rng() - 0.5) * 44,
          y: y + (rng() - 0.5) * 28,
          age: 0,
        };
        clearLootLabel(entity);
        activeArea.groundLootEntities.push(entity);
        attachGroundLootVisual(entity);
        if (item.rarity === 'epic') cozyAudio.playEpicDropGong();
        else cozyAudio.playLootDrop(item.rarity);
        spawnRing(entity.x, entity.y, item.rarity === 'epic' ? 92 : 44, look.hex, 0.52);
      }

      const getPowerBook = () => rpg.powerBook ?? createPowerBook();

      /** Dust for a piece, and the power of an epic goes into the book for good. */
      function salvage(item: GearItem): number {
        const { book, learned } = learnPower(getPowerBook(), item);
        rpg.powerBook = book;
        if (learned) {
          cozyAudio.playHearthstone();
          showBanner(`📖 ${item.name}`, 'Its power is in your Book of Powers now. Wear it from Gear (C), under Epics');
        }
        return getSalvageDustValue(item);
      }

      function receiveItem(item: GearItem, x: number, y: number) {
        if (item.rarity === 'epic' && item.passiveId) {
          const { codex, isNew } = recordCodexEpic(rpg.codex, item.name);
          rpg.codex = codex;
          if (isNew) {
            setStatus(`★ NEW CODEX EPIC: ${item.name}! (+5% Permanent Magic Find!)`);
          }
        }

        let relicNote = '';
        if (isCollectible(item)) {
          const found = recordRelic(rpg.codex, item.name);
          rpg.codex = found.codex;
          const set = item.setId ? SET_MAP[item.setId] : undefined;
          relicNote = set ? ` ${set.icon} Part of a set: ${set.name}.` : ' ✦ It changes one of your spells.';
          if (found.isNew) showBanner(set ? `${set.icon} ${item.name}` : `✦ ${item.name}`, set ? `A piece of ${set.name}` : 'A named rare. Press C to read what it does');
        }

        if (shouldAutoSalvageDrop(item, rpg.lootFilter ?? 'off', rpg.equipped, rpg.classId)) {
          const dust = salvage(item);
          rpg.hearthDust += dust;
          cozyAudio.playLootPickup();
          spawnFloatingText(x, y - 24, `+${dust} ✨ (Auto-Dust)`, '#ffd98a', false);
          persist();
          pushHud();
          return;
        }

        if (!rpg.equipped[item.slot]) {
          rpg.equipped = { ...rpg.equipped, [item.slot]: item };
          setStatus(`Equipped ${item.name} (${getItemLook(item).label})!${relicNote}`);
        } else if (rpg.bag.length < BAG_MAX) {
          rpg.bag = [item, ...rpg.bag];
          setStatus(`Looted ${item.name} — Press C to compare stats.${relicNote}`);
        } else if (isCollectible(item) && rpg.stash.length < STASH_MAX) {
          rpg.stash = [item, ...rpg.stash];
          setStatus(`Bag full, so ${item.name} went to your Campfire Vault.${relicNote}`);
        } else {
          const dust = salvage(item);
          rpg.hearthDust += dust;
          setStatus(`Bag full — auto-salvaged ${item.name} → +${dust} Dust`);
        }

        heroState.recentLootBanner = nextDropCard(heroState.recentLootBanner, item, gameMs());
        cozyAudio.playLootPickup();
        spawnFloatingText(x, y - 24, `+${item.name}`, getItemLook(item).color, item.rarity === 'epic');
        heroState.hp = Math.min(getStats().maxHp, heroState.hp);
        persist();
        pushHud();
      }

      function pickupGroundLoot(lootId: string) {
        const idx = groundLoots.findIndex((g) => g.entity.id === lootId);
        if (idx === -1) return;
        const entry = groundLoots[idx];
        const { item, x, y } = entry.entity;
        entry.container.destroy({ children: true });
        groundLoots.splice(idx, 1);
        const rawIdx = activeArea.groundLootEntities.findIndex((e) => e.id === lootId);
        if (rawIdx !== -1) activeArea.groundLootEntities.splice(rawIdx, 1);
        receiveItem(item, x, y);
      }

      /** Liquid Amber around the hero. */
      let flaskShield: FlaskShield | null = null;

      const hurtLog = new HurtLog();
      let bigHitAt = -Infinity;
      /** Whose shots are landing right now, and how many have. */
      let volley = { who: '', at: -Infinity, landed: 0 };
      function damageHero(
        rawAmount: number,
        sourceName: string,
        opts?: { isPoison?: boolean; isShot?: boolean; bypassWard?: boolean; isBossGroundAttack?: boolean; prevOffBalanceHits?: number },
      ) {
        if (finale || devTuning.godMode) return;
        lastHurtAt = elapsed;
        const stats = getStats();
        const classMit = !opts?.bypassWard ? stats.damageTakenMult : 1.0;
        const rallyMult = computeWardMitigationMult(
          !opts?.bypassWard && heroState.ironbarkWardTimer > 0,
          Boolean(opts?.isBossGroundAttack),
          opts?.prevOffBalanceHits ?? 0,
          rpg.worldTier,
        );
        const titanMult =
          !opts?.bypassWard && ultimateState?.spellId === 'worldtree_titan' ? 0.4 : 1.0;
        const nightMult = !opts?.isPoison ? getNightfallMobDamageMult(isNightfallHere()) : 1.0;
        const mercy = getNewHeroMercy(rpg.level, rpg.worldTier);
        const full = capHit(Math.max(2, Math.round(rawAmount * classMit * rallyMult * titanMult * nightMult * mercy * getGiftPerks(rpg.storyQuests).takenMult * (opts?.isPoison ? 1 : gearPowers.takeWardedHit(rawAmount)))), stats.maxHp, rpg.worldTier);
        const dealt = !opts?.isPoison && isReeling(bigHitAt, elapsed) ? softenWhileReeling(full, stats.maxHp) : full;
        if (!opts?.isPoison && dealt === full && isBigHit(full, stats.maxHp)) bigHitAt = elapsed;
        const soak = soakWithShield(dealt, flaskShield);
        flaskShield = soak.shield;
        if (soak.soaked > 0) spawnFloatingText(heroState.x + 26, heroState.y - 92, `🛡️ ${soak.soaked}`, '#ffd27a', false);
        const { amount } = soak;
        heroState.hp = Math.max(0, heroState.hp - amount);
        fightMeter.hurt(amount);
        hurtLog.add({ source: sourceName, how: opts?.isPoison ? 'venom' : opts?.isShot ? 'shot' : 'blow', amount, atSec: elapsed });
        const hurtLevel = getHurtLevel(amount, stats.maxHp);
        heroState.hurtFlash = 0.12 + hurtLevel * 0.09;
        if (!opts?.isPoison) {
          hitFeel.hurt(hurtLevel, getScreenSettings().calmScreen);
          if (hurtLevel >= 2) heroState.screenShake = Math.max(heroState.screenShake, hurtLevel === 3 ? 11 : 6);
          if (hurtLevel === 3) hitStopSec = Math.max(hitStopSec, 0.05);
          const knockRes = dismountSnailOnHit(getSnailMount());
          if (knockRes.knockedOff) {
            rpg.snailMount = knockRes.state;
            cozyAudio.playSnailDismount();
            spawnRing(heroState.x, heroState.y - 10, 56, 0xffb38a, 0.35);
            spawnFloatingText(heroState.x, heroState.y - 106, `🐌 Knocked off ${SNAIL_NAME}!`, '#ffd28e', false);
          }
          cozyAudio.playHeroHurt(hurtLevel);
          gearPowers.onHurt();
          favors.onHurt();
          spellTwists.onHurt(amount);
          if (heroState.ironbarkWardTimer > 0 && rpg.classId === 'ironbark_knight') {
            const pRes = advanceClassProc(classProc, { kind: 'ward_absorb' });
            classProc = pRes.next;
            if (pRes.justIgnited) {
              cozyAudio.playProcIgnite();
              spawnFloatingText(heroState.x, heroState.y - 122, CLASS_PROC_META[rpg.classId].readyBanner, '#ffe48a', true);
            }
          }
        }
        if (amount > 0) spawnFloatingText(
          heroState.x,
          heroState.y - 78,
          opts?.isPoison ? `☠ -${amount}` : `-${amount}`,
          opts?.isPoison ? '#89f062' : '#ff8a80',
          false,
          HIT_TEXT_SIZE[hurtLevel],
        );

        const { lastLightHealPct } = stats.talentEffects;
        if (lastLightHealPct > 0 && lastLightCooldown <= 0 && heroState.hp > 0 && heroState.hp < stats.maxHp * LAST_LIGHT_BELOW) {
          lastLightCooldown = LAST_LIGHT_COOLDOWN_SEC;
          const heal = Math.round(stats.maxHp * lastLightHealPct);
          heroState.hp = Math.min(stats.maxHp, heroState.hp + heal);
          spawnRing(heroState.x, heroState.y - 18, 110, 0xffe27a, 0.6);
          spawnFloatingText(heroState.x, heroState.y - 112, `The Last Light! +${heal}`, '#ffe27a', true);
          cozyAudio.playSpell('warmth_mend', true);
        }

        if (heroState.hp <= 0) {
          heroFell = true;
          const fellInScroll = currentArea === 'map_scroll';
          cozyAudio.stopMarcusRattle();
          const victor = findVictor(activeArea.mobs, sourceName);
          const lesson = victor ? learnFromFall(rpg.codex, victor.kind) : null;
          if (lesson) rpg.codex = lesson.codex;
          const notes = hurtLog.take();
          const fallLesson = victor ? findFallLesson(victor.kind, notes) : null;
          if (victor && fallLesson) rpg.codex = noteFall(rpg.codex, victor.kind, fallLesson.move);
          const hadLastVow = Boolean(getVowRanks()?.last);
          if (hadLastVow && rpg.vows) putVowsOut(rpg.vows);
          heroState.hp = stats.maxHp;
          heroState.flaskCharges = getMaxSips();
          heroState.flaskKillsTowardNext = 0;
          flaskShield = null;
          heroState.poisonDebuff = null;
          heroState.blessing = null;
          heroState.slowTimer = 0;
          offBalanceHits = 0;
          heroState.lanternGlowStacks = Math.min(heroState.lanternGlowStacks, (rpg.campUpgrades.glow_jar ?? 0) * 2);
          ultimateState = null;
          classProc = createClassProcState(rpg.classId);
          heroState.cooldowns.astral_hearthstorm = 0;
          heroState.cooldowns.supernova_cataclysm = 0;
          heroState.cooldowns.worldtree_titan = 0;
          for (const m of getActRunMobs(areas, activeAct)) {
            m.aggroTimer = 0;
            m.rattlingTimer = 0;
          }
          const { area: homeArea, pos: homePos, name: homeName } = ACT_HOMES[activeAct];
          if (currentArea !== homeArea) {
            enterArea(homeArea, homePos.x + 80, homePos.y + 18, { silent: true });
          } else {
            heroState.x = homePos.x + 80;
            heroState.y = homePos.y + 18;
            heroState.moveTarget = null;
            moveMarker.visible = false;
            for (const t of telegraphs) t.graphic.destroy();
            telegraphs.length = 0;
            shockwaves = [];
            puddles = [];
            southFights.clear();
            frontierFights.clear();
            coastFights.clear();
            act3Fights.clear();
            raidMoves.clear();
            admiralFight.clear();
            restoreBosses(activeArea);
            quests.restart();
            favors.restart();
          }
          spawnRing(heroState.x, heroState.y - 16, 96, 0xffd57a, 0.55);
          cozyAudio.playSpell('warmth_mend', false);
          // Said loudly: waking up at home with no reason given feels like the game reset itself
          castLockUntil = gameMs() + FALL_CAST_LOCK_MS;
          queuedSpell = null;
          heroState.areaBanner = null;
          heroState.fallBanner = {
            title: `${fallLesson && victor ? victor.name : sourceName} got the better of you`,
            subtitle: hadLastVow
              ? 'The last lantern went out, and your vows with it · Nothing else is lost'
              : fallLesson
              ? `Nothing lost. ${fallLesson.move} cost you the most. ${fallLesson.answer}`
              : lesson?.page && lesson.page.kind === victor?.kind
              ? `Nothing lost. Lesson learned: ${lesson.page.tip}`
              : `Safe and warm at ${activeAct === 1 ? 'the Campfire' : homeName} · ${fellInScroll ? 'The scroll still opens, so try again' : 'Nothing lost, and slain foes stay down'}`,
            timestamp: gameMs(),
            slam: true,
            until: { x: heroState.x, y: heroState.y },
          };
          heroState.selectedMobId = null;
          setStatus(
            activeAct !== 1
              ? `Warmed back at ${homeName} after ${sourceName} — Flask refilled & slain foes stay dead!`
              : `Warmed back at the Campfire after ${sourceName} — Flask refilled & slain foes stay dead!`,
          );
        }
        pushHud();
      }

      /** The flask fills at once, health a little every second. */
      function restByTheFire(dt: number) {
        if (heroState.flaskCharges < getMaxSips()) {
          heroState.flaskCharges = getMaxSips();
          heroState.flaskKillsTowardNext = 0;
          spawnFloatingText(heroState.x, heroState.y - 106, '🧪 Flask full again', '#7ef5e3', false);
        }
        const { maxHp } = getStats();
        if (heroState.hp >= maxHp) return;
        heroState.campfireHealAccum += dt;
        if (heroState.campfireHealAccum < 1) return;
        heroState.campfireHealAccum = 0;
        const heal = Math.max(8, Math.round(maxHp * 0.08));
        heroState.hp = Math.min(maxHp, heroState.hp + heal);
        spawnFloatingText(heroState.x, heroState.y - 84, `+${heal}`, '#ffe082', false);
      }

      function hitByGroundAttack(amount: number, sourceName: string, source?: MobEntity) {
        if (finale || devTuning.godMode) return;
        // Ordinary foes come in packs, so only bosses and elites knock the hero off balance
        if (source?.tier === 'normal' && !source.isElite) {
          damageHero(amount, sourceName);
          return;
        }
        const prevHits = offBalanceHits;
        const mult = getOffBalanceMult(prevHits, rpg.worldTier);
        offBalanceHits += 1;
        offBalanceTimer = OFF_BALANCE_SEC;
        damageHero(amount * mult, sourceName, { isBossGroundAttack: true, prevOffBalanceHits: prevHits });
        if (mult > 1 && !heroFell) spawnFloatingText(heroState.x, heroState.y - 128, 'Off balance! Keep dodging', '#ffb37a', false);
      }

      /** Set when the hero falls, so foes still taking their turn that frame stop acting. */
      let heroFell = false;
      let hearthAskedAt = -Infinity;
      let lastLightCooldown = 0;
      let plainHitPause = 0;
      const getWildEvents = () =>
        isOverworldArea(currentArea) ? wildEvents[activeAct] : [];
      /** Foes that come and go with a scene: a surprise or a quest. */
      function addSceneMob(mob: MobEntity) {
        activeArea.mobs.push(mob);
        attachMobVisual(mob);
      }

      const getPlace = (): Place => ({
        act: activeAct,
        isNight: isNightfallHere(),
        isInside: !isOverworldArea(currentArea) && currentArea !== 'player_cottage',
        isHome: currentArea === 'player_cottage' && cottageRoom !== 'garden',
      });
      let walked = 0;
      let lastStepAt: Vec2 = { x: heroState.x, y: heroState.y };
      /** One sound for every stride. A hop or a portal is not a stride. */
      const stepFootsteps = () => {
        const moved = distance(heroState, lastStepAt);
        lastStepAt = { x: heroState.x, y: heroState.y };
        if (moved > 40) return;
        walked += moved;
        if (walked < 62) return;
        walked = 0;
        if (rpg.snailMount?.mounted) return;
        const isHome = currentArea === 'player_cottage';
        cozyAudio.playStep(isHome ? (cottageRoom === 'garden' ? 'grass' : 'wood') : !isOverworldArea(currentArea) ? 'stone' : activeAct === 3 ? 'sand' : activeAct === 2 ? 'stone' : 'grass');
      };

      function removeSceneMob(mob: MobEntity) {
        mob.alive = false;
        activeArea.mobs = activeArea.mobs.filter((m) => m !== mob);
        const vis = mobVisuals.get(mob.id);
        mobVisuals.delete(mob.id);
        // The scene may already have been cleared away, drawings and all
        if (vis && !vis.container.destroyed) {
          vis.container.destroy({ children: true });
          vis.shadow.destroy();
        }
        if (heroState.selectedMobId === mob.id) heroState.selectedMobId = null;
      }

      function showBanner(title: string, subtitle: string, slam?: boolean) {
        heroState.areaBanner = { title, subtitle, timestamp: gameMs(), slam };
      }

      const dropWildLoot: WildsHost['dropLoot'] = (source, at, level, sourceLabel) => {
        const { magicFind } = getStats();
        const forcedRarity = rollWildLoot(source, magicFind, rpg.worldTier, rng);
        if (!forcedRarity) return;
        const item = rollGear({
          itemLevel: Math.max(1, level),
          classId: rpg.classId,
          tier: 'miniboss',
          actNumber: activeAct,
          magicFind,
          rng,
          idSeed: `wild-${Date.now()}-${lootSeq++}`,
          forcedRarity,
          sourceLabel: `${sourceLabel} · Act ${activeAct}`,
        });
        spawnGroundLoot(item, at.x, at.y);
      };
      const giveFavorSeed = (at: Vec2) => {
        const list = WILD_SEEDS[activeAct];
        const seed = list[Math.floor(furnitureRng() * list.length) % list.length];
        rpg.housing = addSeeds(getHousing(), seed, 1);
        spawnFloatingText(at.x, at.y - 118, `🌱 ${SEED_MAP[seed].icon} ${SEED_MAP[seed].name}!`, '#a8ffbc', true);
      };
      const wilds = new WildsRuntime({
        hero: heroState,
        rng,
        entityLayer,
        merchantTex,
        getRelicPrice: () => getGiftPerks(rpg.storyQuests).relicPrice,
        getMobs: () => activeArea.mobs,
        canSee: (mob) => deepFloors.canSee(mob),
        getEvents: getWildEvents,
        getScaling: () => ({ heroLevel: rpg.level, tier: rpg.worldTier }),
        addMob: addSceneMob,
        removeMob: removeSceneMob,
        resolve: (to, from) => resolveMobPosition(to, from),
        warnGround: (mob, at, radius, duration, damage, label, color) =>
          spawnBossTelegraph({ mob, ...at, radius, duration, damage: computeBossDamage(mob, damage, rpg.worldTier), label, color }),
        dropLoot: dropWildLoot,
        onGiantDown: (mob) => {
          const def = GIANTS.find((g) => g.name === mob.name);
          rpg.giants = { beaten: (rpg.giants?.beaten ?? 0) + 1, day: getDay(new Date()) };
          for (let i = 0; i < GIANT_GIFT.pieces; i += 1) dropWildLoot('wanderer', { x: mob.x - 40 + i * 80, y: mob.y + 30 }, mob.level + 1, `🌋 ${mob.name}`);
          rpg.hearthDust += GIANT_GIFT.dust;
          rpg.keepsakes += GIANT_GIFT.keepsakes;
          const find = packParcel(rpg.giants.beaten % 2 === 0 ? 'amber' : 'timber', WILD_SEEDS[activeAct][0]);
          Object.assign(rpg, putAway(rpg, find.goods));
          spawnFloatingText(mob.x, mob.y - 130, `+${GIANT_GIFT.dust} ✨ · +${GIANT_GIFT.keepsakes} 🎗️ · ${find.text}`, '#ffe07a', true);
          for (const r of [90, 150, 220]) spawnRing(mob.x, mob.y - 20, r, 0xffe27a, 0.8);
          cozyAudio.playLevelUp();
          showBanner(`${mob.name} lies down`, def?.farewell ?? '');
          setStatus('🌋 The wood is quiet again. Another giant sets out tomorrow, and waits for you.');
        },
        giveDust: (amount, at) => {
          rpg.hearthDust += amount;
          spawnFloatingText(at.x, at.y - 74, `+${amount} ✨ Dust`, '#ffe07a', false);
        },
        bless: (id) => {
          const blessing = BLESSINGS[id];
          const seconds = Math.round(blessing.seconds * getGiftPerks(rpg.storyQuests).blessingMult * (1 + (rpg.campUpgrades.long_candles ?? 0) * 0.25));
          if (id === 'mending') {
            heroState.hp = getStats().maxHp;
            heroState.flaskCharges = getMaxSips();
            heroState.poisonDebuff = null;
          } else {
            heroState.blessing = { id, remainingSec: seconds };
          }
          spawnFloatingText(heroState.x, heroState.y - 120, `${blessing.icon} ${blessing.name}!`, '#ffe9b8', true);
          setStatus(`${blessing.icon} ${blessing.name}: ${blessing.text}${seconds ? ` for ${seconds}s` : ''}`);
        },
        sellRelic: (price) => {
          if (rpg.hearthDust < price) {
            setStatus(`🧺 “Ah, a little short? It’s ✨ ${price} Dust.”`);
            return false;
          }
          rpg.hearthDust -= price;
          const slots: readonly GearSlot[] = ['weapon', 'helm', 'chest', 'boots', 'trinket'];
          const rolled = rollMysteryRelic({
            slot: slots[Math.floor(rng() * slots.length) % slots.length],
            heroLevel: rpg.level,
            classId: rpg.classId,
            magicFind: getStats().magicFind,
            worldTier: rpg.worldTier,
            rng,
            idSeed: `peddler-${Date.now()}-${lootSeq++}`,
          });
          cozyAudio.playGambleRoll();
          receiveItem(rolled, heroState.x, heroState.y - 40);
          return true;
        },
        ring: spawnRing,
        text: (x, y, text, color, big = false) => spawnFloatingText(x, y, text, color, big),
        dust: spawnDustPuff,
        banner: showBanner,
        status: setStatus,
        persist,
      });
      const favors = new FavorRuntime({
        hero: heroState,
        rng: furnitureRng,
        entityLayer,
        groundLayer,
        isOutside: () => isOverworldArea(currentArea),
        getAct: () => activeAct,
        getSeed: () => actRuns[activeAct].seed,
        getFavors: () => favorsOut[activeAct],
        isDone: (key) => doneFavors.has(key),
        setDone: (key) => doneFavors.add(key),
        getState: () => rpg.favors ?? createFavorState(),
        setState: (next) => {
          rpg.favors = next;
        },
        resolve: (to, from) => resolveMobPosition(to, from),
        callEggSniffers: (favor, at) => {
          for (const mob of createEggSniffers(favor, at, rpg.level, rpg.worldTier)) {
            addSceneMob(mob);
            spawnRing(mob.x, mob.y - 14, 58, 0xffb37a, 0.4);
            alertMob(mob, 16);
          }
        },
        isChased: () => activeArea.mobs.some((m) => m.alive && !m.isDummy && m.aggroTimer > 0 && distance(m, heroState) < 520),
        sendAway: (favor) => {
          for (const mob of activeArea.mobs.filter((m) => m.eventId === favor.key)) removeSceneMob(mob);
        },
        reward: (favor, dust, stars) => {
          rpg.hearthDust += dust;
          countJob('help_travelers');
          gainStanding('favor');
          grantXp(Math.round(xpForLevel(rpg.level) * 0.02 * (1 + stars)));
          spawnFloatingText(heroState.x, heroState.y - 84, `+${dust} ✨ Dust`, '#ffe07a', false);
          if (stars === 3) giveFavorSeed(heroState);
          // The robin knew something
          if (favor.id === 'bird' || (stars === 3 && furnitureRng() < 0.3)) dropWildLoot('burrow', { x: heroState.x + 40, y: heroState.y + 20 }, getGroundAt(activeAct, favor).level + 1, FAVOR_MAP[favor.id].who);
        },
        giveGuestGift: (at) => {
          rpg.hearthDust += 10;
          spawnFloatingText(at.x, at.y - 84, '+10 ✨ Dust', '#ffe07a', false);
          giveFavorSeed(at);
        },
        ring: spawnRing,
        text: (x, y, text, color, big) => spawnFloatingText(x, y, text, color, big === true),
        banner: showBanner,
        status: setStatus,
        persist,
      });
      const quests = new QuestRuntime({
        hero: heroState,
        entityLayer,
        companionTex: { pip: pipTex, wren: wrenTex },
        getSecToLowTide: () => {
          const tide = coast.getTide();
          return tide.isLowTide ? 0 : getSecToLowTide(tide);
        },
        getAct: () => activeAct,
        getAreaId: () => currentArea,
        getMobs: () => activeArea.mobs,
        getState: () => rpg.storyQuests,
        setState: (next) => {
          rpg.storyQuests = next;
        },
        getScaling: () => ({ heroLevel: rpg.level, tier: rpg.worldTier }),
        addMob: addSceneMob,
        removeMob: removeSceneMob,
        alert: alertMob,
        resolve: (to, from) => resolveMobPosition(to, from),
        climbDown: (spawn) => enterArea('keepers_cellar', spawn.x, spawn.y),
        ring: spawnRing,
        text: (x, y, text, color, big) => spawnFloatingText(x, y, text, color, big === true),
        banner: showBanner,
        status: setStatus,
        persist,
      });
      /** Where foes may run in the current area. */
      const getFightRoom = () => {
        const room = getAreaDimensions(currentArea);
        const inside = isOverworldArea(currentArea) ? null : ALL_INTERIOR_SPECS[currentArea as keyof typeof ALL_INTERIOR_SPECS];
        return {
          bounds: {
            minX: 100,
            maxX: (getClosedSeal()?.x ?? room.width - 40) - 60,
            minY: 110,
            maxY: room.height - 90,
          },
          rocks: inside ? inside.obstacles : currentArea === 'overworld' ? ACT1_OBSTACLES : currentArea === 'act3_overworld' ? ACT3_OBSTACLES : ACT2_OBSTACLES,
        };
      };
      const southFights = new SouthFights({
        hero: heroState,
        dodged: () => hopSavedHero(),
        rng,
        getTier: () => rpg.worldTier,
        getRoom: getFightRoom,
        warnGround: (mob, at, radius, duration, damage, label, color, slowSec) =>
          spawnBossTelegraph({ mob, x: at.x, y: at.y, radius, duration, damage, label, color, slowSec }),
        strikeGround,
        hitHero: hitByGroundAttack,
        callGuards: (baron, count) => {
          for (const base of createBaronGuards(count, baron, baron.nativeLevel ?? baron.level)) {
            const guard = scaleMobForWorldTier(base, rpg.level, rpg.worldTier, rng);
            activeArea.mobs.push(guard);
            attachMobVisual(guard);
            spawnRing(guard.x, guard.y, 44, 0xffe27a, 0.35);
          }
        },
        dismissGuards: () => scatterFoes('mill_mouse', true),
        ring: spawnRing,
        text: (x, y, text, color, big) => spawnFloatingText(x, y, text, color, big ?? false),
        dust: spawnDustPuff,
        status: setStatus,
        sound: (name) => {
          if (name === 'warn') cozyAudio.playTelegraphWarn();
          else if (name === 'squeak') cozyAudio.playSqueak();
          else if (name === 'puff') cozyAudio.playSquelch(1.5);
          else cozyAudio.playSquelch(0.6);
        },
      });
      const admiralFight = new AdmiralFight({
        hero: heroState,
        dodged: () => hopSavedHero(),
        getTier: () => rpg.worldTier,
        warnGround: (mob, at, radius, duration, damage, label, color, slowSec) =>
          spawnBossTelegraph({ mob, x: at.x, y: at.y, radius, duration, damage, label, color, slowSec }),
        hitHero: hitByGroundAttack,
        addFoe: (base) => {
          const foe = scaleMobForWorldTier(base, rpg.level, rpg.worldTier, rng);
          activeArea.mobs.push(foe);
          attachMobVisual(foe);
          spawnRing(foe.x, foe.y, 44, 0xffe27a, 0.35);
        },
        settle: resolveMobPosition,
        nudgeHero: (by) => {
          const at = resolveAct2WorldPosition({ x: heroState.x + by.x, y: heroState.y + by.y }, heroState, false);
          heroState.x = at.x;
          heroState.y = at.y;
        },
        sendDeckhandsHome: () => {
          scatterFoes('deck_gull');
          roadQuietUntil = elapsed + 4;
        },
        banner: (title, subtitle) => {
          heroState.areaBanner = { title, subtitle, timestamp: gameMs(), slam: true };
        },
        ring: spawnRing,
        text: (x, y, text, color, big) => spawnFloatingText(x, y, text, color, big ?? false),
        dust: spawnDustPuff,
        status: setStatus,
        sound: (name) => {
          if (name === 'honk') cozyAudio.playHonk();
          else if (name === 'gulp') cozyAudio.playInhale();
          else if (name === 'hiccup') cozyAudio.playHiccup();
          else cozyAudio.playSquelch(0.6);
        },
      });
      const deepFloors = new DeepFloors({
        hero: heroState,
        groundLayer,
        entityLayer,
        getArea: () => activeArea,
        getTier: () => rpg.worldTier,
        getSeed: () => actRuns[activeAct].seed,
        ring: spawnRing,
        text: spawnFloatingText,
        dust: spawnDustPuff,
        status: setStatus,
        sound: (name) => {
          if (typeof name === 'number') cozyAudio.playPlateNote(name);
          else if (name === 'door') cozyAudio.playGateUnseal();
          else if (name === 'key') cozyAudio.playKeyJingle();
          else if (name === 'solved') cozyAudio.playWaystoneLight();
          else if (name === 'locked') cozyAudio.playAnchorClang();
          else cozyAudio.playPlateFlop();
        },
        persist,
      });
      const frontierFights = new FrontierFights({
        hero: heroState,
        dodged: () => hopSavedHero(),
        getTier: () => rpg.worldTier,
        warnGround: (mob, at, radius, duration, damage, label, color, slowSec) =>
          spawnBossTelegraph({ mob, x: at.x, y: at.y, radius, duration, damage, label, color, slowSec }),
        strikeGround,
        hitHero: hitByGroundAttack,
        hitByBolt: (bolt) => {
          damageHero(bolt.damage, bolt.sourceName);
          const moth = activeArea.mobs.find((m) => m.id === bolt.mobId);
          if (moth && !heroFell) applyHitTraits(moth);
        },
        ring: spawnRing,
        text: (x, y, text, color, big) => spawnFloatingText(x, y, text, color, big ?? false),
        dust: spawnDustPuff,
        status: setStatus,
        sound: (name) => {
          if (name === 'warn') cozyAudio.playTelegraphWarn();
          else if (name === 'pour') cozyAudio.playFlaskSip();
          else if (name === 'glass') cozyAudio.playGlassTinkle();
          else if (name === 'clang') cozyAudio.playAnchorClang();
          else cozyAudio.playSquelch(0.5);
        },
      });
      const coastFights = new CoastFights({
        hero: heroState,
        getTier: () => rpg.worldTier,
        getRoom: getFightRoom,
        isLand: (at) => currentArea !== 'act3_overworld' || isOnMainland(at),
        warnGround: (mob, at, radius, duration, damage, label, color, slowSec) =>
          spawnBossTelegraph({ mob, x: at.x, y: at.y, radius, duration, damage, label, color, slowSec }),
        text: (x, y, text, color, big) => spawnFloatingText(x, y, text, color, big ?? false),
        dust: spawnDustPuff,
        throwBolt: (mob, angle, speed, damage, lifeSec) => {
          const shard = new Graphics();
          shard.poly([-13, 0, 0, -5, 12, 0, 0, 5]).fill({ color: 0xbff5ea, alpha: 0.95 }).stroke({ color: 0x2a4a48, width: 2 });
          shard.rotation = angle;
          shard.position.set(mob.x, mob.y - 42);
          vfxLayer.addChild(shard);
          projectiles.push({
            graphic: shard,
            x: mob.x,
            y: mob.y - 42,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            lifeSec,
            targetHero: true,
            speed,
            amount: damage,
            isCrit: false,
            shooter: mob,
            sourceName: mob.name,
          });
        },
        sound: (name) => {
          if (name === 'warn') cozyAudio.playTelegraphWarn();
          else if (name === 'snap') cozyAudio.playMimicSnap();
          else if (name === 'brine') cozyAudio.playSquelch(1.25);
          else if (name === 'clang') cozyAudio.playAnchorClang();
          else cozyAudio.playGlassTinkle();
        },
      });
      const act3Host: Act3FightsHost = {
        hero: heroState,
        rng,
        getTier: () => rpg.worldTier,
        getRoom: getFightRoom,
        getMobs: () => activeArea.mobs,
        warnGround: (mob, at, radius, duration, damage, label, color, slowSec) =>
          spawnBossTelegraph({ mob, x: at.x, y: at.y, radius, duration, damage, label, color, slowSec }),
        hitHero: hitByGroundAttack,
        pushWaves: (waves) => shockwaves.push(...waves),
        throwBolt: (mob, angle, speed, damage, lifeSec) => {
          const spark = new Graphics();
          spark.circle(0, 0, 13).fill({ color: 0xffd166, alpha: 0.3 });
          spark.circle(0, 0, 8).fill({ color: 0xfff3c4 }).stroke({ color: 0xb5722a, width: 2.5 });
          spark.position.set(mob.x, mob.y - 42);
          vfxLayer.addChild(spark);
          projectiles.push({
            graphic: spark,
            x: mob.x,
            y: mob.y - 42,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            lifeSec,
            targetHero: true,
            speed,
            amount: damage,
            isCrit: false,
            shooter: mob,
            sourceName: mob.name,
          });
        },
        nudgeHero: (by) => {
          const at = resolveMobPosition({ x: heroState.x + by.x, y: heroState.y + by.y }, heroState);
          heroState.x = at.x;
          heroState.y = at.y;
        },
        addFoe: (base) => {
          const foe = scaleMobForWorldTier(base, rpg.level, rpg.worldTier, rng);
          activeArea.mobs.push(foe);
          attachMobVisual(foe);
          spawnRing(foe.x, foe.y, 60, 0x7ef5e3, 0.4);
          return foe;
        },
        settle: resolveMobPosition,
        cancelMoves: removeTelegraphsFrom,
        dodged: () => hopSavedHero(),
        ring: spawnRing,
        text: (x, y, text, color, big) => spawnFloatingText(x, y, text, color, big ?? false),
        dust: spawnDustPuff,
        status: setStatus,
        sound: (name) => {
          if (name === 'warn') cozyAudio.playTelegraphWarn();
          else if (name === 'bubble') cozyAudio.playSquelch(1.5);
          else if (name === 'clang') cozyAudio.playAnchorClang();
          else if (name === 'snap') cozyAudio.playMimicSnap();
          else if (name === 'light') cozyAudio.playFoghorn();
          else if (name === 'flash') cozyAudio.playChoir();
          else if (name === 'glass') cozyAudio.playGlassTinkle();
          else if (name === 'ink') cozyAudio.playSquelch(0.55);
          else if (name === 'wave') cozyAudio.playWaterPlop();
          else if (name === 'bell') cozyAudio.playDistantBell();
          else cozyAudio.playHarborHorn();
        },
      };
      const act3Fights = new Act3Fights(act3Host);
      const raidMoves = new RaidMoves(act3Host, (mob, amount) => {
        mob.hp = Math.min(mob.maxHp, mob.hp + amount);
      }, damageHero);
      const mimicFight = new MimicFight({
        hero: heroState,
        getTier: () => rpg.worldTier,
        warnGround: (mob, at, radius, duration, damage, label, color) =>
          spawnBossTelegraph({ mob, x: at.x, y: at.y, radius, duration, damage, label, color }),
        text: (x, y, text, color, big) => spawnFloatingText(x, y, text, color, big ?? false),
        dust: spawnDustPuff,
        resolve: (to, from) => resolveMobPosition(to, from),
        sound: (name) => {
          if (name === 'coins') cozyAudio.playKeyJingle();
          else if (name === 'tongue') cozyAudio.playSquelch(1.3);
          else cozyAudio.playMimicSnap();
        },
      });
      const gearPowers = new GearPowers({
        hero: heroState,
        getHp: () => heroState.hp,
        ward: (sec) => (heroState.ironbarkWardTimer = Math.max(heroState.ironbarkWardTimer, sec)),
        getStats,
        getFoes: () => activeArea.mobs.filter((m) => m.alive && isTargetable(m)),
        hit: (mob, amount) => applyDamageToMob(mob, Math.max(1, amount), false, undefined, true),
        heal: (amount, label = '') => {
          const { maxHp } = getStats();
          if (heroState.hp >= maxHp) return;
          heroState.hp = Math.min(maxHp, heroState.hp + amount);
          spawnFloatingText(heroState.x, heroState.y - 84, `${label}+${amount}`, '#85f2a6', false);
        },
        burn: (at, radius, sec, tickDamage, look) => {
          const graphic = new Graphics();
          hazardLayer.addChild(graphic);
          groundHazards.push({ graphic, x: at.x, y: at.y, radius, remainingSec: sec, tickAccum: 0.3, tickDamage, look: look === 'thorns' ? look : undefined });
        },
        isUltimate: (id) => SPELL_MAP[id as SpellId]?.isUltimate === true,
        isFifthSpell: (id) => SPELL_MAP[id as SpellId]?.hotkey === '5',
        beam: (from, to) => {
          const g = new Graphics();
          g.moveTo(from.x, from.y).lineTo(to.x, to.y).stroke({ color: 0xc9a4ff, width: 14, cap: 'round', alpha: 0.35 });
          g.moveTo(from.x, from.y).lineTo(to.x, to.y).stroke({ color: 0xfff3ad, width: 5, cap: 'round', alpha: 0.9 });
          vfx.addBeam(g, 0.3);
        },
        ring: spawnRing,
        text: (x, y, text, color, big) => spawnFloatingText(x, y, text, color, big ?? false),
        sound: (name) => {
          if (name === 'spark') cozyAudio.playHerbPick();
          else if (name === 'choir') cozyAudio.playChoir();
          else if (name === 'honey') cozyAudio.playSquelch(0.8);
          else cozyAudio.playGlassTinkle();
        },
      });
      const spellTwists = new SpellTwists({
        hero: heroState,
        getStats,
        getFoes: () => activeArea.mobs.filter((m) => m.alive && isTargetable(m)),
        getPatches: () => groundHazards,
        hit: (mob, amount) => applyDamageToMob(mob, Math.max(1, amount), false, undefined, true),
        spark: (from, mobs, amount, color) => gearPowers.throwSparks(from, mobs, amount, color),
        shave: shaveCooldown,
        ring: spawnRing,
        text: (x, y, text, color, big) => spawnFloatingText(x, y, text, color, big ?? false),
        sound: (name) => {
          if (name === 'bloom') cozyAudio.playSpell('briar_nova', false);
          else if (name === 'boom') cozyAudio.playRattleSlamImpact();
          else cozyAudio.playLanternIgnite();
        },
        heal: (amount) => {
          const { maxHp } = getStats();
          if (heroState.hp < maxHp) spawnFloatingText(heroState.x, heroState.y - 84, `🌸+${amount}`, '#85f2a6', false);
          heroState.hp = Math.min(maxHp, heroState.hp + amount);
        },
        ward: (sec) => (heroState.ironbarkWardTimer = Math.max(heroState.ironbarkWardTimer, sec)),
        isWarded: () => heroState.ironbarkWardTimer > 0,
      });
      let lastStep = 0;
      const heroVelocity = { x: 0, y: 0 };
      const spellLooks = new SpellLooks(hazardLayer, vfxLayer, rng);
      const getScaling = () => ({ heroLevel: rpg.level, tier: rpg.worldTier });
      const chests = new ChestRuntime({
        hero: heroState,
        rng,
        layer: interactLayer,
        getAct: () => activeAct,
        getChests: () => activeArea.chests,
        isSunk: (chest) => currentArea === 'act3_overworld' && coast.isSunk(chest.id),
        getMobs: () => activeArea.mobs,
        getRun: () => actRuns[activeAct],
        getScaling,
        getLevelAt: (at) => {
          if (isOverworldArea(currentArea)) return getGroundAt(activeAct, at).level;
          const levels = activeArea.mobs.filter((m) => m.tier === 'normal' && !m.eventId && !m.isDummy).map((m) => m.nativeLevel ?? m.level);
          return levels.length > 0 ? Math.max(...levels) : rpg.level;
        },
        getKeys: () => rpg.chestKeys,
        useKey: (key) => {
          rpg.chestKeys = { ...rpg.chestKeys, [key]: Math.max(0, rpg.chestKeys[key] - 1) };
          cozyAudio.playKeyJingle();
        },
        giveSpoils: (spoils, at) => {
          rpg.hearthDust += spoils.dust;
          rpg.sunkenBrass += spoils.brass;
          const rune = spoils.rune ? takeRandomRune() : null;
          if (spoils.key) rpg.chestKeys = addKey(rpg.chestKeys, 'brass');
          const spot = spoils.map ? takeTreasureMap() : null;
          const newDye = spoils.dye ? rollNewDyeDrop(getDyes().unlocked, spoils.kind ?? 'wooden', rng) : null;
          if (newDye) {
            rpg.dyes = unlockDye(getDyes(), newDye);
          }
          return () => {
            spawnFloatingText(at.x, at.y - 46, `+${spoils.dust} Dust${spoils.brass > 0 ? ` · +${spoils.brass} Brass` : ''}`, '#ffe07a', true);
            if (rune) announceRune(rune, 'Chest Rune', { x: at.x, y: at.y - 82 });
            if (spoils.key) announceKey('brass', at);
            if (spot) announceMap(spot, at);
            if (newDye) {
              const def = DYE_MAP[newDye];
              spawnFloatingText(at.x, at.y - 108, `🎨 New Dye: ${def.name}!`, def.cssHex, true);
              setStatus(`🎨 Found ${def.name} Dye in a chest! Visit Orin (O) → Dye Vat to recolor your gear.`);
            }
          };
        },
        hasRuneGift: () => getGiftPerks(rpg.storyQuests).chestRunes,
        makeItem: (tier, chest) =>
          rollGear({
            itemLevel: Math.max(ACT_HOMES[activeAct].gearFrom.chest, rpg.level + 1),
            classId: rpg.classId,
            tier,
            actNumber: activeAct,
            magicFind: getStats().magicFind,
            epicChanceMult: getTierCfg().epicChanceMult,
            rng,
            idSeed: `chest-${Date.now()}-${lootSeq++}`,
            sourceLabel: `${chest.kind ? CHESTS[chest.kind].name : 'Chest'} · Act ${activeAct}`,
          }),
        makeCursedItem: () => {
          const { magicFind } = getStats();
          const { epicChanceMult } = getTierCfg();
          const epicOdds = Math.min(0.45, (0.16 + magicFind * 0.12) * epicChanceMult);
          return rollGear({
            itemLevel: Math.max(ACT_HOMES[activeAct].gearFrom.cursed, rpg.level + 1),
            classId: rpg.classId,
            tier: 'miniboss',
            actNumber: activeAct,
            magicFind,
            rng,
            idSeed: `cursed-${Date.now()}-${lootSeq++}`,
            forcedRarity: rng() < epicOdds ? 'epic' : 'rare',
            sourceLabel: activeAct === 3 ? '☠ Smuggler’s Cursed Chest' : activeAct === 2 ? '☠ Sunken Cursed Vault' : '☠ Cursed Chest Vault',
          });
        },
        springAmbush: (chest) => {
          for (const raw of createCursedChestAmbushMobs(chest.x, chest.y)) {
            const foe = scaleMobForWorldTier(raw, rpg.level, rpg.worldTier, rng);
            addSceneMob(foe);
            spawnRing(foe.x, foe.y, 46, 0xc97dff, 0.35);
          }
          cozyAudio.playTelegraphWarn();
          setStatus('☠ Cursed Chest sprung an Ambush — guaranteed Rare/Epic loot dropped!');
        },
        addLoot: (loot) => {
          const entity: GroundLootEntity = { id: `loot-${lootSeq++}`, ...loot };
          clearLootLabel(entity);
          activeArea.groundLootEntities.push(entity);
          attachGroundLootVisual(entity);
        },
        addMob: addSceneMob,
        onOpened: () => {
          countJob('open_chest');
          persist();
          pushHud();
        },
        ring: spawnRing,
        text: (x, y, text, color, big) => spawnFloatingText(x, y, text, color, big ?? false),
        banner: showBanner,
        status: setStatus,
      });
      const treasureHunt = new TreasureHunt({
        hero: heroState,
        rng,
        layer: interactLayer,
        getOutdoorAct: () => (isOverworldArea(currentArea) ? activeAct : null),
        getMaps: () => rpg.treasureMaps,
        useMap: (act) => {
          const { [act]: _used, ...rest } = rpg.treasureMaps;
          rpg.treasureMaps = rest;
        },
        getScaling,
        openChest: (chest) => {
          activeArea.chests.push(chest);
          chests.attach(chest);
          chests.open(chest);
        },
        addMob: addSceneMob,
        dust: spawnDustPuff,
        text: (x, y, text, color, big) => spawnFloatingText(x, y, text, color, big ?? false),
        banner: showBanner,
        status: setStatus,
      });
      const campLife = new CampLife({
        hero: heroState,
        layer: entityLayer,
        tex: { cook: cookTex, fisher: fisherTex, peddler: merchantTex },
        getOutdoorAct: () => (isOverworldArea(currentArea) ? activeAct : null),
        getResidents: () => getResidents(rpg.codex),
        getCamp: () => rpg.camp,
        setCamp: (next) => {
          rpg.camp = next;
          persist();
          pushHud();
        },
        getUpgrades: () => rpg.campUpgrades,
        isHunted: () => isHunted(),
        onArrival: () => fishing.redraw(),
        banner: showBanner,
        status: setStatus,
      });
      const campAction = (action: CampAction) => {
        const res = runCampAction(rpg, action, Date.now(), Math.floor(furnitureRng() * 2 ** 31));
        if (res.ok) {
          Object.assign(rpg, res.patch);
          if (action.kind === 'welcome') gainStanding('trip');
          else if (action.kind === 'gift') gainStanding('gift');
          if (action.kind === 'send') cozyAudio.playSnailDismount();
          else if (action.kind === 'welcome' || action.kind === 'sell_fish') cozyAudio.playChestOpen();
          noteDeeds();
          persist();
        }
        if (res.banner) showBanner(res.banner.title, res.banner.subtitle);
        setStatus(res.message);
        pushHud();
      };
      const harbor = new HarborRuntime({
        hero: heroState,
        layer: entityLayer,
        getOutdoorAct: () => (isOverworldArea(currentArea) ? activeAct : null),
        getSeed: () => actRuns[activeAct].seed,
        getMapSize: () => ({ 1: { x: WORLD_WIDTH, y: WORLD_HEIGHT }, 2: { x: ACT2_WIDTH, y: ACT2_HEIGHT }, 3: { x: ACT3_WIDTH, y: ACT3_HEIGHT } })[activeAct],
        isGround: (p) => distance(resolveMobPosition(p, p), p) < 2,
        onGathered: () => countJob('gather_piles'),
        getHarbor: () => (rpg.harbor ??= createHarborState()),
        setHarbor: (next) => {
          rpg.harbor = next;
          persist();
          pushHud();
        },
        getAmber: () => rpg.sunAmber ?? 0,
        getDust: () => rpg.hearthDust,
        knowsHarbor: () => Boolean(rpg.act2Completed),
        giveAmber: (count) => {
          rpg.sunAmber = (rpg.sunAmber ?? 0) + count;
          persist();
        },
        onRepair: (id) => campAction({ kind: 'repair', id }),
        onSellFish: () => campAction({ kind: 'sell_fish' }),
        isHunted: () => isHunted(),
        ring: spawnRing,
        dust: spawnDustPuff,
        text: (x, y, text, color, big) => spawnFloatingText(x, y, text, color, big ?? false),
        status: setStatus,
      });
      const pets = new PetRuntime({
        hero: heroState,
        layer: entityLayer,
        getArea: () => currentArea,
        getOutdoorAct: () => (isOverworldArea(currentArea) ? activeAct : null),
        getPets: () => (rpg.pets ??= createPetState()),
        getCodex: () => rpg.codex,
        // The first minutes have enough to look at
        getParcels: () => (rpg.level >= 2 ? (rpg.daily?.parcels ?? 0) : 0),
        onFeed: (id) => campAction({ kind: 'feed', id }),
        onOpenParcel: (at) => {
          const opened = openParcel(rpg.daily ?? createDailyState(), rpg.classId.length * 7919 + 17);
          if (!opened) return;
          rpg.daily = opened.daily;
          const { kind, note } = opened.parcel;
          const spot = kind === 'map' ? takeTreasureMap() : null;
          const list = WILD_SEEDS[activeAct];
          const { goods, text } = packParcel(kind, list[opened.daily.opened % list.length]);
          if (spot) announceMap(spot, at);
          else {
            Object.assign(rpg, putAway(rpg, goods));
            spawnFloatingText(at.x, at.y - 74, text, '#ffe2a6', true);
          }
          setStatus(`🎁 ${note} ${spot ? '🗺️ A treasure map!' : text}`);
          persist();
          pushHud();
        },
        ring: spawnRing,
        text: (x, y, text, color, big) => spawnFloatingText(x, y, text, color, big ?? false),
        status: setStatus,
      });
      const getJobSeeker = (): JobSeeker => ({ act: activeAct, level: rpg.level, residents: getResidents(rpg.codex), standing: rpg.camp.standing });
      /** Every step of a job goes through here, so that none is ever finished without a word. */
      function countJob(kind: BountyKind, amount = 1) {
        const before = rpg.bounties;
        rpg.bounties = advanceBounties(before, kind, amount);
        for (const job of getFinishedJobs(before, rpg.bounties)) {
          cozyAudio.playPage();
          spawnFloatingText(heroState.x, heroState.y - 128, '📜 Job done!', '#ffe49e', true);
          // A moment later, or whatever finished the job writes over it
          jobNews = { text: `📜 ${job.title}: done! Press B to collect your reward.`, at: gameMs() + 1400 };
        }
      }
      /** Something done for somebody else. The camp remembers, and now and then gives something back. */
      const gainStanding = (kindness: Kindness) => {
        const { points, reached } = addStanding(rpg.camp.standing, kindness);
        rpg.camp = { ...rpg.camp, standing: points };
        for (const { name, text, gift } of reached) {
          showBanner(`🏕️ ${name}`, text);
          cozyAudio.playChestOpen();
          if (!gift) continue;
          rpg.hearthDust += gift.dust ?? 0;
          rpg.keepsakes += gift.keepsakes ?? 0;
          if (gift.key) giveKey(gift.key, heroState);
          const housing = getHousing();
          if (gift.furniture && !housing.ownedFurniture.includes(gift.furniture)) {
            rpg.housing = { ...housing, ownedFurniture: [...housing.ownedFurniture, gift.furniture] };
            newFinds.push({ id: gift.furniture, note: 'From everybody at camp. It is waiting at your cottage.' });
          }
        }
        const board = fillBoard(rpg.bounties, rpg.bountyCycleSeq, getJobSeeker());
        rpg.bounties = board.bounties;
        rpg.bountyCycleSeq = board.nextSeq;
        if (reached.length > 0) noteDeeds();
      };
      let homeNews = 0;
      let awayNews: readonly string[] = getAwayNews(rpg, awayHours, Date.now());
      let nearGoals = getNearGoals(rpg, Date.now());
      let eveningPlans = getEveningPlans(rpg, getDay(new Date()));
      let dayCheckSec = 0;
      /** A new day, a new board, and somebody back from the road. */
      const stepCampNews = (dt: number) => {
        dayCheckSec -= dt;
        if (dayCheckSec > 0) return;
        dayCheckSec = 5;
        eveningPlans = getEveningPlans(rpg, getDay(new Date()));
        nearGoals = getNearGoals(rpg, Date.now());
        rpg.daily = countDays(rpg.daily ?? createDailyState(), getDay(new Date()));
        const housing = getHousing();
        if (!housing.ownedFurniture.includes('story_board') && hasTripBoard(getTripWorld(rpg))) {
          rpg.housing = { ...housing, ownedFurniture: [...housing.ownedFurniture, 'story_board'] };
          newFinds.push({ id: 'story_board', note: 'Send your friends on trips. It is in 🏡 Cottage, and can stand in the house.' });
          persist();
        }
        const plaques = getNewPlaques(getHousing(), rpg.camp.bestCm);
        if (plaques.length > 0) {
          rpg.housing = { ...getHousing(), ownedFurniture: [...getHousing().ownedFurniture, ...plaques] };
          newFinds.push(...plaques.map((id) => ({ id, note: 'Barnaby painted it for you. Hang it in your house.' })));
          persist();
        }
        const back = countTripsHome(rpg.trips ?? createTripState(), Date.now());
        if (back > homeNews && !isHunted()) {
          cozyAudio.playHint();
          setStatus(`🗺️ ${back === 1 ? 'Somebody is' : `${back} friends are`} back from a trip, and full of stories. Open 🏡 Cottage.`);
        }
        if (back < homeNews || !isHunted()) homeNews = back;
      };
      const fishing = new FishingRuntime({
        hero: heroState,
        rng: furnitureRng,
        layer: entityLayer,
        groundLayer,
        topLayer: vfxLayer,
        getOutdoorAct: () => (isOverworldArea(currentArea) ? activeAct : null),
        hasRod: () => getResidents(rpg.codex).includes('fisher'),
        getCamp: () => rpg.camp,
        setCamp: (next) => {
          rpg.camp = next;
          noteDeeds();
          persist();
          pushHud();
        },
        onFish: () => countJob('catch_fish'),
        getLevel: () => rpg.level,
        getExtraBites: () => rpg.campUpgrades.tackle_box ?? 0,
        getHour: () => ({ isNight: isNightfallHere(), isLowTide: activeAct === 3 && coast.getTide().isLowTide }),
        getWater: () => ({ openedGates: openedFloodgates, sandbarDry: activeAct === 3 && coast.isSandbarDry() }),
        getMapSize: () => ({ 1: { x: WORLD_WIDTH, y: WORLD_HEIGHT }, 2: { x: ACT2_WIDTH, y: ACT2_HEIGHT }, 3: { x: ACT3_WIDTH, y: ACT3_HEIGHT } })[activeAct],
        isGround: (p) => distance(resolveMobPosition(p, p), p) < 2,
        isHunted: () => isHunted(),
        giveDust: (amount) => {
          rpg.hearthDust += amount;
        },
        giveXp: grantXp,
        giveKey: (at) => giveKey('brass', at),
        dropLoot: (at) => dropWildLoot('burrow', at, rpg.level + 1, 'A Tiny Chest'),
        giveAquarium: () => {
          const housing = getHousing();
          if (housing.ownedFurniture.includes('aquarium')) return;
          rpg.housing = { ...housing, ownedFurniture: [...housing.ownedFurniture, 'aquarium'] };
          newFinds.push({ id: 'aquarium', note: 'From Barnaby. Everything you catch moves in.' });
        },
        ring: spawnRing,
        text: (x, y, text, color, big) => spawnFloatingText(x, y, text, color, big ?? false),
        banner: showBanner,
        status: setStatus,
      });
      let stallMemo: { key: string; items: GearItem[] } | null = null;
      const getStall = (): GearItem[] => {
        if (!getResidents(rpg.codex).includes('peddler')) return [];
        const { seed, heroLevel } = actRuns[activeAct];
        const shelf = rpg.campUpgrades.second_shelf ?? 0;
        const key = `${activeAct}-${seed}-${heroLevel}-${rpg.classId}-${shelf}`;
        if (stallMemo?.key !== key) stallMemo = { key, items: dealStall(activeAct, heroLevel, rpg.classId, seed, shelf) };
        return stallMemo.items;
      };
      const getHuntHud = (): HeroHudSnapshot['hunt'] => {
        const describe = (m: MobEntity) => ({
          id: m.id,
          name: m.name,
          level: m.level,
          tricks: m.affix ?? '',
          where: (activeAct === 3 ? getAct3SubZoneName : activeAct === 2 ? getAct2SubZoneName : getSubZoneName)({ x: m.homeX, y: m.homeY }),
        });
        const taken = rpg.camp.hunts[activeAct];
        const mobs = getOutdoors(activeAct).mobs;
        const wanted = taken && mobs.find((m) => m.id === taken.mobId);
        const mayTake = canTakeHunt(rpg.camp, activeAct);
        return {
          offers: mayTake ? getHuntOffers(mobs, activeAct).map(describe) : [],
          wanted: wanted && !taken?.done ? describe(wanted) : null,
          done: !mayTake && (taken?.done ?? false),
          dust: getHuntDust(HUNT.dust[activeAct], rpg.camp.hunted),
        };
      };
      const isHunted = () => activeArea.mobs.some((m) => m.alive && m.aggroTimer > 0 && !m.isDummy && !m.dormant && distance(m, heroState) < 520);
      /** Time in the world since the page opened, title screen left out. */
      let playedSec = 0;
      const hints = new HintRuntime({
        hero: heroState,
        layer: vfxLayer,
        getState: () => rpg.hints,
        setState: (next) => {
          rpg.hints = next;
          persist();
          pushHud();
        },
        // What beat the hero is read first, and then what stands about in camp
        isInFight: () => isHunted() || isBannerUp(heroState.fallBanner, heroState, gameMs()),
        sound: () => cozyAudio.playHint(),
        getSpots: () => {
          const act2 = activeAct === 2;
          const home = ACT_HOMES[activeAct];
          const brazierIdle = { 1: shrineState, 2: act2ShrineState, 3: coast.shrine }[activeAct] === 'idle';
          const spot = getTreasureSpot(activeAct, rpg.treasureMaps);
          const outdoors = isOverworldArea(currentArea);
          return collectHintSpots({
            act: activeAct,
            outdoors,
            people: !outdoors
              ? []
              : [
                  ...campLife.getPeople(),
                  { id: 'rowan', ...home.rowan },
                  { id: 'vault', ...home.stash },
                  { id: 'market_stall', ...home.marketStall },
                  ...(isShrineAwake(rpg, activeAct) ? [{ id: 'vow_shrine' as const, ...home.vowShrine }] : []),
                  ...(home.orin ? [{ id: 'orin' as const, ...home.orin }] : []),
                  ...(activeAct === 1 || getSnailMount().unlocked ? [{ id: 'snail_mount' as const, ...SNAIL_CAMP_POS[activeAct] }] : []),
                  ...(activeAct === 1 ? [{ id: 'strange_portal' as const, ...STRANGE_PORTAL_CAMP_POS }] : []),
                ],
            lanterns: getActLanterns(activeAct),
            darkStones: getStops().filter((s) => !s.lit).map((s) => WAYSTONES.find((w) => w.id === s.id)!.pos),
            brazier: brazierIdle ? { 1: BRAZIER_SHRINE_POS, 2: BELL_SHRINE_POS, 3: FOGHORN_SHRINE_POS }[activeAct] : null,
            gate: getQuestState().gateUnsealed ? null : getGate(),
            travelers: favorsOut[activeAct].filter((f) => !doneFavors.has(f.key)),
            floodgates: act2 ? ACT2_FLOODGATES.filter((f) => !openedFloodgates.has(f.id)) : [],
            treasure: spot ? [spot] : [],
            fishing: fishing.getBlips(),
            events: getWildEvents(),
            mobs: activeArea.mobs.filter(isTargetable),
            chests: activeArea.chests,
            herbs: activeArea.herbs,
            loot: activeArea.groundLootEntities,
            portals: activeArea.portals,
            isPortalShut: (p) => Boolean((p.requiresGateUnsealed && !getQuestState().gateUnsealed) || getPortalKeeper(p) || (p.id === 'portal-to-vault' && openedFloodgates.size < 2)),
            traps: activeArea.sporeTraps,
            shutDoors: deepFloors.getShutDoors(),
            plates: deepFloors.getPlates(),
          });
        },
        getMoments: () => {
          const runMobs = getActRunMobs(areas, activeAct).filter(countsForRun);
          return collectHintMoments({
            rpg,
            hpShare: heroState.hp / getStats().maxHp,
            flasks: heroState.flaskCharges,
            glow: heroState.lanternGlowStacks,
            talentPoints: getUnspentTalentPoints(rpg, rpg.talents),
            morphWaiting: getWaitingMorphs(rpg.classId, rpg.level, rpg.spellMorphs).length > 0,
            bountyDone: countClaimableBounties(rpg.bounties) > 0,
            blessed: heroState.blessing !== null,
            wading: (currentArea === 'act2_overworld' && isInShallowWater(heroState, openedFloodgates)) || (currentArea === 'act3_overworld' && coast.isWading(heroState)),
            mimicAwake: activeArea.mobs.some((m) => m.alive && m.kind === 'chest_mimic'),
            healsWeakened: getOffBalanceHealMult(offBalanceHits, rpg.worldTier) < 1,
            bossBites: activeArea.mobs.some((m) => m.bite !== undefined),
            atCamp: distance(heroState, ACT_HOMES[activeAct].pos) < 320 && isOverworldArea(currentArea),
            inMarkedGround: telegraphs.some((t) => t.data.elapsed >= (t.data.appearsAtSec ?? 0) && distance(heroState, t.data) < t.data.radius + 20),
            cleared: runMobs.filter((m) => !m.alive).length / Math.max(1, runMobs.length),
            playedSec,
          });
        },
      });
      const greetedZones = new Set<string>();
      /** Names a zone the first time the hero walks into it. Home needs no introduction. */
      function greetZone(zones: ReadonlyArray<{ id: string; name: string; levelLabel: string; radius: number } & Vec2>) {
        const zone = zones.find((z) => distance(heroState, z) < z.radius - 30);
        if (!zone || greetedZones.has(zone.id)) return;
        greetedZones.add(zone.id);
        if (zone.id === 'campfire_hub' || zone.id === 'dry_pier' || zone.id === 'lanternkeep_harbor' || isAdmiralOnDeck()) return;
        heroState.areaBanner = { title: zone.name, subtitle: zone.levelLabel, timestamp: gameMs() };
      }
      /** Lights the waystones that stay lit for good as the hero walks up to them. */
      function updateLastingWaystones(stones: readonly WaystoneVisual[]) {
        for (const stone of stones) {
          const lit = rpg.foundWaystones.includes(stone.id);
          stone.glow.visible = lit;
          const def = LASTING_WAYSTONES.find((w) => w.id === stone.id)!;
          stone.label.text = lit ? `✦ ${def.name} Waystone (E to travel)` : `✦ ${def.name} Waystone (Walk near to light)`;
          if (lit || distance(heroState, def.pos) >= 82) continue;
          rpg.foundWaystones = lightWaystone(rpg.foundWaystones, stone.id);
          rpg.hearthDust += def.act === 2 ? 20 : 15;
          grantXp(def.act === 2 ? 110 : 60);
          cozyAudio.playWaystoneLight();
          spawnRing(def.pos.x, def.pos.y, 120, 0x6ff5dd, 0.6);
          spawnFloatingText(def.pos.x, def.pos.y - 88, `✦ Waystone Lit! +${def.act === 2 ? 20 : 15} Dust`, '#7ef5e3', true);
          setStatus(`✦ ${def.name} Waystone lit for good! Press T anytime to travel.`);
          persist();
        }
      }
      let offBalanceHits = 0;
      let offBalanceTimer = 0;
      const getHealMult = () => getOffBalanceHealMult(offBalanceHits, rpg.worldTier);
      let shockwaves: Shockwave[] = [];
      let puddles: GooPuddle[] = [];
      let gooTick = 0;
      let bossMusicTimer = 0;
      const SANCTUARY_RADIUS = 320;

      const getSeal = () =>
        isOverworldArea(currentArea)
          ? undefined
          : ALL_INTERIOR_SPECS[currentArea as keyof typeof ALL_INTERIOR_SPECS].seal;
      const getClosedSeal = () => {
        const seal = getSeal();
        if (!seal) return null;
        const progress = getSealProgress(seal, activeArea.mobs);
        return progress.open ? null : { ...seal, ...progress };
      };
      const isBehindSeal = (mob: MobEntity) => getClosedSeal()?.bossId === mob.id;

      /** Foes obey the same walls and water as the hero while they chase. */
      function resolveMobPosition(desired: Vec2, previous: Vec2): Vec2 {
        if (currentArea === 'overworld') return resolveWorldPosition(desired, previous, true);
        if (currentArea === 'act2_overworld') return resolveAct2WorldPosition(desired, previous, true);
        if (currentArea === 'act3_overworld') return resolveAct3WorldPosition(desired, previous, true);
        return resolveInteriorPosition(desired, ALL_INTERIOR_SPECS[currentArea], getClosedSeal()?.x, deepFloors.walls);
      }

      /** Draws back, then bites. Whoever stepped aside gets a free moment. */
      function stepBite(mob: MobEntity, bite: MobBite, dt: number) {
        bite.sec -= dt;
        drawBite(bossHazards, mob, bite);
        if (bite.sec > 0) return;
        mob.bite = undefined;
        if (!isInBite(mob, bite, heroState) || heroState.hopTimer > 0.05) {
          mob.openTimer = BITE.openSec;
          spawnFloatingText(mob.x, mob.y - 104, 'Missed! Wide open', '#9be8ff', false);
          cozyAudio.playHop();
          if (isInBite(mob, bite, heroState)) hopSavedHero();
          return;
        }
        const hit = mob.wildRank ? getFoeHit(mob) * getTierCfg().dmgMult : computeBossDamage(mob, getBossMelee(mob.kind), rpg.worldTier, { melee: true });
        damageHero(Math.round(hit * BITE.hitMult[rpg.worldTier]), mob.name);
        if (mob.kind === 'marcus_rattlesnake') {
          poisonHero(mob.name);
          if (!heroFell) spawnFloatingText(heroState.x, heroState.y - 102, '☠ Poisoned!', '#89f062', false);
        }
        applyHitTraits(mob);
      }
      function removeTelegraphsFrom(mobId: string) {
        shockwaves = shockwaves.filter((w) => w.mobId !== mobId);
        southFights.removeFrom(mobId);
        frontierFights.removeFrom(mobId);
        admiralFight.removeFrom(mobId);
        act3Fights.removeFrom(mobId);
        for (let i = telegraphs.length - 1; i >= 0; i--) {
          if (telegraphs[i].data.sourceMobId !== mobId) continue;
          telegraphs[i].graphic.destroy();
          telegraphs.splice(i, 1);
        }
      }

      /** Bosses recover when the hero falls or leaves, so a fight is always won in one go. */
      function restoreBosses(area: AreaRuntimeState) {
        const isBossHelper = (m: MobEntity) =>
          m.kind === 'rattling_hatchling' ||
          m.kind === 'honey_badger_kit' ||
          m.kind === 'deck_gull' ||
          (m.kind === 'mill_mouse' && m.isSummon === true && !m.eventId) ||
          m.kind === 'slimeling' ||
          m.kind === 'veyra_illusion' ||
          m.kind === 'chime_pylon' ||
          m.kind === 'chime_wisp' ||
          isAct3Helper(m);
        for (const m of area.mobs.filter(isBossHelper)) {
          const vis = mobVisuals.get(m.id);
          mobVisuals.delete(m.id);
          vis?.container.destroy({ children: true });
          vis?.shadow.destroy();
        }
        area.mobs = area.mobs.filter((m) => !isBossHelper(m));
        for (const m of area.mobs) {
          m.charge = undefined;
          if (!m.isElite || !m.alive) continue;
          m.hp = m.maxHp;
          m.x = m.homeX;
          m.y = m.homeY;
          m.aggroTimer = 0;
          m.rattlingTimer = 0;
          m.phaseMoveCooldown = undefined;
          m.chainedCharges = undefined;
          m.braceTimer = undefined;
          m.enraged = false;
          m.dazed = false;
          m.splits = undefined;
          m.guardCalls = undefined;
          m.swells = undefined;
          m.scattered = false;
          m.overheatedTimer = 0;
          m.shellTimer = 0;
          m.veyraSplits = 0;
          if (m.kind === 'clockwork_mosskeeper') m.plated = true;
          if (m.bossPhase) m.bossPhase = 1;
          if (m.kind === 'honey_badger' || m.kind === 'admiral_pelican') m.dormant = true;
          if (m.kind === 'grumble_bear') {
            m.asleep = true;
            m.staggerTimer = 0;
            m.rushNext = true;
          }
        }
      }

      /** What a foe's traits add when its bite or bolt lands. */
      function applyHitTraits(mob: MobEntity) {
        if (heroFell || !mob.alive) return;
        if (hasTrait(mob, 'venomous')) {
          poisonHero(mob.name);
          cozyAudio.playPoisonHiss();
        }
        if (hasTrait(mob, 'frostbitten')) {
          heroState.slowTimer = Math.max(heroState.slowTimer, 1.2);
          spawnFloatingText(heroState.x, heroState.y - 102, '❄ Chilled! Hop!', '#bfe6ff', false);
        }
        if (hasTrait(mob, 'lanternfed') && mob.hp < mob.maxHp) {
          const healed = Math.min(mob.maxHp - mob.hp, mob.maxHp * LANTERNFED_HEAL_PCT);
          mob.hp += healed;
          spawnFloatingText(mob.x, mob.y - 96, `+${Math.round(healed)}`, '#ffa3c4', false);
        }
      }

      function poisonHero(sourceName: string) {
        // The blow that brought the venom may have sent the hero home already
        if (heroFell || heroState.venomWardTimer > 0) return;
        heroState.poisonDebuff = applyVenomStack(heroState.poisonDebuff, sourceName);
      }

      function alertMob(mob: MobEntity, seconds: number) {
        if (mob.asleep) return;
        if (mob.aggroTimer <= 0) {
          // Whoever comes running matters more than the training dummy
          if (activeArea.mobs.find((m) => m.id === heroState.selectedMobId)?.isDummy) heroState.selectedMobId = null;
          const opener = getOpenerDelays(mob);
          mob.attackCooldown = Math.min(mob.attackCooldown, opener.attackSec);
          mob.specialCooldown = Math.min(mob.specialCooldown, opener.specialSec);
        }
        mob.aggroTimer = seconds;
      }

      const getMobCharge = (mob: MobEntity): ChargeSpec | undefined =>
        mob.kind === 'marcus_rattlesnake'
          ? MARCUS_LUNGE
          : mob.kind === 'honey_badger'
            ? getBadgerBurrow(rpg.worldTier)
            : mob.kind === 'elder_bramble_slime'
              ? getSlimeBounce(rpg.worldTier)
              : mob.kind === 'mire_lantern_frog'
                ? getFrogFlop(rpg.worldTier)
                : getChargeSpec(mob.kind);

      function startCharge(mob: MobEntity, spec: ChargeSpec) {
        const aim = aimCharge(heroState, { x: heroState.vx, y: heroState.vy }, spec);
        const from = { x: mob.x, y: mob.y };
        const to = resolveMobPosition(aim, from);
        mob.charge = { from, to: { x: to.x, y: to.y }, elapsedSec: 0, windupSec: spec.windupSec, dashSec: spec.dashSec, burrow: spec.burrow, leap: spec.leap };
        spawnBossTelegraph({
          mob,
          x: to.x,
          y: to.y,
          radius: spec.radius,
          duration: spec.windupSec + spec.dashSec,
          damage: computeBossDamage(mob, spec.damage, rpg.worldTier),
          slowSec: spec.slowSec,
          tracksHero: mob.isElite && !spec.leap,
          lockSec: spec.lockSec,
          label: spec.label,
          color: spec.color,
        });
      }

      function splitSlime(elder: MobEntity) {
        const pace = getSlimePace(rpg.worldTier);
        elder.splits = (elder.splits ?? 0) + 1;
        elder.scattered = true;
        elder.absorbed = 0;
        elder.charge = undefined;
        elder.chainedCharges = 0;
        elder.staggerTimer = 0;
        elder.dazed = false;
        removeTelegraphsFrom(elder.id);
        const pieces = createSlimelings(pace.slimelings, elder.x, elder.y, elder.nativeLevel ?? elder.level).map((p) =>
          scaleMobForWorldTier(p, rpg.level, rpg.worldTier, rng),
        );
        const spots = getSlimelingSpots(elder, pieces.length, rng() * Math.PI * 2);
        for (const [i, piece] of pieces.entries()) {
          const to = resolveMobPosition(spots[i], elder);
          piece.charge = {
            from: { x: elder.x, y: elder.y },
            to: { x: to.x, y: to.y },
            elapsedSec: 0,
            windupSec: 0,
            dashSec: 0.5,
            leap: true,
          };
          activeArea.mobs.push(piece);
          attachMobVisual(piece);
        }
        if (heroState.selectedMobId === elder.id) heroState.selectedMobId = pieces[0].id;
        heroState.screenShake = Math.max(heroState.screenShake, 9);
        spawnRing(elder.x, elder.y - 20, 150, 0x6fe0b0, 0.55);
        spawnFloatingText(elder.x, elder.y - 120, 'SPLORT!', '#9cf7d2', true);
        cozyAudio.playSquelch(0.7);
        setStatus('💧 He split apart! Pop the slimelings before they ooze back and heal him.');
      }

      function removeSlimeling(piece: MobEntity) {
        piece.alive = false;
        const vis = mobVisuals.get(piece.id);
        mobVisuals.delete(piece.id);
        vis?.container.destroy({ children: true });
        vis?.shadow.destroy();
        activeArea.mobs = activeArea.mobs.filter((m) => m !== piece);
        if (heroState.selectedMobId === piece.id) {
          heroState.selectedMobId = selectNextTabTarget(heroState, activeArea.mobs.filter(isWorthTargeting), null);
        }
      }

      function regatherSlime(elder: MobEntity) {
        elder.scattered = false;
        elder.specialCooldown = 1.4;
        elder.attackCooldown = 1.2;
        heroState.selectedMobId = elder.id;
        alertMob(elder, 14);
        spawnRing(elder.x, elder.y - 20, 110, 0x6fe0b0, 0.45);
        cozyAudio.playSquelch(0.8);
        if (elder.absorbed) {
          spawnFloatingText(elder.x, elder.y - 120, 'BLORP! All together again', '#9cf7d2', true);
          return;
        }
        elder.dazed = true;
        elder.staggerTimer = SLIME_WOBBLE_SEC;
        elder.specialCooldown += SLIME_WOBBLE_SEC;
        spawnFloatingText(elder.x, elder.y - 120, 'POPPED THEM ALL! DAZED!', '#ffd75c', true);
        setStatus('💫 Not one made it home! Hit him while he wobbles!');
      }

      function wakeBear(bear: MobEntity) {
        bear.asleep = false;
        bear.specialCooldown = 1.7;
        bear.attackCooldown = 1.5;
        alertMob(bear, 14);
        heroState.selectedMobId = bear.id;
        heroState.screenShake = 14;
        heroState.areaBanner = {
          title: 'YOU WOKE THE BEAR!!',
          subtitle: 'It was a really good dream, too',
          timestamp: gameMs(),
          slam: true,
        };
        spawnRing(bear.x, bear.y - 30, 170, 0xff8a4a, 0.55);
        cozyAudio.playBearRoar();
        setStatus('🐻 Sidestep his charge, or bait him into a stone pillar!');
      }

      function startBearMove(bear: MobEntity) {
        const spec = INTERIOR_AREAS.mossy_burrow;
        const rush = bear.rushNext || distance(bear, heroState) > BEAR_SLAM.waveMaxRadius * 0.7;
        bear.rushNext = !rush;
        bear.specialCooldown = BEAR_MOVE_COOLDOWN_SEC * getTierCfg().bossTempo;
        if (rush) {
          bear.charge = planBearRush(bear, heroState, rpg.worldTier, spec.obstacles, {
            minX: 100,
            maxX: (getClosedSeal()?.x ?? spec.width) - 60,
            minY: 110,
            maxY: spec.height - 90,
          });
          cozyAudio.playBearHuff();
          return;
        }
        // Rears up on the spot, then stomps
        bear.charge = { from: { x: bear.x, y: bear.y }, to: { x: bear.x, y: bear.y }, elapsedSec: 0, windupSec: BEAR_SLAM.windupSec, dashSec: 0.05 };
        spawnBossTelegraph({
          mob: bear,
          x: bear.x,
          y: bear.y,
          radius: BEAR_SLAM.radius,
          duration: BEAR_SLAM.windupSec,
          damage: computeBossDamage(bear, BEAR_SLAM.damage, rpg.worldTier),
          label: 'Grumblepaw Ground Slam',
          color: 0xe2b06a,
        });
        const waveDamage = Math.round(computeBossDamage(bear, BEAR_SLAM.waveDamage, rpg.worldTier) * getTierCfg().groundAttackMult);
        shockwaves.push(...createSlamWaves(bear.id, bear, rpg.worldTier, waveDamage));
      }

      /** A charging boss met a pillar: it loses the rest of its charges and sees stars. */
      function dazeFromCrash(bear: MobEntity) {
        const isCrab = bear.kind === 'gilded_dredge_crab' || bear.kind === 'captain_clackclaw';
        bear.dazed = true;
        bear.chainedCharges = 0;
        // Flat on his back, the shell covers nothing
        bear.shellTimer = 0;
        bear.staggerTimer = getBearPace(rpg.worldTier).dazedSec;
        heroState.screenShake = Math.max(heroState.screenShake, 13);
        spawnRing(bear.x, bear.y - 20, 120, 0xffd75c, 0.5);
        for (let i = 0; i < 6; i++) spawnDustPuff(bear.x + (i - 2.5) * 16, bear.y + (i % 2) * 10);
        spawnFloatingText(bear.x, bear.y - 150, isCrab ? 'FLIPPED OVER!' : 'BONK! DAZED!', '#ffd75c', true);
        cozyAudio.playRattleSlamImpact();
        setStatus(
          isCrab
            ? `💫 ${bear.name.replace('★ ', '')} is stuck on his back! Get him while his belly shows!`
            : '💫 He hit the pillar! Get him while he is seeing stars!',
        );
      }

      /** Act 2 mini-bosses take turns between their two moves. True when it is the second move's turn. */
      function takeSecondMove(mob: MobEntity): boolean {
        const second = mob.rushNext === true;
        mob.rushNext = !second;
        return second;
      }

      function startScuttle(crab: MobEntity) {
        const room = ALL_INTERIOR_SPECS.barnacle_vault;
        crab.charge = planScuttle(crab, heroState, rpg.worldTier, room.obstacles, {
          minX: 100,
          maxX: room.width - 60,
          minY: 110,
          maxY: room.height - 90,
        });
        cozyAudio.playTelegraphWarn();
      }

      /** Warns of each spot, and keeps the boss in place until the first one lands. */
      function strikeGround(mob: MobEntity, spots: readonly GroundSpot[], attack: { damage: number; label: string; color: number; slowSec?: number }) {
        const here = { x: mob.x, y: mob.y };
        mob.charge = { from: here, to: here, elapsedSec: 0, windupSec: Math.min(...spots.map((s) => s.landsAtSec)), dashSec: 0.05 };
        const room = getAreaDimensions(currentArea);
        for (const s of spots) {
          if (s.x < 60 || s.y < 60 || s.x > room.width - 60 || s.y > room.height - 60) continue;
          spawnBossTelegraph({
            mob,
            x: s.x,
            y: s.y,
            radius: s.radius,
            duration: s.landsAtSec,
            appearsAtSec: s.appearsAtSec,
            damage: computeBossDamage(mob, attack.damage, rpg.worldTier),
            label: attack.label,
            color: attack.color,
            slowSec: attack.slowSec,
          });
        }
      }

      function onMarcusPhase(mob: MobEntity) {
        const phase = MARCUS_PHASES[mob.bossPhase ?? 1];
        hitStopSec = Math.max(hitStopSec, 0.055);
        heroState.screenShake = Math.max(heroState.screenShake, 12);
        mob.specialCooldown = Math.max(mob.specialCooldown, 3.5);
        mob.phaseMoveCooldown = 1.6;
        if (mob.bossPhase === 2) {
          for (const base of createMarcusHatchlings(mob.x, mob.y, mob.nativeLevel ?? mob.level)) {
            const h = scaleMobForWorldTier(base, rpg.level, rpg.worldTier, rng);
            activeArea.mobs.push(h);
            attachMobVisual(h);
            spawnRing(h.x, h.y, 48, 0x89f062, 0.35);
          }
        }
        spawnRing(mob.x, mob.y - 20, 145, 0xff5a3d, 0.55);
        spawnFloatingText(mob.x, mob.y - 145, phase.banner, '#ffcf5c', true);
        cozyAudio.playGateUnseal();
        setStatus(phase.status);
      }

      function spawnBossTelegraph(params: {
        mob: MobEntity;
        x: number;
        y: number;
        radius: number;
        duration: number;
        appearsAtSec?: number;
        damage: number;
        maxHpPctDamage?: number;
        followSource?: boolean;
        isRattleEnrage?: boolean;
        slowSec?: number;
        tracksHero?: boolean;
        /** Overrides the World Tier's own lock time. */
        lockSec?: number;
        label: string;
        color: number;
      }) {
        const lockSec = params.lockSec ?? getTierCfg().trackLockSec;
        const graphic = new Graphics();
        telegraphLayer.addChild(graphic);
        if (params.isRattleEnrage) cozyAudio.playMarcusEnrageRattle(params.duration);
        else cozyAudio.playTelegraphWarn();
        telegraphs.push({
          data: {
            id: `tel-${Date.now()}-${Math.floor(rng() * 9999)}`,
            sourceMobId: params.mob.id,
            x: params.x,
            y: params.y,
            radius: params.radius,
            elapsed: 0,
            duration: params.duration,
            appearsAtSec: params.appearsAtSec,
            damage: Math.round(params.damage * getTierCfg().groundAttackMult),
            maxHpPctDamage: params.maxHpPctDamage,
            followSource: params.followSource,
            isRattleEnrage: params.isRattleEnrage,
            slowSec: params.slowSec,
            trackUntilSec:
              params.tracksHero && lockSec !== null ? Math.max(0, params.duration - lockSec) : undefined,
            label: params.label,
            color: params.color,
          },
          graphic,
        });
      }

      function payForVows() {
        const win = getVowRanks() && rpg.vows ? winWithVows(rpg.vows, activeAct) : null;
        if (!win) return;
        rpg.vows = win.vows;
        rpg.hearthDust += win.dust;
        rpg.keepsakes += win.keepsakes;
        const done = win.shelf.map((id) => VOW_SHELF.find((s) => s.id === id)!.name);
        spawnFloatingText(heroState.x, heroState.y - 160, `🏮 ${win.lanterns} ${win.lanterns === 1 ? 'vow' : 'vows'} kept! +${win.dust} Dust${win.keepsakes > 0 ? ` · +${win.keepsakes} 🎗️` : ''}`, '#ffcf8a', true);
        // Once the boss's own news has been read
        setTimeout(() => setStatus(`🏮 ${win.isBest ? `Your best in this act: ${win.lanterns} lanterns.` : `${win.lanterns} lanterns, all the way.`}${done.length > 0 ? ` Done from the shelf: ${done.join(', ')}.` : ''}`), 4200);
      }

      /** Lighting vows starts the act over, so nobody makes an easy start of it. Putting them out does not. */
      function setVows(ranks: VowRanks) {
        const before = rpg.vows ?? createVowState();
        if (!isShrineAwake(rpg, activeAct) || distance(heroState, ACT_HOMES[activeAct].vowShrine) > 260) return;
        rpg.vows = lightVows(before, activeAct, ranks);
        const lanterns = countLanterns(rpg.vows.lit[activeAct]);
        cozyAudio.playWaystoneLight();
        if (lanterns > 0) {
          resetRun(`🏮 ${lanterns} ${lanterns === 1 ? 'lantern burns' : 'lanterns burn'}: ${describeVows(rpg.vows.lit[activeAct]!)}. A new run of Act ${activeAct} begins.`);
          return;
        }
        putVowsOut(before);
        setStatus('🏮 The lanterns go out. The road is just the road again.');
        persist();
        pushHud();
      }

      function putVowsOut(before: VowState) {
        rpg.vows = lightVows(before, activeAct, {});
        const inAct = Object.entries(areas).filter(([id]) => getActOfArea(id as AreaId) === activeAct && !['deep_kettle', 'boss_rush', 'map_scroll', 'player_cottage', 'steeped_pasture'].includes(id));
        stretchHealth(inAct.map(([, a]) => a), 1 / getVowHpMult(before.lit[activeAct]));
        heroState.flaskCharges = Math.min(heroState.flaskCharges, getMaxSips());
      }

      function checkRunClear() {
        if (activeAct === 3) {
          const coastMobs = getActRunMobs(areas, 3).filter(countsForRun);
          if (coast.clearRewarded || coastMobs.length === 0 || coastMobs.some((m) => m.alive)) return;
          coast.clearRewarded = true;
          rpg.runsCleared += 1;
          rpg.hearthDust += 60;
          rpg.sunkenBrass += 20;
          grantRandomRune('Act 3 Clear Rune');
          countJob('clear_run');
          cozyAudio.playLevelUp();
          spawnRing(heroState.x, heroState.y - 20, 175, 0xffc46a, 0.78);
          spawnFloatingText(heroState.x, heroState.y - 135, '★ THE COAST IS CLEAR! +60 Dust · +20 Brass', '#ffe27a', true);
          const bonusItem = rollGear({
            itemLevel: Math.max(ACT_HOMES[3].gearFrom.clear, rpg.level + 1),
            classId: rpg.classId,
            tier: 'actboss',
            actNumber: 3,
            magicFind: getStats().magicFind,
            epicChanceMult: getTierCfg().epicChanceMult,
            rng,
            idSeed: `clear-a3-${Date.now()}-${lootSeq++}`,
            sourceLabel: 'Act 3 100% Cleared',
          });
          spawnGroundLoot(bonusItem, heroState.x + 28, heroState.y);
          setStatus('★ Every foe on the open coast is beaten! Click ↻ New Run anytime for fresh foes!');
          persist();
          return;
        }
        if (activeAct === 2) {
          if (act2RunClearRewarded) return;
          const allAct2 = getActRunMobs(areas, 2).filter(countsForRun);
          if (allAct2.length > 0 && allAct2.every((m) => !m.alive)) {
            act2RunClearRewarded = true;
            rpg.runsCleared += 1;
            rpg.hearthDust += 50;
            rpg.sunkenBrass += 15;
            grantRandomRune('Act 2 Clear Rune');
            countJob('clear_run');
            cozyAudio.playLevelUp();
            spawnRing(heroState.x, heroState.y - 20, 175, 0x6ff5dd, 0.78);
            spawnFloatingText(heroState.x, heroState.y - 135, '★ ACT 2 100% CLEARED! +50 Dust · +15 Brass', '#6ff5dd', true);
            const bonusItem = rollGear({
              itemLevel: Math.max(18, rpg.level + 1),
              classId: rpg.classId,
              tier: 'actboss',
              actNumber: 2,
              magicFind: getStats().magicFind,
              epicChanceMult: getTierCfg().epicChanceMult,
              rng,
              idSeed: `clear-a2-${Date.now()}-${lootSeq++}`,
              sourceLabel: 'Act 2 100% Cleared',
            });
            spawnGroundLoot(bonusItem, heroState.x + 28, heroState.y);
            setStatus('★ 100% Act 2 + All Sunken Dungeons Cleared! Click ↻ New Run anytime for fresh foes!');
            persist();
          }
          return;
        }
        if (runClearRewarded) return;
        const allMobs = getAllRunMobs(areas).filter(countsForRun);
        if (allMobs.length > 0 && allMobs.every((m) => !m.alive)) {
          runClearRewarded = true;
          rpg.runsCleared += 1;
          rpg.hearthDust += 30;
          countJob('clear_run');
          cozyAudio.playLevelUp();
          spawnRing(heroState.x, heroState.y - 20, 160, 0xffe27a, 0.75);
          spawnFloatingText(heroState.x, heroState.y - 135, '★ ACT 1 100% CLEARED! +30 Dust', '#ffe27a', true);
          const bonusItem = rollGear({
            itemLevel: Math.max(4, rpg.level + 1),
            classId: rpg.classId,
            tier: 'actboss',
            magicFind: getStats().magicFind,
            epicChanceMult: getTierCfg().epicChanceMult,
            rng,
            idSeed: `clear-${Date.now()}-${lootSeq++}`,
            sourceLabel: 'Act 1 100% Cleared',
          });
          spawnGroundLoot(bonusItem, heroState.x + 28, heroState.y);
          setStatus('★ 100% Act 1 + All 3 Dungeons Cleared! Click ↻ New Run whenever you want fresh foes!');
          persist();
        }
      }

      /** Sends every living foe of a kind running. Runaways are not kills, so they leave the run tally. */
      function scatterFoes(kind: MobEntity['kind'], summonsOnly = false): number {
        const fled = new Set<string>();
        for (const mob of activeArea.mobs) {
          if (!mob.alive || mob.kind !== kind || (summonsOnly && !mob.isSummon)) continue;
          mob.alive = false;
          fled.add(mob.id);
          removeTelegraphsFrom(mob.id);
          const vis = mobVisuals.get(mob.id);
          if (!vis) continue;
          mobVisuals.delete(mob.id);
          if (vis.mound) vis.mound.visible = false;
          vis.sprite.visible = true;
          const nameplate = [vis.label, vis.hpBarBg, vis.hpBarFill, vis.markRing];
          fleeingMobs.push(createFleeingMob({ container: vis.container, shadow: vis.shadow, nameplate }, heroState));
        }
        activeArea.mobs = activeArea.mobs.filter((m) => !fled.has(m.id));
        return fled.size;
      }

      /** Each act's gate, and who sleeps on it. */
      const getGate = () =>
        activeAct === 3
          ? { name: 'Lighthouse Gate', x: LIGHTHOUSE_GATE_X, y: LIGHTHOUSE_GATE_Y, color: 0xffc46a, keeperId: '', keeper: '' }
          : activeAct === 2
          ? { name: 'Belfry Gate', x: BELFRY_GATE_X, y: BELFRY_GATE_Y, color: 0x6ff5dd, keeperId: ADMIRAL_ID, keeper: 'Admiral Billowbeak' }
          : { name: 'Serpent Gate', x: SERPENT_GATE_X, y: SERPENT_GATE_Y, color: 0xff7847, keeperId: HONEY_BADGER_ID, keeper: 'the Honey Badger' };

      function touchGate() {
        const quest = getQuestState();
        if (quest.gateUnsealed) return;
        const gate = getGate();
        if (Math.abs(heroState.x - gate.x) > 190 || Math.abs(heroState.y - gate.y) > 210) {
          heroState.moveTarget = { x: gate.x - 60, y: gate.y };
          setStatus(`Walking to the ${gate.name}... (press E when near)`);
          pushHud();
          return;
        }
        const keeper = activeArea.mobs.find((m) => m.id === gate.keeperId);
        if (!quest.gateReady || !keeper) {
          cozyAudio.playTelegraphWarn();
          setStatus(`🔒 ${gate.name} sealed! To open it, ${describeGateNeeds(quest, activeAct)}.`);
          spawnRing(gate.x, heroState.y, 48, gate.color, 0.35);
        } else if (!keeper.dormant) {
          setStatus(`🔒 The gate will not budge while ${gate.keeper} is up!`);
        } else if (activeAct === 2) {
          clearHostileBolts();
          admiralFight.wake(keeper);
        } else {
          disturbHoneyBadger(keeper);
        }
        pushHud();
      }

      /** They take a moment to remember themselves after he is beaten. */
      let roadQuietUntil = 0;
      /** Foes and tides along the road leave the hero and the Admiral to it. */
      const isAdmiralOnDeck = () =>
        currentArea === 'act2_overworld' &&
        (elapsed < roadQuietUntil || activeArea.mobs.some((m) => m.id === ADMIRAL_ID && m.alive && !m.dormant));
      const isBystander = (mob: MobEntity) => mob.kind !== 'admiral_pelican' && mob.kind !== 'deck_gull' && isAdmiralOnDeck();

      function disturbHoneyBadger(badger: MobEntity) {
        const spots = getAmbushSpots(heroState);
        const kits = createBadgerKits(badger.nativeLevel ?? badger.level).map((k) =>
          scaleMobForWorldTier(k, rpg.level, rpg.worldTier, rng),
        );
        for (const kit of kits) {
          activeArea.mobs.push(kit);
          attachMobVisual(kit);
        }
        badger.dormant = false;
        badger.enraged = false;
        const family: Array<[MobEntity, Vec2, number]> = [
          [badger, spots.mama, 0],
          [kits[0], spots.kits[0], -70],
          [kits[1], spots.kits[1], 70],
        ];
        for (const [mob, spot, offsetY] of family) {
          const from = { x: SERPENT_GATE_X - 20, y: SERPENT_GATE_Y + offsetY };
          const to = resolveMobPosition(spot, heroState);
          mob.x = from.x;
          mob.y = from.y;
          mob.homeX = to.x;
          mob.homeY = to.y;
          mob.aggroTimer = 14;
          mob.charge = { from, to: { x: to.x, y: to.y }, elapsedSec: 0, ...AMBUSH_DIG, burrow: true };
        }
        heroState.selectedMobId = badger.id;
        heroState.screenShake = 16;
        heroState.areaBanner = {
          title: 'YOU’VE DISTURBED THE HONEY BADGER!!',
          subtitle: 'She was having a lovely nap',
          timestamp: gameMs(),
          slam: true,
        };
        cozyAudio.playBadgerSnarl();
        setStatus('🦡 Watch the ground! When her mound stops, she erupts there.');
      }

      function onBadgerKitBeaten() {
        const mama = activeArea.mobs.find((m) => m.id === HONEY_BADGER_ID);
        if (!mama?.alive || mama.dormant || mama.enraged || !isBadgerEnraged(activeArea.mobs)) return;
        mama.enraged = true;
        spawnFloatingText(mama.x, mama.y - 128, 'NOW SHE CARES!', '#ff9a4d', true);
        spawnRing(mama.x, mama.y - 20, 110, 0xff7a33, 0.5);
        cozyAudio.playBadgerSnarl();
        setStatus('🦡 Mama is furious! She is faster, but takes more damage.');
      }

      /** Marcus's hatchlings lose their nerve, and the first victory rolls into the Act 1 ending. */
      function onMarcusSilenced() {
        bossJustFell = true;
        const fled = scatterFoes('rattling_hatchling');
        heroState.areaBanner = {
          title: 'Marcus De Rattlesnake is silenced',
          subtitle: fled > 0 ? 'His hatchlings scatter into the dark' : 'The sanctum falls quiet',
          timestamp: gameMs(),
        };
        if (!finale && isActEndedHere(1, currentArea)) finale = startFinale(1, rpg.act1FinaleSeen);
      }

      function onBarnacleKingBeaten() {
        bossJustFell = true;
        heroState.areaBanner = {
          title: 'The Old Barnacle King lets go of the lamp',
          subtitle: 'It turns on its own now, slow and steady',
          timestamp: gameMs(),
        };
        if (!finale && isActEndedHere(3, currentArea)) finale = startFinale(3, rpg.act3FinaleSeen);
      }

      /** Whoever a coast boss called up leaves with it. */
      function dismissAct3Helpers() {
        act3Fights.clear();
        raidMoves.clear();
        scatterFoes('coral_hermit_crab', true);
        for (const piece of activeArea.mobs.filter((m) => isAct3Piece(m.kind))) {
          piece.alive = false;
          removeTelegraphsFrom(piece.id);
          spawnRing(piece.x, piece.y - 20, 70, 0x9cf7d2, 0.4);
          const vis = mobVisuals.get(piece.id);
          mobVisuals.delete(piece.id);
          vis?.container.destroy({ children: true });
          vis?.shadow.destroy();
        }
        activeArea.mobs = activeArea.mobs.filter((m) => !isAct3Piece(m.kind));
      }

      function onBellkeeperSilenced() {
        bossJustFell = true;
        heroState.areaBanner = {
          title: 'The Bellkeeper Sentinel winds down',
          subtitle: 'The last toll fades, and no other follows',
          timestamp: gameMs(),
        };
        if (!finale && isActEndedHere(2, currentArea)) finale = startFinale(2, rpg.act2FinaleSeen);
      }

      /** Brings the hero and any unclaimed boss loot home for the fireside half of the ending. */
      function settleAtCampForFinale(act: ActId) {
        const camp = ACT_HOMES[act].pos;
        const home = getOutdoors(act);
        const spoils = { 1: areas.marcus_sanctum, 2: areas.sunken_belfry, 3: areas.great_lighthouse }[act].groundLootEntities.splice(0);
        spoils.forEach((loot, i) => {
          loot.x = camp.x - 130 + (i % 3) * 180;
          loot.y = camp.y + 115 + Math.floor(i / 3) * 44;
          home.groundLootEntities.push(loot);
        });
        heroState.hp = getStats().maxHp;
        heroState.flaskCharges = getMaxSips();
        heroState.flaskKillsTowardNext = 0;
        heroState.poisonDebuff = null;
        ultimateState = null;
        heroState.cooldowns.astral_hearthstorm = 0;
        heroState.cooldowns.supernova_cataclysm = 0;
        heroState.cooldowns.worldtree_titan = 0;
        heroState.areaBanner = null;
        enterArea(home.id, FINALE_SEATS[act].x, FINALE_SEATS[act].y, { silent: true });
        heroState.facing = -1;
        persist();
      }

      const getActLanterns = (act: ActId) => ({ 1: roadLanterns, 2: act2RoadLanterns, 3: coast.lanterns })[act];

      function onFinaleBeat(act: ActId, beat: FinaleBeatId, atCamp: boolean) {
        if (beat === 'fade' || finale?.again) {
          inputCtrl?.clearInputs();
          heroState.moveTarget = null;
          moveMarker.visible = false;
          toggleDrawerRef.current(null);
        }
        if (beat === 'lanterns') for (const lan of getActLanterns(act)) lan.lit = false;
        if (!atCamp && beat !== 'fade') settleAtCampForFinale(act);
        if (beat === 'rowan_thanks' || beat === 'orin_quiet') cozyAudio.playTeaBrew();
        if (beat === 'card') {
          if (act === 3) rpg.act3FinaleSeen = true;
          else if (act === 2) rpg.act2FinaleSeen = true;
          else rpg.act1FinaleSeen = true;
          cozyAudio.playLevelUp();
          persist();
        }
        pushHud();
      }

      function setFinale(next: FinaleState | null) {
        const prev = finale;
        if (!prev || next === prev) return;
        finale = next;
        if (!next) return;
        const prevBeat = getFinaleBeat(prev).id;
        const beat = getFinaleBeat(next).id;
        if (beat !== prevBeat) onFinaleBeat(next.act, beat, next.again || (prevBeat !== 'silenced' && prevBeat !== 'fade'));
      }

      function chooseEnding(next: ActEnding) {
        if (!finale || !canChooseEnding(finale)) return;
        const { act } = finale;
        setFinale(null);
        if (next === 'stay') {
          setStatus('🍵 Nowhere to be. This run is just as you left it.');
          pushHud();
          return;
        }
        // Either way this run is left behind, so the boss's spoils come along instead of staying on the ground
        for (const loot of [...groundLoots]) pickupGroundLoot(loot.entity.id);
        if (next === 'travel') travelToAct(act === 1 ? 2 : act === 2 ? 3 : 1);
        else if (act === 3) resetRun('🌊 A fresh run along the Amber Tidecoast. The tide took everything back.');
        else if (act === 2) resetRun('🔔 A fresh run through the Sunken Lantern Ruins. Someone has wound the clock again.');
        else resetRun('🌲 A fresh run through Misty Pinewood. Marcus is back, and he remembers you.');
      }

      function clearHostileBolts() {
        for (let i = projectiles.length - 1; i >= 0; i--) {
          if (!projectiles[i].targetHero) continue;
          projectiles[i].graphic.destroy();
          projectiles.splice(i, 1);
        }
      }

      function updateFinale(dt: number) {
        if (bossJustFell) {
          bossJustFell = false;
          heroState.poisonDebuff = null;
          clearHostileBolts();
        }
        stepFleeingMobs(fleeingMobs, dt);
        // Beat the Bellkeeper before this scene existed, or closed the game on him
        if (!finale && rpg.act2Completed && !rpg.act2FinaleSeen && !onTitleRef.current && currentArea === 'act2_overworld' && distance(heroState, DRY_PIER_POS) < 220) {
          finale = startFinaleLate(2);
        }
        if (!finale) return;

        const before = finale;
        setFinale(stepFinale(before, dt));
        if (!finale || !isFinaleLocked(finale) || finale.again) return;

        const lanterns = getActLanterns(finale.act);
        const shouldBurn = new Set(getFinaleLitLanterns(finale, lanterns));
        const waking = lanterns.filter((l) => !l.lit && shouldBurn.has(l.id));
        for (const lan of waking) {
          lan.lit = true;
          spawnRing(lan.x, lan.y - 20, 64, 0xffd269, 0.5);
        }
        if (waking.length > 0) cozyAudio.playLanternIgnite();

        if (getFinaleBeat(finale).id === 'bell' && countBellTolls(before.elapsedSec, finale.elapsedSec) > 0) {
          cozyAudio.playDistantBell();
        }
        if (getFinaleBeat(finale).id === 'lighthouse' && countLightSweeps(before.elapsedSec, finale.elapsedSec) > 0) cozyAudio.playFoghorn();
      }

      function triggerVeyraSplit(veyra: MobEntity) {
        veyra.veyraSplits = (veyra.veyraSplits ?? 0) + 1;
        // Drop any ink still coming, or it would pull her back to where she stood
        veyra.charge = undefined;
        removeTelegraphsFrom(veyra.id);
        // Clear any leftover copies before spawning fresh mirrors
        for (const old of activeArea.mobs.filter((m) => m.kind === 'veyra_illusion')) {
          old.alive = false;
          const vis = mobVisuals.get(old.id);
          mobVisuals.delete(old.id);
          vis?.container.destroy({ children: true });
          vis?.shadow.destroy();
        }
        activeArea.mobs = activeArea.mobs.filter((m) => m.kind !== 'veyra_illusion');

        const { realPos, illusions } = createVeyraIllusions(
          { x: veyra.homeX, y: veyra.homeY },
          veyra.nativeLevel ?? veyra.level,
          Math.floor(rng() * 999),
        );
        veyra.x = realPos.x;
        veyra.y = realPos.y;
        // Lose the lock, or the next cast finds the real one without looking
        if (heroState.selectedMobId === veyra.id) heroState.selectedMobId = null;
        spawnRing(veyra.x, veyra.y - 20, 120, 0x9b8cff, 0.5);
        for (const copy of illusions) {
          const scaled = scaleMobForWorldTier(copy, rpg.level, rpg.worldTier, rng);
          activeArea.mobs.push(scaled);
          attachMobVisual(scaled);
          spawnRing(scaled.x, scaled.y - 20, 100, 0xc97dff, 0.45);
        }
        cozyAudio.playPortalEnter();
        spawnFloatingText(veyra.x, veyra.y - 135, '🪞 MIRROR SPLIT!', '#d9b5ff', true);
        setStatus('🪞 Veyra split into 3! Strike the DIM-LANTERN real Archivist to shatter her mirrors!');
      }

      function shatterVeyraIllusions(veyra: MobEntity) {
        let count = 0;
        for (const m of activeArea.mobs) {
          if (m.kind === 'veyra_illusion' && m.alive) {
            m.alive = false;
            count += 1;
            spawnRing(m.x, m.y - 20, 75, 0xc97dff, 0.35);
            const vis = mobVisuals.get(m.id);
            mobVisuals.delete(m.id);
            vis?.container.destroy({ children: true });
            vis?.shadow.destroy();
          }
        }
        if (count > 0) {
          activeArea.mobs = activeArea.mobs.filter((m) => m.kind !== 'veyra_illusion');
          veyra.dazed = true;
          veyra.staggerTimer = VEYRA_ILLUSION_DAZE_SEC;
          cozyAudio.playDefeatChime();
          spawnFloatingText(veyra.x, veyra.y - 140, 'MIRRORS SHATTERED! DAZED!', '#ffe27a', true);
          setStatus('💫 Found the real Archivist Veyra! Her mirrors shattered — burn her while Dazed!');
        }
      }

      function onBellkeeperPhase(boss: MobEntity, phase: 2 | 3) {
        hitStopSec = Math.max(hitStopSec, 0.055);
        boss.specialCooldown = Math.max(boss.specialCooldown, 2.4);
        cozyAudio.playDistantBell();
        heroState.screenShake = Math.max(heroState.screenShake, 14);
        if (phase === 2) {
          const pylons = createChimePylons({ x: boss.homeX - 40, y: boss.homeY }, boss.nativeLevel ?? boss.level);
          for (const p of pylons) {
            const scaled = scaleMobForWorldTier(p, rpg.level, rpg.worldTier, rng);
            activeArea.mobs.push(scaled);
            attachMobVisual(scaled);
            spawnRing(scaled.x, scaled.y - 20, 96, 0x6ff5dd, 0.55);
          }
          spawnFloatingText(boss.x, boss.y - 165, '🔔 PHASE 2 · CHIME PYLONS!', '#6ff5dd', true);
          setStatus('🔔 Phase 2: Shatter the 3 tethered Sunken Chime Pylons to break Bellkeeper’s 50% shield!');
        } else {
          triggerBellkeeperShockwave(boss.x, boss.y);
          const wisps = createBellChimeWisps({ x: boss.x, y: boss.y }, boss.nativeLevel ?? boss.level);
          for (const w of wisps) {
            const scaled = scaleMobForWorldTier(w, rpg.level, rpg.worldTier, rng);
            activeArea.mobs.push(scaled);
            attachMobVisual(scaled);
            spawnRing(scaled.x, scaled.y - 16, 70, 0xffe27a, 0.45);
          }
          const waveDmg = Math.round(computeBossDamage(boss, ACT2_BOSS_DAMAGE.bellkeeper_sentinel.special, rpg.worldTier) * getTierCfg().groundAttackMult);
          shockwaves.push(...createBellTollWaves(boss.id, boss, rpg.worldTier, 2, waveDmg, 'Bell Toll'));
          boss.overheatedTimer = 6.0;
          spawnFloatingText(boss.x, boss.y - 165, '🔔 PHASE 3 · THE GREAT PEAL!', '#ffe27a', true);
          setStatus('🔔 Phase 3: THE GREAT PEAL! Hop the double Toll Rings & burn his Overheated Core!');
        }
      }

      /** A star on the side the hero stands on. Only heavy hits shake the screen, or a quick hero would never see it still. */
      function showHit(mob: MobEntity, level: HitLevel, isCrit: boolean) {
        const away = distance(mob, heroState) || 1;
        const reach = mob.isElite ? 30 : 16;
        hitFeel.strike(
          mob.x + ((heroState.x - mob.x) / away) * reach,
          mob.y - (mob.isElite ? 46 : 26) + ((heroState.y - mob.y) / away) * reach * 0.5,
          level,
          isCrit ? 0xffdc5e : 0xfff2d6,
        );
        if (level >= 2) heroState.screenShake = Math.max(heroState.screenShake, level === 3 ? 6 : 2.5);
        if (level === 3 && elapsed - lastHitStopAt > 0.4) {
          lastHitStopAt = elapsed;
          hitStopSec = Math.max(hitStopSec, 0.03);
        }
      }

      function applyDamageToMob(mob: MobEntity, rawAmount: number, isCrit: boolean, spellId?: SpellId, skipProc = false) {
        if (!mob.alive || isLeftInPeace(mob)) return;
        const stats = getStats();
        const tierCfg = getTierCfg();
        const markMult = (mob.lanternMarkTimer ?? 0) > 0 ? 1.2 : 1.0;
        const rageMult = mob.enraged ? BADGER_RAGE.damageTakenMult : 1;
        const dazedMult = mob.dazed ? BEAR_DAZED_DAMAGE_MULT : 1;
        const mossPlateMult =
          mob.kind === 'clockwork_mosskeeper'
            ? (mob.overheatedTimer ?? 0) > 0
              ? MOSSKEEPER_OVERHEAT_MULT
              : mob.plated !== false
                ? MOSSKEEPER_PLATED_MULT
                : 1
            : 1;
        const crabShellMult = (mob.shellTimer ?? 0) > 0 ? DREDGE_SHELL_DR_MULT : 1;
        const hasLivePylons =
          mob.kind === 'bellkeeper_sentinel' &&
          activeArea.mobs.some((m) => m.kind === 'chime_pylon' && m.alive);
        const bellPylonMult = hasLivePylons
          ? BELLKEEPER_PYLON_DR_MULT
          : mob.kind === 'bellkeeper_sentinel' && (mob.overheatedTimer ?? 0) > 0
            ? BELLKEEPER_OVERHEAT_MULT
            : 1;
        const grumbleMult =
          stats.passives.has('grumble_crush') &&
          (mob.dazed || (mob.staggerTimer ?? 0) > 0 || (mob.lanternMarkTimer ?? 0) > 0)
            ? 1.25
            : 1;
        const amberRuneMult =
          stats.runes.has('amberfang') &&
          (mob.dazed || (mob.overheatedTimer ?? 0) > 0 || (mob.lanternMarkTimer ?? 0) > 0)
            ? 1.18
            : 1;
        const overdriveMult = overdriveTimer > 0 ? 1.15 : 1;
        const crumbMult = crumbBuffTimer > 0 ? 1.15 : 1;
        const titanPowerMult = ultimateState?.spellId === 'worldtree_titan' ? 1.45 : 1;
        const ultimateMult = getUltimateDamageMult(mob, spellId !== undefined && SPELL_MAP[spellId].isUltimate === true);
        const amount = Math.max(
          1,
          Math.round(
            rawAmount *
              markMult *
              rageMult *
              dazedMult *
              mossPlateMult *
              crabShellMult *
              bellPylonMult *
              grumbleMult *
              amberRuneMult *
              overdriveMult *
              crumbMult *
              titanPowerMult *
              ultimateMult *
              getTraitDamageTakenMult(mob, activeArea.mobs) *
              (isCurled(mob) ? HEDGEHOG_CURLED_TAKEN_MULT : 1) *
              frontierFights.getTakenMult(mob) *
              admiralFight.getTakenMult(mob) *
              act3Fights.getTakenMult(mob) *
              ((mob.openTimer ?? 0) > 0 ? BITE.openMult : 1) *
              gearPowers.getDamageMult(mob) *
              spellTwists.getDamageMult(mob) *
              devTuning.damageMult,
          ),
        );
        // Log hit into rolling Live DPS Meter
        const hitLevel = getHitLevel(amount, getUsualHit(getSpellsForClass(rpg.classId)[0], getUnlockedSpellRank(rpg.level), stats.power));
        if (spellId) cozyAudio.playHit(isCrit, hitLevel);
        const hitNow = gameMs();
        if (damageLog.length > 0 && hitNow - damageLog[damageLog.length - 1].timestampMs > 6000) {
          damageLog = [];
        }
        damageLog.push({ timestampMs: hitNow, amount, spellId });
        if (damageLog.length > 600) damageLog.shift();

        if (mob.isDummy) {
          mob.hp = mob.maxHp;
          mob.hitFlash = 0.24;
          showHit(mob, hitLevel, isCrit);
          spawnFloatingText(mob.x, mob.y - 78, `${amount}`, isCrit ? '#ffd452' : '#fff2d6', isCrit, HIT_TEXT_SIZE[hitLevel]);
          if (!skipProc && isCrit && stats.passives.has('rattle_shockwave')) {
            spawnRing(mob.x, mob.y - 20, 125, 0xffe066, 0.32);
          }
          if (!skipProc && spellId) {
            const pRes = advanceClassProc(classProc, { kind: 'spell_hit', spellId, isCrit });
            classProc = pRes.next;
            if (pRes.justIgnited) {
              cozyAudio.playProcIgnite();
              spawnFloatingText(heroState.x, heroState.y - 124, CLASS_PROC_META[rpg.classId].readyBanner, '#ffe48a', true);
            }
          }
          return;
        }

        if (isBurrowed(mob)) {
          if (!skipProc) spawnFloatingText(mob.x, mob.y - 48, 'Underground!', '#e6c49a', false);
          return;
        }
        if (isBystander(mob)) {
          if (!skipProc) spawnFloatingText(mob.x, mob.y - 78, '🫡 Saluting', '#bfe3ff', false);
          return;
        }
        if (mob.scattered) {
          if (!skipProc) spawnFloatingText(mob.x, mob.y - 58, 'Pop the slimelings!', '#9cf7d2', false);
          return;
        }
        if (isBehindSeal(mob)) {
          spawnFloatingText(mob.x, mob.y - 78, 'Sealed', '#ffe9a8', false);
          return;
        }

        if (mob.asleep) wakeBear(mob);

        let phaseChanged = false;
        let slimeBursts = false;
        let veyraSplitsNow = false;
        let bellEnteredPhase: 2 | 3 | null = null;
        let kingEnteredPhase: 2 | 3 | null = null;
        if (mob.kind === 'marcus_rattlesnake') {
          const before = mob.bossPhase ?? 1;
          const hit = applyMarcusHit(mob.hp, mob.maxHp, before, amount);
          mob.hp = hit.hp;
          mob.bossPhase = hit.phase;
          phaseChanged = hit.phase !== before;
        } else if (mob.kind === 'elder_bramble_slime') {
          const hit = applySlimeHit(mob.hp, mob.maxHp, mob.splits ?? 0, amount);
          mob.hp = hit.hp;
          slimeBursts = hit.splits;
        } else if (mob.kind === 'archivist_veyra') {
          if (activeArea.mobs.some((m) => m.kind === 'veyra_illusion' && m.alive)) {
            shatterVeyraIllusions(mob);
          }
          const hit = applyVeyraHit(mob.hp, mob.maxHp, mob.veyraSplits ?? 0, amount);
          mob.hp = hit.hp;
          veyraSplitsNow = hit.triggersSplit;
        } else if (mob.kind === 'bellkeeper_sentinel') {
          const before = mob.bossPhase ?? 1;
          const hit = applyBellkeeperHit(mob.hp, mob.maxHp, before, amount);
          mob.hp = hit.hp;
          mob.bossPhase = hit.nextPhase;
          bellEnteredPhase = hit.enteredPhase;
        } else if (mob.kind === 'old_barnacle_king') {
          const hit = applyBarnacleKingHit(mob.hp, mob.maxHp, mob.hp, amount);
          mob.hp = hit.hp;
          mob.bossPhase = hit.phase;
          kingEnteredPhase = hit.enteredPhase;
        } else {
          mob.hp = Math.max(0, mob.hp - amount);
        }
        mob.hitFlash = HIT_FLASH_SEC[hitLevel];
        mob.hitLevel = hitLevel;
        if (spellId) showHit(mob, hitLevel, isCrit);
        alertMob(mob, 9.0);
        if (mob.hp > 0) {
          southFights.onHit(mob);
          frontierFights.onHit(mob, amount);
          admiralFight.onHit(mob);
          act3Fights.onHit(mob);
          if (!skipProc) raidMoves.onHit(mob);
          if (kingEnteredPhase) act3Fights.onKingPhase(mob, kingEnteredPhase);
        }

        // Pack-Link Aggro: alerting a mob pulls nearby packmates!
        if (!skipProc) {
          for (const buddy of activeArea.mobs) {
            if (
              buddy.alive &&
              isMobActiveForTea(buddy) &&
              !isBystander(buddy) &&
              buddy.id !== mob.id &&
              buddy.aggroTimer <= 0 &&
              !ignoresBeginner(buddy.kind, rpg.level) &&
              distance(mob, buddy) <= PACK_LINK_RADIUS
            ) {
              alertMob(buddy, 8.5);
            }
          }
        }

        if (phaseChanged) onMarcusPhase(mob);
        if (slimeBursts) splitSlime(mob);
        if (veyraSplitsNow) triggerVeyraSplit(mob);
        if (bellEnteredPhase) onBellkeeperPhase(mob, bellEnteredPhase);

        const dx = mob.x - heroState.x;
        const dy = mob.y - heroState.y;
        const len = Math.hypot(dx, dy) || 1;
        const kbMult = isUnshakeable(mob) ? 0 : mob.tier === 'actboss' ? 0.22 : 1.0;
        mob.knockVx = (dx / len) * HIT_PUSH[hitLevel] * kbMult;
        mob.knockVy = (dy / len) * HIT_PUSH[hitLevel] * kbMult;

        spawnFloatingText(
          mob.x,
          mob.y - (mob.tier === 'actboss' ? 105 : 68),
          `${amount}`,
          isCrit ? '#ffd452' : (mob.lanternMarkTimer ?? 0) > 0 ? '#9cf7e6' : '#fff2d6',
          isCrit,
          HIT_TEXT_SIZE[hitLevel],
        );

        if (!skipProc) {
          if (isCrit && spellId && (SPELL_MAP[spellId].hotkey === '1' || SPELL_MAP[spellId].hotkey === '2')) gearPowers.onSiphon(mob, amount);
          if (
            (spellId === 'ember_strike' || spellId === 'hearthbolt' || spellId === 'cinder_dart' || spellId === 'oak_cleave') &&
            stats.passives.has('venom_fang')
          ) {
            mob.poisonBurnTimer = 4.0;
            mob.poisonBurnTick = 0.9;
          }
          if (isCrit && stats.passives.has('rattle_shockwave')) {
            spawnRing(mob.x, mob.y - 20, 125, 0xffe066, 0.32);
            const shockDmg = Math.max(4, Math.round(amount * 0.35));
            for (const other of activeArea.mobs) {
              if (other.alive && isMobActiveForTea(other) && other.id !== mob.id && distance(mob, other) <= 125) {
                applyDamageToMob(other, shockDmg, false, undefined, true);
              }
            }
          }
          if (isCrit && stats.runes.has('bellstrike')) {
            spawnRing(mob.x, mob.y - 20, 120, 0xffe27a, 0.35);
            const chimeDmg = Math.max(5, Math.round(amount * 0.22));
            for (const other of activeArea.mobs) {
              if (other.alive && isMobActiveForTea(other) && other.id !== mob.id && distance(mob, other) <= 120) {
                applyDamageToMob(other, chimeDmg, false, undefined, true);
              }
            }
          }
          if (isCrit) gearPowers.onCrit(mob, amount);
          if (spellId) {
            const pRes = advanceClassProc(classProc, { kind: 'spell_hit', spellId, isCrit });
            classProc = pRes.next;
            if (pRes.justIgnited) {
              cozyAudio.playProcIgnite();
              spawnFloatingText(heroState.x, heroState.y - 124, CLASS_PROC_META[rpg.classId].readyBanner, '#ffe48a', true);
            }
          }
          if (isCrit && stats.passives.has('admiral_tricorne')) {
            heroState.hopCooldown = Math.max(0, heroState.hopCooldown - 0.4);
          }
          if (isCrit && stats.passives.has('clockwork_overdrive')) {
            overdriveTimer = 4.0;
          }
          if (stats.passives.has('veyra_mirror') && rng() < 0.25) {
            const mirrorDmg = Math.max(6, Math.round(amount * 0.38));
            spawnRing(mob.x, mob.y - 24, 56, 0x9b8cff, 0.28);
            applyDamageToMob(mob, mirrorDmg, false, undefined, true);
          }
          if (isCrit && stats.passives.has('bellkeeper_toll')) {
            spawnRing(mob.x, mob.y - 20, 145, 0x6ff5dd, 0.4);
            const tollDmg = Math.max(8, Math.round(amount * 0.32));
            for (const other of activeArea.mobs) {
              if (other.alive && isMobActiveForTea(other) && other.id !== mob.id && distance(mob, other) <= 145) {
                applyDamageToMob(other, tollDmg, false, undefined, true);
              }
            }
          }
        }

        // One of the extra hits above may have finished this foe already, and paid for it
        if (!mob.alive) return;

        // Pieces of a boss, not foes of their own: no XP, loot or kill credit
        if (mob.kind === 'slimeling' || mob.kind === 'veyra_illusion' || mob.kind === 'chime_pylon' || mob.kind === 'chime_wisp' || isAct3Piece(mob.kind)) {
          if (mob.hp > 0) return;
          spawnRing(mob.x, mob.y - 10, mob.kind === 'chime_pylon' ? 75 : 44, mob.kind === 'veyra_illusion' ? 0xc97dff : 0x9cf7d2, 0.34);
          if (mob.kind === 'slimeling') {
            cozyAudio.playSquelch(1.7);
            removeSlimeling(mob);
            return;
          }
          cozyAudio.playDefeatChime();
          mob.alive = false;
          const vis = mobVisuals.get(mob.id);
          mobVisuals.delete(mob.id);
          vis?.container.destroy({ children: true });
          vis?.shadow.destroy();
          activeArea.mobs = activeArea.mobs.filter((m) => m !== mob);
          if (isAct3Piece(mob.kind)) {
            removeTelegraphsFrom(mob.id);
            act3Fights.onPieceBroken(mob);
          }
          if (mob.kind === 'chime_pylon') {
            const left = activeArea.mobs.filter((m) => m.kind === 'chime_pylon' && m.alive).length;
            setStatus(
              left > 0
                ? `🔔 Chime Pylon shattered! (${left} remaining)`
                : '💥 All 3 Chime Pylons shattered! Bellkeeper Sentinel’s shield is DOWN!',
            );
          }
          if (heroState.selectedMobId === mob.id) {
            heroState.selectedMobId = selectNextTabTarget(heroState, activeArea.mobs.filter(isWorthTargeting), null);
          }
          return;
        }

        if (mob.hp <= 0) {
          mob.alive = false;
          mob.aggroTimer = 0;
          mob.lanternMarkTimer = 0;
          mob.charge = undefined;
          if (mob.isElite) hitStopSec = Math.max(hitStopSec, mob.tier === 'actboss' ? 0.085 : HIT_STOP_BOSS_DEFEAT_SEC);
          cozyAudio.playFoeFall(mob.isElite);
          combatJuice.spawnDeathPop(vfxLayer, groundLayer, mob.x, mob.y, mob.kind, mob.isElite);
          if (!mob.isDummy && !mob.isSummon) {
            rpg.housing = advanceGardenOnKill(getHousing(), 1);
            const seed = mob.eventId ? null : rollWildSeed(mob, activeAct, isNightfallHere(), furnitureRng);
            if (seed) {
              rpg.housing = addSeeds(getHousing(), seed, 1);
              spawnFloatingText(mob.x, mob.y - 112, `🌱 ${SEED_MAP[seed].icon} ${SEED_MAP[seed].name}!`, '#a8ffbc', true);
              setStatus(`🌱 ${mob.name} dropped ${SEED_MAP[seed].name}. Plant them in your garden: ripe in ${formatGrowTime(SEED_MAP[seed].growSec)}, also while you are away.`);
            }
          }
          const momRes = recordMomentumKill(momentum, elapsed);
          momentum = momRes.next;
          if (momRes.triggeredStreak) {
            cozyAudio.playMomentumChord(momRes.triggeredStreak);
            spawnFloatingText(heroState.x, heroState.y - 134, `⚡ MOMENTUM ×${momRes.triggeredStreak}!`, '#6ff5dd', true);
          }
          removeTelegraphsFrom(mob.id);
          if (mob.kind === 'marcus_rattlesnake') {
            mob.rattlingTimer = 0;
            cozyAudio.stopMarcusRattle();
            onMarcusSilenced();
          }

          southFights.onDefeated(mob);
          frontierFights.onDefeated(mob);
          admiralFight.onDefeated(mob);
          if (isAct3Boss(mob.kind)) dismissAct3Helpers();
          coast.onDefeated(mob);
          fightMeter.beat(mob.name);

          const seal = getSeal();
          if (seal && (mob.tier === 'normal' || mob.id === seal.guardianId) && getSealProgress(seal, activeArea.mobs).open) {
            if (interiorVisuals?.seal?.container.visible) {
              const areaSpec = ALL_INTERIOR_SPECS[currentArea as keyof typeof ALL_INTERIOR_SPECS];
              spawnRing(seal.x, areaSpec.height * 0.5, 150, 0xffd56b, 0.7);
              cozyAudio.playGateUnseal();
              setStatus(`🔓 The ${seal.label} withers. The way to the dungeon boss is open!`);
            }
          }

          if (stats.passives.has('dredge_shell')) {
            spawnRing(mob.x, mob.y - 18, 125, 0xffd56b, 0.38);
            const burstDmg = Math.round(28 + stats.power * 1.1);
            for (const other of activeArea.mobs) {
              if (other.alive && isMobActiveForTea(other) && other.id !== mob.id && distance(mob, other) <= 125) {
                applyDamageToMob(other, burstDmg, false, undefined, true);
              }
            }
          }

          // Act 2 Sunken Brass & Rune drops!
          const dropAct = getLootAct();
          if (dropAct >= 2) {
            const giftBrass = mob.tier === 'normal' ? 0 : getGiftPerks(rpg.storyQuests).bossBrass;
            const brassGain = (mob.tier === 'actboss' ? 25 : mob.tier === 'miniboss' ? 5 : 1) + giftBrass;
            rpg.sunkenBrass += brassGain;
            spawnFloatingText(mob.x, mob.y - 102, `+${brassGain} ⚙️ Brass`, '#ffe27a', mob.tier !== 'normal');
            if (mob.tier === 'actboss' || (mob.tier === 'miniboss' && rng() < (mob.wildRank ? 0.25 : 0.75)) || (mob.tier === 'normal' && rng() < 0.08)) {
              grantRandomRune(mob.tier === 'actboss' ? 'Bellkeeper Rune' : 'Rune Drop');
            }
          }

          spawnRing(mob.x, mob.y - 20, mob.tier === 'actboss' ? 120 : mob.isElite ? 78 : 56, 0xf7c96d, 0.55);
          cozyAudio.playDefeatChime();

          rpg.totalKills += 1;
          const beaten = countPetKill(rpg.pets ?? createPetState());
          rpg.pets = beaten.pets;
          if (rpg.stall) rpg.stall = countStallKill(rpg.stall, Date.now());
          if (beaten.finds) {
            const find = packParcel((['bait', 'seeds', 'timber', 'dust'] as const)[Math.floor(furnitureRng() * 4) % 4], WILD_SEEDS[activeAct][0]);
            Object.assign(rpg, putAway(rpg, find.goods));
            pets.cheer(find.text);
          }
          gearPowers.onKill();
          const nightKill = isNightfallHere();
          if (nightKill) {
            rpg.nightfallKills = (rpg.nightfallKills ?? 0) + 1;
            const bonusDust = mob.isElite ? 4 : 1;
            rpg.hearthDust += bonusDust;
          }
          const cqEvent =
            mob.tier === 'actboss' || (currentArea === 'deep_kettle' && isKettleBossFloor(kettleFloor) && mob.isElite)
              ? 'major_boss'
              : mob.tier === 'miniboss'
                ? 'miniboss'
                : 'kill';
          const cqRes = recordClassQuestEvent(rpg.classQuests, rpg.classId, cqEvent);
          rpg.classQuests = cqRes.next;
          if (cqRes.advancedNote) {
            cozyAudio.playWaystoneLight();
            setStatus(`⚔️ ${CLASS_ORIGIN_QUESTS[rpg.classId].title}: ${cqRes.advancedNote}`);
          }
          rpg.codex = recordCodexKill(rpg.codex, mob.kind);
          const since = fightSince.get(mob.id) ?? elapsed;
          const isUnhurt = lastHurtAt < since;
          const isDry = lastSipAt < since;
          if (mob.tier !== 'normal' && !mob.wildRank && !mob.isSummon) {
            const { codex, fresh, isBest } = noteBossWin(forgetFall(rpg.codex, mob.kind), { kind: mob.kind, tier: rpg.worldTier, sec: elapsed - since, isDry, isUnhurt });
            rpg.codex = codex;
            if (mob.tier === 'actboss') payForVows();
            if (mob.tier === 'actboss') lastActWin = { sec: elapsed - since, isBest, medals: codex.bossBook?.[mob.kind]?.medals ?? [] };
            if (isDry && !mob.eventId) countJob('dry_boss');
            const medals = BOSS_MEDALS.filter((m) => fresh.includes(m.id)).map((m) => `${m.icon} ${m.name}`);
            if (medals.length > 0) spawnFloatingText(mob.x, mob.y - 96, medals.join('  '), '#ffe27a', true);
            else if (isBest) spawnFloatingText(mob.x, mob.y - 96, `⏱ New best: ${formatFightTime(elapsed - since)}`, '#9be8ff', true);
          }
          noteDeeds(getFightDeeds(mob, rpg.worldTier, isUnhurt, Boolean(rpg.nightfallMode)));
          const filled = getPageJustFilled(rpg.codex, mob.kind);
          if (filled) {
            const inChapter = getChapterProgress(rpg.codex, filled.chapter);
            setStatus(inChapter.claimable ? '📖 A bestiary chapter is full! Claim it at the campfire (B).' : `📖 ${filled.name}: page full. Read it at the campfire (B).`);
          }
          if (mob.wildRank === 'named' && !mob.eventId) rpg.codex = recordNamedElite(rpg.codex, mob.id.replace(/^wild-(\d|deep)-/, ''));
          // Slaying foes shaves time off your 2-minute Ultimate cooldown! (-3s mob / -15s boss)
          const ultShave = mob.isElite ? 15 : 3;
          for (const ultId of ['astral_hearthstorm', 'supernova_cataclysm', 'worldtree_titan'] as const) {
            if ((heroState.cooldowns[ultId] ?? 0) > 0) {
              heroState.cooldowns[ultId] = Math.max(0, (heroState.cooldowns[ultId] ?? 0) - ultShave);
            }
          }
          countJob('slay_mobs');
          if (mob.tier === 'miniboss') countJob('defeat_miniboss');
          if (mob.kind === 'marcus_rattlesnake') countJob('defeat_marcus');
          if (mob.kind === 'bellkeeper_sentinel') countJob('defeat_bellkeeper');
          if (mob.kind === 'old_barnacle_king') countJob('defeat_king');
          if (mob.wildRank === 'named') countJob('beat_named');
          if (mob.isElite) rpg.bossKills += 1;
          const keepsakes = getKeepsakes(mob, rpg.worldTier);
          if (keepsakes > 0) {
            rpg.keepsakes += keepsakes;
            spawnFloatingText(mob.x, mob.y - 176, `🎗️ ${keepsakes} Keepsake${keepsakes > 1 ? 's' : ''}`, '#ffc9a3', true);
          }
          heroState.lanternGlowStacks = Math.min(MAX_LANTERN_GLOW_STACKS, heroState.lanternGlowStacks + 1);

          // Refill Q Hearth Flask every 3 kills
          if (heroState.flaskCharges < getMaxSips()) {
            heroState.flaskKillsTowardNext += 1;
            if (heroState.flaskKillsTowardNext >= getFlask(rpg.flask).killsPerCharge) {
              heroState.flaskKillsTowardNext = 0;
              heroState.flaskCharges = Math.min(getMaxSips(), heroState.flaskCharges + 1);
              spawnFloatingText(heroState.x, heroState.y - 118, '+1 🧪 Flask Charge', '#7ef5e3', false);
            }
          }

          const xpBonusMult = 1 + stats.xpBonusPct;
          const killXp = Math.round(getKillXp(mob) * xpBonusMult);
          const rested = spendRest(rpg.daily ?? createDailyState(), killXp, xpForLevel(rpg.level));
          rpg.daily = rested.daily;
          grantXp(killXp + rested.bonus);

          if (mob.kind === 'marcus_rattlesnake') {
            const pointNote = rpg.act1Completed ? '' : ' +1 Talent Point (press N)';
            rpg.act1Completed = true;
            rpg.hearthDust += 55;
            captureStateSnapshot();
            const actSave = autosaveActCompletion(rpg, 1);
            const saveNote = actSave.saved ? ` · 💾 Autosaved "${actSave.milestoneName}"` : '';
            setStatus(`🐍 Victory! Marcus De Rattlesnake silenced — Act 1 Complete & Act 2 Unlocked!${pointNote}${saveNote}`);
          } else if (mob.kind === 'bellkeeper_sentinel') {
            const pointNote = rpg.act2Completed ? '' : ' +1 Talent Point (press N)';
            rpg.act2Completed = true;
            rpg.hearthDust += 100;
            cozyAudio.playDistantBell();
            triggerBellkeeperShockwave(mob.x, mob.y);
            // Clean up any lingering pylons/wisps
            for (const extra of activeArea.mobs.filter((m) => m.kind === 'chime_pylon' || m.kind === 'chime_wisp')) {
              extra.alive = false;
              const vis = mobVisuals.get(extra.id);
              mobVisuals.delete(extra.id);
              vis?.container.destroy({ children: true });
              vis?.shadow.destroy();
            }
            activeArea.mobs = activeArea.mobs.filter((m) => m.kind !== 'chime_pylon' && m.kind !== 'chime_wisp');
            onBellkeeperSilenced();
            captureStateSnapshot();
            const actSave = autosaveActCompletion(rpg, 2);
            const saveNote = actSave.saved ? ` · 💾 Autosaved "${actSave.milestoneName}"` : '';
            setStatus(`🔔 Victory! Bellkeeper Sentinel silenced — Act 2: Sunken Lantern Ruins Complete!${pointNote}${saveNote}`);
          } else if (mob.kind === 'old_barnacle_king') {
            const pointNote = rpg.act3Completed ? '' : ' +1 Talent Point (press N)';
            rpg.act3Completed = true;
            rpg.hearthDust += 150;
            cozyAudio.playFoghorn();
            onBarnacleKingBeaten();
            captureStateSnapshot();
            const actSave = autosaveActCompletion(rpg, 3);
            const saveNote = actSave.saved ? ` · 💾 Autosaved "${actSave.milestoneName}"` : '';
            setStatus(`🗼 Victory! The Great Lighthouse is yours again — Act 3: Amber Tidecoast Complete!${pointNote}${saveNote}`);
          } else if (mob.kind === 'sovereign_kettle') {
            const elapsedSec = Math.max(1, elapsed - jokeStartElapsed);
            const clearRes = recordJokeLevelClear(getJokeLevel(), elapsedSec);
            rpg.jokeLevel = clearRes.state;
            const housing = getHousing();
            if (!housing.ownedFurniture.includes('sovereign_kettle_trophy')) {
              rpg.housing = {
                ...housing,
                ownedFurniture: [...housing.ownedFurniture, 'sovereign_kettle_trophy'],
              };
            }
            rpg.hearthDust += 35;
            noteDeeds();
            cozyAudio.playTeapotWhistle();
            spawnRing(mob.x, mob.y - 16, 175, 0xf7d26b, 0.8);
            spawnFloatingText(mob.x, mob.y - 135, '👑 TEA PARTY CRASHED! +35 Dust', '#ffe484', true);
            setStatus(
              clearRes.isFirstClear
                ? '🫖 Victory! The Sovereign of Steeped Tea is steeped! Unlocked Sovereign’s Tea-Cosy Trophy (Cottage) & Royal Tea-Cosy Crown (Wardrobe)!'
                : `🫖 The Sovereign bows in ${elapsedSec.toFixed(1)}s!${clearRes.isNewBest ? ' ★ New Best Time!' : ''} +35 Hearth Dust.`,
            );
            persist();
          }

          if (mob.kind === 'elder_bramble_slime') puddles = puddles.map((p) => ({ ...p, lifeSec: Math.min(p.lifeSec, p.ageSec + 0.6) }));
          if (mob.kind === 'grumble_bear') setStatus('🐻 Old Grumblepaw has had enough. Back to bed!');
          if (mob.kind === 'honey_badger_kit') onBadgerKitBeaten();
          if (mob.kind === 'honey_badger') scatterFoes('honey_badger_kit');
          if (mob.kind === 'archivist_veyra') shatterVeyraIllusions(mob);

          // Gate Unseal Checks (Act 1 Serpent Gate / Act 2 Belfry Gate)
          const postQuest = getQuestState();
          if (postQuest.gateReady && !postQuest.gateUnsealed && !gateReadyNotified[activeAct]) {
            gateReadyNotified[activeAct] = true;
            cozyAudio.playGateUnseal();
            setStatus(`✨ You have earned passage. Open the ${getGate().name} in the east!`);
          }
          if (activeAct === 1) {
            if (postQuest.gateUnsealed && !gateUnsealNotified) {
              gateUnsealNotified = true;
              rpg.hearthDust += 25;
              cozyAudio.playGateUnseal();
              spawnRing(heroState.x, heroState.y, 145, 0xffd56b, 0.7);
              spawnFloatingText(heroState.x, heroState.y - 115, '🔓 Serpent Gate Unsealed! +25 Dust', '#ffe27a', true);
              setStatus('🔓 The Serpent Gate opens, and the cubs scurry home! Marcus’s Sunken Sanctum awaits in the east of Misty Pinewood.');
            }
          } else if (activeAct === 2 && postQuest.gateUnsealed && !act2GateUnsealNotified) {
            act2GateUnsealNotified = true;
            rpg.hearthDust += 35;
            rpg.sunkenBrass += 8;
            cozyAudio.playDistantBell();
            spawnRing(heroState.x, heroState.y, 160, 0x6ff5dd, 0.75);
            spawnFloatingText(heroState.x, heroState.y - 115, '🔔 Belfry Gate Unsealed! +35 Dust · +8 Brass', '#6ff5dd', true);
            setStatus('🔔 The Admiral abandons ship, and the Belfry Gate swings open behind him!');
          } else if (activeAct === 3 && postQuest.gateUnsealed && !act3GateUnsealNotified) {
            act3GateUnsealNotified = true;
            rpg.hearthDust += 45;
            rpg.sunkenBrass += 10;
            cozyAudio.playFoghorn();
            spawnRing(heroState.x, heroState.y, 170, 0xffc46a, 0.75);
            spawnFloatingText(heroState.x, heroState.y - 115, '🗼 Lighthouse Gate Open! +45 Dust · +10 Brass', '#ffd98a', true);
            setStatus('🗼 Three lenses, and a quiet road. Out in the east, the Lighthouse Gate grinds open!');
          }

          // Advance 3-Bell Resonance Shrine in Act 2 Overworld
          if (currentArea === 'act2_overworld' && (act2ShrineState === 'wave1' || act2ShrineState === 'wave2') && act2ShrineWaveMobIds.includes(mob.id)) {
            const remaining = act2ShrineWaveMobIds.filter((id) => activeArea.mobs.find((m) => m.id === id)?.alive);
            if (remaining.length === 0) {
              if (act2ShrineState === 'wave1') {
                act2ShrineState = 'wave2';
                const w2 = createAct2BellShrineWave(2).map((wm) =>
                  scaleMobForWorldTier(wm, rpg.level, rpg.worldTier, rng),
                );
                act2ShrineWaveMobIds = w2.map((m) => m.id);
                for (const wm of w2) {
                  activeArea.mobs.push(wm);
                  attachMobVisual(wm);
                  spawnRing(wm.x, wm.y, 48, 0x6ff5dd, 0.35);
                }
                cozyAudio.playDistantBell();
                setStatus('🔔 3-Bell Resonance Shrine Wave 2 / 2 incoming!');
              } else {
                act2ShrineState = 'done';
                act2ShrineWaveMobIds = [];
                rpg.hearthDust += 25;
                rpg.sunkenBrass += 6;
                grantRandomRune('Shrine Rune');
                cozyAudio.playChestOpen();
                spawnRing(BELL_SHRINE_POS.x, BELL_SHRINE_POS.y, 130, 0x6ff5dd, 0.65);
                spawnFloatingText(BELL_SHRINE_POS.x, BELL_SHRINE_POS.y - 60, '🔔 3-BELL SHRINE CLEARED! +25 Dust · +6 Brass', '#6ff5dd', true);
                for (let k = 0; k < 2; k++) {
                  const loot = rollGear({
                    itemLevel: Math.max(15, rpg.level + 1),
                    classId: rpg.classId,
                    tier: 'miniboss',
                    actNumber: 2,
                    magicFind: getStats().magicFind + 0.22,
                    epicChanceMult: tierCfg.epicChanceMult,
                    rng,
                    idSeed: `bell-shrine-${Date.now()}-${lootSeq++}`,
                    sourceLabel: '3-Bell Resonance Shrine Fountain',
                  });
                  spawnGroundLoot(loot, BELL_SHRINE_POS.x + (k === 0 ? -36 : 36), BELL_SHRINE_POS.y + 30);
                }
                setStatus('🔔 3-Bell Resonance Shrine conquered — Rune + Rare/Epic Loot Fountain dropped!');
              }
            }
          }

          // Advance Lantern Brazier Wave Shrine in Overworld
          if (currentArea === 'overworld' && (shrineState === 'wave1' || shrineState === 'wave2') && shrineWaveMobIds.includes(mob.id)) {
            const remaining = shrineWaveMobIds.filter((id) => activeArea.mobs.find((m) => m.id === id)?.alive);
            if (remaining.length === 0) {
              if (shrineState === 'wave1') {
                shrineState = 'wave2';
                const w2 = createShrineWaveMobs(2).map((wm) =>
                  scaleMobForWorldTier(wm, rpg.level, rpg.worldTier, rng),
                );
                shrineWaveMobIds = w2.map((m) => m.id);
                for (const wm of w2) {
                  activeArea.mobs.push(wm);
                  attachMobVisual(wm);
                  spawnRing(wm.x, wm.y, 48, 0xff9a3d, 0.35);
                }
                cozyAudio.playTelegraphWarn();
                setStatus('🔥 Lantern Brazier Wave 2 / 2 incoming!');
              } else {
                shrineState = 'done';
                shrineWaveMobIds = [];
                rpg.hearthDust += 15;
                cozyAudio.playChestOpen();
                spawnRing(BRAZIER_SHRINE_POS.x, BRAZIER_SHRINE_POS.y, 120, 0xffe27a, 0.65);
                spawnFloatingText(BRAZIER_SHRINE_POS.x, BRAZIER_SHRINE_POS.y - 60, '🔥 SHRINE CLEARED! +15 Dust', '#ffe27a', true);
                for (let k = 0; k < 2; k++) {
                  const loot = rollGear({
                    itemLevel: Math.max(4, rpg.level + 1),
                    classId: rpg.classId,
                    tier: 'miniboss',
                    magicFind: getStats().magicFind + 0.2,
                    epicChanceMult: tierCfg.epicChanceMult,
                    rng,
                    idSeed: `shrine-${Date.now()}-${lootSeq++}`,
                    sourceLabel: 'Lantern Brazier Shrine Fountain',
                  });
                  spawnGroundLoot(loot, BRAZIER_SHRINE_POS.x + (k === 0 ? -36 : 36), BRAZIER_SHRINE_POS.y + 30);
                }
                setStatus('🔥 Lantern Brazier Shrine conquered — Rare+ Loot Fountain dropped!');
              }
            }
          }

          // Smart-Loot Drop Roll (Act Bosses drop 2 guaranteed items!)
          if (mob.wanted) {
            const reward = getHuntDust(HUNT.dust[activeAct], rpg.camp.hunted);
            rpg.camp = finishHunt(rpg.camp, activeAct);
            gainStanding('hunt');
            noteDeeds();
            rpg.hearthDust += reward;
            giveKey('brass', mob);
            spawnFloatingText(mob.x, mob.y - 150, `📌 Hunt done! +${reward} Dust`, '#ffe27a', true);
          }
          const key = rollKeyDrop(mob, rng);
          if (key) giveKey(key, mob);
          if (rollMapDrop(mob, rng)) giveMap(mob);
          if (currentArea !== 'boss_rush' && currentArea !== 'deep_kettle' && rollScrollDrop(mob, getMapScrolls(), furnitureRng)) giveScroll(mob);
          const haul = rollFurnitureFind(getHousing(), mob, rpg.worldTier, furnitureRng);
          rpg.housing = haul.housing;
          if (haul.found) {
            const piece = FURNITURE_MAP[haul.found];
            cozyAudio.playHearthstone();
            spawnRing(mob.x, mob.y - 20, 110, 0xffe48a, 0.7);
            spawnFloatingText(mob.x, mob.y - 200, `${piece.icon} ${piece.name}!`, '#ffe48a', true);
            newFinds.push({ id: haul.found, note: 'Rare furniture found! It is waiting at your cottage.' });
          }
          const holiday = getHoliday(new Date());
          const { housing: afterGift, gift } = rollHolidayGift(getHousing(), mob, holiday, furnitureRng);
          rpg.housing = countVisitorKill(afterGift);
          if (gift && holiday) {
            const def = HOLIDAY_MAP[holiday.id];
            cozyAudio.playChestOpen();
            spawnRing(mob.x, mob.y - 20, 90, def.charm, 0.6);
            spawnFloatingText(mob.x, mob.y - 176, `${def.giftIcon} ${gift.piece ? `A ${def.gift}!` : `+${gift.dust} Dust`}`, '#ffe48a', gift.piece !== null);
            rpg.hearthDust += gift.dust;
            if (gift.piece) newFinds.push({ id: gift.piece, note: `From a ${def.gift}. It is waiting at your cottage.` });
            if (gift.charm) newFinds.push({ id: 'keepsake_string', note: `A new charm for this ${def.name}.` });
          }
          const dropCount = chests.onDefeated(mob) || wilds.onDefeated(mob) ? 0 : mob.tier === 'actboss' ? 2 : 1;
          let bossDroppedEpic = false;
          let gaveOwnEpic = false;
          for (let d = 0; d < dropCount; d++) {
            if (shouldMobDropLoot(mob.tier, stats.magicFind, rng)) {
              const dropped = rollGear({
                itemLevel: Math.max(1, mob.level),
                classId: rpg.classId,
                // Only an act boss's first drop rolls at act boss odds
                tier: d === 0 ? mob.tier : 'miniboss',
                bossKind: mob.kind,
                actNumber: dropAct,
                magicFind: stats.magicFind,
                epicChanceMult: tierCfg.epicChanceMult * (isNightfallHere() ? NIGHTFALL_MODIFIERS.epicChanceMult : 1),
                pityBonus: mob.isElite && d === 0 ? getBossPityBonus(rpg.bossEpicPity ?? 0) : 0,
                rng,
                idSeed: `${Date.now()}-${lootSeq++}`,
                sourceLabel:
                  currentArea === 'deep_kettle'
                    ? `🪜 Deep Kettle F${kettleFloor} · ${mob.name}`
                    : mob.tier === 'actboss'
                      ? `☠ ${mob.name} (Act ${dropAct} Boss)`
                      : mob.isElite
                        ? `★ ${mob.name} (Act ${dropAct} Mini-Boss)`
                        : `${mob.name} · Act ${dropAct}`,
              });
              if (dropped.rarity === 'epic') bossDroppedEpic = true;
              if (isOwnEpic(mob.kind, dropped)) gaveOwnEpic = true;
              spawnGroundLoot(dropped, mob.x, mob.y);
            }
          }
          if (mob.isElite) {
            rpg.bossEpicPity = bossDroppedEpic ? 0 : (rpg.bossEpicPity ?? 0) + 1;
            if (currentArea !== 'boss_rush') {
              const marks = addMarks(getPowerBook(), mob.kind, rpg.worldTier, gaveOwnEpic);
              rpg.powerBook = marks.book;
              if (marks.isFullNow) {
                cozyAudio.playEpicDropGong();
                showBanner(`🏅 ${mob.name} gives in`, 'The bar is full: pick an epic of theirs in Gear (C), under Epics');
              }
            }
          }

          // Boss Rush Gauntlet Progression
          if (currentArea === 'boss_rush' && bossRushState && !bossRushState.finished) {
            const left = areas.boss_rush.mobs.filter((m) => m.alive && !m.isDummy).length;
            if (left === 0) {
              const roster = BOSS_RUSH_ROSTER[bossRushState.mode];
              const defeatedCount = bossRushState.stageIndex + 1;
              if (shouldRefillRushFlask(defeatedCount)) {
                heroState.flaskCharges = Math.min(getMaxSips(), heroState.flaskCharges + 1);
                spawnFloatingText(heroState.x, heroState.y - 122, '+1 🧪 Rush Flask Refill!', '#7ef5e3', true);
              }
              if (defeatedCount < roster.length) {
                bossRushState.stageIndex = defeatedCount;
                spawnBossRushStage(defeatedCount);
              } else {
                bossRushState.finished = true;
                const rec = recordBossRushTime(
                  rpg.bossRushBests,
                  bossRushState.mode,
                  rpg.classId,
                  rpg.worldTier,
                  bossRushState.elapsedSec,
                );
                rpg.bossRushBests = rec.next;
                const { dust: dustWin, brass: brassWin, itemLevel, act: prizeAct } = BOSS_RUSH_PRIZE[bossRushState.mode];
                rpg.hearthDust += dustWin;
                rpg.sunkenBrass += brassWin;
                rpg.keepsakes += 1;
                const rewardItem = rollGear({
                  itemLevel: Math.max(rpg.level, itemLevel),
                  classId: rpg.classId,
                  tier: 'actboss',
                  actNumber: prizeAct,
                  magicFind: stats.magicFind + 0.35,
                  epicChanceMult: tierCfg.epicChanceMult * 1.5,
                  rng,
                  idSeed: `boss-rush-${Date.now()}-${lootSeq++}`,
                  sourceLabel: `🏆 Boss Rush Victory (${formatRushTime(bossRushState.elapsedSec)})`,
                });
                spawnGroundLoot(rewardItem, heroState.x + 48, heroState.y);
                cozyAudio.playLevelUp();
                spawnRing(heroState.x, heroState.y - 18, 170, 0xffe48a, 0.85);
                heroState.areaBanner = {
                  title: `🏆 BOSS RUSH COMPLETE! ${formatRushTime(bossRushState.elapsedSec)}`,
                  subtitle: `${rec.isNewRecord ? '★ NEW PERSONAL RECORD! · ' : ''}+${dustWin} Dust · +${brassWin} Brass · +1 🎗️ Keepsake`,
                  timestamp: gameMs(),
                  slam: true,
                };
                setStatus(`🏆 Boss Rush conquered in ${formatRushTime(bossRushState.elapsedSec)}! Grab your loot & head west (or press H) to return to camp!`);
              }
            }
          }

          if (currentArea === 'map_scroll' && openScroll && mob.id === SCROLL_DUNGEON_MAP[openScroll.dungeon].bossId) completeScroll(openScroll, mob);

          // Deep Kettle Floor Clear Check
          if (currentArea === 'deep_kettle' && !kettleFloorCleared) {
            const left = areas.deep_kettle.mobs.filter((m) => m.alive && !m.isDummy).length;
            if (left === 0) {
              kettleFloorCleared = true;
              const kScale = getKettleFloorScaling(kettleFloor);
              const dustGain = kScale.dustReward + kettleMutator.bonusDust;
              const brassGain = kScale.brassReward + kettleMutator.bonusBrass;
              rpg.hearthDust += dustGain;
              rpg.sunkenBrass += brassGain;
              if (kScale.grantsKeepsake) rpg.keepsakes += 1;
              if (givesSip(kettleFloor)) sipsWaiting += 1;
              const prevBest = rpg.deepKettle?.bestFloor ?? 0;
              rpg.deepKettle = {
                bestFloor: Math.max(prevBest, kettleFloor),
                totalFloorsCleared: (rpg.deepKettle?.totalFloorsCleared ?? 0) + 1,
              };
              const floorLoot = rollGear({
                itemLevel: Math.max(rpg.level, 4 + kettleFloor),
                classId: rpg.classId,
                tier: isKettleBossFloor(kettleFloor) ? 'actboss' : 'miniboss',
                actNumber: kettleReturnAct,
                magicFind: stats.magicFind + kScale.magicFindBonus,
                epicChanceMult: tierCfg.epicChanceMult * (isKettleBossFloor(kettleFloor) ? 1.35 : 1.0),
                pityBonus: isKettleBossFloor(kettleFloor) ? getBossPityBonus(rpg.bossEpicPity ?? 0) : 0,
                rng,
                idSeed: `kettle-f${kettleFloor}-${Date.now()}-${lootSeq++}`,
                sourceLabel: `🪜 Deep Kettle Floor ${kettleFloor} Clear`,
              });
              spawnGroundLoot(floorLoot, KETTLE_DESCEND_POS.x - 90, KETTLE_DESCEND_POS.y);
              if (kettleControls) {
                kettleControls.descendLabel.text = `🪜 Descend to Floor ${kettleFloor + 1} [E]`;
                kettleControls.descendRing.clear();
                kettleControls.descendRing
                  .circle(0, 0, 48)
                  .fill({ color: 0xffe27a, alpha: 0.25 })
                  .stroke({ color: 0xffe27a, width: 3.5, alpha: 0.95 });
              }
              cozyAudio.playLevelUp();
              spawnRing(heroState.x, heroState.y - 16, 130, 0xffe27a, 0.7);
              spawnFloatingText(
                heroState.x,
                heroState.y - 118,
                `🪜 Floor ${kettleFloor} Clear! +${dustGain} Dust · +${brassGain} Brass${kScale.grantsKeepsake ? ' · +1 🎗️' : ''}`,
                '#ffe27a',
                true,
              );
              setStatus(
                `✨ Deep Kettle Floor ${kettleFloor} cleared! Grab your loot & head east to Descend to Floor ${kettleFloor + 1}!`,
              );
            }
          }

          if (heroState.selectedMobId === mob.id) {
            heroState.selectedMobId = selectNextTabTarget(heroState, activeArea.mobs.filter(isWorthTargeting), null);
          }

          checkRunClear();
          persist();
        }
      }

      function useFlask() {
        const stats = getStats();
        if (heroState.flaskCharges <= 0) {
          setStatus(`🧪 Hearth Flask empty — slay ${getFlask(rpg.flask).killsPerCharge - heroState.flaskKillsTowardNext} more foes or visit Campfire!`);
          pushHud();
          return;
        }
        const flask = getFlask(rpg.flask);
        if (!canDrink(flask, heroState.hp, stats.maxHp, heroState.poisonDebuff !== null)) {
          setStatus('🧪 Health is already full!');
          pushHud();
          return;
        }

        heroState.flaskCharges -= 1;
        lastSipAt = elapsed;
        const better = getGiftPerks(rpg.storyQuests).flaskMult * gearPowers.getFlaskMult() * getMealFlaskMult(rpg.camp.meal) * (1 + (rpg.campUpgrades.flask_rack ?? 0) * 0.08);
        const heal = Math.max(18, Math.round(stats.maxHp * flask.heal * better));
        if (flask.shield > 0) {
          flaskShield = { left: Math.round(stats.maxHp * flask.shield * better), sec: flask.shieldSec };
          spawnFloatingText(heroState.x, heroState.y - 126, `🛡️ Amber shield ${flaskShield.left}`, '#ffd27a', true);
        }
        gearPowers.onFlask();
        heroState.hp = Math.min(stats.maxHp, heroState.hp + heal);
        if (stats.runes.has('mossguard')) {
          heroState.ironbarkWardTimer = Math.max(heroState.ironbarkWardTimer, 3.5);
          spawnFloatingText(heroState.x, heroState.y - 126, '🛡️ Mossguard Ward (-30% dmg)', '#85f2a6', false);
        }
        if (stats.passives.has('crumb_crown')) {
          crumbBuffTimer = 5.0;
          spawnFloatingText(heroState.x, heroState.y - 144, '👑 Baker’s Rush (+15% dmg · +18% spd)', '#ffd56b', false);
        }
        if (heroState.poisonDebuff) {
          if (heroState.poisonDebuff.stacks > 1 && !flask.cleansAll) {
            heroState.poisonDebuff = { ...heroState.poisonDebuff, stacks: heroState.poisonDebuff.stacks - 1 };
          } else {
            heroState.poisonDebuff = null;
          }
          spawnFloatingText(heroState.x, heroState.y - 108, 'Venom Cleansed!', '#b8ffcf', false);
        }
        cozyAudio.playFlaskSip();
        spawnRing(heroState.x, heroState.y - 16, 72, 0x6ef096, 0.44);
        spawnFloatingText(heroState.x, heroState.y - 84, `🧪 +${heal}`, '#85f2a6', true);
        pushHud();
      }

      function findNearestInteractable(): HeroHudSnapshot['interactPrompt'] {
        return findNearestInteractablePrompt({
          currentArea,
          activeAct,
          activeArea,
          heroPos: heroState,
          rpg,
          stashMax: STASH_MAX,
          cottageRoom,
          cottageReturnAct,
          seat,
          liftedPiece,
          kettleFloor,
          kettleFloorCleared,
          openedFloodgates,
          getHousing,
          getSnailMount,
          getJokeLevel,
          getQuestState,
          getStops,
          getGate,
          describeGateNeeds,
          getPortalKeeper,
          getWildPrompt: () => wilds.getPrompt(),
          getFavorPrompt: () => favors.getPrompt(),
          getChestPrompt: () => chests.getPrompt(),
          getCoastPrompt: () => coast.getPrompt(),
          getQuestPrompt: () => getStarPrompt() ?? quests.getPrompt(),
          isHunted,
          getTreasurePrompt: () => treasureHunt.getPrompt(),
          getCampLifePrompt: () => (fishing.isFishing() ? fishing.getPrompt() : campLife.getPrompt() ?? pets.getPrompt() ?? fishing.getPrompt() ?? harbor.getPrompt()),
          getNearestHomeCompanion: (pos) => housingScene?.getNearestCompanion(pos) ?? null,
        });
      }

      /** E within reach of the star does what stepping into it does. */
      let isReachingForStar = false;
      const getStarPrompt = (): HeroHudSnapshot['interactPrompt'] =>
        fallingStar && isOverworldArea(currentArea) && distance(heroState, fallingStar) < 150
          ? { keyLabel: 'E', title: 'The Falling Star', subtitle: 'Yours, if you are the first to touch it', kind: 'star' }
          : null;

      function interact() {
        executeInteraction(findNearestInteractable(), {
          activeArea,
          onTradeMerchant: () => {
            wilds.trade();
            persist();
            pushHud();
          },
          onClimbDownHatch: () => quests.climbDown(),
          onLightQuestSpot: () => quests.lightNearest(),
          onGrabStar: () => {
            isReachingForStar = true;
          },
          onDigTreasure: () => treasureHunt.dig(),
          onFish: () => fishing.press(),
          onToggleDrawer: (d) => toggleDrawerRef.current(d),
          onTravelToAct: travelToAct,
          onReadBottle: (id) => {
            coast.readBottle(id);
            pushHud();
          },
          onEnterCottage: enterCottage,
          onExitCottage: exitCottage,
          onPetAtHome: petAtHome,
          onUseFurniture: useFurniture,
          onUseDoor: useDoor,
          onOpenFlaskWell: openFlaskWell,
          onOpenCampWindow: openCampWindow,
          onFavor: () => favors.press(),
          onHarbor: () => harbor.press(),
          onPet: () => pets.press(),
          onOpenChest: (id) => chests.openById(id),
          onGardenDoor: () => visitRoom(cottageRoom === 'garden' ? 'main' : 'garden'),
          onTalkToVisitor: talkToVisitor,
          onGardenPlotInteract: handleGardenPlotInteract,
          onOpenOrders: openOrders,
          onEnterDeepKettle: () => enterDeepKettle(),
          onExitDeepKettle: exitDeepKettle,
          onDescendKettle: descendKettle,
          onInteractCampSnail: interactCampSnail,
          onInteractStrangePortal: interactStrangePortal,
          onExitJokeLevel: exitJokeLevel,
          onToggleFloodgate: toggleFloodgate,
          onTouchGate: touchGate,
          // A second tap on E right after stepping in must not lead straight back out
          onTryUsePortal: (portal, viaKey) => {
            if (elapsed - arrivedAt > 0.8) tryUsePortal(portal, viaKey);
          },
        });
      }

      /** The split in the ground that Bastion Slam's third form leaves for a moment. */
      function getReach(spell: SpellDefinition, stats: HeroComputedStats): SpellReach {
        const slot = MORPH_SLOT[spell.hotkey];
        return getSpellReach(spell, {
          hasTwist: (id) => stats.twists.has(id),
          morph: slot && getActiveMorph(rpg.classId, slot, rpg.level, rpg.spellMorphs),
          radiusBonus: stats.briarRadiusBonus,
        });
      }

      function drawCrack(from: Vec2, to: Vec2) {
        const g = new Graphics();
        const len = Math.hypot(to.x - from.x, to.y - from.y);
        const nx = -(to.y - from.y) / len;
        const ny = (to.x - from.x) / len;
        const path = (spread: number) => {
          g.moveTo(from.x, from.y);
          for (let i = 1; i <= 9; i++) {
            const side = (i % 2 ? 1 : -1) * spread * (1 - i / 11);
            g.lineTo(from.x + ((to.x - from.x) * i) / 9 + nx * side, from.y + ((to.y - from.y) * i) / 9 + ny * side);
          }
        };
        path(15);
        g.stroke({ color: 0xffc857, width: 58, alpha: 0.2, cap: 'round', join: 'round' });
        path(17);
        g.stroke({ color: 0x2b1b10, width: 16, alpha: 0.9, cap: 'round', join: 'round' });
        path(17);
        g.stroke({ color: 0xffd980, width: 6, alpha: 0.95, cap: 'round', join: 'round' });
        vfx.addBeam(g, 0.5);
      }

      function shaveCooldown(hotkey: SpellDefinition['hotkey'], seconds: number) {
        const spell = getSpellsForClass(rpg.classId).find((s) => s.hotkey === hotkey);
        if (spell) heroState.cooldowns[spell.id] = Math.max(0, (heroState.cooldowns[spell.id] ?? 0) - seconds);
      }

      /** Fingers are still on the keys after a fall, and the training dummy is no place for an ultimate. */
      const FALL_CAST_LOCK_MS = 1500;
      let castLockUntil = 0;

      function castSpell(spellId: SpellId, isLanding = false) {
        const spell = getClassSpell(rpg.classId, spellId);
        if (!spell || gameMs() < castLockUntil) return;
        standUp();
        // Ultimates are off the Global Cooldown so pressing 6 fires instantly mid-combo!
        if (!isLanding && ((!spell.isUltimate && heroState.gcdRemaining > 0.01) || spellTwists.getLeap())) {
          const isFree = rpg.classId === 'ember_pyromancer' && isSpellEmpoweredByProc(classProc, spellId);
          if (!spell.isUltimate && canQueueSpell(heroState.gcdRemaining, isFree ? 0 : (heroState.cooldowns[spellId] ?? 0))) queuedSpell = queueSpellInput(spellId);
          return;
        }
        const procFreeCast = isSpellEmpoweredByProc(classProc, spellId) && rpg.classId === 'ember_pyromancer';
        const spellCdLeft = heroState.cooldowns[spellId] ?? 0;
        if (!isLanding && !procFreeCast && spellCdLeft > 0.01) {
          if (!spell.isUltimate && spellCdLeft <= 0.25) {
            queuedSpell = queueSpellInput(spellId);
            return;
          }
          setCombatWarning(`${spell.name} is recharging...`);
          pushHud();
          return;
        }
        queuedSpell = null;
        const procSpend = consumeClassProc(classProc, spellId);
        if (procSpend.consumed) {
          classProc = procSpend.next;
          if (procSpend.healPctMaxHp > 0) {
            const pHeal = Math.round(getStats().maxHp * procSpend.healPctMaxHp * getHealMult());
            heroState.hp = Math.min(getStats().maxHp, heroState.hp + pHeal);
            spawnFloatingText(heroState.x, heroState.y - 104, `🛡️ +${pHeal} Retaliate`, '#85f2a6', true);
          }
          spawnRing(heroState.x, heroState.y - 20, 88, CLASS_PROC_META[rpg.classId].accent, 0.42);
        }

        const stats = getStats();
        const rank = getUnlockedSpellRank(rpg.level);
        const spec = getSpellRankSpec(spell, rank);
        if (spell.isUltimate && rpg.level < (spell.unlockLevel ?? 5)) {
          setStatus(`🔒 ${spell.name} unlocks at Level ${spell.unlockLevel ?? 5}!`);
          pushHud();
          return;
        }
        const castDismount = dismountSnailOnCast(getSnailMount());
        if (castDismount.dismounted) {
          rpg.snailMount = castDismount.state;
          cozyAudio.playSnailDismount();
          spawnRing(heroState.x, heroState.y - 8, 36, 0x9cf5b8, 0.25);
        }
        const ultHasteBonus =
          ultimateState?.spellId === 'supernova_cataclysm'
            ? 0.4
            : ultimateState?.spellId === 'astral_hearthstorm'
              ? 0.35
              : 0;
        const ultCritOverride =
          ultimateState?.spellId === 'supernova_cataclysm'
            ? 1.0
            : Math.min(0.96, stats.critChance + (ultimateState?.spellId === 'astral_hearthstorm' ? 0.25 : 0));
        const effectiveHaste = Math.min(0.75, stats.haste + ultHasteBonus);
        const m2 = getActiveMorph(rpg.classId, 'slot2', rpg.level, rpg.spellMorphs);
        const m3 = getActiveMorph(rpg.classId, 'slot3', rpg.level, rpg.spellMorphs);
        const m5 = getActiveMorph(rpg.classId, 'slot5', rpg.level, rpg.spellMorphs);
        const cdMorphMult = spell.hotkey === '5' && m5 === 'a' ? 0.78 : 1;
        // Ultimates keep their iconic 120s base CD (reduced by slaying foes / bosses)
        const effectiveCd = spell.isUltimate
          ? spec.cooldownSec
          : procSpend.skipCooldown
            ? 0
            : applyHasteToCooldown(spec.cooldownSec * cdMorphMult, effectiveHaste);
        const effectiveGcd = applyHasteToCooldown(GLOBAL_COOLDOWN_SEC, effectiveHaste);
        const activeMobs = activeArea.mobs.filter(isWorthTargeting);
        const castMult = spellTwists.getCastMult(spell) * procSpend.damageMult;
        const baseReach = getReach(spell, stats);
        const reach = procSpend.radiusMult > 1 ? { ...baseReach, radius: Math.round(baseReach.radius * procSpend.radiusMult) } : baseReach;
        const inRange = (mob: MobEntity) => isWithinSpellRange(heroState, mob, { ...spell, range: reach.range });
        const report: CastReport = { target: null, targetId: null, amount: 0, radius: spell.radius };

        /** Nobody has to be picked, but the meteors must not fall on someone across the map. */
        const resolveUltimateTarget = (): MobEntity | null => {
          const near = activeMobs.filter((m) => m.alive && distance(heroState, m) <= spell.range);
          return near.find((m) => m.id === heroState.selectedMobId) ?? near.sort((a, b) => distance(heroState, a) - distance(heroState, b))[0] ?? null;
        };

        if (spell.isUltimate) {
          heroState.castLunge = 0.28;
          heroRig.play(spellId);
          heroState.cooldowns[spellId] = effectiveCd;
          heroState.screenShake = Math.max(heroState.screenShake, 15);
          hitStopSec = Math.max(hitStopSec, HIT_STOP_ULTIMATE_SEC);
          triggerBellkeeperShockwave(heroState.x, heroState.y);
          cozyAudio.playSpell(spellId, true);

          const form = getUltimateForm(spellId as UltimateId, getActiveMorph(rpg.classId, 'slot6', rpg.level, rpg.spellMorphs));
          heroState.cooldowns[spellId] = effectiveCd - form.cooldownCutSec;
          const ultHeal = Math.round(stats.maxHp * form.healPct);
          heroState.hp = Math.min(stats.maxHp, heroState.hp + ultHeal);
          gearPowers.onCast(spell, report);

          if (spellId === 'astral_hearthstorm') {
            ultimateState = {
              form,
              spellId,
              name: spell.name,
              remainingSec: (spell.durationSec ?? 10) + form.extraSec,
              totalSec: (spell.durationSec ?? 10) + form.extraSec,
              pulseAccum: 0.25,
              color: '#6ff5dd',
            };
            spawnRing(heroState.x, heroState.y - 16, 260, 0x6ff5dd, 0.65);
            spawnRing(heroState.x, heroState.y - 16, 200, 0xffe27a, 0.52);
            spawnFloatingText(heroState.x, heroState.y - 130, '✦ ASTRAL HEARTHSTORM!!', '#6ff5dd', true);
            for (const mob of activeMobs) {
              if (mob.alive && distance(heroState, mob) <= 260) {
                const roll = rollSpellEffect(spell, rank, stats.power, rng, Math.min(0.95, stats.critChance + 0.25), 1.15);
                mob.lanternMarkTimer = 6.0;
                applyDamageToMob(mob, roll.amount, roll.isCrit, spellId);
              }
            }
            setStatus(`✦ ASTRAL HEARTHSTORM! ${ultimateState.totalSec}s of Starfall Meteors, +35% Haste & +25% Crit!`);
          } else if (spellId === 'supernova_cataclysm') {
            ultimateState = {
              form,
              spellId,
              name: spell.name,
              remainingSec: (spell.durationSec ?? 10) + form.extraSec,
              totalSec: (spell.durationSec ?? 10) + form.extraSec,
              pulseAccum: 0,
              color: '#ff9642',
            };
            const targetMob = resolveUltimateTarget();
            const center = targetMob ? { x: targetMob.x, y: targetMob.y } : { x: heroState.x + heroState.facing * 140, y: heroState.y };
            const offsets = [
              { x: 0, y: 0, dur: 0.36 },
              { x: -85, y: -45, dur: 0.54 },
              { x: 85, y: 45, dur: 0.72 },
              { x: 130, y: -75, dur: 0.88 },
              { x: -130, y: 75, dur: 1.04 },
            ].slice(0, form.meteors);
            for (const off of offsets) {
              const roll = rollSpellEffect(spell, rank, stats.power, rng, 1.0, 1 + stats.emberBonusPct);
              const meteor = new Graphics();
              meteor.circle(0, 0, 18).fill({ color: 0xfff3ad, alpha: 0.98 });
              meteor.circle(0, 0, 32).fill({ color: 0xff5a26, alpha: 0.5 });
              vfxLayer.addChild(meteor);
              mortarArcs.push({
                graphic: meteor,
                startX: heroState.x,
                startY: heroState.y - 68,
                targetX: center.x + off.x,
                targetY: center.y + off.y,
                age: 0,
                duration: off.dur,
                radius: 175,
                amount: roll.amount,
                isCrit: true,
                spellId,
              });
            }
            spawnRing(heroState.x, heroState.y - 16, 180, 0xff8c2b, 0.6);
            spawnFloatingText(heroState.x, heroState.y - 130, '🔥 SUPERNOVA CATACLYSM!!', '#ffcf5c', true);
            setStatus(`🔥 SUPERNOVA CATACLYSM! ${form.meteors} meteors + ${ultimateState.totalSec}s of 100% Crit & +40% Haste!`);
          } else if (spellId === 'worldtree_titan') {
            ultimateState = {
              form,
              spellId,
              name: spell.name,
              remainingSec: (spell.durationSec ?? 12) + form.extraSec,
              totalSec: (spell.durationSec ?? 12) + form.extraSec,
              pulseAccum: 0.1,
              color: '#85f2a6',
            };
            heroState.poisonDebuff = null;
            heroState.slowTimer = 0;
            frogPullTimer = 0;
            spawnRing(heroState.x, heroState.y - 18, 240, 0x85f2a6, 0.65);
            spawnRing(heroState.x, heroState.y - 18, 175, 0xffe27a, 0.52);
            spawnFloatingText(heroState.x, heroState.y - 138, '🛡️ TITAN OF THE WORLDTREE!!', '#9cf7a8', true);
            spawnFloatingText(heroState.x, heroState.y - 98, `+${ultHeal} HP · UNSTOPPABLE`, '#ffe27a', true);
            setStatus(`🛡️ TITAN OF THE WORLDTREE! ${ultimateState.totalSec}s Giant Avatar: -60% dmg, +45% Power & Briar Tempest!`);
          }
          pushHud();
          return;
        }

        const resolveTargetMob = (): MobEntity | null => {
          let targetMob = activeMobs.find((m) => m.id === heroState.selectedMobId && m.alive) ?? null;
          if (!targetMob) {
            const autoId = selectNextTabTarget(heroState, activeMobs, null);
            targetMob = activeMobs.find((m) => m.id === autoId && m.alive) ?? null;
            heroState.selectedMobId = targetMob ? targetMob.id : null;
          }
          return targetMob;
        };

        if (spell.targetMode === 'enemy') {
          const targetMob = resolveTargetMob();
          if (!targetMob) {
            setCombatWarning('Nobody is close enough. Walk nearer to a foe.');
            pushHud();
            return;
          }
          if (!inRange(targetMob)) {
            setStatus(`${spell.name} out of range (move closer).`);
            pushHud();
            return;
          }

          heroState.facing = targetMob.x >= heroState.x ? 1 : -1;
          heroState.castLunge = 0.18;
          heroState.gcdRemaining = effectiveGcd;
          heroState.gcdTotal = effectiveGcd;
          heroState.cooldowns[spellId] = effectiveCd;

          const emberMult = (spell.school === 'ember' ? 1 + stats.emberBonusPct : 1) * castMult;
          const critBonus = procSpend.guaranteedCrit || spellTwists.isSureCrit(spell) ? 1 : spell.hotkey === '2' && m2 === 'b' ? 0.22 : 0;
          const roll = rollSpellEffect(spell, rank, stats.power, rng, Math.min(1.0, ultCritOverride + critBonus), emberMult);
          if (procSpend.shockwaveRadius > 0) {
            spawnRing(targetMob.x, targetMob.y - 18, procSpend.shockwaveRadius, 0x63f2d6, 0.48);
            const waveDmg = Math.max(8, Math.round(roll.amount * 0.42));
            for (const other of activeMobs) {
              if (other.alive && other.id !== targetMob.id && distance(targetMob, other) <= procSpend.shockwaveRadius) {
                applyDamageToMob(other, waveDmg, true, undefined, true);
              }
            }
          }
          Object.assign(report, { target: targetMob, targetId: targetMob.id, amount: roll.amount });
          cozyAudio.playSpell(spellId, roll.isCrit);

          if (spell.hotkey === '1') {
            shaveCooldown('2', stats.talentEffects.boltRefundSec);
            shaveCooldown('5', stats.talentEffects.finisherRefundSec);
          }
          if (spellId === 'shield_bash') {
            heroState.ironbarkWardTimer = Math.max(heroState.ironbarkWardTimer, stats.talentEffects.bashWardSec);
          }

          if (spellId === 'ember_strike' || spellId === 'oak_cleave' || spellId === 'shield_bash') {
            applyDamageToMob(targetMob, roll.amount, roll.isCrit, spellId);
            if (spellId === 'shield_bash' && targetMob.alive) {
              if (isUnshakeable(targetMob)) {
                spawnFloatingText(targetMob.x, targetMob.y - 96, 'DOESN’T CARE', '#ffe9c0', false);
              } else if ((targetMob.braceTimer ?? 0) > 0) {
                spawnFloatingText(targetMob.x, targetMob.y - 96, 'BRACED!', '#ffe9c0', false);
              } else {
                targetMob.staggerTimer = getStaggerSec(targetMob, m2 === 'b' ? 2.6 : 1.8, rpg.worldTier);
                spawnFloatingText(targetMob.x, targetMob.y - 96, 'STAGGERED!', '#ffe082', false);
              }
              if (m2 === 'a') {
                const splash = Math.max(5, Math.round(roll.amount * 0.5));
                for (const other of activeMobs) {
                  if (other.alive && other.id !== targetMob.id && distance(targetMob, other) <= 135) {
                    applyDamageToMob(other, splash, false, undefined, true);
                  }
                }
              }
            }
          } else {
            const isDart = spellId === 'cinder_dart';
            const launchOrb = (dmg: number, crit: boolean, offsetY = 0, isMainBolt = false) => {
              const bolt = drawBolt(isDart, rank);
              const fromStaff = rpg.classId === 'ember_pyromancer';
              const x = heroState.x + (fromStaff ? heroState.facing * 24 : 0);
              const y = heroState.y - (fromStaff ? 74 : 44) + offsetY;
              bolt.position.set(x, y);
              bolt.rotation = Math.atan2(targetMob.y - 38 - y, targetMob.x - x);
              vfxLayer.addChild(bolt);
              projectiles.push({
                graphic: bolt,
                x,
                y,
                targetMobId: targetMob.id,
                speed: isDart ? 690 : 580,
                amount: dmg,
                isCrit: crit,
                spellId,
                isMainBolt,
              });
            };
            launchOrb(roll.amount, roll.isCrit, 0, spellId === 'hearthbolt');
            if (spell.hotkey === '2' && m2 === 'a') {
              launchOrb(Math.max(4, Math.round(roll.amount * 0.42)), false, -18);
            }
            if (spell.hotkey === '2' && m2 === 'b') {
              targetMob.poisonBurnTimer = 3.0;
              targetMob.poisonBurnTick = 0.85;
            }
          }
        } else if (spell.targetMode === 'line_pierce') {
          const targetMob = resolveTargetMob();
          if (!targetMob) {
            setCombatWarning('Select a target for Starlight Lance.');
            pushHud();
            return;
          }
          if (!inRange(targetMob)) {
            setStatus(`${spell.name} out of range (move closer).`);
            pushHud();
            return;
          }

          heroState.facing = targetMob.x >= heroState.x ? 1 : -1;
          heroState.castLunge = 0.22;
          heroState.gcdRemaining = effectiveGcd;
          heroState.gcdTotal = effectiveGcd;
          heroState.cooldowns[spellId] = effectiveCd;

          const startX = heroState.x;
          const startY = heroState.y - 36;
          const ang = Math.atan2(targetMob.y - 30 - startY, targetMob.x - startX);
          const endX = startX + Math.cos(ang) * spell.range;
          const endY = startY + Math.sin(ang) * spell.range;

          const beamWidth = m5 === 'b' ? 24 : m5 === 'c' ? 11 : 16;
          const ends = m5 === 'c' ? getFanEnds({ x: startX, y: startY }, { x: targetMob.x, y: targetMob.y - 30 }, spell.range) : [{ x: endX, y: endY }];
          const beamG = new Graphics();
          const halfWidth = spell.radius + (m5 === 'b' ? 18 : 0);
          for (const end of ends) {
            // A faint band as wide as what it really hits
            beamG.moveTo(startX, startY).lineTo(end.x, end.y).stroke({ color: 0x5cf2d6, width: halfWidth * 2, cap: 'round', alpha: 0.1 });
            beamG.moveTo(startX, startY).lineTo(end.x, end.y).stroke({ color: 0x5cf2d6, width: beamWidth, cap: 'round', alpha: 0.35 });
            beamG.moveTo(startX, startY).lineTo(end.x, end.y).stroke({ color: 0xfff3ad, width: m5 === 'b' ? 9 : m5 === 'c' ? 4 : 6, cap: 'round', alpha: 0.95 });
          }
          vfx.addBeam(beamG, 0.34);
          Object.assign(report, {
            target: targetMob,
            targetId: targetMob.id,
            line: { from: { x: startX, y: startY }, to: { x: endX, y: endY }, reach: spell.radius + 18 },
          });
          cozyAudio.playSpell(spellId, true);

          const dmgMult = castMult * getFormMult(spell, m5);
          report.struck = 0;
          for (const mob of activeMobs) {
            if (!mob.alive) continue;
            const dLine = Math.min(...ends.map((end) => pointToSegmentDistance(mob.x, mob.y - 26, startX, startY, end.x, end.y)));
            if (dLine <= halfWidth + (mob.tier === 'actboss' ? 28 : 16)) {
              const roll = rollSpellEffect(spell, rank, stats.power, rng, procSpend.guaranteedCrit ? 1 : ultCritOverride, dmgMult);
              report.amount = Math.max(report.amount, Math.round(roll.amount / (roll.isCrit ? CRIT_MULTIPLIER : 1)));
              report.struck += 1;
              mob.lanternMarkTimer = 4.5 + stats.talentEffects.markExtendSec;
              applyDamageToMob(mob, roll.amount, roll.isCrit, spellId);
              if (mob.alive) spawnFloatingText(mob.x, mob.y - 94, 'Lantern Marked!', '#7ef5e3', false);
            }
          }
          if (procSpend.shockwaveRadius > 0) {
            spawnRing(targetMob.x, targetMob.y - 18, procSpend.shockwaveRadius, 0x63f2d6, 0.5);
          }
        } else if (spell.targetMode === 'aoe_target') {
          const isMoat = spellId === 'kindle_ring' && m3 === 'c';
          const targetMob = isMoat ? { id: null, x: heroState.x, y: heroState.y } : resolveTargetMob();
          if (!targetMob) {
            setCombatWarning(`Select a target for ${spell.name}.`);
            pushHud();
            return;
          }
          if (!(targetMob.id === null || inRange(targetMob as MobEntity))) {
            setStatus(`${spell.name} out of range (move closer).`);
            pushHud();
            return;
          }

          heroState.facing = targetMob.x >= heroState.x ? 1 : -1;
          heroState.castLunge = 0.22;
          heroState.gcdRemaining = effectiveGcd;
          heroState.gcdTotal = effectiveGcd;
          heroState.cooldowns[spellId] = effectiveCd;
          const emberMult =
            (1 + stats.emberBonusPct) *
            castMult *
            getFormMult(spell, spell.hotkey === '5' ? m5 : m3);
          const effectiveRadius = reach.radius;
          const roll = rollSpellEffect(spell, rank, stats.power, rng, ultCritOverride, emberMult);
          Object.assign(report, { target: { x: targetMob.x, y: targetMob.y }, targetId: targetMob.id, amount: roll.amount, radius: effectiveRadius });
          cozyAudio.playSpell(spellId, roll.isCrit);

          if (spellId === 'phoenix_mortar') {
            const meteor = new Graphics();
            meteor.circle(0, 0, 14).fill({ color: 0xffc857, alpha: 0.96 });
            meteor.circle(0, 0, 24).fill({ color: 0xff5a26, alpha: 0.42 });
            vfxLayer.addChild(meteor);
            mortarArcs.push({
              graphic: meteor,
              startX: heroState.x + heroState.facing * 24,
              startY: heroState.y - 78,
              targetX: targetMob.x,
              targetY: targetMob.y,
              age: 0,
              duration: 0.44,
              radius: effectiveRadius,
              amount: roll.amount,
              isCrit: roll.isCrit,
            });
            if (stats.talentEffects.twinMortarPct > 0) {
              const twin = new Graphics();
              twin.circle(0, 0, 10).fill({ color: 0xfff3ad, alpha: 0.96 });
              twin.circle(0, 0, 18).fill({ color: 0xff8c2b, alpha: 0.42 });
              vfxLayer.addChild(twin);
              mortarArcs.push({
                graphic: twin,
                startX: heroState.x + heroState.facing * 24,
                startY: heroState.y - 78,
                targetX: targetMob.x,
                targetY: targetMob.y,
                age: 0,
                duration: 0.78,
                radius: effectiveRadius,
                amount: Math.round(roll.amount * stats.talentEffects.twinMortarPct),
                isCrit: roll.isCrit,
                leavesNoPatch: true,
              });
            }
          } else {
            spawnRing(targetMob.x, targetMob.y - 12, effectiveRadius, 0xff9a3d, 0.42);
            let hitCount = 0;
            for (const mob of activeMobs) {
              if (mob.alive && distance(targetMob, mob) <= effectiveRadius) {
                const r = rollSpellEffect(spell, rank, stats.power, rng, ultCritOverride, emberMult);
                applyDamageToMob(mob, r.amount, r.isCrit, spellId);
                hitCount += 1;
              }
            }
            if (procSpend.doubleBurnPatch) {
              const patchG = new Graphics();
              hazardLayer.addChild(patchG);
              groundHazards.push({
                graphic: patchG,
                x: targetMob.x,
                y: targetMob.y,
                radius: Math.round(effectiveRadius * 0.95),
                remainingSec: 4.0,
                tickAccum: 0.3,
                tickDamage: Math.max(6, Math.round(stats.power * 0.55)),
              });
            }
            if (isMoat) pushAway(heroState, activeMobs, effectiveRadius, THIRD_FORMS.hearthMoat.push);
            if (spell.hotkey === '3' && m3 === 'a' && hitCount > 0) {
              const leech = Math.round(hitCount * getLeechPerFoe(stats.maxHp) * getHealMult());
              heroState.hp = Math.min(stats.maxHp, heroState.hp + leech);
              spawnFloatingText(heroState.x, heroState.y - 84, `+${leech}`, '#85f2a6', false);
            }
          }
        } else if (spell.targetMode === 'aoe_self') {
          const isBastion = spellId === 'bastion_slam';
          const isCrack = isBastion && m5 === 'c';
          // Nobody has to be near for a slam, so look for a foe without picking one
          const ahead = isBastion ? (activeMobs.find((m) => m.id === heroState.selectedMobId && m.alive) ?? activeMobs.find((m) => m.id === selectNextTabTarget(heroState, activeMobs, null)) ?? null) : null;
          if (isBastion && !isLanding && spellTwists.tryLeap(ahead, () => castSpell(spellId, true))) {
            heroState.hopTimer = Math.max(heroState.hopTimer, 0.32);
            heroState.gcdRemaining = effectiveGcd;
            heroState.gcdTotal = effectiveGcd;
            heroState.moveTarget = null;
            moveMarker.visible = false;
            cozyAudio.playHop();
            pushHud();
            return;
          }
          const morphDmgMult = isBastion
            ? castMult * (1 + stats.emberBonusPct) * getFormMult(spell, m5)
            : castMult * getFormMult(spell, m3);
          const effectiveRadius = reach.radius;
          report.radius = effectiveRadius;
          report.amount = rollSpellEffect(spell, rank, stats.power, rng, 0, morphDmgMult).amount;
          heroState.castLunge = 0.22;
          heroState.gcdRemaining = effectiveGcd;
          heroState.gcdTotal = effectiveGcd;
          heroState.cooldowns[spellId] = effectiveCd;
          if (ahead) heroState.facing = ahead.x >= heroState.x ? 1 : -1;
          const crackAngle = ahead ? Math.atan2(ahead.y - heroState.y, ahead.x - heroState.x) : heroState.facing > 0 ? 0 : Math.PI;
          const crackEnd = { x: heroState.x + Math.cos(crackAngle) * THIRD_FORMS.longCrack.length, y: heroState.y + Math.sin(crackAngle) * THIRD_FORMS.longCrack.length };
          const isStruck = (mob: MobEntity) =>
            isCrack
              ? pointToSegmentDistance(mob.x, mob.y, heroState.x, heroState.y, crackEnd.x, crackEnd.y) <= THIRD_FORMS.longCrack.halfWidth + (mob.tier === 'actboss' ? 28 : 12)
              : distance(heroState, mob) <= effectiveRadius;
          if (isCrack) drawCrack(heroState, crackEnd);
          else spawnRing(heroState.x, heroState.y - 12, effectiveRadius, isBastion ? 0xffc857 : 0x4cd68c, 0.45);
          if (isBastion) heroState.screenShake = Math.max(heroState.screenShake, 6);
          cozyAudio.playSpell(spellId, isBastion);

          let hitCount = 0;
          for (const mob of activeMobs) {
            if (mob.alive && isStruck(mob)) {
              const roll = rollSpellEffect(spell, rank, stats.power, rng, ultCritOverride, morphDmgMult);
              if (isBastion) mob.lanternMarkTimer = 4.5;
              applyDamageToMob(mob, roll.amount, roll.isCrit, spellId);
              hitCount += 1;
              if (!isBastion && mob.alive && !mob.isElite && !mob.isDummy) {
                const { rootSec, pullSpeed } = stats.talentEffects;
                if (rootSec > 0) mob.staggerTimer = Math.max(mob.staggerTimer ?? 0, rootSec);
                const gap = distance(heroState, mob);
                if (pullSpeed > 0 && gap > 70) {
                  mob.knockVx = ((heroState.x - mob.x) / gap) * pullSpeed;
                  mob.knockVy = ((heroState.y - mob.y) / gap) * pullSpeed;
                }
              }
            }
          }

          report.struck = hitCount;
          if (!isBastion && m3 === 'a' && hitCount > 0) {
            const leech = Math.round(hitCount * getLeechPerFoe(stats.maxHp) * getHealMult());
            heroState.hp = Math.min(stats.maxHp, heroState.hp + leech);
            spawnFloatingText(heroState.x, heroState.y - 84, `+${leech}`, '#85f2a6', false);
          }

          if (!isBastion && stats.passives.has('bramble_echo')) {
            delayedPulses.push({
              delay: 0.42,
              x: heroState.x,
              y: heroState.y,
              radius: effectiveRadius,
              mult: 0.45,
              spellId: 'briar_nova',
            });
          }
          if (!isBastion && stats.talentEffects.aoeEchoPct > 0) {
            delayedPulses.push({
              delay: 0.6,
              x: heroState.x,
              y: heroState.y,
              radius: effectiveRadius,
              mult: stats.talentEffects.aoeEchoPct * morphDmgMult,
              spellId,
            });
          }
        } else if (spell.targetMode === 'self') {
          heroState.castLunge = 0.16;
          heroState.gcdRemaining = effectiveGcd;
          heroState.gcdTotal = effectiveGcd;
          heroState.cooldowns[spellId] = effectiveCd;
          const roll = rollSpellEffect(spell, rank, stats.power, rng, stats.critChance, 1 + stats.mendBonusPct);
          const heal = Math.round(computeHeal(roll.amount, stats.maxHp) * getHealMult());
          heroState.hp = Math.min(stats.maxHp, heroState.hp + heal);
          if (spellId === 'hearth_rally') {
            heroState.ironbarkWardTimer = 4.0 + stats.talentEffects.wardExtraSec;
            spawnFloatingText(heroState.x, heroState.y - 126, '🛡️ Ironbark Ward (-30% dmg)', '#ffe485', false);
          }
          if (stats.passives.has('crumb_crown')) {
            crumbBuffTimer = 5.0;
            spawnFloatingText(heroState.x, heroState.y - 144, '👑 Baker’s Rush (+15% dmg · +18% spd)', '#ffd56b', false);
          }
          if (heroState.poisonDebuff) {
            heroState.poisonDebuff = null;
            heroState.venomWardTimer = VENOM_WARD_SEC;
            spawnFloatingText(heroState.x, heroState.y - 108, 'Venom Cleansed!', '#b8ffcf', false);
          }
          shaveCooldown('5', stats.talentEffects.healRefundSec);
          if (stats.talentEffects.healBurstPct > 0) {
            spawnRing(heroState.x, heroState.y - 12, 170, 0xff9a3d, 0.42);
            const burst = Math.round(stats.power * stats.talentEffects.healBurstPct);
            for (const mob of activeMobs) {
              if (mob.alive && distance(heroState, mob) <= 170) applyDamageToMob(mob, burst, false, spellId, true);
            }
          }
          spawnRing(heroState.x, heroState.y - 18, 76, 0xffe27a, 0.5);
          spawnFloatingText(heroState.x, heroState.y - 84, `+${heal}`, '#85f2a6', roll.isCrit);
          cozyAudio.playSpell(spellId, roll.isCrit);
        }

        const aimAt = report.target;
        heroRig.play(spellId, aimAt ? Math.atan2(aimAt.y - heroState.y, Math.abs(aimAt.x - heroState.x)) : 0);
        spellLooks.onCast(spellId, heroState, report, spellId === 'bastion_slam' && m5 === 'c', rank);
        gearPowers.onCast(spell, report);
        spellTwists.onCast(spell, report);
        // Act 2 Rune & Chase Epic on-cast procs
        if (spell.hotkey === '5' && stats.runes.has('cinderheart')) {
          // One ring at a time: the new one puts the old one out
          for (const hz of groundHazards) if (hz.isCinderheart) hz.remainingSec = 0;
          const patchG = new Graphics();
          hazardLayer.addChild(patchG);
          groundHazards.push({
            graphic: patchG,
            isCinderheart: true,
            x: heroState.x,
            y: heroState.y,
            radius: RUNE_POWER.cinderheart.radius,
            remainingSec: RUNE_POWER.cinderheart.sec * (stats.runePairs.has('kindling') ? PAIR_POWER.kindlingSecMult : 1),
            tickAccum: 0.4,
            tickDamage: Math.max(5, Math.round(stats.power * RUNE_POWER.cinderheart.mult)),
          });
        }
        if (stats.passives.has('chimebell_echo')) {
          for (const id of Object.keys(heroState.cooldowns) as SpellId[]) {
            if (id !== spellId && !SPELL_MAP[id]?.isUltimate && (heroState.cooldowns[id] ?? 0) > 0) {
              heroState.cooldowns[id] = Math.max(0, (heroState.cooldowns[id] ?? 0) - 0.6);
            }
          }
        }
        // Supernova Cataclysm Solar Overcharge: every spell cast chains an Ember Nova!
        if (ultimateState?.spellId === 'supernova_cataclysm') {
          const anchor = activeMobs.find((m) => m.id === heroState.selectedMobId && m.alive) ?? heroState;
          spawnRing(anchor.x, anchor.y - 16, 130, 0xff8c2b, 0.34);
          const novaDmg = getSolarNovaDamage(stats.power);
          for (const mob of activeMobs) {
            if (mob.alive && distance(anchor, mob) <= 130) {
              applyDamageToMob(mob, novaDmg, true, 'supernova_cataclysm', true);
            }
          }
        }

        pushHud();
      }

      function tabTarget() {
        const nextId = selectNextTabTarget(heroState, activeArea.mobs.filter(isWorthTargeting), heroState.selectedMobId);
        heroState.selectedMobId = nextId;
        if (nextId) cozyAudio.playTargetSelect();
        else setCombatWarning('No living enemies nearby — check Minimap or enter a Dungeon Portal!');
        pushHud();
      }

      function hearthstoneHome() {
        cozyAudio.stopMarcusRattle();
        heroState.poisonDebuff = null;
        heroState.flaskCharges = getMaxSips();
        heroState.flaskKillsTowardNext = 0;
        for (const m of activeArea.mobs) {
          m.aggroTimer = 0;
          m.rattlingTimer = 0;
          m.charge = undefined;
        }
        const { area: homeArea, pos: homePos, name: homeName } = ACT_HOMES[activeAct];
        if (currentArea !== homeArea) {
          enterArea(homeArea, homePos.x + 84, homePos.y + 18, { silent: true });
        } else {
          heroState.x = homePos.x + 84;
          heroState.y = homePos.y + 18;
          heroState.moveTarget = null;
          moveMarker.visible = false;
        }
        spawnRing(heroState.x, heroState.y - 18, 95, 0xffe082, 0.55);
        cozyAudio.playHearthstone();
        setStatus(`Returned to ${homeName} · Hearth Flask refilled.`);
        pushHud();
      }

      const getStops = () => getTravelStops(activeAct, { 1: waystoneLit, 2: act2WaystoneLit, 3: coast.waystoneLit }[activeAct], rpg.foundWaystones);

      function teleportWaystone(stopId: string) {
        const stop = WAYSTONES.find((w) => w.id === stopId && w.act === activeAct);
        if (!stop || !getStops().some((s) => s.id === stopId && s.lit)) return;
        cozyAudio.stopMarcusRattle();
        const overworldArea = ACT_HOMES[activeAct].area;
        const wsPos = stop.pos;
        if (currentArea !== overworldArea) {
          enterArea(overworldArea, wsPos.x, wsPos.y + 52, { silent: true });
        } else {
          heroState.x = wsPos.x;
          heroState.y = wsPos.y + 52;
          heroState.moveTarget = null;
          moveMarker.visible = false;
        }
        spawnRing(heroState.x, heroState.y - 18, 95, 0x6ff5dd, 0.55);
        cozyAudio.playWaystoneLight();
        setStatus(`✦ Traveled to ${stop.name}.`);
        pushHud();
      }

      /** Starts the given acts over. The other acts keep everything done in them. */
      function resetRun(reason?: string, acts: readonly ActId[] = [activeAct]) {
        cozyAudio.stopMarcusRattle();
        if (acts.includes(1)) {
          runClearRewarded = false;
          shrineState = 'idle';
          shrineWaveMobIds = [];
          gateUnsealNotified = false;
          gateReadyNotified[1] = false;
          for (const lan of roadLanterns) lan.lit = lan.id === 'lan-1';
        }
        if (acts.includes(2)) {
          act2RunClearRewarded = false;
          act2ShrineState = 'idle';
          act2ShrineWaveMobIds = [];
          openedFloodgates.clear();
          act2GateUnsealNotified = false;
          gateReadyNotified[2] = false;
          for (const lan of act2RoadLanterns) lan.lit = lan.id === 'a2-lan-1';
        }
        if (acts.includes(3)) {
          coast.reset();
          act3GateUnsealNotified = false;
        }
        finale = null;
        bossJustFell = false;
        for (const act of acts) {
          actRuns[act] = startRun();
          const built = buildActRun(act);
          Object.assign(areas, built.areas);
          wildEvents[act] = built.events;
          favorsOut[act] = dealActFavors(act);
          for (const key of doneFavors) if (key.split('-')[1] === String(act)) doneFavors.delete(key);
        }
        wilds.reset();
        rpg.camp = startCampRun(rpg.camp, acts);
        // Somebody else comes to the stall with a wish
        rpg.stall = { ...(rpg.stall ?? createStallState()), wish: (rpg.stall?.wish ?? 0) + 1 };
        heroState.blessing = null;

        heroState.hp = getStats().maxHp;
        heroState.flaskCharges = getMaxSips();
        heroState.flaskKillsTowardNext = 0;
        heroState.poisonDebuff = null;
        ultimateState = null;
        heroState.cooldowns.astral_hearthstorm = 0;
        heroState.cooldowns.supernova_cataclysm = 0;
        heroState.cooldowns.worldtree_titan = 0;

        const { area: homeArea, pos: homePos } = ACT_HOMES[activeAct];
        enterArea(homeArea, homePos.x + 88, homePos.y + 18, { silent: true });
        heroState.areaBanner = {
          title: `Act ${activeAct} · ${WORLD_TIERS[rpg.worldTier].badge} Expedition`,
          subtitle: WORLD_TIERS[rpg.worldTier].description,
          timestamp: gameMs(),
        };
        spawnRing(heroState.x, heroState.y - 18, 108, 0xffe082, 0.55);
        cozyAudio.playHearthstone();
        setStatus(
          reason ??
            (rpg.totalKills === 0 && rpg.level === 1
              ? 'Kettle-Keeper Rowan waves at you from the other side of the fire.'
              : `A fresh ${WORLD_TIERS[rpg.worldTier].label} run of Act ${activeAct}. The other acts are just as you left them.`),
        );
        persist();
        pushHud();
      }

      function setWorldTier(tier: WorldTier) {
        if (rpg.worldTier === tier) return;
        rpg.worldTier = tier;
        resetRun(`Switched to ${WORLD_TIERS[tier].badge} World Tier! Foes in every act rescaled.`, ACT_IDS);
      }

      function gambleSlot(slot: GearSlot) {
        const cost = getRelicCost(slot, rpg.level);
        if (rpg.hearthDust < cost) {
          setStatus(`Need ✨ ${cost} Hearth Dust to gamble a Mystery ${slot}.`);
          pushHud();
          return;
        }
        rpg.hearthDust -= cost;
        const stats = getStats();
        const rolled = rollMysteryRelic({
          slot,
          heroLevel: rpg.level,
          classId: rpg.classId,
          magicFind: stats.magicFind,
          worldTier: rpg.worldTier,
          rng,
          idSeed: `gamble-${Date.now()}-${lootSeq++}`,
          actNumber: activeAct,
          owned: getOwnedGear(),
        });
        heroState.lastGambledItem = rolled;
        cozyAudio.playGambleRoll();
        spawnRing(heroState.x, heroState.y - 20, 88, getItemLook(rolled).hex, 0.5);
        receiveItem(rolled, heroState.x, heroState.y - 40);
      }

      function switchClass(classId: ClassId) {
        if (!CLASSES[classId]?.playable || rpg.classId === classId) return;
        const byClass = { ...(rpg.talentsByClass ?? {}), [rpg.classId]: rpg.talents };
        rpg.classId = classId;
        rpg.talentsByClass = byClass;
        rpg.talents = byClass[classId] ?? {};
        rpg.equipped = fitStarterGear(rpg.equipped, classId);
        heroRig.setClass(classId);
        heroState.cooldowns = {};
        heroState.hp = Math.min(getStats().maxHp, heroState.hp);
        spawnRing(heroState.x, heroState.y - 20, 88, 0xffc857, 0.45);
        cozyAudio.playEnchant();
        setStatus(`Switched to ${CLASSES[classId].name}! Class talents & 6 spells ready.`);
        persist();
        pushHud();
      }

      bridgeRef.current = {
        castSpell,
        tabTarget,
        useFlask,
        interact,
        switchClass,
        setWorldTier,
        gambleSlot,
        hearthstone: hearthstoneHome,
        toggleSnailMount: toggleMount,
        teleportWaystone,
        resetRun: () => resetRun(),
        brewTea: (teaId) => {
          rpg.activeTea = teaId;
          weather.setTea(teaId);
          cozyAudio.playTeaBrew();
          const tea = CAMPFIRE_TEAS[teaId];
          spawnRing(heroState.x, heroState.y - 16, 86, 0xffe082, 0.5);
          setStatus(`Brewed ${tea.icon} ${tea.name}: ${tea.effectSummary}`);
          persist();
          pushHud();
        },
        acceptStoryQuest: () => {
          const next = acceptQuest(rpg.storyQuests, activeAct, rpg.level);
          if (next === rpg.storyQuests || !quests.isNearGiver()) return;
          rpg.storyQuests = next;
          cozyAudio.playGateUnseal();
          setStatus(`📖 New quest: ${getCurrentQuest(next, activeAct)!.title}. It’s marked in gold on your map (J opens the log).`);
          quests.redraw();
          persist();
          pushHud();
        },
        finishStoryQuest: (rewardIndex, giftId) => {
          const active = rpg.storyQuests.active[activeAct];
          const next = completeQuest(rpg.storyQuests, activeAct, giftId);
          if (!active || !next || !quests.isNearGiver()) return;
          const quest = STORY_QUEST_MAP[active.id];
          const reward = createQuestRewards(quest, rpg.classId, rpg.level)[rewardIndex];
          if (!reward) return;
          rpg.storyQuests = next;
          cozyAudio.playChestOpen();
          spawnRing(heroState.x, heroState.y - 20, 150, 0xffe27a, 0.7);
          const gift = quest.gifts?.find((g) => g.id === giftId);
          setStatus(gift ? `📖 ${gift.reply} (${gift.effect})` : `📖 Quest finished: ${quest.title}`);
          if (reward.kind === 'item') {
            receiveItem({ ...reward.item, id: `${reward.item.id}-${Date.now()}` }, heroState.x, heroState.y - 40);
          } else {
            rpg.hearthDust += reward.purse.dust;
            rpg.sunkenBrass += reward.purse.brass;
            if (reward.purse.rune) grantRandomRune('Quest Rune');
            spawnFloatingText(heroState.x, heroState.y - 124, `+${reward.purse.dust} Dust`, '#ffe27a', true);
          }
          const lastOfAct = STORY_QUESTS.filter((q) => q.act === quest.act).at(-1)?.id === quest.id;
          giveKey(lastOfAct ? 'royal' : 'brass', heroState);
          grantXp(getQuestXp(quest));
          quests.redraw();
          persist();
          pushHud();
        },
        claimBounty: (bountyId) => {
          const { bounties, nextSeq, claimed } = replaceClaimedBounty(
            rpg.bounties,
            bountyId,
            rpg.bountyCycleSeq,
            getJobSeeker(),
          );
          if (!claimed) return;
          rpg.bounties = bounties;
          rpg.bountyCycleSeq = nextSeq;
          jobNews = null;
          const dust = Math.round(claimed.dustReward * getJobDustMult(rpg.camp.standing));
          rpg.hearthDust += dust;
          if (claimed.hard) rpg.keepsakes += 1;
          cozyAudio.playChestOpen();
          gainStanding(claimed.hard ? 'hardJob' : 'job');
          grantXp(claimed.xpReward);
          if (claimed.grantsLootCache) {
            const cacheItem = rollGear({
              itemLevel: Math.max(2, rpg.level + 1),
              classId: rpg.classId,
              tier: 'miniboss',
              actNumber: activeAct,
              magicFind: getStats().magicFind + 0.15,
              epicChanceMult: getTierCfg().epicChanceMult,
              rng,
              idSeed: `bounty-${Date.now()}-${lootSeq++}`,
              sourceLabel: 'Thanks from the camp',
            });
            receiveItem(cacheItem, heroState.x, heroState.y - 40);
          }
          const { who, thanks } = getJobNote(claimed);
          setStatus(`📜 ${who}: ${thanks} +${dust} Dust, +${claimed.xpReward} XP${claimed.hard ? ' and a 🎗️ Keepsake' : ''}`);
          persist();
          pushHud();
        },
        swapBounty: (bountyId) => {
          const { bounties, nextSeq } = swapBounty(rpg.bounties, bountyId, rpg.bountyCycleSeq, getJobSeeker());
          rpg.bounties = bounties;
          rpg.bountyCycleSeq = nextSeq;
          persist();
          pushHud();
        },
        wearTitle: (id) => {
          rpg.deeds = wearTitle(rpg.deeds, id);
          persist();
          pushHud();
        },
        claimBestiaryChapter: (id) => {
          const { codex, keepsakes } = claimChapter(rpg.codex, id);
          if (keepsakes === 0) return;
          rpg.codex = codex;
          rpg.keepsakes += keepsakes;
          cozyAudio.playChestOpen();
          setStatus(`📖 A full chapter! +${keepsakes} 🎗️ Keepsake${keepsakes > 1 ? 's' : ''} for the camp.`);
          persist();
          pushHud();
        },
        buyCampUpgrade: (upgradeId) => {
          if (!canBuyCampUpgrade(upgradeId, rpg.campUpgrades, rpg.keepsakes)) return;
          const current = rpg.campUpgrades[upgradeId] ?? 0;
          rpg.keepsakes -= getCampUpgradeCost(current);
          rpg.campUpgrades = { ...rpg.campUpgrades, [upgradeId]: current + 1 };
          heroState.hp = Math.min(getStats().maxHp, heroState.hp + 18);
          cozyAudio.playLevelUp();
          spawnRing(heroState.x, heroState.y - 20, 96, 0xffe082, 0.5);
          campLife.redraw();
          fishing.redraw();
          setStatus(`Upgraded ${CAMP_UPGRADE_MAP[upgradeId].name} to Rank ${current + 1}!`);
          persist();
          pushHud();
        },
        equipFromBag: (itemId) => {
          const idx = rpg.bag.findIndex((i) => i.id === itemId);
          if (idx === -1) return;
          const candidate = rpg.bag[idx];
          const previous = rpg.equipped[candidate.slot];
          const nextBag = [...rpg.bag];
          nextBag.splice(idx, 1);
          if (previous) nextBag.splice(idx, 0, previous);
          rpg.equipped = { ...rpg.equipped, [candidate.slot]: candidate };
          rpg.bag = nextBag;
          heroState.hp = Math.min(getStats().maxHp, heroState.hp);
          cozyAudio.playEquip();
          setStatus(`Equipped ${candidate.name}!`);
          persist();
          pushHud();
        },
        salvageItem: (itemId) => {
          if (rpg.lockedItemIds.includes(itemId)) {
            setStatus('🔒 Item is locked — Shift+Click to unlock before salvaging.');
            pushHud();
            return;
          }
          const idx = rpg.bag.findIndex((i) => i.id === itemId);
          if (idx === -1) return;
          const item = rpg.bag[idx];
          const dust = salvage(item);
          rpg.bag = rpg.bag.filter((i) => i.id !== itemId);
          rpg.hearthDust += dust;
          cozyAudio.playSalvage();
          setStatus(`Salvaged ${item.name} → +${dust} Hearth Dust`);
          persist();
          pushHud();
        },
        handleMany: (what, itemIds) => {
          const picked = new Set(itemIds);
          const mine = rpg.bag.filter((i) => picked.has(i.id));
          if (mine.length === 0) return;
          const locked = new Set(rpg.lockedItemIds);
          if (what === 'lock') {
            // A mixed handful is locked first; a second press opens all of them
            const isAll = mine.every((i) => locked.has(i.id));
            rpg.lockedItemIds = isAll ? rpg.lockedItemIds.filter((id) => !picked.has(id)) : [...new Set([...rpg.lockedItemIds, ...mine.map((i) => i.id)])];
            cozyAudio.playTargetSelect();
            setStatus(`${isAll ? '🔓 Unlocked' : '🔒 Locked'} ${mine.length} ${mine.length === 1 ? 'piece' : 'pieces'}.`);
          } else if (what === 'vault') {
            let moved = 0;
            for (const item of mine) {
              const res = moveBagToStash(rpg.bag, rpg.stash, item.id, STASH_MAX);
              if (!res.moved) break;
              rpg.bag = res.bag;
              rpg.stash = res.stash;
              moved += 1;
            }
            if (moved > 0) cozyAudio.playEquip();
            setStatus(moved < mine.length ? `📦 ${moved} put away. The vault is full (${STASH_MAX}/${STASH_MAX})!` : `📦 ${moved} ${moved === 1 ? 'piece' : 'pieces'} put in the vault.`);
          } else {
            const gone = mine.filter((i) => !locked.has(i.id));
            const dust = gone.reduce((sum, item) => sum + salvage(item), 0);
            const ids = new Set(gone.map((i) => i.id));
            rpg.bag = rpg.bag.filter((i) => !ids.has(i.id));
            rpg.hearthDust += dust;
            if (gone.length > 0) cozyAudio.playSalvage();
            const kept = mine.length - gone.length;
            setStatus(`Salvaged ${gone.length} → +${dust} Hearth Dust${kept > 0 ? ` · ${kept} locked ${kept === 1 ? 'piece' : 'pieces'} kept` : ''}`);
          }
          persist();
          pushHud();
        },
        salvageJunk: () => {
          let gained = 0;
          let count = 0;
          const kept: GearItem[] = [];
          for (const item of rpg.bag) {
            if (isJunk(item, rpg.equipped, rpg.classId, rpg.lockedItemIds)) {
              gained += salvage(item);
              count += 1;
            } else {
              kept.push(item);
            }
          }
          if (count === 0) return;
          rpg.bag = kept;
          rpg.hearthDust += gained;
          cozyAudio.playSalvage();
          setStatus(`Salvaged ${count} junk items → +${gained} Hearth Dust`);
          persist();
          pushHud();
        },
        salvageDowngrades: () => {
          const res = salvageNonUpgrades(rpg.bag, rpg.equipped, rpg.classId, rpg.lockedItemIds);
          for (const item of rpg.bag) if (!res.kept.includes(item)) salvage(item);
          if (res.salvagedCount === 0) {
            setStatus('No unlocked downgrades to salvage!');
            pushHud();
            return;
          }
          rpg.bag = res.kept;
          rpg.hearthDust += res.gainedDust;
          cozyAudio.playSalvage();
          setStatus(`Salvaged ${res.salvagedCount} non-upgrades → +${res.gainedDust} Hearth Dust (locked & upgrades kept!)`);
          persist();
          pushHud();
        },
        toggleLock: (itemId) => {
          const wasLocked = rpg.lockedItemIds.includes(itemId);
          rpg.lockedItemIds = toggleItemLock(rpg.lockedItemIds, itemId);
          cozyAudio.playTargetSelect();
          setStatus(wasLocked ? '🔓 Unlocked item.' : '🔒 Locked item (protected from salvage).');
          persist();
          pushHud();
        },
        depositToStash: (itemId) => {
          const res = moveBagToStash(rpg.bag, rpg.stash, itemId, STASH_MAX);
          if (res.full) {
            setStatus(`Campfire Vault is full (${STASH_MAX}/${STASH_MAX})!`);
            pushHud();
            return;
          }
          if (!res.moved) return;
          rpg.bag = res.bag;
          rpg.stash = res.stash;
          cozyAudio.playEquip();
          setStatus(`Stored ${res.moved.name} in Campfire Vault.`);
          persist();
          pushHud();
        },
        withdrawFromStash: (itemId) => {
          const res = moveStashToBag(rpg.bag, rpg.stash, itemId, BAG_MAX);
          if (res.full) {
            setStatus(`Backpack is full (${BAG_MAX}/${BAG_MAX})! Salvage or store an item first.`);
            pushHud();
            return;
          }
          if (!res.moved) return;
          rpg.bag = res.bag;
          rpg.stash = res.stash;
          cozyAudio.playLootPickup();
          setStatus(`Withdrew ${res.moved.name} to Backpack.`);
          persist();
          pushHud();
        },
        sortStash: () => {
          rpg.stash = sortGearItems(rpg.stash, rpg.classId);
          cozyAudio.playTargetSelect();
          setStatus('Sorted Campfire Vault by slot, rarity, and DPS score.');
          persist();
          pushHud();
        },
        resetDpsMeter: () => {
          damageLog = [];
          pushHud();
        },
        enchantSlot: (slot) => {
          const item = rpg.equipped[slot];
          if (!item || item.enchanted) return;
          if (rpg.hearthDust < ENCHANT_DUST_COST) {
            setStatus(`Need ${ENCHANT_DUST_COST} Hearth Dust to enchant.`);
            pushHud();
            return;
          }
          rpg.hearthDust -= ENCHANT_DUST_COST;
          const enchanted = applyCampfireEnchant(item, rng);
          rpg.equipped = { ...rpg.equipped, [slot]: enchanted };
          cozyAudio.playEnchant();
          spawnRing(heroState.x, heroState.y - 20, 84, 0xffd56b, 0.5);
          setStatus(`${enchanted.name} — ${enchanted.enchantLabel}!`);
          persist();
          pushHud();
        },
        rollReforgeSlot: (slot, statKey) => {
          const item = rpg.equipped[slot];
          if (!item || !canReforgeItem(item)) return;
          const cost = getReforgeCost(item, item.reforgeCount ?? 0);
          if (rpg.hearthDust < cost.dust || rpg.sunkenBrass < cost.brass) {
            setStatus(`Need ✨ ${cost.dust} Dust & ⚙️ ${cost.brass} Brass to reforge ${item.name}.`);
            pushHud();
            return;
          }
          rpg.hearthDust -= cost.dust;
          rpg.sunkenBrass -= cost.brass;
          const cand = rollReforgeCandidate(item, statKey, rng);
          pendingReforge = { slot, itemId: item.id, ...cand };
          cozyAudio.playGambleRoll();
          setStatus(`🎲 Rolled a new stat for ${item.name} — choose Keep Old or Take New!`);
          persist();
          pushHud();
        },
        resolveReforge: (keepNew) => {
          if (!pendingReforge) return;
          const item = rpg.equipped[pendingReforge.slot];
          if (!item || item.id !== pendingReforge.itemId) {
            pendingReforge = null;
            pushHud();
            return;
          }
          const updated = applyReforgeChoice(item, pendingReforge, keepNew);
          rpg.equipped = {
            ...rpg.equipped,
            [pendingReforge.slot]: { ...updated, reforgeCount: (item.reforgeCount ?? 0) + 1 },
          };
          pendingReforge = null;
          cozyAudio.playEnchant();
          setStatus(keepNew ? `✦ Reforged ${item.name} with new stat!` : `Kept original stat on ${item.name}.`);
          persist();
          pushHud();
        },
        startBossRush,
        cookMeal: (mealId) => {
          const next = cookMeal(mealId, rpg.camp);
          if (next === rpg.camp || !getResidents(rpg.codex).includes('cook')) return;
          const hpShare = heroState.hp / getStats().maxHp;
          rpg.camp = next;
          heroState.hp = Math.round(getStats().maxHp * hpShare);
          const meal = MEAL_MAP[mealId];
          cozyAudio.playMealServed();
          spawnFloatingText(heroState.x, heroState.y - 110, `${meal.icon} ${meal.effect}`, '#ffd9a0', true);
          setStatus(`${meal.icon} ${meal.name}. ${meal.line} (${meal.effect} until your next New Run)`);
          persist();
          pushHud();
        },
        takeHunt: (mobId) => {
          if (!canTakeHunt(rpg.camp, activeAct) || !getResidents(rpg.codex).includes('board')) return;
          const mob = markWanted(getOutdoors(activeAct).mobs, mobId);
          if (!mob) return;
          rpg.camp = takeHunt(rpg.camp, activeAct, mobId);
          const vis = mobVisuals.get(mob.id);
          if (vis) {
            // Drawn again, so that its name says so
            mobVisuals.delete(mob.id);
            vis.container.destroy({ children: true });
            vis.shadow.destroy();
            attachMobVisual(mob);
          }
          cozyAudio.playTelegraphWarn();
          setStatus(`📌 ${mob.name} is Wanted now. Look for the orange dot on your map.`);
          persist();
          pushHud();
        },
        buyRod: (id) => {
          const bought = buyRod(rpg.camp.angler, id, rpg.hearthDust);
          if (!bought) return;
          rpg.hearthDust -= bought.price;
          rpg.camp = { ...rpg.camp, angler: bought.angler };
          cozyAudio.playEquip();
          setStatus(`🎣 ${ROD_MAP[id].name}: ${ROD_MAP[id].line}`);
          persist();
          pushHud();
        },
        holdRod: (id) => {
          rpg.camp = { ...rpg.camp, angler: holdRod(rpg.camp.angler, id) };
          cozyAudio.playEquip();
          persist();
          pushHud();
        },
        buyBait: () => {
          if (rpg.hearthDust < BAIT.price) return;
          rpg.hearthDust -= BAIT.price;
          rpg.camp = { ...rpg.camp, angler: { ...rpg.camp.angler, bait: Math.min(999, rpg.camp.angler.bait + BAIT.casts) } };
          cozyAudio.playHerbPick();
          persist();
          pushHud();
        },
        buyFromStall: (pick) => {
          const item = pick === 'key' ? null : getStall()[pick];
          if ((pick !== 'key' && !item) || !getResidents(rpg.codex).includes('peddler')) return;
          const saleId = pick === 'key' ? getStallKeyId(activeAct) : getStallSaleId(activeAct, pick);
          const price = pick === 'key' ? STALL_KEY_PRICE : getStallPrice(item!.itemLevel);
          if (rpg.camp.bought.includes(saleId) || rpg.hearthDust < price) return;
          if (item && rpg.equipped[item.slot] && rpg.bag.length >= BAG_MAX) {
            setStatus('🧺 “Lovely choice. Where were you going to put it?” Your bag is full.');
            pushHud();
            return;
          }
          rpg.hearthDust -= price;
          rpg.camp = { ...rpg.camp, bought: [...rpg.camp.bought, saleId] };
          if (item) receiveItem(item, heroState.x, heroState.y - 40);
          else giveKey('brass', heroState);
          persist();
          pushHud();
        },
        forgeSlot: (slot) => {
          const item = rpg.equipped[slot];
          if (!canForgeItem(item, rpg.hearthDust, rpg.sunkenBrass) || !item) {
            const cost = getForgeCost(item?.forgeRank ?? 0);
            setStatus(`Need ✨ ${cost.dust} Dust & ⚙️ ${cost.brass} Sunken Brass to Hearth-Forge ${slot}.`);
            pushHud();
            return;
          }
          const cost = getForgeCost(item.forgeRank ?? 0);
          rpg.hearthDust -= cost.dust;
          rpg.sunkenBrass -= cost.brass;
          const result = applyHearthForge(item, rng);
          rpg.equipped = { ...rpg.equipped, [slot]: result.item };
          heroState.hp = Math.min(getStats().maxHp, heroState.hp + 12);
          cozyAudio.playEnchant();
          spawnRing(heroState.x, heroState.y - 20, result.masterworkTriggered ? 120 : 88, result.masterworkTriggered ? 0xffe27a : 0x6ff5dd, 0.55);
          if (result.masterworkTriggered) {
            cozyAudio.playLevelUp();
            spawnFloatingText(heroState.x, heroState.y - 115, `★ MASTERWORK +${result.item.forgeRank}! (${result.masterworkText})`, '#ffe27a', true);
            setStatus(`⚒️ MASTERWORK CRIT! ${result.item.name} → +${result.item.forgeRank} & bonus ${result.masterworkText}!`);
          } else {
            spawnFloatingText(heroState.x, heroState.y - 105, `⚒️ Forged +${result.item.forgeRank}!`, '#6ff5dd', true);
            setStatus(`⚒️ Hearth-Forged ${result.item.name} to +${result.item.forgeRank} (+${(result.item.forgeRank ?? 0) * 8}% stats)!`);
          }
          persist();
          pushHud();
        },
        socketRune: (slot, runeId) => {
          const item = rpg.equipped[slot];
          if (!item || !isSocketableSlot(slot)) return;
          if ((rpg.runesOwned[runeId] ?? 0) <= 0) {
            setStatus(`No ${HEARTH_RUNE_MAP[runeId].name} in your Rune Pouch yet.`);
            pushHud();
            return;
          }
          const updated = socketRuneOnItem(item, runeId);
          rpg.equipped = { ...rpg.equipped, [slot]: updated };
          cozyAudio.playEnchant();
          spawnRing(heroState.x, heroState.y - 20, 88, 0xc97dff, 0.5);
          setStatus(`Socketed ${HEARTH_RUNE_MAP[runeId].icon} ${HEARTH_RUNE_MAP[runeId].name} into ${item.name}!`);
          persist();
          pushHud();
        },
        travelToAct,
        allocateTalent: (talentId) => {
          const next = allocateTalentPoint(talentId, rpg, rpg.talents);
          if (next === rpg.talents) return;
          rpg.talents = next;
          rpg.talentsByClass = { ...(rpg.talentsByClass ?? {}), [rpg.classId]: next };
          cozyAudio.playEnchant();
          setStatus('Allocated Talent Point!');
          persist();
          pushHud();
        },
        previewTalent: (talentId) =>
          compareStats(
            getSpellsForClass(rpg.classId),
            getUnlockedSpellRank(rpg.level),
            (s) => MORPH_SLOT[s.hotkey] && getActiveMorph(rpg.classId, MORPH_SLOT[s.hotkey]!, rpg.level, rpg.spellMorphs),
            getStats(),
            getStats({ ...rpg.talents, [talentId]: (rpg.talents[talentId] ?? 0) + 1 }),
          ),
        findLair: (kind) => findLair(areas, kind),
        previewForm: (hotkey, choice) => {
          const spell = getSpellsForClass(rpg.classId).find((s) => s.hotkey === hotkey);
          if (!spell || spell.isUltimate) return null;
          const stats = getStats();
          const { radius } = getSpellReach(spell, { hasTwist: (id) => stats.twists.has(id), morph: choice, radiusBonus: stats.briarRadiusBonus });
          const { min, max } = getSpellNumbers(spell, getUnlockedSpellRank(rpg.level), stats, choice);
          return { min, max, radius };
        },
        followBuild: (buildId) => {
          const build = STARTER_BUILDS[rpg.classId].find((b) => b.id === buildId);
          const next = build ? followBuild(build, rpg, rpg.talents) : rpg.talents;
          if (!build || next === rpg.talents) return;
          const spent = getSpentTalentPoints(next) - getSpentTalentPoints(rpg.talents);
          rpg.talents = next;
          rpg.talentsByClass = { ...(rpg.talentsByClass ?? {}), [rpg.classId]: next };
          cozyAudio.playEnchant();
          setStatus(`${build.name}: ${spent} ${spent === 1 ? 'point' : 'points'} spent. Swap any time, for free.`);
          persist();
          pushHud();
        },
        takeBackTalent: (talentId) => {
          const next = takeBackTalentPoint(talentId, rpg.level, rpg.talents);
          if (next === rpg.talents) {
            setStatus('Another talent leans on that point. Take that one back first.');
            return;
          }
          rpg.talents = next;
          rpg.talentsByClass = { ...(rpg.talentsByClass ?? {}), [rpg.classId]: next };
          heroState.hp = Math.min(getStats().maxHp, heroState.hp);
          cozyAudio.playSalvage();
          setStatus('Took one talent point back.');
          persist();
          pushHud();
        },
        resetTalents: () => {
          rpg.talents = {};
          rpg.talentsByClass = { ...(rpg.talentsByClass ?? {}), [rpg.classId]: {} };
          heroState.hp = Math.min(getStats().maxHp, heroState.hp);
          cozyAudio.playSalvage();
          setStatus('Class talents reset cleanly at the Campfire.');
          persist();
          pushHud();
        },
        selectMorph: (slot, choice) => {
          if (!canPickMorph(rpg.classId, slot, rpg.level, rpg.spellMorphs)) return;
          rpg.spellMorphs = { ...rpg.spellMorphs, [slot]: choice };
          cozyAudio.playEnchant();
          const picked = SPELL_MORPHS_BY_CLASS[rpg.classId].find((g) => g.slot === slot)?.options.find((o) => o.choice === choice);
          setStatus(`✦ ${picked?.name ?? 'Spell Morph'} is active. Swap any time, for free.`);
          persist();
          pushHud();
        },
        setEpicLooks: (on) => {
          rpg.showEpicLooks = on;
          persist();
          pushHud();
        },
        setTransmog: (slot, lookId) => {
          const next = { ...(rpg.transmog ?? {}) };
          if (lookId === null) delete next[slot];
          else next[slot] = lookId;
          rpg.transmog = next;
          if (lookId && lookId !== 'none') rpg.showEpicLooks = true;
          cozyAudio.playEnchant();
          persist();
          pushHud();
        },
        clearAllTransmog: () => {
          rpg.transmog = {};
          cozyAudio.playTargetSelect();
          persist();
          pushHud();
        },
        setFlask: (id) => {
          if ((rpg.flask ?? 'sips') === id) return;
          if (distance(heroState, ACT_HOMES[activeAct].flaskWell) > 260 || !isOverworldArea(currentArea)) return;
          rpg.flask = id;
          const def = getFlask(id);
          heroState.flaskCharges = def.charges;
          heroState.flaskKillsTowardNext = 0;
          cozyAudio.playWaterPlop();
          spawnRing(heroState.x, heroState.y - 16, 72, 0x6ef096, 0.44);
          setStatus(`${def.icon} ${def.name}. ${def.text}`);
          persist();
          pushHud();
        },
        wearPower: (id) => {
          rpg.powerBook = wearPower(getPowerBook(), id);
          heroState.hp = Math.min(getStats().maxHp, heroState.hp);
          cozyAudio.playEquip();
          const epic = id ? getEpicOfPower(id) : undefined;
          setStatus(epic ? `📖 You wear the power of ${epic.name}.` : '📖 No power worn from the book.');
          persist();
          pushHud();
        },
        claimEpic: (boss, key) => {
          const spent = spendMarks(getPowerBook(), boss, key);
          if (!spent) return;
          if (rpg.bag.length >= BAG_MAX) {
            setStatus('Your backpack is full. Make room for one piece first.');
            pushHud();
            return;
          }
          rpg.powerBook = spent.book;
          cozyAudio.playEpicDropGong();
          receiveItem(buildChaseEpic(spent.epic, rpg.level, `${Date.now()}-${lootSeq++}`), heroState.x, heroState.y);
        },
        setLootFilter: (mode) => {
          rpg.lootFilter = mode;
          setStatus(
            mode === 'off'
              ? '🎒 Cozy Loot Filter: Off (all drops go to backpack).'
              : `✨ Cozy Loot Filter: Auto-dust non-upgrade ${mode === 'common' ? 'Common' : 'Common & Uncommon'} drops.`,
          );
          persist();
          pushHud();
        },
        saveLoadout: (slotIndex, name) => {
          const res = saveBuildLoadout(rpg.loadouts ?? [], slotIndex, name, {
            classId: rpg.classId,
            equipped: rpg.equipped,
            talents: rpg.talents,
            spellMorphs: rpg.spellMorphs,
            transmog: rpg.transmog ?? {},
          });
          rpg.loadouts = res.loadouts;
          cozyAudio.playChestOpen();
          setStatus(`⚡ Saved build loadout “${res.saved.name}”!`);
          persist();
          pushHud();
        },
        applyLoadout: (loadoutId) => {
          const found = (rpg.loadouts ?? []).find((l) => l.id === loadoutId);
          if (!found) return;
          const res = applyBuildLoadout(found, {
            classId: rpg.classId,
            equipped: rpg.equipped,
            bag: rpg.bag,
            talents: rpg.talents,
            spellMorphs: rpg.spellMorphs,
            transmog: rpg.transmog ?? {},
          });
          if (res.ok) {
            rpg.equipped = res.equipped;
            rpg.bag = res.bag;
            rpg.talents = res.talents;
            rpg.talentsByClass = { ...(rpg.talentsByClass ?? {}), [rpg.classId]: { ...res.talents } };
            rpg.spellMorphs = res.spellMorphs;
            rpg.transmog = res.transmog;
            heroState.hp = Math.min(getStats().maxHp, heroState.hp);
            cozyAudio.playLevelUp();
            spawnRing(heroState.x, heroState.y - 16, 86, 0xffe484, 0.45);
            persist();
          }
          setStatus(res.message);
          pushHud();
        },
        deleteLoadout: (loadoutId) => {
          rpg.loadouts = deleteBuildLoadout(rpg.loadouts ?? [], loadoutId);
          setStatus('🗑 Deleted saved build loadout.');
          persist();
          pushHud();
        },
        setHints: (on) => {
          rpg.hints = { ...rpg.hints, on };
          if (!on) hints.dismiss();
          persist();
          pushHud();
        },
        restartHints: () => {
          rpg.hints = createHintState(true);
          persist();
          pushHud();
        },
        lightVows: setVows,
        openMapScroll: (id) => startMapScroll(id),
        dropMapScroll: (id) => {
          rpg.mapScrolls = dropScroll(getMapScrolls(), id);
          persist();
          pushHud();
        },
        takeSip: (id) => {
          if (currentArea !== 'deep_kettle' || !getSipOffer().some((s) => s.id === id)) return;
          const before = getStats().maxHp;
          sips = takeSip(sips, id);
          sipsWaiting -= 1;
          // More health comes filled
          heroState.hp += Math.max(0, getStats().maxHp - before);
          cozyAudio.playFlaskSip();
          const sip = describeSips(sips, rpg.classId).find((s) => s.id === id)!;
          spawnRing(heroState.x, heroState.y - 20, 90, sip.isWild ? 0xd9a6ff : 0xffe27a, 0.6);
          spawnFloatingText(heroState.x, heroState.y - 100, `${sip.icon} ${sip.name}`, sip.isWild ? '#e3c2ff' : '#ffe27a', true);
          pushHud();
        },
        closeNews: () => {
          awayNews = [];
          pushHud();
        },
        closeLetter: () => {
          coast.closeLetter();
          pushHud();
        },
        dismissHint: () => {
          hints.dismiss();
          pushHud();
        },
        saveGameNow: () => {
          captureStateSnapshot();
          const res = saveToActiveSlot(rpg, { force: true });
          const slotName = res.slot?.name ?? 'Expedition';
          setStatus(`💾 Saved “${slotName}”!`);
          pushHud();
          return { ok: res.saved, slotName };
        },
        saveGameAs: (name) => {
          captureStateSnapshot();
          const res = saveAsNamedSlot(rpg, name, { makeActive: true });
          setStatus(`💾 Saved new slot “${res.slot.name}”!`);
          pushHud();
          return { ok: true, slotName: res.slot.name };
        },
        toggleNightfall: () => {
          if (!canToggleNightfall(currentArea, heroState)) {
            cozyAudio.playTelegraphWarn();
            setStatus('🌙 Visit Campfire Sanctuary or The Dry Pier to shift between Day & Nightfall!');
            pushHud();
            return;
          }
          rpg.nightfallMode = !rpg.nightfallMode;
          nightfallOverlay.setActive(isNightfallHere());
          cozyAudio.playWaystoneLight();
          spawnRing(heroState.x, heroState.y - 16, 120, rpg.nightfallMode ? 0x6b7cff : 0xffe082, 0.55);
          setStatus(
            rpg.nightfallMode
              ? '🌙 Nightfall descends! Foes hit harder (+15% dmg), lit road lanterns grant +10% Haste, & loot odds soar (+25% Magic Find, 1.25× Epics)!'
              : '☀️ Dawn breaks over the wood — returning to calm daytime exploration.',
          );
          persist();
          pushHud();
        },
        enterDeepKettle: (startFloor) => {
          enterDeepKettle(startFloor ?? 1);
        },
        acceptClassQuest: () => {
          const next = acceptClassOriginQuest(rpg.classQuests, rpg.classId, rpg.level);
          if (next === rpg.classQuests) return;
          rpg.classQuests = next;
          cozyAudio.playWaystoneLight();
          setStatus(`📖 Class Origin Quest started: ${CLASS_ORIGIN_QUESTS[rpg.classId].title}!`);
          persist();
          pushHud();
        },
        claimClassQuest: () => {
          const res = claimClassQuestReward(rpg.classQuests, rpg.classId);
          if (!res.claimed) return;
          const def = CLASS_ORIGIN_QUESTS[rpg.classId];
          rpg.classQuests = res.next;
          rpg.hearthDust += res.dustReward;
          // Auto-equip the new signature weapon look in Wardrobe so the player immediately sees it!
          rpg.showEpicLooks = true;
          rpg.transmog = { ...(rpg.transmog ?? {}), weapon: def.weaponLookId };
          cozyAudio.playLevelUp();
          spawnRing(heroState.x, heroState.y - 18, 130, 0xffe27a, 0.72);
          spawnFloatingText(heroState.x, heroState.y - 118, `✨ ${def.weaponLookName} Unlocked! +${res.dustReward} Dust`, '#ffe27a', true);
          setStatus(`✨ Completed ${def.title}! Unlocked & equipped ${def.weaponLookName} (+${res.dustReward} Dust).`);
          persist();
          pushHud();
        },
        exportSaveJson: () => {
          captureStateSnapshot();
          return exportSaveBackupJson(rpg);
        },
        importSaveJson: (rawText) => {
          const parsed = parseSaveBackupJson(rawText);
          if (!parsed.ok) return { ok: false, message: parsed.error };
          const importName = `Imported · ${CLASSES[parsed.state.classId].name}`;
          const { slot } = saveAsNamedSlot(parsed.state, importName, { makeActive: true });
          window.location.reload();
          return { ok: true, message: `Restored into new slot “${slot.name}”! Reloading...` };
        },
        applyDye: (channel, dyeId) => {
          rpg.dyes = applyDyeToChannel(getDyes(), channel, dyeId);
          cozyAudio.playHerbPick();
          setStatus(dyeId ? `🎨 Applied ${DYE_MAP[dyeId].name} to ${channel}!` : `🎨 Cleared ${channel} dye.`);
          persist();
          pushHud();
        },
        applyDyeAll: (dyeId) => {
          rpg.dyes = applyDyeToAll(getDyes(), dyeId);
          cozyAudio.playChestOpen();
          setStatus(dyeId ? `🎨 Dyed all outfit channels in ${DYE_MAP[dyeId].name}!` : '🎨 Reset all gear dyes.');
          persist();
          pushHud();
        },
        enterCottage,
        exitCottage,
        buyFurniture: (id) => {
          const res = buyFurniture(getHousing(), id, rpg.hearthDust, rpg);
          if (res.ok) {
            rpg.hearthDust -= res.dustSpent;
            rpg.housing = res.housing;
            cozyAudio.playChestOpen();
          }
          setStatus(res.message);
          persist();
          pushHud();
        },
        setPlacingFurniture: (id) => {
          // Furniture stays dry: with a piece in hand the hero goes back in
          if (id && cottageRoom === 'garden') visitRoom('main');
          stopPlacing();
          placingFurnitureId = id;
          if (id) setStatus(`🪑 Click the ${FURNITURE_MAP[id].wall ? 'wall' : 'floor'} to place ${FURNITURE_MAP[id].name} · ${canTurn(id) ? 'Scroll turns it · ' : ''}R flips it · Shift lines it up · Esc when done.`);
          pushHud();
        },
        placeFurnitureAtHero: (id) => {
          const isHome = currentArea === 'player_cottage';
          
          const room = isHome && cottageRoom !== 'garden' ? cottageRoom : 'main';
          const spot = FURNITURE_MAP[id].wall ? null : findFloorSpot(getHousing().placed, id, room, isHome && cottageRoom !== 'garden' ? heroState : { x: 455, y: 420 });
          const res = placeFurniture(getHousing(), id, spot, { room });
          if (res.ok) {
            rpg.housing = res.housing;
            cozyAudio.playChestOpen();
          }
          setStatus(res.message);
          persist();
          pushHud();
        },
        removePlacedFurniture: (uid) => {
          if (liftedPiece?.uid === uid) stopPlacing();
          rpg.housing = removePlacedFurniture(getHousing(), uid);
          setStatus('🪑 Stored furniture piece back in your catalog.');
          persist();
          pushHud();
        },
        clearPlacedFurniture: () => {
          liftedPiece = null;
          placingFurnitureId = null;
          rpg.housing = clearAllPlacedFurniture(getHousing(), cottageRoom === 'garden' ? 'main' : cottageRoom);
          setStatus('🪑 Everything in this room is back in storage.');
          persist();
          pushHud();
        },
        dyeFurniture: (uid, dyeId) => {
          const before = getHousing();
          rpg.housing = dyeFurniture(before, uid, dyeId, getDyes().unlocked);
          if (rpg.housing === before) return;
          cozyAudio.playHerbPick();
          persist();
          pushHud();
        },
        markFurniture: (uid) => {
          markedUid = uid;
          housingScene?.setMarked(uid);
        },
        askDeleteFurniture: (uid) => {
          const piece = getHousing().placed.find((p) => p.uid === uid);
          if (!piece) return;
          stopPlacing();
          askedDelete = { id: piece.furnitureId, uid };
          pushHud();
        },
        flipFurniture: (uid) => {
          rpg.housing = flipFurniture(getHousing(), uid);
          persist();
          pushHud();
        },
        turnFurniture: (uid) => {
          rpg.housing = turnFurniture(getHousing(), uid);
          persist();
          pushHud();
        },
        answerDeleteFurniture: (yes) => {
          if (!askedDelete) return;
          const { id, uid } = askedDelete;
          askedDelete = null;
          if (yes) {
            const { icon, name } = FURNITURE_MAP[id];
            rpg.housing = deleteFurniture(getHousing(), id, uid);
            stopPlacing();
            cozyAudio.playHop();
            setStatus(`${icon} ${name} is gone.`);
            persist();
          }
          pushHud();
        },
        buildRoom: buyRoom,
        campAction,
        visitRoom,
        gardenAction: (action) => {
          rpg.housing = refreshOrders(getHousing(), rpg, Date.now(), furnitureRng);
          const ordersBefore = getHousing().ordersDone ?? 0;
          const res = runGardenAction(getHousing(), action, rpg.hearthDust, Date.now());
          rpg.housing = res.housing;
          rpg.hearthDust += res.dust;
          if ((res.housing.ordersDone ?? 0) > ordersBefore) gainStanding('order');
          if (res.sound === 'pay') cozyAudio.playChestOpen();
          else if (res.sound === 'pick') cozyAudio.playHerbPick();
          if (res.gift) newFinds.push(res.gift);
          if (res.message) setStatus(res.message);
          persist();
          pushHud();
        },
        buySoil: () => {
          const res = buySoil(getHousing(), rpg.hearthDust);
          if (res.ok) {
            rpg.hearthDust -= res.dustSpent;
            rpg.housing = res.housing;
            cozyAudio.playHerbPick();
          }
          setStatus(res.message);
          persist();
          pushHud();
        },
        packGardenBuff: (buffId) => {
          const res = packGardenRecipe(buffId, getHousing());
          if (res.ok) {
            rpg.housing = res.housing;
            cozyAudio.playChestOpen();
          }
          setStatus(res.message);
          persist();
          pushHud();
        },
        eatPackedMeal: eatSupper,
        buySeeds: (seedId) => {
          const res = buySeeds(getHousing(), seedId, rpg.hearthDust, 2);
          if (res.ok) {
            rpg.hearthDust -= res.dustSpent;
            rpg.housing = res.housing;
            cozyAudio.playHerbPick();
          }
          setStatus(res.message);
          persist();
          pushHud();
        },
        plantPlot: (plotIndex, seedId) => {
          const res = plantSeedInPlot(getHousing(), plotIndex, seedId, Date.now(), furnitureRng);
          if (res.ok) {
            rpg.housing = res.housing;
            cozyAudio.playPlanting();
          }
          setStatus(res.message);
          persist();
          pushHud();
        },
        waterPlot: (plotIndex) => {
          const res = waterPlot(getHousing(), plotIndex);
          if (res.ok) {
            rpg.housing = res.housing;
            cozyAudio.playWatering();
          }
          setStatus(res.message);
          persist();
          pushHud();
        },
        harvestPlot: (plotIndex) => {
          const res = harvestPlot(getHousing(), plotIndex, Date.now(), furnitureRng);
          if (res.ok) {
            rpg.housing = res.housing;
            cozyAudio.playChestOpen();
          }
          setStatus(res.message);
          persist();
          pushHud();
        },
        harvestAllPlots: () => {
          const res = harvestAllReadyPlots(getHousing(), Date.now(), furnitureRng);
          if (res.harvestedCount > 0) {
            rpg.housing = res.housing;
            cozyAudio.playChestOpen();
            persist();
          }
          setStatus(res.summary);
          pushHud();
        },
        cookGardenBuff: (buffId) => {
          const res = cookGardenRecipe(buffId, getHousing());
          if (res.ok) {
            rpg.housing = res.housing;
            cozyAudio.playChestOpen();
            spawnRing(heroState.x, heroState.y - 16, 86, 0xffe484, 0.55);
            persist();
          }
          setStatus(res.message);
          pushHud();
        },
        continueFinale: () => finale && setFinale(continueFinale(finale)),
        skipFinale: () => finale && setFinale(skipFinaleToCard(finale)),
        chooseEnding,
      };

      const devConsole = createDevConsoleController({
        state: devTuning,
        grantDust: (amount) => {
          rpg.hearthDust += amount;
          persist();
          pushHud();
        },
        grantBrass: (amount) => {
          rpg.sunkenBrass += amount;
          persist();
          pushHud();
        },
        grantRune: () => {
          grantRandomRune('Dev Rune');
          persist();
          pushHud();
        },
        grantKeepsakesAndKeys: () => {
          rpg.keepsakes += 5;
          rpg.chestKeys = addKey(addKey(addKey(rpg.chestKeys, 'brass'), 'brass'), 'brass');
          rpg.chestKeys = addKey(addKey(addKey(rpg.chestKeys, 'royal'), 'royal'), 'royal');
          setStatus('🛠️ Dev: +5 🎗️ Keepsakes, +3 🔑 Brass Keys, +3 👑 Royal Keys');
          persist();
          pushHud();
        },
        spawnChaseEpic: () => {
          const dropped = rollGear({
            itemLevel: Math.max(1, rpg.level),
            classId: rpg.classId,
            tier: 'actboss',
            actNumber: activeAct,
            magicFind: getStats().magicFind,
            rng,
            idSeed: `dev-epic-${Date.now()}-${lootSeq++}`,
            sourceLabel: 'Dev Console Epic Drop',
            forcedRarity: 'epic',
          });
          spawnGroundLoot(dropped, heroState.x + 28, heroState.y + 24);
          setStatus(`🛠️ Dev: Dropped ${dropped.name}`);
          pushHud();
        },
        resetCooldowns: () => {
          for (const k of Object.keys(heroState.cooldowns) as SpellId[]) heroState.cooldowns[k] = 0;
          heroState.gcdRemaining = 0;
          heroState.hopCooldown = 0;
          heroState.hp = getStats().maxHp;
          setStatus('🛠️ Dev: All spell & Ultimate cooldowns reset + HP restored.');
          pushHud();
        },
        toggleNightfallAnywhere: () => {
          rpg.nightfallMode = !rpg.nightfallMode;
          nightfallOverlay.setActive(isNightfallHere());
          setStatus(rpg.nightfallMode ? '🛠️ Dev: 🌙 Nightfall ON' : '🛠️ Dev: ☀️ Day ON');
          persist();
          pushHud();
        },
        triggerFallingStar: () => triggerFallingStarNow(true),
        openBossRush: () => openBossRushModalRef.current?.(),
        lightAllLanterns: () => {
          for (const lan of getActLanterns(activeAct)) lan.lit = true;
          if (activeAct === 1) waystoneLit = true;
          else if (activeAct === 2) act2WaystoneLit = true;
          else coast.waystoneLit = true;
          for (const w of LASTING_WAYSTONES) {
            if (w.act === activeAct && !rpg.foundWaystones.includes(w.id)) rpg.foundWaystones.push(w.id);
          }
          setStatus(`🛠️ Dev: Lit all Act ${activeAct} road lanterns & waystones!`);
          persist();
          pushHud();
        },
        unlockKettleCheckpoints: () => {
          rpg.deepKettle = {
            bestFloor: Math.max(rpg.deepKettle?.bestFloor ?? 0, 10),
            totalFloorsCleared: Math.max(rpg.deepKettle?.totalFloorsCleared ?? 0, 10),
          };
          setStatus('🛠️ Dev: Unlocked Deep Kettle F5 & F10 checkpoints (click Kettle Hatch to test!).');
          persist();
          pushHud();
        },
        levelUp: () => {
          grantXp(xpForLevel(rpg.level));
          persist();
          pushHud();
        },
        refillFlask: () => {
          heroState.flaskCharges = getMaxSips();
          heroState.flaskKillsTowardNext = 0;
          pushHud();
        },
        teleportArea: (area) => {
          if (area === 'overworld') enterArea('overworld', CAMPFIRE_POS.x + 88, CAMPFIRE_POS.y + 18);
          else if (area === 'act2_overworld') enterArea('act2_overworld', DRY_PIER_POS.x + 88, DRY_PIER_POS.y + 18);
          else if (area === 'act3_overworld') enterArea('act3_overworld', HARBOR_POS.x + 88, HARBOR_POS.y + 18);
          else if (area === 'deep_kettle') enterDeepKettle();
          else if (area === 'deep_kettle_boss') {
            kettleReturnAct = activeAct;
            kettleSeed = createRunSeed();
            startKettleFloor(5);
          } else if (area === 'steeped_pasture') {
            rpg.jokeLevel = unlockStrangePortal(getJokeLevel());
            enterJokeLevel();
          } else if (area in ALL_INTERIOR_SPECS) {
            const spec = ALL_INTERIOR_SPECS[area as keyof typeof ALL_INTERIOR_SPECS];
            enterArea(spec.id, spec.spawnPos.x, spec.spawnPos.y);
          }
        },
        resetDps: () => {
          damageLog = [];
          pushHud();
        },
        fightMeter,
        setTide: (high) => {
          coast.setTide(high);
          setStatus(high ? '🛠️ Dev: 🌊 High tide' : '🛠️ Dev: 🐚 Low tide');
          pushHud();
        },
        setLevel: (level) => {
          if (rpg.level < level) grantXp(xpForLevel(level - 1) - rpg.xp);
          heroState.hp = getStats().maxHp;
          persist();
          pushHud();
        },
        wearEverydayGear: () => {
          const worn = Object.values(rpg.equipped).filter((it): it is GearItem => it !== null && !it.id.startsWith('everyday-'));
          if (rpg.bag.length + worn.length > BAG_MAX) {
            setStatus(`🛠️ Dev: make room for ${worn.length} pieces in your backpack first.`);
            pushHud();
            return;
          }
          // What was worn goes to the backpack, so trying this costs nothing
          rpg.bag = [...rpg.bag, ...worn];
          rpg.equipped = makeEverydayGear(rpg.classId, rpg.level, activeAct);
          heroState.hp = getStats().maxHp;
          setStatus(`🛠️ Dev: wearing ordinary Lv ${rpg.level} rares. Your own gear is in the backpack.`);
          persist();
          pushHud();
        },
      });
      cleanupListeners.push(() => devConsole.dispose());

      const setMoveTargetFromScreen = (clientX: number, clientY: number) => {
        const rect = pixiApp.canvas.getBoundingClientRect();
        const worldX = (clientX - rect.left - world.x) / camera.zoom;
        const worldY = (clientY - rect.top - world.y) / camera.zoom;
        const dims = getAreaDimensions(currentArea);
        heroState.moveTarget = {
          x: Math.max(70, Math.min(dims.width - 70, worldX)),
          y: Math.max(70, Math.min(dims.height - 70, worldY)),
        };
        moveMarker.clear();
        moveMarker.circle(0, 0, 10).stroke({ color: 0xf7c96d, width: 2, alpha: 0.85 });
        moveMarker.x = heroState.moveTarget.x;
        moveMarker.y = heroState.moveTarget.y;
        moveMarker.visible = true;
      };

      /** A hop went through something that would have hurt. Every fight reports it here, so all three acts reward it alike. */
      function hopSavedHero() {
        gearPowers.onDodged();
        if (perfectHopCd > 0) return;
        perfectHopCd = PERFECT_HOP_INTERNAL_CD_SEC;
        hitStopSec = Math.max(hitStopSec, 0.022);
        cozyAudio.playPerfectHop();
        combatJuice.spawnPerfectHopGhost(vfxLayer, heroState.x, heroState.y);
        shaveCooldown('5', PERFECT_HOP_SLOT5_REFUND_SEC);
        const pRes = advanceClassProc(classProc, { kind: 'perfect_hop' });
        classProc = pRes.next;
        if (pRes.justIgnited) cozyAudio.playProcIgnite();
        spawnFloatingText(heroState.x, heroState.y - 122, '⚡ PERFECT HOP!', '#ffe48a', true);
        spellTwists.onPerfectHop();
        countJob('perfect_hops');
      }

      function triggerHeroHop() {
        if (heroState.hopCooldown > 0) return;
        const st = getStats();
        heroState.hopTimer = 0.28;
        heroState.slowTimer = 0;
        heroState.hopCooldown = 1.05 * st.hopCooldownMult;
        cozyAudio.playHop();
        spawnRing(heroState.x, heroState.y, 34, 0xdff2d8, 0.25);
        if (perfectHopCd <= 0) {
          const activeDangers = telegraphs.map((t) => ({
            x: t.data.x,
            y: t.data.y,
            radius: t.data.radius,
            remainingSec: t.data.duration - t.data.elapsed,
          }));
          if (isPerfectHopTiming(heroState, activeDangers)) hopSavedHero();
        }
        gearPowers.onHop();
        favors.onHop();
        spellTwists.onHop();
        if (st.talentEffects.hopBurnPct > 0) {
          const patchG = new Graphics();
          hazardLayer.addChild(patchG);
          groundHazards.push({
            graphic: patchG,
            x: heroState.x,
            y: heroState.y,
            radius: 95,
            remainingSec: 2.0,
            tickAccum: 0.4,
            tickDamage: Math.max(2, Math.round(st.power * st.talentEffects.hopBurnPct)),
          });
        }
        if (st.passives.has('eclipse_decoy')) {
          spawnRing(heroState.x, heroState.y - 12, 130, 0xc97dff, 0.42);
          const decoyDmg = Math.round(28 + st.power * 1.4);
          for (const m of activeArea.mobs) {
            if (m.alive && isMobActiveForTea(m) && distance(heroState, m) <= 130) {
              applyDamageToMob(m, decoyDmg, false, undefined, true);
            }
          }
        }
        if (st.passives.has('badger_erupt')) {
          heroState.hopTimer = 0.34;
          spawnRing(heroState.x, heroState.y - 8, 125, 0xd9a25a, 0.4);
          const eruptDmg = Math.round(24 + st.power * 1.25);
          for (const m of activeArea.mobs) {
            if (m.alive && isMobActiveForTea(m) && distance(heroState, m) <= 125) {
              applyDamageToMob(m, eruptDmg, false, undefined, true);
            }
          }
        }
        if (st.passives.has('marrowby_roots')) {
          spawnRing(heroState.x, heroState.y - 8, 135, 0x6ef096, 0.42);
          const vineDmg = Math.round(26 + st.power * 1.25);
          for (const m of activeArea.mobs) {
            if (m.alive && isMobActiveForTea(m) && distance(heroState, m) <= 135) {
              applyDamageToMob(m, vineDmg, false, undefined, true);
              if (m.alive && !m.isElite) m.staggerTimer = Math.max(m.staggerTimer ?? 0, 0.6);
            }
          }
        }
      }

      inputCtrl = attachHeroInputController({
        canvas: pixiApp.canvas,
        getScreenSize: () => ({ width: pixiApp.screen.width, height: pixiApp.screen.height }),
        getCamera: () => camera,
        getCurrentArea: () => currentArea,
        getClassId: () => rpg.classId,
        isOnTitle: () => onTitleRef.current,
        isPaused: () => pausedRef.current,
        isSceneLocked,
        isFinaleCardBeat: () => Boolean(finale && getFinaleBeat(finale).id === 'card'),
        isDeleteAsked: () => Boolean(askedDelete),
        getPlacingFurnitureId: () => placingFurnitureId,
        getPlacingTurn: () => placingTurn,
        setPlacingTurn: (next) => {
          placingTurn = next;
        },
        togglePlacingFlip: () => {
          placingFlip = !placingFlip;
        },
        setPlacingSnap: (snap) => {
          placingSnap = snap;
        },
        setLastWorldMouse: (pos) => {
          lastWorldMouse = pos;
        },
        getMarkedUid: () => markedUid,
        onStopPlacing: () => {
          stopPlacing();
          setStatus('🪑 Never mind. Everything stays where it was.');
          pushHud();
        },
        onAskDeletePlacing: () => {
          if (!placingFurnitureId) return;
          if (!liftedPiece && getDeleteLoss(getHousing(), placingFurnitureId, null) === 'copy') {
            setStatus('🪑 Pick up the one in the room first, then press Delete.');
          } else {
            askedDelete = { id: placingFurnitureId, uid: liftedPiece?.uid ?? null };
          }
          pushHud();
        },
        onAskDeleteMarked: (uid) => bridgeRef.current?.askDeleteFurniture(uid),
        onFlipMarked: (uid) => bridgeRef.current?.flipFurniture(uid),
        onAnswerDelete: (yes) => bridgeRef.current?.answerDeleteFurniture(yes),
        onSkipFinale: () => bridgeRef.current?.skipFinale(),
        onContinueFinale: () => bridgeRef.current?.continueFinale(),
        onToggleDevConsole: () => devConsole.toggle(),
        onEscape: () => escapeRef.current(),
        onTabTarget: tabTarget,
        onUseFlask: useFlask,
        onInteract: interact,
        onEatSupper: () => eatSupper(),
        onToggleMount: toggleMount,
        onFish: () => fishing.press(),
        onToggleDrawer: (d) => toggleDrawerRef.current(d),
        onDismissHint: () => bridgeRef.current?.dismissHint(),
        onHearthKey: () => {
          const bossFight = activeArea.mobs.some((m) => m.alive && m.isElite && m.aggroTimer > 0 && !m.dormant);
          if (bossFight && gameMs() - hearthAskedAt > 2500) {
            hearthAskedAt = gameMs();
            setStatus('🔥 Leave this fight? Press H again to head home.');
            pushHud();
            return;
          }
          hearthAskedAt = -Infinity;
          hearthstoneHome();
        },
        onHopKey: triggerHeroHop,
        onCastSpell: (spellId) => castSpell(spellId),
        onSetMoveTargetFromScreen: setMoveTargetFromScreen,
        onSetStatus: setStatus,
        onResize: () => {
          weather.resize(pixiApp.screen.width, pixiApp.screen.height);
          nightfallOverlay.resize(pixiApp.screen.width, pixiApp.screen.height);
        },
      });
      const activeInput = inputCtrl;
      cleanupListeners.push(() => activeInput.dispose());

      let hudSyncAccum = 0;
      /** Three runes in the right order: said once, the first time they sing. */
      function listenForSong() {
        const song = getRuneSong(rpg.equipped);
        if (!song || getPowerBook().songs.includes(song.id)) return;
        rpg.powerBook = { ...getPowerBook(), songs: [...getPowerBook().songs, song.id] };
        cozyAudio.playChoir();
        showBanner(`${song.icon} ${song.name}`, song.text);
        persist();
      }

      function pushHud() {
        listenForSong();
        const now = gameMs();
        hudCallbackRef.current(
          buildHudSnapshot({
            now,
            elapsed,
            jokeStartElapsed,
            rpg,
            stats: getStats(),
            areas,
            activeAct,
            currentArea,
            activeArea,
            heroState,
            damageLog,
            telegraphs,
            groundLoots,
            countsForRun,
            isMobActiveForTea,
            isBehindSeal,
            canSeeMob: (m) => deepFloors.canSee(m),
            getPortalKeeper,
            getQuestState,
            getClosedSeal,
            getDeepFloorObjective: () => deepFloors.getObjective(),
            getShutDoors: () => deepFloors.getShutDoors(),
            getWildEvents,
            getQuestBlips: () => quests.getBlips(),
            getFavorNote: () => favors.getNote(),
            getFavorBlips: () => favors.getBlips(),
            getTreasureBlips: () => treasureHunt.getBlips(),
            getCampLifeBlips: () => [...fishing.getBlips(), ...harbor.getBlips(), ...pets.getBlips()],
            getStops,
            findNearestInteractable,
            getReach,
            getDyes,
            getHousing,
            getSnailMount,
            getJokeLevel,
            getHint: () => hints.getHint(),
            getHuntHud,
            getStall,
            getStoryQuestNote: () => quests.getNote(),
            isNearQuestGiver: () => quests.isNearGiver(),
            isNightfallHere,
            getActiveNightLights,
            isSceneLocked,
            bagMax: BAG_MAX,
            stashMax: STASH_MAX,
            flaskMaxCharges: getMaxSips(),
            flaskShield: flaskShield?.left ?? 0,
            openedFloodgates,
            placingFurnitureId,
            askedDelete,
            cottageRoom,
            shrineState,
            act2ShrineState,
            act3ShrineState: coast.shrine,
            tide: coast.getTide(),
            openLetter: coast.getLetter(),
            awayNews,
            nearGoals,
            eveningPlans,
            offBalanceHits,
            offBalanceTimer,
            ultimateState,
            kettleFloor,
            kettleFloorCleared,
            lanternsLit: countLanterns(getVowRanks()),
            kettleSips: { sipOffer: isHunted() ? [] : getSipOffer(), sipsWaiting, sips: describeSips(sips, rpg.classId) },
            kettleMutator,
            classProc,
            momentum,
            fallingStar,
            starlightBuffSec,
            bossRushState,
            pendingReforge,
            finale,
            lastActWin,
            popQueuedFindBanner: (bannerUp) => {
              if (scrollNews && !bannerUp && !isSceneLocked()) {
                heroState.areaBanner = { title: '🧭 Scroll finished!', subtitle: scrollNews, timestamp: now, slam: true };
                scrollNews = null;
                return;
              }
              if (newFinds.length > 0 && !bannerUp && !isSceneLocked()) {
                const [{ id, note }, ...later] = newFinds;
                heroState.areaBanner = formatQueuedFindBanner(id, note, now);
                newFinds = later;
              }
            },
          }),
        );
      }

      // Mount initial Overworld scene (respecting saved activeAct; never cold-resume empty Kettle / Boss Rush)
      const resumeArea = savedRun?.areaId;
      if (resumeArea && resumeArea !== 'deep_kettle' && resumeArea !== 'boss_rush' && resumeArea !== 'map_scroll' && resumeArea !== 'player_cottage' && resumeArea !== 'steeped_pasture' && !isOverworldArea(resumeArea) && getActOfArea(resumeArea) === activeAct) {
        const spec = ALL_INTERIOR_SPECS[resumeArea as keyof typeof ALL_INTERIOR_SPECS];
        enterArea(resumeArea, spec.spawnPos.x, spec.spawnPos.y, { silent: true });
      } else if (activeAct !== 1) {
        const { area, pos } = ACT_HOMES[activeAct];
        enterArea(area, pos.x + 88, pos.y + 18, { silent: true });
      } else {
        enterArea('overworld', heroState.x, heroState.y, { silent: true });
      }
      // Covers quitting with only temporary ambush foes left: they don't return, so the run may now be clear
      if (savedRun) checkRunClear();

      // `?preset=…` of a dev build: to the door of the chosen boss, at the chosen speed
      const preset = import.meta.env.DEV ? (window as { __hbPreset?: PresetRequest }).__hbPreset : undefined;
      if (preset) {
        pixiApp.ticker.speed = preset.speed;
        const spec = preset.start.area && preset.start.area in ALL_INTERIOR_SPECS ? ALL_INTERIOR_SPECS[preset.start.area as keyof typeof ALL_INTERIOR_SPECS] : null;
        if (spec) enterArea(spec.id, spec.spawnPos.x, spec.spawnPos.y);
        heroState.hp = getStats().maxHp;
      }

      pixiApp.ticker.add((ticker) => {
        if (pausedRef.current) {
          // A key let go while paused, or in another tab, must not leave the hero walking
          activeInput.clearInputs();
          return;
        }
        const dt = Math.min(ticker.deltaMS / 1000, 0.05);
        const hs = stepHitStop(hitStopSec, dt);
        hitStopSec = hs.remainingSec;
        if (hs.frozen) return;
        if (activeInput.isRightMouseHeld() && !isSceneLocked()) {
          const rPos = activeInput.getRightMouseScreen();
          setMoveTargetFromScreen(rPos.x, rPos.y);
        }
        elapsed += dt;
        coast.tick(elapsed);
        updateFinale(dt);
        const stats = getStats();
        const tierCfg = getTierCfg();
        const liveQuest = getQuestState();
        const flicker = 1 + Math.sin(elapsed * 9.5) * 0.08 + Math.cos(elapsed * 15) * 0.04;

        // Area-specific ambient & prop animations
        if (currentArea === 'overworld' && worldVisuals) {
          worldVisuals.campfireGlow.scale.set(flicker);
          worldVisuals.campfireFlame.clear();
          worldVisuals.campfireFlame.ellipse(0, -8 * flicker, 10, 15 * flicker).fill({ color: 0xff8c2b, alpha: 0.92 });
          worldVisuals.campfireFlame.ellipse(0, -5 * flicker, 6, 10 * flicker).fill({ color: 0xffe07a, alpha: 0.95 });

          worldVisuals.creekShimmer.clear();
          for (let sy = 40; sy < WORLD_HEIGHT - 40; sy += 130) {
            const offsetY = (sy + elapsed * 42) % (WORLD_HEIGHT - 60);
            const cxCreek = CREEK_CENTER_X + Math.sin(offsetY * 0.0045) * 28;
            worldVisuals.creekShimmer
              .moveTo(cxCreek - 12, offsetY)
              .lineTo(cxCreek + 12, offsetY + 14)
              .stroke({ color: 0x99e6ff, width: 2.2, alpha: 0.32 });
          }

          worldVisuals.shrineFlame.clear();
          if (shrineState === 'wave1' || shrineState === 'wave2' || shrineState === 'done') {
            const sf = shrineState === 'done' ? 0.65 : 1.15 * flicker;
            worldVisuals.shrineFlame.ellipse(0, -6 * sf, 12 * sf, 16 * sf).fill({ color: 0xff7b29, alpha: 0.9 });
            worldVisuals.shrineFlame.ellipse(0, -4 * sf, 7 * sf, 10 * sf).fill({ color: 0xffe27a, alpha: 0.95 });
          }
          worldVisuals.shrineLabel.text =
            shrineState === 'done'
              ? '🔥 Lantern Brazier Shrine (Conquered!)'
              : shrineState === 'wave1' || shrineState === 'wave2'
                ? `🔥 Brazier Ambush: Wave ${shrineState === 'wave1' ? 1 : 2} / 2!`
                : '🔥 Lantern Brazier Shrine (Walk near for Wave Loot!)';

          worldVisuals.serpentGateBarrier.visible = !liveQuest.gateUnsealed;
          worldVisuals.serpentGateLabel.text = liveQuest.gateReady
            ? 'Serpent Gate\n(Click or press E to open)'
            : `🔒 Sealed Serpent Gate\n(2 Hearth Shards + ${GATE_REQUIRED_KILLS} foes)`;
          worldVisuals.waystoneGlow.visible = waystoneLit;
          worldVisuals.waystoneLabel.text = waystoneLit
            ? '✦ Outskirts Waystone (Lit — Fast Travel Ready!)'
            : '✦ Outskirts Waystone (Walk near to light)';

          worldVisuals.southlands.wheel.rotation = elapsed * 0.55;
          worldVisuals.southlands.capGlow.alpha = 0.75 + Math.sin(elapsed * 1.4) * 0.25;
          updateLastingWaystones(worldVisuals.southlands.waystones);
          greetZone(ACT1_CLEARINGS);

          for (const pr of worldVisuals.portalRings) {
            pr.scale.set(1 + Math.sin(elapsed * 4.2) * 0.06);
          }

          // Ignite roadside stone lanterns as you walk past
          for (const lan of roadLanterns) {
            const glow = worldVisuals.lanternGlows.get(lan.id);
            if (!lan.lit && distance(heroState, lan) < 88) {
              lan.lit = true;
              cozyAudio.playLanternIgnite();
              spawnRing(lan.x, lan.y - 20, 42, 0xffd269, 0.35);
            }
            if (glow) glow.visible = lan.lit;
          }

          // Light Outskirts Waystone (Quest Step 1)
          if (!waystoneLit && distance(heroState, WAYSTONE_POS) < 82) {
            waystoneLit = true;
            rpg.hearthDust += 15;
            grantXp(45);
            cozyAudio.playWaystoneLight();
            spawnRing(WAYSTONE_POS.x, WAYSTONE_POS.y, 120, 0x6ff5dd, 0.6);
            spawnFloatingText(WAYSTONE_POS.x, WAYSTONE_POS.y - 88, '✦ Waystone Lit! +15 Dust', '#7ef5e3', true);
            setStatus('✦ Outskirts Waystone lit! Now enter The Mossy Burrow (NE) & Thornback Hollow (SW)!');
            persist();
          }

          // Ignite Lantern Brazier Shrine in Bramblewood (2-Wave Loot Ambush!)
          if (shrineState === 'idle' && distance(heroState, BRAZIER_SHRINE_POS) < 82) {
            shrineState = 'wave1';
            const w1 = createShrineWaveMobs(1).map((wm) =>
              scaleMobForWorldTier(wm, rpg.level, rpg.worldTier, rng),
            );
            shrineWaveMobIds = w1.map((m) => m.id);
            for (const wm of w1) {
              activeArea.mobs.push(wm);
              attachMobVisual(wm);
              spawnRing(wm.x, wm.y, 48, 0xff9a3d, 0.35);
            }
            cozyAudio.playTelegraphWarn();
            spawnRing(BRAZIER_SHRINE_POS.x, BRAZIER_SHRINE_POS.y, 92, 0xff9a3d, 0.45);
            setStatus('🔥 Lantern Brazier lit! Survive 2 cozy waves for a Rare+ Loot Fountain!');
          }

          // Campfire Sanctuary rest healing & Hearth Flask refill
          const distCamp = distance(heroState, CAMPFIRE_POS);
          if (distCamp < 155) {
            if (heroState.flaskCharges < getMaxSips()) {
              heroState.flaskCharges = getMaxSips();
              heroState.flaskKillsTowardNext = 0;
              spawnFloatingText(heroState.x, heroState.y - 106, '🧪 Flask full again', '#7ef5e3', false);
            }
            if (heroState.hp < stats.maxHp) {
              heroState.campfireHealAccum += dt;
              if (heroState.campfireHealAccum >= 1.1) {
                heroState.campfireHealAccum = 0;
                const heal = Math.max(5, Math.round(stats.maxHp * 0.07));
                heroState.hp = Math.min(stats.maxHp, heroState.hp + heal);
                spawnFloatingText(heroState.x, heroState.y - 84, `+${heal}`, '#ffe082', false);
              }
            }
          } else {
            heroState.campfireHealAccum = 0;
          }

          cozyAudio.updateAmbient(distCamp, rpg.activeTea, false, getPlace());
        } else if (currentArea === 'act2_overworld' && act2WorldVisuals) {
          if (act2WorldVisuals.godray) act2WorldVisuals.godray.time += dt * 0.65;
          act2WorldVisuals.campfireGlow.scale.set(flicker);
          act2WorldVisuals.campfireFlame.clear();
          act2WorldVisuals.campfireFlame.ellipse(0, -8 * flicker, 10, 15 * flicker).fill({ color: 0xff8c2b, alpha: 0.92 });
          act2WorldVisuals.campfireFlame.ellipse(0, -5 * flicker, 6, 10 * flicker).fill({ color: 0xffe07a, alpha: 0.95 });

          // Shimmer across shallow water pools & hide drained pools
          act2WorldVisuals.waterShimmer.clear();
          for (const pool of ACT2_WATER_POOLS) {
            const drained = Boolean(pool.drainedBy && openedFloodgates.has(pool.drainedBy));
            const pg = act2WorldVisuals.poolGraphics.get(pool.id);
            if (pg) pg.alpha = drained ? 0.12 : 1;
            if (!drained) {
              const sx = pool.x + Math.sin(elapsed * 1.4 + pool.x) * (pool.rx * 0.45);
              act2WorldVisuals.waterShimmer
                .moveTo(sx - 18, pool.y)
                .lineTo(sx + 18, pool.y + 6)
                .stroke({ color: 0x8ef5e6, width: 2, alpha: 0.35 });
            }
          }
          for (const fg of ACT2_FLOODGATES) {
            const lbl = act2WorldVisuals.floodgateLabels.get(fg.id);
            if (lbl) lbl.text = openedFloodgates.has(fg.id) ? `✓ ${fg.label} (Drained)` : `⚙️ ${fg.label} [E]`;
          }

          // Aqueduct Tidal Surge Lanes (periodic sweeping wave — duck behind pillars or hop!)
          for (const lane of ACT2_TIDAL_LANES) {
            const g = act2WorldVisuals.tidalGraphics.get(lane.id);
            if (!g) continue;
            if (isAdmiralOnDeck()) {
              g.clear();
              continue;
            }
            const raw = elapsed + lane.phaseOffset;
            const cycleIdx = Math.floor(raw / lane.cycleSec);
            const phase = (raw % lane.cycleSec) / lane.cycleSec;
            g.clear();
            if (phase >= 0.55 && phase < 0.78) {
              const warn = (phase - 0.55) / 0.23;
              g.roundRect(lane.xMin, lane.yCenter - lane.halfHeight, lane.xMax - lane.xMin, lane.halfHeight * 2, 10)
                .fill({ color: 0x5cf2d6, alpha: 0.12 + warn * 0.22 })
                .stroke({ color: 0x9ef7e8, width: 3, alpha: 0.85 });
            } else if (phase >= 0.78) {
              const sweepT = (phase - 0.78) / 0.22;
              const waveX = lane.xMax - sweepT * (lane.xMax - lane.xMin);
              g.roundRect(waveX - 45, lane.yCenter - lane.halfHeight, 90, lane.halfHeight * 2, 12)
                .fill({ color: 0x6ff5dd, alpha: 0.62 })
                .stroke({ color: 0xffffff, width: 3, alpha: 0.9 });
              const inLane =
                heroState.x >= lane.xMin &&
                heroState.x <= lane.xMax &&
                Math.abs(heroState.y - lane.yCenter) <= lane.halfHeight &&
                Math.abs(heroState.x - waveX) <= 52;
              if (inLane && tidalBursted.get(lane.id) !== cycleIdx && heroState.hopTimer <= 0.05) {
                tidalBursted.set(lane.id, cycleIdx);
                damageHero(Math.round(lane.damage * tierCfg.dmgMult), 'Aqueduct Tidal Surge');
                heroState.slowTimer = 1.0;
                heroState.screenShake = Math.max(heroState.screenShake, 7);
              }
            }
          }

          act2WorldVisuals.shrineFlame.clear();
          if (act2ShrineState === 'wave1' || act2ShrineState === 'wave2' || act2ShrineState === 'done') {
            const sf = act2ShrineState === 'done' ? 0.65 : 1.15 * flicker;
            act2WorldVisuals.shrineFlame.ellipse(0, -6 * sf, 12 * sf, 16 * sf).fill({ color: 0x6ff5dd, alpha: 0.9 });
            act2WorldVisuals.shrineFlame.ellipse(0, -4 * sf, 7 * sf, 10 * sf).fill({ color: 0xffe27a, alpha: 0.95 });
          }
          act2WorldVisuals.shrineLabel.text =
            act2ShrineState === 'done'
              ? '🔔 3-Bell Resonance Shrine (Conquered!)'
              : act2ShrineState === 'wave1' || act2ShrineState === 'wave2'
                ? `🔔 3-Bell Ambush: Wave ${act2ShrineState === 'wave1' ? 1 : 2} / 2!`
                : '🔔 3-Bell Resonance Shrine (Walk near for Ambush Loot!)';

          act2WorldVisuals.belfryGateBarrier.visible = !liveQuest.gateUnsealed;
          act2WorldVisuals.belfryGateLabel.text = liveQuest.gateReady
            ? 'Belfry Gate\n(Click or press E to open)'
            : `🔒 Sealed Belfry Gate\n(3 Bell Seals + ${BELFRY_REQUIRED_KILLS} foes)`;
          act2WorldVisuals.waystoneGlow.visible = act2WaystoneLit;
          act2WorldVisuals.waystoneLabel.text = act2WaystoneLit
            ? '✦ Causeway Waystone (Lit — Fast Travel Ready!)'
            : '✦ Causeway Waystone (Walk near to light)';

          for (const pr of act2WorldVisuals.portalRings) {
            pr.scale.set(1 + Math.sin(elapsed * 4.2) * 0.06);
          }

          for (const lan of act2RoadLanterns) {
            const glow = act2WorldVisuals.lanternGlows.get(lan.id);
            if (!lan.lit && distance(heroState, lan) < 92) {
              lan.lit = true;
              cozyAudio.playLanternIgnite();
              spawnRing(lan.x, lan.y - 20, 44, 0x6ff5dd, 0.35);
            }
            if (glow) glow.visible = lan.lit;
          }

          updateLastingWaystones(act2WorldVisuals.waystones);
          greetZone(ACT2_CLEARINGS);

          // Light Causeway Waystone
          if (!act2WaystoneLit && distance(heroState, ACT2_WAYSTONE_POS) < 88) {
            act2WaystoneLit = true;
            rpg.hearthDust += 20;
            rpg.sunkenBrass += 4;
            grantXp(85);
            cozyAudio.playWaystoneLight();
            spawnRing(ACT2_WAYSTONE_POS.x, ACT2_WAYSTONE_POS.y, 130, 0x6ff5dd, 0.6);
            spawnFloatingText(ACT2_WAYSTONE_POS.x, ACT2_WAYSTONE_POS.y - 88, '✦ Causeway Waystone Lit! +4 Brass', '#7ef5e3', true);
            setStatus('✦ Causeway Waystone lit! Claim 3 Bell Seals in Cistern, Grotto & Scriptorium!');
            persist();
          }

          // Trigger 3-Bell Resonance Shrine
          if (act2ShrineState === 'idle' && distance(heroState, BELL_SHRINE_POS) < 88) {
            act2ShrineState = 'wave1';
            const w1 = createAct2BellShrineWave(1).map((wm) =>
              scaleMobForWorldTier(wm, rpg.level, rpg.worldTier, rng),
            );
            act2ShrineWaveMobIds = w1.map((m) => m.id);
            for (const wm of w1) {
              activeArea.mobs.push(wm);
              attachMobVisual(wm);
              spawnRing(wm.x, wm.y, 48, 0x6ff5dd, 0.35);
            }
            cozyAudio.playDistantBell();
            spawnRing(BELL_SHRINE_POS.x, BELL_SHRINE_POS.y, 96, 0x6ff5dd, 0.48);
            setStatus('🔔 3-Bell Resonance Shrine rings! Survive 2 waves for a Rune & Epic Loot Fountain!');
          }

          // Dry Pier rest healing & Flask refill
          const distPier = distance(heroState, DRY_PIER_POS);
          if (distPier < 140) restByTheFire(dt);
          else {
            heroState.campfireHealAccum = 0;
          }

          // Keep ambient water shimmer within Act 2 world bounds
          if (ACT2_HEIGHT > 0) cozyAudio.updateAmbient(distPier, rpg.activeTea, false, getPlace());
        } else if (currentArea === 'act3_overworld') {
          coast.step(elapsed, flicker, liveQuest.gateUnsealed, (i) => activeArea.portals[i].requiresGateUnsealed === true && !liveQuest.gateUnsealed);
          const distHarbor = distance(heroState, HARBOR_POS);
          if (distHarbor < 140) restByTheFire(dt);
          else heroState.campfireHealAccum = 0;
          cozyAudio.updateAmbient(distHarbor, rpg.activeTea, false, getPlace());
        } else if (interiorVisuals) {
          deepFloors.step(dt);
          activeArea.portals.forEach((p, i) => {
            if (p.requiresSlain) interiorVisuals!.portalRings[i].visible = !getPortalKeeper(p);
          });
          for (const pr of interiorVisuals.portalRings) {
            pr.scale.set(1 + Math.sin(elapsed * 4.5) * 0.06);
          }
          for (const tg of interiorVisuals.torchGlows) {
            tg.scale.set(flicker);
          }

          // Pulsing Spore Traps (The Mossy Burrow)
          for (const trap of activeArea.sporeTraps) {
            const g = interiorVisuals.trapGraphics.get(trap.id);
            if (!g) continue;
            const raw = elapsed + trap.phaseOffset;
            const cycleIdx = Math.floor(raw / trap.cycleSec);
            const phase = (raw % trap.cycleSec) / trap.cycleSec;
            g.clear();
            const isSteamValve = currentArea === 'clockwork_cistern' || currentArea === 'engine_deeps' || openScroll?.dungeon === 'clockwork_cistern';

            if (phase < 0.65) {
              g.circle(trap.x, trap.y, 18)
                .fill({ color: isSteamValve ? 0x6b4a2c : 0x2a5c3d, alpha: 0.72 })
                .stroke({ color: isSteamValve ? 0xe0a860 : 0x62e896, width: 1.5, alpha: 0.4 });
            } else {
              const warnPct = (phase - 0.65) / 0.35;
              g.circle(trap.x, trap.y, trap.radius)
                .fill({ color: isSteamValve ? 0xff9d4f : 0x5be083, alpha: 0.12 + warnPct * 0.2 })
                .stroke({ color: isSteamValve ? 0xffd49a : 0xa6ff96, width: 2.5, alpha: 0.85 });
              g.circle(trap.x, trap.y, trap.radius * warnPct).fill({ color: isSteamValve ? 0xffb870 : 0x6ef096, alpha: 0.24 });
            }

            if (phase >= 0.94 && sporeTrapBursted.get(trap.id) !== cycleIdx) {
              sporeTrapBursted.set(trap.id, cycleIdx);
              spawnRing(trap.x, trap.y, trap.radius + 14, isSteamValve ? 0xffae52 : 0x6ef096, 0.38);
              if (isSteamValve) {
                const mosskeeper = activeArea.mobs.find((m) => m.kind === 'clockwork_mosskeeper' && m.alive);
                if (mosskeeper && isMobOverActiveValve(mosskeeper, [trap])) {
                  mosskeeper.plated = false;
                  mosskeeper.overheatedTimer = MOSSKEEPER_OVERHEAT_SEC;
                  cozyAudio.playRattleSlamImpact();
                  heroState.screenShake = Math.max(heroState.screenShake, 9);
                  spawnRing(mosskeeper.x, mosskeeper.y - 20, 125, 0xff7847, 0.5);
                  spawnFloatingText(mosskeeper.x, mosskeeper.y - 138, '🔥 OVERHEATED! (+60% DMG)', '#ffae52', true);
                  setStatus('🔥 Steam Valve blasted Clockwork Mosskeeper! His brass plates popped — burn him!');
                }
              }
              if (distance(heroState, trap) <= trap.radius && heroState.hopTimer <= 0.05) {
                damageHero(Math.round(trap.damage * tierCfg.dmgMult), isSteamValve ? 'Cistern Steam Valve' : 'Burrow Spore Vent');
                if (!isSteamValve) {
                  poisonHero('Spore Vent');
                  cozyAudio.playPoisonHiss();
                }
              }
            }
          }

          // Mire-Lantern Grotto lantern darkness vignette
          if (currentArea === 'mire_grotto' || openScroll?.dungeon === 'mire_grotto' || openScroll?.rules.includes('lights_out')) {
            const gloom = openScroll?.rules.includes('lights_out') ? 0.78 : 0.48;
            grottoVignette.visible = true;
            grottoVignette.clear();
            const sw = pixiApp.screen.width;
            const sh = pixiApp.screen.height;
            const hx = heroState.x * camera.zoom + world.x;
            const hy = (heroState.y - 26) * camera.zoom + world.y;
            const sight = SCROLL_NUMBERS.darkSight * camera.zoom;
            grottoVignette.rect(0, 0, sw, sh).fill({ color: 0x050e11, alpha: gloom });
            grottoVignette.circle(hx, hy, sight).cut();
            grottoVignette.circle(hx, hy, sight).stroke({ color: 0x6ef096, width: 3, alpha: 0.25 });
          } else {
            grottoVignette.visible = false;
          }

          // A fire burns at home, and it can be heard in every room but the garden
          const isHome = currentArea === 'player_cottage';
          cozyAudio.updateAmbient(isHome && cottageRoom !== 'garden' ? 250 : 9999, rpg.activeTea, !isHome, getPlace());
        }

        // Advance Bellkeeper GPU ShockwaveFilter ripple if active
        if (activeShockwaveFilter) {
          activeShockwaveTime += dt;
          activeShockwaveFilter.time = activeShockwaveTime;
          if (activeShockwaveTime >= 1.35) {
            activeShockwaveFilter = null;
            world.filters = [];
          }
        }

        // Draw glowing Chime Pylon tethers in Sunken Belfry
        tetherGraphics.clear();
        if (currentArea === 'sunken_belfry') {
          const bellBoss = activeArea.mobs.find((m) => m.kind === 'bellkeeper_sentinel' && m.alive);
          if (bellBoss) {
            for (const p of activeArea.mobs) {
              if (p.kind !== 'chime_pylon' || !p.alive) continue;
              const pulseAlpha = 0.55 + 0.3 * Math.sin(elapsed * 9);
              tetherGraphics
                .moveTo(p.x, p.y - 42)
                .lineTo(bellBoss.x, bellBoss.y - 72)
                .stroke({ color: 0x6ff5dd, width: 8, alpha: pulseAlpha * 0.45 });
              tetherGraphics
                .moveTo(p.x, p.y - 42)
                .lineTo(bellBoss.x, bellBoss.y - 72)
                .stroke({ color: 0xffe27a, width: 3, alpha: pulseAlpha });
            }
          }
        }

        const facingBoss = activeArea.mobs.some(
          (m) => m.alive && (m.tier === 'miniboss' || m.tier === 'actboss') && !m.asleep && !m.dormant && (m.aggroTimer > 0 || m.scattered),
        );
        // Holds on a moment, so a boss losing sight of the hero does not cut his own music
        bossMusicTimer = facingBoss ? 2.5 : Math.max(0, bossMusicTimer - dt);
        fightMeter.step(dt, isHunted(), stats.maxHp);
        cozyAudio.updateMusic({
          distToCampfire: distance(heroState, ACT_HOMES[activeAct].pos),
          inDungeon: !isOverworldArea(currentArea),
          inJokeLevel: currentArea === 'steeped_pasture',
          bossFight: bossMusicTimer > 0,
          finaleBeat: finale ? getFinaleBeat(finale).id : null,
          actNumber: activeAct,
        });

        // Poison DoT ticking on Hero
        if (heroState.poisonDebuff) {
          const stepped = stepVenomDebuff(heroState.poisonDebuff, dt, stats.maxHp, getTierCfg().venomPctPerStack);
          heroState.venomWardTimer = Math.max(0, heroState.venomWardTimer - dt);
          heroState.poisonDebuff = stepped.next;
          if (stepped.tickDamage > 0) {
            damageHero(stepped.tickDamage, heroState.poisonDebuff?.sourceName ?? 'Venom', {
              isPoison: true,
              bypassWard: true,
            });
          }
        }

        stillSec = distance(heroState, stoodAt) > 1.5 ? 0 : stillSec + dt;
        if (stillSec === 0) stoodAt = { x: heroState.x, y: heroState.y };

        // Timers
        overdriveTimer = Math.max(0, overdriveTimer - dt);
        crumbBuffTimer = Math.max(0, crumbBuffTimer - dt);
        perfectHopCd = Math.max(0, perfectHopCd - dt);
        if (classProc.classId !== rpg.classId) classProc = createClassProcState(rpg.classId);
        classProc = stepClassProc(classProc, dt);
        momentum = stepMomentum(momentum, dt);
        starlightBuffSec = Math.max(0, starlightBuffSec - dt);
        if (currentArea === 'boss_rush' && bossRushState && !bossRushState.finished && !isSceneLocked()) {
          bossRushState.elapsedSec += dt;
        }
        combatJuice.step(dt);
        hitFeel.step(dt, pixiApp.screen);

        // Roadmap Item I: Falling Stars dynamic overworld race
        if (isOverworldArea(currentArea) && !isSceneLocked() && !onTitleRef.current) {
          if (!fallingStar) {
            fallingStarCooldown -= dt;
            if (fallingStarCooldown <= 0) {
              fallingStarCooldown = FALLING_STAR_CONFIG.intervalSec;
              const inBossFight = activeArea.mobs.some((m) => m.alive && m.isElite && m.aggroTimer > 0);
              if (!inBossFight) triggerFallingStarNow(false);
            }
          } else {
            const rival = fallingStar.rivalMobId
              ? activeArea.mobs.find((m) => m.id === fallingStar!.rivalMobId && m.alive)
              : undefined;
            if (rival && rival.aggroTimer <= 0) {
              const dx = fallingStar.x - rival.x;
              const dy = fallingStar.y - rival.y;
              const dist = Math.hypot(dx, dy) || 1;
              if (dist > 14) {
                const stepDist = FALLING_STAR_CONFIG.eliteSpeed * dt;
                rival.x += (dx / dist) * stepDist;
                rival.y += (dy / dist) * stepDist;
              }
            }
            const res = stepFallingStar(fallingStar, isReachingForStar && getStarPrompt() ? fallingStar : heroState, rival, dt);
            isReachingForStar = false;
            if (res.outcome === 'hero_won') {
              rpg.starsCaught = (rpg.starsCaught ?? 0) + 1;
              rpg.hearthDust += 18;
              if (activeAct >= 2) rpg.sunkenBrass += 4;
              starlightBuffSec = FALLING_STAR_CONFIG.starlightBuffSec;
              const starLoot = rollGear({
                itemLevel: Math.max(rpg.level, ACT_HOMES[activeAct].gearFrom.star),
                classId: rpg.classId,
                tier: 'miniboss',
                actNumber: activeAct,
                magicFind: getStats().magicFind + 0.3,
                epicChanceMult: getTierCfg().epicChanceMult * 1.4,
                rng,
                idSeed: `star-${Date.now()}-${lootSeq++}`,
                sourceLabel: '🌠 Falling Star Cache',
              });
              spawnGroundLoot(starLoot, fallingStar.x, fallingStar.y);
              cozyAudio.playLevelUp();
              spawnRing(fallingStar.x, fallingStar.y, 145, 0xffe48a, 0.72);
              spawnFloatingText(heroState.x, heroState.y - 125, '🌠 STARFALL CLAIMED! +18 Dust · Starlight Surge!', '#ffe48a', true);
              setStatus('🌠 You reached the Falling Star first! +18 Dust, Starlight Surge (+15% Power, +12% Haste), & Rare+ Cache!');
              fallingStar = null;
              persist();
            } else if (res.outcome === 'elite_won' && rival) {
              rival.maxHp = Math.round(rival.maxHp * FALLING_STAR_CONFIG.starCrownedHpMult);
              rival.hp = rival.maxHp;
              rival.isElite = true;
              rival.scale = Number((rival.scale * 1.15).toFixed(2));
              rival.affix = '★ Star-Crowned · Powered by Starlight!';
              cozyAudio.playTelegraphWarn();
              spawnRing(rival.x, rival.y - 20, 140, 0xd57bff, 0.75);
              spawnFloatingText(rival.x, rival.y - 120, '★ STAR-CROWNED!', '#ffe48a', true);
              setStatus(`🌠 ${rival.name} reached the Falling Star first and became ★ Star-Crowned! Defeat them to claim the starlight!`);
              fallingStar = null;
            } else if (res.outcome === 'expired') {
              fallingStar = null;
            } else {
              fallingStar = res.next;
            }
          }
        }
        fallingStarVis.sync(isOverworldArea(currentArea) ? fallingStar : null, elapsed);
        if (ultimateState) {
          ultimateState.remainingSec = Math.max(0, ultimateState.remainingSec - dt);
          ultimateState.pulseAccum -= dt;
          if (ultimateState.spellId === 'worldtree_titan') {
            heroState.slowTimer = 0;
            frogPullTimer = 0;
          }
          if (ultimateState.pulseAccum <= 0) {
            const rank = getUnlockedSpellRank(rpg.level);
            const activeMobsNow = activeArea.mobs.filter(isTargetable);
            if (ultimateState.spellId === 'astral_hearthstorm') {
              ultimateState.pulseAccum = ultimateState.form.starSec;
              const candidates = activeMobsNow.filter((m) => m.alive && !m.isDummy && distance(heroState, m) <= 440);
              const fallback = activeMobsNow.find((m) => m.alive && distance(heroState, m) <= 440);
              const chosen = candidates.length > 0 ? candidates[Math.floor(rng() * candidates.length)] : fallback;
              if (chosen) {
                const meteor = new Graphics();
                meteor.circle(0, 0, 12).fill({ color: 0x6ff5dd, alpha: 0.96 });
                meteor.circle(0, 0, 22).fill({ color: 0xffe27a, alpha: 0.42 });
                vfxLayer.addChild(meteor);
                const dmg = getStarfallDamage(stats.power, rank);
                mortarArcs.push({
                  graphic: meteor,
                  startX: chosen.x + (rng() - 0.5) * 90,
                  startY: chosen.y - 240,
                  targetX: chosen.x,
                  targetY: chosen.y,
                  age: 0,
                  duration: 0.28,
                  radius: 120,
                  amount: dmg,
                  isCrit: rng() < Math.min(0.95, stats.critChance + 0.25),
                  spellId: 'astral_hearthstorm',
                  leavesNoPatch: !ultimateState.form.starsLeaveEmbers,
                });
              }
            } else if (ultimateState.spellId === 'worldtree_titan') {
              ultimateState.pulseAccum = 0.7;
              const { thornRadius, thornMult } = ultimateState.form;
              spawnRing(heroState.x, heroState.y - 16, thornRadius, 0x85f2a6, 0.36);
              const pulseDmg = Math.round(getTitanPulseDamage(stats.power, rank) * thornMult);
              for (const mob of activeMobsNow) {
                if (mob.alive && distance(heroState, mob) <= thornRadius) {
                  applyDamageToMob(mob, pulseDmg, rng() < stats.critChance, 'worldtree_titan', true);
                  if (mob.alive && !mob.isElite) {
                    mob.staggerTimer = Math.max(mob.staggerTimer ?? 0, 0.55);
                  }
                }
              }
            }
          }
          if (ultimateState.remainingSec <= 0) {
            setStatus(`${ultimateState.name} faded.`);
            ultimateState = null;
          }
        }
        heroState.gcdRemaining = Math.max(0, heroState.gcdRemaining - dt);
        heroState.hopCooldown = Math.max(0, heroState.hopCooldown - dt);
        plainHitPause = Math.max(0, plainHitPause - dt);
        lastLightCooldown = Math.max(0, lastLightCooldown - dt);
        if (heroState.blessing) {
          heroState.blessing.remainingSec -= dt;
          if (heroState.blessing.remainingSec <= 0) {
            spawnFloatingText(heroState.x, heroState.y - 112, `${BLESSINGS[heroState.blessing.id].name} fades`, '#d8d0bc', false);
            heroState.blessing = null;
          }
        }
        if (!finale) {
          wilds.step(dt);
          quests.update(dt);
          favors.update(dt);
          if (isOverworldArea(currentArea)) lookForSights();
        }
        offBalanceTimer = Math.max(0, offBalanceTimer - dt);
        if (offBalanceTimer === 0) offBalanceHits = 0;
        heroState.hopTimer = Math.max(0, heroState.hopTimer - dt);
        heroState.castLunge = Math.max(0, heroState.castLunge - dt);
        heroState.hurtFlash = Math.max(0, heroState.hurtFlash - dt);
        heroState.ironbarkWardTimer = Math.max(0, heroState.ironbarkWardTimer - dt);
        heroState.screenShake = Math.max(0, heroState.screenShake - dt * 24);
        for (const id of Object.keys(heroState.cooldowns) as SpellId[]) {
          heroState.cooldowns[id] = Math.max(0, (heroState.cooldowns[id] ?? 0) - dt);
        }
        // Spell Input Queue & Hold-to-Repeat filler (1)
        queuedSpell = stepSpellQueue(queuedSpell, dt);
        if (
          !isSceneLocked() &&
          queuedSpell &&
          canFireQueuedSpell(
            queuedSpell,
            heroState.gcdRemaining,
            heroState.cooldowns[queuedSpell.spellId] ?? 0,
            Boolean(spellTwists.getLeap()),
          )
        ) {
          const toCast = queuedSpell.spellId;
          queuedSpell = null;
          castSpell(toCast);
        } else if (!isSceneLocked() && activeInput.isHoldingBasicAttack() && heroState.gcdRemaining <= 0.01 && !spellTwists.getLeap()) {
          const basicSpell = getSpellsForClass(rpg.classId)[0];
          if (basicSpell && (heroState.cooldowns[basicSpell.id] ?? 0) <= 0.01 && heroState.selectedMobId) {
            const target = activeArea.mobs.find((m) => m.id === heroState.selectedMobId && m.alive && isTargetable(m));
            if (target && distance(heroState, target) <= getReach(basicSpell, stats).range) {
              castSpell(basicSpell.id);
            }
          }
        }
        if (heroState.combatWarningTimer > 0) {
          heroState.combatWarningTimer -= dt;
          if (heroState.combatWarningTimer <= 0) heroState.combatWarning = null;
        }
        if (jobNews && gameMs() >= jobNews.at) {
          setStatus(jobNews.text);
          jobNews = null;
        }
        if (heroState.statusTimer > 0) {
          heroState.statusTimer -= dt;
          if (heroState.statusTimer <= 0) heroState.statusMessage = null;
        } else if (deedNote) {
          setStatus(deedNote);
          cozyAudio.playLevelUp();
          deedNote = null;
        }

        // Mire-Lantern Frog Tongue Yank Pull
        if (frogPullTimer > 0 && frogPullMobId) {
          frogPullTimer = Math.max(0, frogPullTimer - dt);
          const frog = activeArea.mobs.find((m) => m.id === frogPullMobId && m.alive);
          if (frog && heroState.hopTimer <= 0.05) {
            const pulled = computeTonguePullPosition(heroState, frog, dt);
            heroState.x = pulled.x;
            heroState.y = pulled.y;
            tetherGraphics
              .moveTo(frog.x, frog.y - 34)
              .lineTo(heroState.x, heroState.y - 34)
              .stroke({ color: 0xff85a8, width: 6, alpha: 0.9 });
          } else {
            frogPullTimer = 0;
          }
        }

        // Movement
        let ix = 0;
        let iy = 0;
        if (activeInput.pressedKeys.has('w') || activeInput.pressedKeys.has('arrowup')) iy -= 1;
        if (activeInput.pressedKeys.has('s') || activeInput.pressedKeys.has('arrowdown')) iy += 1;
        if (activeInput.pressedKeys.has('a') || activeInput.pressedKeys.has('arrowleft')) ix -= 1;
        if (activeInput.pressedKeys.has('d') || activeInput.pressedKeys.has('arrowright')) ix += 1;

        if (seat) {
          const { uid } = seat;
          const isThere = getHousing().placed.some((p) => p.uid === uid && p.uid !== liftedPiece?.uid);
          if (!isThere || ix !== 0 || iy !== 0 || heroState.moveTarget || heroState.hopTimer > 0) standUp();
        }

        rpg.snailMount = tickSnailMount(getSnailMount(), dt);
        const snailSpeed = getSnailSpeedBonus(getSnailMount(), activeAct, heroState);
        const speedMult =
          (1 + stats.moveSpeedBonus + snailSpeed.bonus + getGiftPerks(rpg.storyQuests).moveSpeed + spellTwists.getMoveSpeed() + gearPowers.getMoveSpeed()) *
          devTuning.speedMult *
          (isOverworldArea(currentArea) ? getRoadSpeed(rpg.harbor, isHunted()) : 1) *
          (overdriveTimer > 0 ? 1.15 : 1) *
          (crumbBuffTimer > 0 ? 1.18 : 1) *
          (momentum.activeSec > 0 ? 1 + MOMENTUM_SPEED_BONUS : 1) *
          (ultimateState?.spellId === 'astral_hearthstorm' ? 1.2 : 1);
        heroState.slowTimer = gearPowers.isSureFooted ? 0 : Math.max(0, heroState.slowTimer - dt);
        const wadingWater =
          (currentArea === 'act2_overworld' || currentArea === 'act3_overworld') &&
          heroState.hopTimer <= 0 &&
          !stats.runes.has('tideglass') &&
          !stats.passives.has('mirehopper_leap') &&
          !gearPowers.isSureFooted &&
          (currentArea === 'act3_overworld' ? coast.isWading(heroState) : isInShallowWater(heroState, openedFloodgates));
        const slowMult = (heroState.slowTimer > 0 ? HERO_SLOW_MULT : 1) * (wadingWater ? 0.68 : 1);
        const baseSpeed = (heroState.hopTimer > 0 ? 355 : 225) * speedMult * slowMult;
        let moving = false;

        const prevX = heroState.x;
        const prevY = heroState.y;
        let nextX = prevX;
        let nextY = prevY;

        const leap = spellTwists.getLeap();
        if (leap) {
          nextX += leap.vx * dt;
          nextY += leap.vy * dt;
          heroState.facing = leap.vx >= 0 ? 1 : -1;
          moving = true;
        } else if (ix !== 0 || iy !== 0) {
          heroState.moveTarget = null;
          moveMarker.visible = false;
          const len = Math.hypot(ix, iy);
          nextX += (ix / len) * baseSpeed * dt;
          nextY += (iy / len) * baseSpeed * dt;
          if (ix !== 0) heroState.facing = ix > 0 ? 1 : -1;
          moving = true;
        } else if (heroState.moveTarget) {
          const here = { x: prevX, y: prevY };
          const toward = currentArea === 'player_cottage' ? heroState.moveTarget : deepFloors.nextStep(here, heroState.moveTarget);
          const dx = toward.x - prevX;
          const dy = toward.y - prevY;
          const d = Math.hypot(dx, dy);
          if (d > 8) {
            nextX += (dx / d) * baseSpeed * dt;
            nextY += (dy / d) * baseSpeed * dt;
            if (Math.abs(dx) > 2) heroState.facing = dx > 0 ? 1 : -1;
            moving = true;
          } else {
            heroState.moveTarget = null;
            moveMarker.visible = false;
          }
        }

        if (currentArea === 'overworld') {
          const resolved = resolveWorldPosition({ x: nextX, y: nextY }, { x: prevX, y: prevY }, liveQuest.gateUnsealed);
          heroState.x = resolved.x;
          heroState.y = resolved.y;
          gateBlockToastCd = Math.max(0, gateBlockToastCd - dt);
          if (resolved.blockedByGate && gateBlockToastCd <= 0) {
            gateBlockToastCd = 2.4;
            touchGate();
          }
        } else if (currentArea === 'act2_overworld') {
          const resolved = resolveAct2WorldPosition({ x: nextX, y: nextY }, { x: prevX, y: prevY }, liveQuest.gateUnsealed);
          heroState.x = resolved.x;
          heroState.y = resolved.y;
          gateBlockToastCd = Math.max(0, gateBlockToastCd - dt);
          if (resolved.blockedByGate && gateBlockToastCd <= 0) {
            gateBlockToastCd = 2.4;
            touchGate();
          }
        } else if (currentArea === 'act3_overworld') {
          const dry = coast.isSandbarDry();
          const wasOnBar = !dry && coast.isOnBar({ x: prevX, y: prevY });
          const resolved = resolveAct3WorldPosition({ x: nextX, y: nextY }, { x: prevX, y: prevY }, liveQuest.gateUnsealed, dry);
          heroState.x = resolved.x;
          heroState.y = resolved.y;
          if (wasOnBar) {
            heroState.moveTarget = null;
            moveMarker.visible = false;
            coast.washAshore(heroState);
          }
          gateBlockToastCd = Math.max(0, gateBlockToastCd - dt);
          if (resolved.blockedByGate && gateBlockToastCd <= 0) {
            gateBlockToastCd = 2.4;
            touchGate();
          }
        } else {
          const closedSeal = getClosedSeal();
          const inside = resolveInteriorPosition({ x: nextX, y: nextY }, ALL_INTERIOR_SPECS[currentArea], closedSeal?.x, deepFloors.walls);
          const resolved = currentArea === 'player_cottage' ? walkInCottage(inside, cottageRoom) : inside;
          heroState.x = resolved.x;
          heroState.y = resolved.y;
          const beyond = currentArea === 'player_cottage' && !seat ? getGardenStep(resolved, cottageRoom) : null;
          if (beyond) visitRoom(beyond);
          if (interiorVisuals?.seal) {
            interiorVisuals.seal.container.visible = closedSeal !== null;
            if (closedSeal) interiorVisuals.seal.label.text = `${closedSeal.label} ${closedSeal.slain}/${closedSeal.required}${closedSeal.guarded ? ' + 🐻' : ''}`;
          }
          gateBlockToastCd = Math.max(0, gateBlockToastCd - dt);
          if (closedSeal && nextX > resolved.x && closedSeal.x - resolved.x < 40 && gateBlockToastCd <= 0) {
            gateBlockToastCd = 2.4;
            const left = closedSeal.required - closedSeal.slain;
            setStatus(
              left > 0
                ? `🔒 ${closedSeal.label}: defeat ${left} more ${left === 1 ? 'foe' : 'foes'} here to open the way.`
                : `🔒 ${closedSeal.label}: Old Grumblepaw still guards the way.`,
            );
            spawnRing(closedSeal.x, heroState.y, 48, 0xff7847, 0.35);
          }
        }
        heroState.vx = dt > 0 ? (heroState.x - prevX) / dt : 0;
        heroState.vy = dt > 0 ? (heroState.y - prevY) / dt : 0;

        // Walking dust puffs
        if (moving && heroState.hopTimer <= 0) {
          dustPuffAccum += dt;
          if (dustPuffAccum >= 0.16) {
            dustPuffAccum = 0;
            spawnDustPuff(heroState.x, heroState.y);
          }
        } else {
          dustPuffAccum = 0;
        }

        // Herbs & Chests in active area
        for (const herb of activeArea.herbs) {
          const vis = herbVisuals.get(herb.id);
          if (!vis) continue;
          vis.visible = herb.available;
          if (herb.available) {
            vis.scale.set(1 + Math.sin(elapsed * 3 + herb.x) * 0.05);
            if (distance(heroState, herb) < 38) gatherHerb(herb.id);
          }
        }

        // Nobody trips over a cursed chest in the middle of a boss fight
        const isBossAwake = activeArea.mobs.some((m) => m.alive && m.tier !== 'normal' && m.aggroTimer > 0 && !m.dormant && distance(m, heroState) < 900);
        chests.step(dt, !isSceneLocked() && !isBossAwake);
        treasureHunt.step(dt);
        if (!onTitleRef.current && !isSceneLocked()) {
          campLife.step(dt);
          fishing.step(dt);
          harbor.step(dt);
          pets.setInGarden(cottageRoom === 'garden');
          pets.step(dt);
          stepCampNews(dt);
        stepFootsteps();
        }
        if (!onTitleRef.current && !isSceneLocked()) {
          playedSec += dt;
          hints.step(dt);
        }

        // Ground loot pickup (Lantern Owl widens magnet!)
        markBetterLoot();
        const lootPickupRadius = 46 + stats.owlRank * 45;
        for (let i = groundLoots.length - 1; i >= 0; i--) {
          const g = groundLoots[i];
          g.entity.age += dt;
          const landed = chests.stepLoot(g.entity, g.container);
          if (g.entity.item.rarity === 'epic' || g.entity.item.rarity === 'rare' || g.entity.item.setId || g.entity.item.spellPower) {
            drawLootRarityBeam(g.beam, g.entity.item, elapsed);
          } else {
            g.beam.alpha = 0.8 + 0.25 * Math.sin(elapsed * 5 + i);
          }
          if (!isSceneLocked() && landed && distance(heroState, g.entity) < lootPickupRadius) {
            pickupGroundLoot(g.entity.id);
          }
        }

        if (dt > 0) {
          // Smoothed, so a quick step to the side does not throw off whoever aims ahead
          const ease = Math.min(1, dt * 6);
          heroVelocity.x += ((heroState.x - prevX) / dt - heroVelocity.x) * ease;
          heroVelocity.y += ((heroState.y - prevY) / dt - heroVelocity.y) * ease;
        }

        // Orbiting Lantern Owl Companion
        // At home the owl has a perch of its own
        if (stats.owlRank > 0 && currentArea !== 'player_cottage') {
          owlContainer.visible = true;
          owlContainer.x = heroState.x + Math.cos(elapsed * 2.2) * 52;
          owlContainer.y = heroState.y - 62 + Math.sin(elapsed * 2.2) * 18 + Math.sin(elapsed * 6) * 4;
          heroState.owlPeckCooldown -= dt;
          if (heroState.owlPeckCooldown <= 0) {
            const target = activeArea.mobs.find(
              (m) =>
                m.alive &&
                isMobActiveForTea(m) &&
                (m.id === heroState.selectedMobId || m.aggroTimer > 0) &&
                distance(heroState, m) < 320,
            );
            if (target) {
              heroState.owlPeckCooldown = Math.max(1.8, 3.2 - stats.owlRank * 0.4);
              const feather = new Graphics();
              feather.circle(0, 0, 6).fill({ color: 0xffe485 });
              feather.x = owlContainer.x;
              feather.y = owlContainer.y;
              vfxLayer.addChild(feather);
              projectiles.push({
                graphic: feather,
                x: owlContainer.x,
                y: owlContainer.y,
                targetMobId: target.id,
                speed: 620,
                amount: 8 + stats.owlRank * 6,
                isCrit: false,
              });
            }
          }
        } else {
          owlContainer.visible = false;
        }

        // Hero spring standee animation
        if (moving) heroState.walkBob += dt * 13;
        else heroState.walkBob = 0;
        const hopLift = heroState.hopTimer > 0 ? Math.sin((heroState.hopTimer / 0.28) * Math.PI) * 28 : 0;
        const walkLift = moving ? Math.abs(Math.sin(heroState.walkBob)) * 7 : 0;
        const idleBreath = Math.sin(elapsed * 3.1) * 0.025;
        const lungeScale = heroState.castLunge > 0 ? Math.sin(Math.min(1, heroState.castLunge / 0.18) * Math.PI) * 0.06 : 0;

        heroShadow.x = heroState.x;
        heroShadow.y = heroState.y + 4;
        const titanScale = ultimateState?.spellId === 'worldtree_titan' ? 1.38 : 1;
        heroShadow.scale.set((1 - hopLift * 0.008) * titanScale);

        if (ultimateState) {
          ultimateAuraG.visible = true;
          ultimateAuraG.clear();
          const auraCol =
            ultimateState.spellId === 'astral_hearthstorm'
              ? 0x6ff5dd
              : ultimateState.spellId === 'supernova_cataclysm'
                ? 0xff8c2b
                : 0x85f2a6;
          const rPulse = 1 + Math.sin(elapsed * 8) * 0.09;
          ultimateAuraG
            .ellipse(heroState.x, heroState.y + 2, 54 * titanScale * rPulse, 24 * titanScale * rPulse)
            .fill({ color: auraCol, alpha: 0.22 })
            .stroke({ color: 0xffe27a, width: 3.2, alpha: 0.92 });
          for (let orb = 0; orb < 4; orb++) {
            const a = elapsed * 4.2 + (orb * Math.PI) / 2;
            ultimateAuraG
              .circle(heroState.x + Math.cos(a) * 58 * titanScale, heroState.y - 26 + Math.sin(a) * 20, 5.5)
              .fill({ color: orb % 2 === 0 ? 0xffe27a : auraCol, alpha: 0.92 });
          }
        } else {
          ultimateAuraG.visible = false;
        }

        heroContainer.x = heroState.x;
        heroContainer.y = heroState.y - hopLift - walkLift;
        heroContainer.scale.set(
          heroState.facing * titanScale * (1 - idleBreath + lungeScale),
          titanScale * (1 + idleBreath + lungeScale * 0.6),
        );
        heroContainer.rotation = moving ? Math.sin(heroState.walkBob) * 0.05 : 0;
        heroContainer.zIndex = heroState.y;
        heroShadow.visible = seat === null;
        const seatUid = seat?.uid;
        const sat = seatUid ? getHousing().placed.find((p) => p.uid === seatUid) : undefined;
        const sitting = sat && getUse(sat);
        if (sat && sitting?.kind === 'sit') {
          const side = getFacing(sat.furnitureId, sat.turn);
          if (side !== 'front') heroState.facing = side === 'left' ? -1 : 1;
          heroContainer.position.set(sat.x, sat.y - sitting.lift);
          if (sitting.rocks) heroContainer.rotation = housingScene?.getRock() ?? 0;
          // In front of the chair, which is sorted a little below its middle
          heroContainer.zIndex = sat.y + 13;
        }
        const unlockedLooks = getUnlockedTransmogs(rpg);
        const worn = resolveDisplayedLooks(rpg.equipped, rpg.transmog, unlockedLooks, rpg.showEpicLooks);
        heroRig.setWorn(worn);
        heroRig.setDyes(getDyes().applied);
        const curSnail = getSnailMount();
        heroRig.container.y = curSnail.mounted ? -22 : 0;
        snailMountVis.sync(
          curSnail.mounted,
          getDyes(),
          moving,
          snailSpeed.onRoad,
          dt,
          elapsed,
          (sparkleColor) => vfx.spawnDustPuff(heroState.x - heroState.facing * 16, heroState.y + 4, sparkleColor),
        );
        if (campSnailProp) campSnailProp.sync(curSnail, getDyes(), elapsed);
        if (strangePortalProp) {
          const jl = getJokeLevel();
          const pReady = canUnlockStrangePortal(
            { act1Completed: rpg.act1Completed, level: rpg.level, ownedFurniture: getHousing().ownedFurniture },
            rpg.hearthDust,
            jl,
          ).ok;
          strangePortalProp.sync(jl.portalUnlocked, pReady, elapsed, jl.bestClearSec);
        }
        if (jokeExitRing) {
          jokeExitRing.scale.set(1 + Math.sin(elapsed * 4) * 0.08);
        }
        if (rpg.housing?.activeBuff) {
          rpg.housing = tickGardenBuff(rpg.housing, dt);
        }
        if (housingScene) {
          const kinds = FISH.filter((f) => rpg.camp.bestCm[f.id]);
          housingScene.setCatches(kinds.map((f) => f.color));
          housingScene.sync(getHousing(), getHomeCompanions(rpg), heroState, dt, liftedPiece?.uid, seat?.uid);
          housingScene.updateGhost(placingFurnitureId && { id: placingFurnitureId, dye: liftedPiece?.dye, off: liftedPiece?.off, flip: placingFlip, turn: placingTurn, snap: placingSnap }, lastWorldMouse);
        }
        heroRig.step(dt);
        if (moving && worn.boots) {
          const step = Math.floor(heroState.walkBob / Math.PI);
          if (step !== lastStep) {
            const look = ALL_LOOKS[worn.boots];
            spellLooks.footprint(heroState, look.footprint ?? 'claws', step % 2 === 0, look.color, look.accent);
          }
          lastStep = step;
        }
        heroRig.tint =
          heroState.hurtFlash > 0
            ? 0xff9d94
            : heroState.poisonDebuff
              ? 0xc2ffbe
              : ultimateState?.spellId === 'supernova_cataclysm'
                ? 0xffdf99
                : ultimateState?.spellId === 'astral_hearthstorm'
                  ? 0xb8fff4
                  : ultimateState?.spellId === 'worldtree_titan'
                    ? 0xc8ffbe
                    : heroState.slowTimer > 0
                      ? 0xc9b48f
                      : 0xffffff;

        // Smooth camera follow clamped cleanly to active area dimensions
        const finaleFocus = finale && getFinaleCameraFocus(finale);
        const focus = finaleFocus ?? heroState;
        const dims = getAreaDimensions(currentArea);
        const halfW = pixiApp.screen.width * 0.5;
        const halfH = pixiApp.screen.height * 0.5;
        const isHome = currentArea === 'player_cottage';
        const screen = pixiApp.screen;
        const zoom = getFieldZoom(screen);
        // How much of the world fits on the screen
        const seen = { width: screen.width / zoom, height: screen.height / zoom };
        const roomWidth = dims.width + (isOverworldArea(currentArea) ? 0 : MAP_PANEL_WIDTH / zoom);
        // At home the whole room fits between the panels. Everywhere else the view keeps its size and follows
        const view = isHome
          ? getHomeView(screen, cottageRoom, heroState, isHomePanelOpenRef.current ? getHomePanelWidth(screen.width) : 0)
          : {
              zoom,
              x: roomWidth <= seen.width ? dims.width * 0.5 : Math.max(seen.width / 2, Math.min(roomWidth - seen.width / 2, focus.x)),
              y: dims.height <= seen.height ? dims.height * 0.5 : Math.max(seen.height / 2, Math.min(dims.height - seen.height / 2, focus.y)),
            };
        const follow = finaleFocus ? 1 : Math.min(1, dt * 7.5);
        // A new room is there at once; only the window opening beside it makes the view glide
        const glide = isHome && camera.room !== cottageRoom ? 1 : follow;
        camera.room = isHome ? cottageRoom : null;
        camera.x += (view.x - camera.x) * glide;
        camera.y += (view.y - camera.y) * glide;
        camera.zoom = isHome ? camera.zoom + (view.zoom - camera.zoom) * glide : zoom;

        if (getScreenSettings().calmScreen) heroState.screenShake = 0;
        const shakeX = heroState.screenShake > 0 ? (Math.random() - 0.5) * heroState.screenShake * 2 : 0;
        const shakeY = heroState.screenShake > 0 ? (Math.random() - 0.5) * heroState.screenShake * 2 : 0;
        world.scale.set(camera.zoom);
        world.x = Math.round(halfW - camera.x * camera.zoom + shakeX);
        world.y = Math.round(halfH - camera.y * camera.zoom + shakeY);
        offscreen.step({ x: -world.x / camera.zoom, y: -world.y / camera.zoom, width: screen.width / camera.zoom, height: screen.height / camera.zoom });

        // Phoenix Mortar high-arcing meteors -> explosion + 4s Burning Hearth Patch!
        for (let i = mortarArcs.length - 1; i >= 0; i--) {
          const m = mortarArcs[i];
          m.age += dt;
          const t = Math.min(1, m.age / m.duration);
          const arcLift = Math.sin(t * Math.PI) * 125;
          m.graphic.x = m.startX + (m.targetX - m.startX) * t;
          m.graphic.y = m.startY + (m.targetY - m.startY) * t - arcLift;
          m.graphic.scale.set(0.85 + Math.sin(t * Math.PI) * 0.45);

          if (t >= 1) {
            spawnRing(m.targetX, m.targetY, m.radius, 0xff7b29, 0.48);
            spellLooks.flames({ x: m.targetX, y: m.targetY }, m.radius);
            heroState.screenShake = Math.max(heroState.screenShake, 6);
            cozyAudio.playRattleSlamImpact();

            for (const mob of activeArea.mobs) {
              if (mob.alive && isMobActiveForTea(mob) && distance({ x: m.targetX, y: m.targetY }, mob) <= m.radius) {
                applyDamageToMob(mob, m.amount, m.isCrit, m.spellId ?? 'phoenix_mortar');
              }
            }

            if (!m.leavesNoPatch) {
              const patchG = new Graphics();
              hazardLayer.addChild(patchG);
              groundHazards.push({
                graphic: patchG,
                x: m.targetX,
                y: m.targetY,
                radius: m.radius * 0.85,
                remainingSec: 4.0 + stats.talentEffects.patchExtraSec,
                tickAccum: 0.45,
                tickDamage: Math.max(6, Math.round(m.amount * 0.28 * (1 + stats.mortarPatchBonusPct))),
                spellId: m.spellId,
              });
            }

            m.graphic.destroy();
            mortarArcs.splice(i, 1);
          }
        }

        // Burning Hearth Patches
        for (let i = groundHazards.length - 1; i >= 0; i--) {
          const hz = groundHazards[i];
          hz.remainingSec -= dt;
          if (hz.remainingSec <= 0) {
            hz.graphic.destroy();
            groundHazards.splice(i, 1);
            continue;
          }
          const pulse = 0.85 + 0.15 * Math.sin(elapsed * 10 + i);
          hz.graphic.clear();
          hz.graphic
            .ellipse(hz.x, hz.y, hz.radius * pulse, hz.radius * 0.65 * pulse)
            .fill({ color: hz.look ? 0x3f9a55 : 0xff7326, alpha: Math.min(0.32, hz.remainingSec * 0.16) })
            .stroke({ color: hz.look ? 0xa6f08a : 0xffd15c, width: 2, alpha: Math.min(0.75, hz.remainingSec * 0.4) });

          hz.tickAccum += dt;
          if (hz.tickAccum >= 0.65) {
            hz.tickAccum = 0;
            for (const mob of activeArea.mobs) {
              if (mob.alive && isMobActiveForTea(mob) && distance(hz, mob) <= hz.radius) {
                applyDamageToMob(mob, hz.tickDamage, false, hz.spellId, true);
              }
            }
          }
        }

        // Delayed Chase Epic Briar Echo pulses
        for (let i = delayedPulses.length - 1; i >= 0; i--) {
          const dp = delayedPulses[i];
          dp.delay -= dt;
          if (dp.delay <= 0) {
            delayedPulses.splice(i, 1);
            spawnRing(dp.x, dp.y - 12, dp.radius, 0xc97dff, 0.42);
            const rank = getUnlockedSpellRank(rpg.level);
            for (const mob of activeArea.mobs) {
              if (mob.alive && isMobActiveForTea(mob) && distance(dp, mob) <= dp.radius) {
                const roll = rollSpellEffect(SPELL_MAP[dp.spellId], rank, stats.power, rng, stats.critChance, dp.mult);
                applyDamageToMob(mob, roll.amount, roll.isCrit, dp.spellId, true);
              }
            }
          }
        }

        // Telegraphs
        for (let i = telegraphs.length - 1; i >= 0; i--) {
          const t = telegraphs[i];
          t.data.elapsed += dt;
          if (t.data.followSource) {
            const srcMob = activeArea.mobs.find((m) => m.id === t.data.sourceMobId);
            if (srcMob && srcMob.alive) {
              t.data.x = srcMob.x;
              t.data.y = srcMob.y;
            }
          }

          let locked = false;
          if (t.data.trackUntilSec !== undefined) {
            locked = t.data.elapsed >= t.data.trackUntilSec;
            if (!locked) {
              const srcMob = activeArea.mobs.find((m) => m.id === t.data.sourceMobId);
              const spot = resolveMobPosition(heroState, srcMob ?? heroState);
              t.data.x = spot.x;
              t.data.y = spot.y;
              if (srcMob?.charge) srcMob.charge = { ...srcMob.charge, to: { x: spot.x, y: spot.y } };
            }
          }

          const appearsAt = t.data.appearsAtSec ?? 0;
          if (t.data.elapsed < appearsAt) continue;
          const pct = Math.min(1, (t.data.elapsed - appearsAt) / (t.data.duration - appearsAt));
          const flashPulse = t.data.isRattleEnrage ? 0.5 + 0.5 * Math.sin(elapsed * 26) : 0;

          t.graphic.clear();
          if (getScreenSettings().brightWarnings) {
            t.graphic.circle(t.data.x, t.data.y, t.data.radius + 4).stroke({ color: 0x10080a, width: 9 });
            t.graphic.circle(t.data.x, t.data.y, t.data.radius + 4).stroke({ color: 0xffffff, width: 4 });
          }
          t.graphic
            .circle(t.data.x, t.data.y, t.data.radius)
            .fill({ color: t.data.color, alpha: 0.14 + pct * 0.2 + flashPulse * 0.08 })
            .stroke({
              color: t.data.isRattleEnrage ? 0xffef7a : locked ? 0xffffff : t.data.color,
              width: t.data.isRattleEnrage ? 4 : locked ? 5 : 2.5,
              alpha: 0.92,
            });
          t.graphic
            .circle(t.data.x, t.data.y, t.data.radius * pct)
            .fill({ color: t.data.color, alpha: 0.28 });

          if (pct >= 1) {
            spawnRing(t.data.x, t.data.y, t.data.radius + 18, t.data.color, 0.38);
            if (t.data.isRattleEnrage) {
              cozyAudio.playRattleSlamImpact();
              heroState.screenShake = Math.max(heroState.screenShake, 12);
            }
            const inZone = distance(heroState, t.data) <= t.data.radius;
            if (inZone && (t.data.isRattleEnrage || heroState.hopTimer <= 0.05)) {
              const finalDmg = t.data.maxHpPctDamage
                ? computeMarcusRattleSlamDamage(stats.maxHp)
                : t.data.damage;
              if (t.data.slowSec) {
                heroState.slowTimer = t.data.slowSec;
                spawnFloatingText(heroState.x, heroState.y - 108, 'Hobbled! Hop free', '#f2c98a', false);
              }
              // The rattle already takes half of any hero's health
              if (t.data.isRattleEnrage) damageHero(finalDmg, t.data.label, { bypassWard: true });
              else hitByGroundAttack(finalDmg, t.data.label, activeArea.mobs.find((m) => m.id === t.data.sourceMobId));
            } else if (t.data.isRattleEnrage) {
              spawnFloatingText(heroState.x, heroState.y - 96, 'DODGED RATTLE!', '#85f2a6', true);
            }
            // A hit that fells the hero clears every warning, this one included
            if (!telegraphs.includes(t)) break;
            t.graphic.destroy();
            telegraphs.splice(i, 1);
          }
        }

        bossHazards.clear();
        // Elder Slime goo: wading is slow and stings, hopping clears it
        puddles = stepPuddles(puddles, dt);
        for (const p of puddles) drawPuddle(bossHazards, p);
        gooTick = Math.max(0, gooTick - dt);
        const goo = heroState.hopTimer <= 0.05 ? findPuddleUnder(puddles, heroState) : undefined;
        if (goo) {
          heroState.slowTimer = Math.max(heroState.slowTimer, 0.12);
          if (gooTick <= 0) {
            gooTick = GOO_TICK_SEC;
            damageHero(goo.damage, 'Sticky Goo');
          }
        }

        // Bear shockwaves: hop through the ring as it arrives
        for (const pending of [...shockwaves]) {
          const step = stepShockwave(pending, heroState, dt);
          const i = shockwaves.indexOf(pending);
          if (i < 0) continue;
          if (pending.delaySec > 0 && step.wave.delaySec <= 0) {
            heroState.screenShake = Math.max(heroState.screenShake, 8);
            cozyAudio.playRattleSlamImpact();
          }
          if (step.done) shockwaves.splice(i, 1);
          else {
            shockwaves[i] = step.wave;
            drawShockwave(bossHazards, step.wave);
          }
          const hopped = isHoppingOver(pending, heroState, heroState.hopTimer);
          if (hopped) step.wave.spent = true;
          if (hopped || step.touchesHero) {
            if (heroState.hopTimer > 0.05) {
              spawnFloatingText(heroState.x, heroState.y - 96, 'Hopped it!', '#85f2a6', false);
              hopSavedHero();
            } else hitByGroundAttack(pending.damage, pending.label);
          }
        }

        southFights.stepWheels(dt, bossHazards);
        frontierFights.stepHazards(activeArea.mobs, dt, bossHazards);
        coastFights.step(dt);
        gearPowers.step(dt, bossHazards);
        if (flaskShield) {
          flaskShield = flaskShield.sec > dt ? { ...flaskShield, sec: flaskShield.sec - dt } : null;
          if (flaskShield) bossHazards.ellipse(heroState.x, heroState.y - 30, 38, 50).fill({ color: 0xffb640, alpha: 0.12 }).stroke({ color: 0xffcf7a, width: 3.5, alpha: Math.min(0.9, 0.35 + flaskShield.sec / 3) });
        }
        spellTwists.step(dt, bossHazards);
        admiralFight.step(dt, bossHazards);
        act3Fights.step(dt, bossHazards);
        raidMoves.step(dt, bossHazards);

        // Update Mobs (Proximity Pack Aggro + World Tier Scaling + Heroic Affixes!)
        let selectedMob: MobEntity | null = null;
        heroFell = false;
        const heroInWild =
          currentArea === 'overworld'
            ? distance(heroState, CAMPFIRE_POS) > SANCTUARY_RADIUS
            : currentArea === 'act2_overworld'
              ? distance(heroState, DRY_PIER_POS) > 290
              : currentArea === 'act3_overworld'
                ? distance(heroState, HARBOR_POS) > ACT_HOMES[3].safeRadius
                : true;
        const closedSealBossId = getClosedSeal()?.bossId;

        const isInCalmLight = favors.isCalmAt(heroState);
        for (const mob of activeArea.mobs) {
          const vis = mobVisuals.get(mob.id);
          if (!vis) continue;

          if (!isMobActiveForTea(mob) || !mob.alive) {
            vis.container.visible = false;
            vis.shadow.visible = false;
            continue;
          }

          if (mob.lanternMarkTimer && mob.lanternMarkTimer > 0) {
            mob.lanternMarkTimer = Math.max(0, mob.lanternMarkTimer - dt);
            vis.markRing.visible = true;
            vis.markRing.clear();
            vis.markRing
              .ellipse(0, -4, mob.tier === 'actboss' ? 52 : 30, mob.tier === 'actboss' ? 20 : 12)
              .stroke({ color: 0x5cf2d6, width: 2.5, alpha: 0.8 });
          } else {
            vis.markRing.visible = false;
          }

          if (mob.poisonBurnTimer && mob.poisonBurnTimer > 0) {
            mob.poisonBurnTimer -= dt;
            mob.poisonBurnTick = (mob.poisonBurnTick ?? 0.9) - dt;
            if (mob.poisonBurnTick <= 0) {
              mob.poisonBurnTick = 0.95;
              applyDamageToMob(mob, Math.max(5, Math.round(stats.power * 0.45)), false, undefined, true);
              if (!mob.alive) continue;
            }
          }

          vis.container.visible = true;
          vis.shadow.visible = true;
          const showNameplate = !isSceneLocked() && deepFloors.canSee(mob);
          vis.label.visible = showNameplate;
          vis.hpBarBg.visible = showNameplate;
          vis.hpBarFill.visible = showNameplate;

          if (mob.isDummy) {
            vis.shadow.x = mob.x;
            vis.shadow.y = mob.y + 4;
            vis.container.x = mob.x;
            vis.container.y = mob.y;
            vis.container.zIndex = mob.y;
            if (mob.hitFlash > 0) {
              mob.hitFlash = Math.max(0, mob.hitFlash - dt);
              vis.container.rotation = Math.sin(mob.hitFlash * 55) * 0.16;
            } else {
              vis.container.rotation = 0;
            }
            // Nobody takes the training dummy along into the woods
            if (mob.id === heroState.selectedMobId && distance(mob, heroState) > DUMMY_RANGE) heroState.selectedMobId = null;
            if (mob.id === heroState.selectedMobId) selectedMob = mob;
            continue;
          }

          mob.wanderPhase += dt * (mob.isElite ? 0.65 : 1.0);
          if (deepFloors.isClear(mob, { x: mob.x + mob.knockVx * dt, y: mob.y + mob.knockVy * dt })) {
            mob.x += mob.knockVx * dt;
            mob.y += mob.knockVy * dt;
          }
          mob.knockVx *= Math.pow(0.002, dt);
          mob.knockVy *= Math.pow(0.002, dt);

          if (mob.traits || mob.leaderId) wilds.stepMob(mob, dt);
          const distToHero = distance(mob, heroState);
          if (mob.id === heroState.selectedMobId && distToHero > TARGET_RANGE && mob.tier !== 'actboss') heroState.selectedMobId = null;
          const distFromHome = distance(mob, { x: mob.homeX, y: mob.homeY });

          // Proximity Pack Aggro outside Campfire Sanctuary
          const movement = getMobMovement(mob.kind);
          if (mob.asleep && distToHero < BEAR_WAKE_RADIUS) wakeBear(mob);
          const strayed = distFromHome > 60;
          const sealed = mob.id === closedSealBossId;
          const inSight = deepFloors.canSee(mob);
          if (heroInWild && !isSettlingIn() && !isReadingInPeace() && !isInCalmLight && distToHero < movement.aggroRadius && !ignoresBeginner(mob.kind, rpg.level) && mob.aggroTimer <= 0 && !strayed && !sealed && !mob.asleep && inSight && !isBystander(mob)) {
            alertMob(mob, 9.0);
            for (const buddy of activeArea.mobs) {
              if (buddy.alive && isMobActiveForTea(buddy) && !isBystander(buddy) && buddy.id !== mob.id && buddy.aggroTimer <= 0 && !ignoresBeginner(buddy.kind, rpg.level) && distance(mob, buddy) <= PACK_LINK_RADIUS && deepFloors.isClear(mob, buddy)) {
                alertMob(buddy, 8.5);
              }
            }
            if (mob.kind === 'marcus_rattlesnake') {
              heroState.selectedMobId = mob.id;
              setStatus('🐍 Marcus De Rattlesnake hisses! Watch for his 3-second Enrage Rattle!');
            }
          }

          // A foe keeps after a hero who stays close, and gives up at its leash or the Sanctuary's edge.
          if (mob.aggroTimer > 0 && distToHero < movement.aggroRadius * 1.6) mob.aggroTimer = Math.max(mob.aggroTimer, 4);
          if (mob.aggroTimer > 0) rpg.codex = meetFoe(rpg.codex, mob.kind);
          if (mob.tier !== 'normal') {
            if (mob.aggroTimer <= 0) fightSince.delete(mob.id);
            else if (!fightSince.has(mob.id)) fightSince.set(mob.id, elapsed);
          }
          const pastLeash = givesUpChase(mob, distFromHome, distToHero, !isOverworldArea(currentArea));
          const atSanctuary =
            (currentArea === 'overworld' && distance(mob, CAMPFIRE_POS) < SANCTUARY_RADIUS) ||
            (currentArea === 'act2_overworld' && distance(mob, DRY_PIER_POS) < 280) ||
            (currentArea === 'act3_overworld' && distance(mob, HARBOR_POS) < ACT_HOMES[3].safeRadius - 10);
          if (sealed || ((pastLeash || atSanctuary) && !mob.charge)) {
            mob.aggroTimer = 0;
            mob.rattlingTimer = 0;
          }

          if (isBystander(mob)) {
            mob.aggroTimer = 0;
            mob.attackCooldown = Math.max(mob.attackCooldown, 1);
          }
          // Round the corner first: nothing bites or aims through a wall
          if (!inSight && !mob.charge) {
            mob.attackCooldown = Math.max(mob.attackCooldown, 0.3);
            mob.specialCooldown = Math.max(mob.specialCooldown, 0.6);
          }

          if ((mob.overheatedTimer ?? 0) > 0) {
            mob.overheatedTimer = Math.max(0, (mob.overheatedTimer ?? 0) - dt);
            if (mob.overheatedTimer === 0 && mob.kind === 'clockwork_mosskeeper') {
              mob.plated = true;
            }
          }
          if ((mob.shellTimer ?? 0) > 0) {
            mob.shellTimer = Math.max(0, (mob.shellTimer ?? 0) - dt);
          }

          const isRattling = (mob.rattlingTimer ?? 0) > 0;
          // A stagger would let the air out of his swelling for free
          if (frontierFights.isSwelling(mob)) mob.staggerTimer = 0;
          const isStaggered = (mob.staggerTimer ?? 0) > 0;
          if (mob.braceTimer) mob.braceTimer = Math.max(0, mob.braceTimer - dt);
          if (mob.openTimer) mob.openTimer = Math.max(0, mob.openTimer - dt);
          if (mob.bite && (isStaggered || isRattling || mob.charge || mob.aggroTimer <= 0)) mob.bite = undefined;
          if (isStaggered) {
            mob.staggerTimer = Math.max(0, (mob.staggerTimer ?? 0) - dt);
            if (mob.staggerTimer === 0) mob.dazed = false;
            if (mob.charge) {
              mob.charge = undefined;
              mob.chainedCharges = 0;
              if (mob.isElite) mob.braceTimer = tierCfg.bossBraceSec;
              removeTelegraphsFrom(mob.id);
            }
          } else if (mob.charge) {
            const step = stepCharge(mob.charge, dt);
            if (deepFloors.isClear(mob, step.position)) {
              mob.x = step.position.x;
              mob.y = step.position.y;
            }
            mob.charge = step.done ? undefined : step.charge;
            if (step.charge.rush) {
              if (!step.done) drawRushLane(bossHazards, step.charge);
              if (isInRushPath(step.charge, mob, heroState) && heroState.hopTimer <= 0.05) {
                if (mob.charge) mob.charge = { ...step.charge, rush: { ...step.charge.rush, struck: true } };
                heroState.slowTimer = 1;
                const { damage, label } = step.charge.rush;
                hitByGroundAttack(Math.round(computeBossDamage(mob, damage, rpg.worldTier) * tierCfg.groundAttackMult), label, mob);
                if (heroFell) break;
              }
              if (step.done && mob.kind === 'thistle_hedgehog') southFights.onRushDone(mob, step.charge);
              else if (step.done && step.charge.rush.crashes) dazeFromCrash(mob);
              else if (step.done && mob.kind === 'gilded_dredge_crab' && (mob.chainedCharges ?? 0) > 0 && !isReeling(bigHitAt, elapsed)) {
                mob.chainedCharges = (mob.chainedCharges ?? 0) - 1;
                startScuttle(mob);
              }
            }
            if (step.done && step.charge.leap && mob.kind === 'elder_bramble_slime') {
              const sting = Math.round(computeBossDamage(mob, GOO_DAMAGE, rpg.worldTier) * tierCfg.groundAttackMult);
              puddles = addPuddle(puddles, mob, rpg.worldTier, sting);
              heroState.screenShake = Math.max(heroState.screenShake, 6);
              cozyAudio.playSquelch(0.9);
            }
            if (step.done && mob.kind === 'mire_lantern_frog') {
              heroState.screenShake = Math.max(heroState.screenShake, 9);
              for (let i = 0; i < 6; i++) spawnDustPuff(mob.x + (i - 2.5) * 20, mob.y + (i % 2) * 12);
              cozyAudio.playSquelch(0.55);
            }
            if (step.done) {
              frontierFights.onChargeDone(mob);
              coastFights.onChargeDone(mob, step.charge);
              mimicFight.onChargeDone(mob);
              admiralFight.onChargeDone(mob);
              act3Fights.onChargeDone(mob, step.charge);
              // Whoever was just hit gets a moment: one mistake must not become two
              if (!mob.charge && isReeling(bigHitAt, elapsed)) mob.chainedCharges = 0;
              const spec = mob.charge ? undefined : getMobCharge(mob);
              if (spec && (mob.chainedCharges ?? 0) > 0) {
                mob.chainedCharges = (mob.chainedCharges ?? 0) - 1;
                startCharge(mob, spec);
              } else if (mob.kind === 'marcus_rattlesnake' && (distance(mob, heroState) > MARCUS_LUNGE.radius || heroState.hopTimer > 0.05)) {
                mob.openTimer = BITE.openSec;
                spawnFloatingText(mob.x, mob.y - 104, 'Missed! Wide open', '#9be8ff', false);
              }
            }
          } else if (mob.scattered) {
            if (!activeArea.mobs.some((m) => m.kind === 'slimeling' && m.alive)) regatherSlime(mob);
          } else if (mob.kind === 'slimeling') {
            const core = activeArea.mobs.find((m) => m.scattered);
            const crawl = crawlHome(mob, core ?? mob, getSlimePace(rpg.worldTier).crawlSpeed, dt);
            mob.x = crawl.position.x;
            mob.y = crawl.position.y;
            if (crawl.home) {
              if (core) {
                const healed = absorbSlimeling(core.hp, core.maxHp, rpg.worldTier);
                spawnFloatingText(core.x, core.y - 96, `+${Math.round(healed - core.hp)}`, '#85f2a6', false);
                core.hp = healed;
                core.absorbed = (core.absorbed ?? 0) + 1;
                cozyAudio.playSquelch(1.2);
              }
              removeSlimeling(mob);
              continue;
            }
          } else if (mob.kind === 'lantern_thief') {
            wilds.stepThief(mob, dt);
            if (!mobVisuals.has(mob.id)) continue;
          } else if (isRattling) {
            mob.rattlingTimer = Math.max(0, (mob.rattlingTimer ?? 0) - dt);
            heroState.screenShake = Math.max(heroState.screenShake, 2.2);
          } else if (mob.bite) {
            stepBite(mob, mob.bite, dt);
            if (heroFell) break;
          } else if (mob.aggroTimer > 0) {
            mob.aggroTimer = Math.max(0, mob.aggroTimer - dt);
            if (distToHero > movement.standoff || !inSight) {
              const toward = inSight ? heroState : deepFloors.nextStep(mob, heroState);
              const gap = Math.max(1, distance(mob, toward));
              const speed = movement.chaseSpeed * (mob.enraged ? BADGER_RAGE.speedMult : hasTrait(mob, 'swift') ? 1.25 : 1);
              const push = getSeparationPush(
                mob,
                activeArea.mobs.filter((o) => o !== mob && o.alive && o.aggroTimer > 0),
              );
              const dirX = (toward.x - mob.x) / gap + push.x;
              const dirY = (toward.y - mob.y) / gap + push.y;
              const len = Math.max(1, Math.hypot(dirX, dirY));
              const next = resolveMobPosition(
                { x: mob.x + (dirX / len) * speed * dt, y: mob.y + (dirY / len) * speed * dt },
                mob,
              );
              mob.x = next.x;
              mob.y = next.y;
            }

            mob.attackCooldown -= dt;
            if (plainHitPause > 0 && mob.attackCooldown <= 0) mob.attackCooldown = 0.01;
            const readyToHit = mob.attackCooldown <= 0;
            const dmgScale = tierCfg.dmgMult;

            const marcusPhase = MARCUS_PHASES[mob.bossPhase ?? 1];
            if (mob.kind === 'marcus_rattlesnake' && mob.attackCooldown <= 0 && distToHero < 480 && !isRattling) {
              mob.attackCooldown = marcusPhase.spitCooldownSec * SPIT_TEMPO[rpg.worldTier];
              if (distToHero <= 96) {
                // He draws back like every other boss, so stepping aside spares the venom too
                mob.bite = startBite(mob, heroState, 96, rpg.worldTier);
                cozyAudio.playPoisonHiss();
              } else {
                const baseAng = Math.atan2(heroState.y - 36 - (mob.y - 60), heroState.x - mob.x);
                cozyAudio.playPoisonHiss();
                for (const offset of marcusPhase.spitAngles) {
                  const glob = new Graphics();
                  glob.circle(0, 0, 9).fill({ color: 0x7df562, alpha: 0.95 }).stroke({ color: 0x1b3314, width: 2 });
                  glob.x = mob.x;
                  glob.y = mob.y - 60;
                  vfxLayer.addChild(glob);
                  projectiles.push({
                    graphic: glob,
                    x: mob.x,
                    y: mob.y - 60,
                    // Flies where the hero stood: a few steps aside are enough
                    vx: Math.cos(baseAng + offset) * 320,
                    vy: Math.sin(baseAng + offset) * 320,
                    lifeSec: 1.35,
                    targetHero: true,
                    speed: 320,
                    amount: computeBossDamage(mob, 22, rpg.worldTier),
                    isCrit: false,
                    appliesVenom: true,
                    sourceName: mob.name,
                  });
                }
              }
            } else if (mob.kind === 'hollow_stalker' && mob.attackCooldown <= 0 && distToHero < 340) {
              mob.attackCooldown = 2.6;
              const baseAng = Math.atan2(heroState.y - 36 - (mob.y - 44), heroState.x - mob.x);
              for (const spread of [-0.26, 0, 0.26]) {
                const orb = new Graphics();
                orb.circle(0, 0, 8).fill({ color: 0xc97dff, alpha: 0.95 }).stroke({ color: 0x261233, width: 2 });
                orb.x = mob.x;
                orb.y = mob.y - 44;
                vfxLayer.addChild(orb);
                projectiles.push({
                  graphic: orb,
                  x: mob.x,
                  y: mob.y - 44,
                  vx: Math.cos(baseAng + spread) * 270,
                  vy: Math.sin(baseAng + spread) * 270,
                  lifeSec: 1.5,
                  targetHero: true,
                  speed: 270,
                  amount: computeBossDamage(mob, 24, rpg.worldTier),
                  isCrit: false,
                  shooter: mob,
                  sourceName: mob.name,
                });
              }
            } else if ((mob.kind === 'ruin_sprite' || mob.kind === 'chime_wisp') && mob.attackCooldown <= 0 && distToHero < 340) {
              mob.attackCooldown = 2.4;
              const orb = new Graphics();
              orb.circle(0, 0, 7.5).fill({ color: mob.kind === 'chime_wisp' ? 0xffe27a : 0x9b8cff, alpha: 0.95 }).stroke({ color: 0x1b1530, width: 2 });
              orb.x = mob.x;
              orb.y = mob.y - 42;
              vfxLayer.addChild(orb);
              projectiles.push({
                graphic: orb,
                x: mob.x,
                y: mob.y - 42,
                targetHero: true,
                speed: 270,
                amount: Math.round(getFoeHit(mob) * 0.92 * dmgScale),
                isCrit: false,
                shooter: mob,
                sourceName: mob.name,
              });
            } else if ((mob.kind === 'archivist_veyra' || mob.kind === 'veyra_illusion') && mob.attackCooldown <= 0 && distToHero < 420) {
              mob.attackCooldown = mob.kind === 'archivist_veyra' ? 2.1 * SPIT_TEMPO[rpg.worldTier] : 3.2;
              const from = { x: mob.x, y: mob.y - 52 };
              const heart = { x: heroState.x, y: heroState.y - 36 };
              if (mob.kind === 'archivist_veyra') mob.pageCasts = (mob.pageCasts ?? 0) + 1;
              const angles =
                mob.kind === 'archivist_veyra'
                  ? planPages(from, heart, heroVelocity, rpg.worldTier, mob.pageCasts ?? 1)
                  : [Math.atan2(heart.y - from.y, heart.x - from.x)];
              for (const angle of angles) {
                const orb = new Graphics();
                orb.circle(0, 0, 8).fill({ color: mob.kind === 'veyra_illusion' ? 0xffe27a : 0x9b8cff, alpha: 0.95 });
                orb.x = mob.x;
                orb.y = mob.y - 52;
                vfxLayer.addChild(orb);
                projectiles.push({
                  graphic: orb,
                  x: mob.x,
                  y: mob.y - 52,
                  vx: Math.cos(angle) * PAGE_SPEED,
                  vy: Math.sin(angle) * PAGE_SPEED,
                  lifeSec: 1.5,
                  targetHero: true,
                  speed: PAGE_SPEED,
                  amount: Math.round(computeBossDamage(mob, ACT2_BOSS_DAMAGE[mob.kind].special, rpg.worldTier) * tierCfg.volleyMult * PAGE_BITE),
                  isCrit: false,
                  sourceName: mob.name,
                });
              }
            } else if (mob.kind === 'chime_pylon' || isAct3Piece(mob.kind)) {
              // Stands still: a shield to break, or an arm with moves of its own
            } else if (mob.kind === 'lantern_wisp' && mob.attackCooldown <= 0 && distToHero < 290) {
              mob.attackCooldown = 2.5;
              const orb = new Graphics();
              orb.circle(0, 0, 7).fill({ color: 0x7ef5e3, alpha: 0.95 }).stroke({ color: 0x1e403b, width: 2 });
              orb.x = mob.x;
              orb.y = mob.y - 38;
              vfxLayer.addChild(orb);
              projectiles.push({
                graphic: orb,
                x: mob.x,
                y: mob.y - 38,
                targetHero: true,
                speed: 240,
                amount: Math.round(getFoeHit(mob) * 0.85 * dmgScale),
                isCrit: false,
                shooter: mob,
                sourceName: mob.name,
              });
            } else if ((mob.kind === 'pine_viper' || mob.kind === 'rattling_hatchling') && distToHero <= 82 && mob.attackCooldown <= 0) {
              mob.attackCooldown = mob.kind === 'rattling_hatchling' ? 1.75 : 2.1;
              damageHero(
                Math.round(getFoeHit(mob) * (mob.kind === 'rattling_hatchling' ? 0.5 : 0.75) * dmgScale),
                mob.name,
              );
              applyHitTraits(mob);
              if (!heroState.poisonDebuff || heroState.poisonDebuff.stacks < 2) {
                poisonHero(mob.name);
                cozyAudio.playPoisonHiss();
              }
            } else if (distToHero <= (isAct3Boss(mob.kind) && mob.kind !== 'lighthouse_wisp' ? movement.standoff + 12 : 78) && mob.attackCooldown <= 0) {
              mob.attackCooldown = mob.isElite ? 2.1 : mob.kind === 'honey_badger_kit' || mob.kind === 'mill_mouse' || mob.kind === 'deck_gull' ? 1.3 : 1.9;
              if (mob.isElite) {
                mob.bite = startBite(mob, heroState, isAct3Boss(mob.kind) ? movement.standoff + 12 : 78, rpg.worldTier);
                cozyAudio.playSqueak();
              } else damageHero(
                Math.round(getFoeHit(mob) * (mob.kind === 'honey_badger_kit' ? 0.4 : mob.kind === 'deck_gull' ? 0.45 : mob.kind === 'mill_mouse' ? 0.55 : 1) * dmgScale),
                mob.name,
              );
              if (!mob.bite) applyHitTraits(mob);
            }

            if (readyToHit && mob.attackCooldown > 0) plainHitPause = PLAIN_HIT_GAP_SEC[rpg.worldTier];

            // Specials + Heroic Ember-Ringed affix
            if (heroFell) break;

            stepMobSpecialMove(mob, distToHero, dt, {
              worldTier: rpg.worldTier,
              heroPos: heroState,
              heroMaxHp: stats.maxHp,
              heroInWild,
              elapsed,
              activeMobs: activeArea.mobs,
              vfxLayer,
              rng,
              marcusPhase,
              chargeSpec: getMobCharge(mob) ?? null,
              nextJokeMoveIndex: () => jokeMoveIdx++,
              startCharge,
              startBearMove,
              startScuttle,
              takeSecondMove,
              strikeGround,
              spawnBossTelegraph,
              pushShockwaves: (...waves) => shockwaves.push(...waves),
              pushProjectile: (proj) => projectiles.push(proj),
              addBogPuddle: (sting) => {
                puddles = addPuddle(puddles, heroState, rpg.worldTier, sting);
              },
              triggerFrogTonguePull: (mobId) => {
                frogPullTimer = 0.65;
                frogPullMobId = mobId;
              },
              triggerBellkeeperShockwave,
              spawnRing,
              spawnFloatingText,
              setStatus,
              stepExternalSpecials: (m, d, stepDt) =>
                southFights.stepSpecial(m, d, stepDt) ||
                frontierFights.stepSpecial(m, d, stepDt) ||
                coastFights.stepSpecial(m, d, stepDt) ||
                admiralFight.stepSpecial(m, d, stepDt) ||
                act3Fights.stepSpecial(m, d, stepDt) ||
                mimicFight.stepSpecial(m, d, stepDt),
            });
          } else if (mob.asleep) {
            snoreTimer -= dt;
            if (snoreTimer <= 0) {
              snoreTimer = 1.7;
              spawnFloatingText(mob.x - 34, mob.y - 76, 'Zzz', '#d8f3f0', false);
            }
          } else if (strayed) {
            // Walk home and recover, ignoring the hero until back.
            const toward = deepFloors.nextStep(mob, { x: mob.homeX, y: mob.homeY });
            const stepLen = Math.min(1, (RETURN_HOME_SPEED * dt) / Math.max(1, distance(mob, toward)));
            mob.x += (toward.x - mob.x) * stepLen;
            mob.y += (toward.y - mob.y) * stepLen;
            mob.hp = Math.min(mob.maxHp, mob.hp + mob.maxHp * 0.3 * dt);
          } else {
            const targetX = mob.homeX + Math.cos(mob.wanderPhase) * 26;
            const targetY = mob.homeY + Math.sin(mob.wanderPhase * 0.8) * 18;
            mob.x += (targetX - mob.x) * Math.min(1, dt * 1.8);
            mob.y += (targetY - mob.y) * Math.min(1, dt * 1.8);
          }

          const rattleJitterX = isRattling ? Math.sin(elapsed * 85) * 9 : 0;
          const rattleJitterY = isRattling ? Math.cos(elapsed * 95) * 4 : 0;
          const floatOffset =
            mob.kind === 'lantern_wisp' || mob.kind === 'hollow_stalker'
              ? Math.sin(elapsed * 3.8 + mob.wanderPhase) * 8
              : mob.kind === 'tidepool_jelly' || mob.kind === 'driftwood_shade'
                ? 10 + Math.sin(elapsed * 2.6 + mob.wanderPhase) * 6
              : mob.kind === 'mirror_moth'
                ? 26 + Math.sin(elapsed * 5.2 + mob.wanderPhase) * 8
              : mob.kind === 'dusk_owl' || mob.kind === 'saltglass_gull'
                // Dips low for the swoop
                ? mob.charge && mob.charge.elapsedSec > mob.charge.windupSec
                  ? 4
                  : 30 + Math.sin(elapsed * 4.6 + mob.wanderPhase) * 7
                : 0;
          const bounce = Math.sin(elapsed * 3.6 + mob.wanderPhase) * 0.05;

          vis.shadow.x = mob.x;
          vis.shadow.y = mob.y + 4;
          vis.container.x = mob.x + rattleJitterX;
          const leapT = mob.charge?.leap ? (mob.charge.elapsedSec - mob.charge.windupSec) / mob.charge.dashSec : 0;
          const leapLift = leapT > 0 && leapT < 1 ? Math.sin(leapT * Math.PI) * (mob.isElite ? 105 : 60) : 0;
          // Crouches before a jump, stretches on the way up
          const squash = mob.charge?.leap ? (leapT <= 0 ? 0.24 : -0.12) : 0;
          vis.container.y = mob.y + rattleJitterY - floatOffset - leapLift - admiralFight.getLift(mob);
          vis.container.zIndex = mob.y;

          const digging = isBurrowed(mob);
          if (digging && !vis.mound) {
            vis.mound = createDirtMound(mob.isElite ? 1.1 : 0.7);
            vis.mound.visible = false;
            vis.container.addChildAt(vis.mound, 0);
          }
          if (vis.mound && vis.mound.visible !== digging) {
            // Crossing the surface either way throws up dirt
            vis.mound.visible = digging;
            vis.sprite.visible = !digging;
            spawnRing(mob.x, mob.y, mob.isElite ? 92 : 54, 0xd9a25a, 0.4);
            for (let i = 0; i < 6; i++) spawnDustPuff(mob.x + (i - 2.5) * 15, mob.y + (i % 2) * 10);
            if (!digging && mob.isElite) heroState.screenShake = Math.max(heroState.screenShake, 7);
          }
          if (digging) {
            vis.mound!.visible = true;
            vis.sprite.visible = false;
            vis.hpBarBg.visible = false;
            vis.hpBarFill.visible = false;
            vis.mound!.x = Math.sin(elapsed * 46) * 2;
            if (Math.sin(elapsed * 30) > 0.6) spawnDustPuff(mob.x, mob.y + 4);
          }

          if (mob.kind === 'grumble_bear') {
            const pose = mob.asleep ? bearAsleepTex : bearTex;
            if (vis.sprite instanceof Sprite && pose && vis.sprite.texture !== pose) vis.sprite.texture = pose;
            vis.hpBarBg.visible = vis.hpBarBg.visible && !mob.asleep;
            vis.hpBarFill.visible = vis.hpBarBg.visible;
            vis.label.y = mob.asleep ? -96 : vis.barY - 4;
          }
          if (mob.isElite) vis.container.rotation = mob.dazed ? Math.sin(elapsed * 9) * 0.09 : 0;

          if (vis.sprite instanceof Sprite) {
            const artDir = LEFT_FACING_ART.has(mob.kind) ? -1 : 1;
            const dir = mob.kind === 'lantern_thief' ? wilds.thiefFacing : mob.shieldFacing !== undefined ? (Math.cos(mob.shieldFacing) < 0 ? -1 : 1) : mob.aggroTimer > 0 && (heroState.x - mob.x) * artDir < 0 ? -1 : 1;
            const rageScale = isRattling ? 1.08 + Math.sin(elapsed * 42) * 0.04 : 1;
            const size = mob.scale * rageScale * (mob.kind === 'elder_bramble_slime' ? getSlimeSize(mob) : frontierFights.getSize(mob) * admiralFight.getSize(mob));
            vis.sprite.scale.set(dir * size * (1 + bounce + squash), size * (1 - bounce - squash));
            if (mob.kind === 'thistle_hedgehog' && hedgehogTex && hedgehogBallTex) {
              const curled = isCurled(mob);
              vis.sprite.texture = curled ? hedgehogBallTex : hedgehogTex;
              // Rolls around its middle, walks on its feet
              vis.sprite.anchor.set(0.5, curled ? 0.5 : 0.92);
              vis.sprite.y = curled ? -hedgehogBallTex.height * size * 0.4 : 0;
              const rolling = curled && mob.charge!.elapsedSec > mob.charge!.windupSec;
              const way = mob.charge && mob.charge.to.x < mob.charge.from.x ? -1 : 1;
              vis.sprite.rotation = rolling ? elapsed * 15 * way : curled ? Math.sin(elapsed * 40) * 0.1 : mob.dazed ? Math.sin(elapsed * 9) * 0.1 : 0;
            }
            if (mob.kind === 'spore_puffcap' && mob.charge) {
              // Swells up before it bursts
              const swell = 1 + Math.min(1, mob.charge.elapsedSec / mob.charge.windupSec) * 0.28;
              vis.sprite.scale.x *= swell;
              vis.sprite.scale.y *= swell;
            }
            if (mob.kind === 'gilded_dredge_crab' || mob.kind === 'captain_clackclaw') {
              // Flat on his back after meeting a pillar, legs in the air
              const flipped = mob.dazed === true;
              if (flipped) vis.sprite.scale.y *= -1;
              vis.sprite.y = flipped ? -(2 * vis.sprite.anchor.y - 1) * vis.sprite.height : 0;
            }
            if (isRattling) {
              vis.sprite.tint = Math.sin(elapsed * 32) > 0 ? 0xff9d7a : 0xffe478;
            } else if (isStaggered) {
              vis.sprite.tint = 0xffe485;
            } else if (mob.hitFlash > 0) {
              mob.hitFlash -= dt;
              const recoil = computeHitRecoilScale(mob.hitFlash, mob.hitLevel);
              vis.sprite.scale.x *= recoil.sx;
              vis.sprite.scale.y *= recoil.sy;
              vis.sprite.tint = 0xffc6a8;
            } else {
              vis.sprite.tint =
                (mob.overheatedTimer ?? 0) > 0
                  ? 0xff9d5c
                  : (mob.shellTimer ?? 0) > 0
                    ? 0xfff0a3
                    : mob.kind === 'veyra_illusion'
                      ? 0xfff2a6
                      : mob.kind === 'archivist_veyra' && activeArea.mobs.some((m) => m.kind === 'veyra_illusion' && m.alive)
                        ? 0x7faec2
                        : mob.enraged
                          ? 0xffb08a
                          : mob.kind === 'hollow_stalker'
                            ? 0xd9a8ff
                            : mob.heroicAffix === 'ember_ringed'
                              ? 0xffcf9e
                              : mob.traits && mob.wildRank
                              ? softTint(ELITE_TRAITS[mob.traits[0]].color)
                              : 0xffffff;
            }
          }

          const pct = Math.max(0, mob.hp / mob.maxHp);
          if (!vis.barDrawn) {
            vis.barDrawn = true;
            vis.hpBarFill.x = -vis.barW / 2 + 1;
            vis.hpBarFill
              .roundRect(0, vis.barY + 1, vis.barW - 2, mob.tier === 'actboss' ? 7 : 5, 2)
              .fill({ color: mob.tier === 'actboss' ? 0xff6b4a : mob.isElite ? 0xf2a93b : 0xd95d52 });
          }
          if (vis.hpBarFill.scale.x !== pct) vis.hpBarFill.scale.x = pct;

          if (mob.id === heroState.selectedMobId) selectedMob = mob;
        }

        // Vertically declutter overlapping enemy nameplates & HP bars in dense packs
        const placedMobLabels: LabelBox[] = [];
        for (const mob of activeArea.mobs) {
          if (!mob.alive || mob.dormant || mob.scattered || isBurrowed(mob)) continue;
          const vis = mobVisuals.get(mob.id);
          if (!vis || !vis.container.visible) continue;
          const baseLabelY = mob.kind === 'grumble_bear' && mob.asleep ? -96 : vis.barY - 4;
          const baseWorldY = vis.container.y + baseLabelY;
          const width = Math.max(vis.barW, guessLabelWidth(vis.label.text, 11)) + 8;
          const stackedWorldY = stackAbove({ x: vis.container.x, y: baseWorldY, width }, placedMobLabels, 20, 4);
          const lift = stackedWorldY - baseWorldY;
          vis.label.y = baseLabelY + lift;
          vis.hpBarBg.y = lift;
          vis.hpBarFill.y = lift;
          placedMobLabels.push({ x: vis.container.x, y: stackedWorldY, width });
        }

        // Target ground ring
        if (selectedMob) {
          targetRing.visible = true;
          targetRing.clear();
          const pulse = 1 + Math.sin(elapsed * 6) * 0.06;
          const rx = (selectedMob.tier === 'actboss' ? 56 : selectedMob.isElite ? 42 : 30) * pulse;
          const ry = (selectedMob.tier === 'actboss' ? 23 : selectedMob.isElite ? 17 : 13) * pulse;
          targetRing
            .ellipse(selectedMob.x, selectedMob.y + 4, rx, ry)
            .stroke({ color: selectedMob.tier === 'actboss' ? 0xff8a5c : 0xffcf5c, width: 2.8, alpha: 0.94 });
        } else {
          targetRing.visible = false;
        }

        // Projectiles
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const p = projectiles[i];
          if (p.targetHero) {
            if (p.vx !== undefined && p.vy !== undefined) {
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              p.graphic.x = p.x;
              p.graphic.y = p.y;
              p.lifeSec = (p.lifeSec ?? 1.2) - dt;
              const hitDist = Math.hypot(heroState.x - p.x, heroState.y - 36 - p.y);
              if (hitDist < 24) {
                // Gone before it lands: a fatal hit clears the whole list
                p.graphic.destroy();
                projectiles.splice(i, 1);
                if (heroState.hopTimer <= 0.05) {
                  const who = p.sourceName ?? 'Projectile';
                  if (volley.who !== who || elapsed - volley.at > VOLLEY_SEC) volley = { who, at: elapsed, landed: 0 };
                  damageHero(p.amount * getVolleyShare(volley.landed++), who, { isShot: true });
                  if (heroFell) break;
                  if (p.shooter) applyHitTraits(p.shooter);
                  if (p.appliesVenom) {
                    poisonHero(p.sourceName ?? 'Marcus');
                  }
                } else {
                  spawnFloatingText(heroState.x, heroState.y - 84, 'Hopped!', '#d8f5df', false);
                }
              } else if (p.lifeSec <= 0) {
                p.graphic.destroy();
                projectiles.splice(i, 1);
              }
              continue;
            }
            const dx = heroState.x - p.x;
            const dy = heroState.y - 36 - p.y;
            const dist = Math.hypot(dx, dy);
            // Cozy foes aim once: a sidestep beats the bolt
            if (WORLD_TIERS[rpg.worldTier].trackLockSec === null && dist > 30) {
              p.vx = (dx / dist) * p.speed;
              p.vy = (dy / dist) * p.speed;
              p.lifeSec = (dist + 150) / p.speed;
              continue;
            }
            if (dist < 22) {
              p.graphic.destroy();
              projectiles.splice(i, 1);
              if (heroState.hopTimer <= 0.05) {
                damageHero(p.amount, p.sourceName ?? 'Venom Spit', { isShot: true });
                if (heroFell) break;
                if (p.shooter) applyHitTraits(p.shooter);
                if (p.appliesVenom) {
                  poisonHero(p.sourceName ?? 'Marcus');
                }
              } else {
                spawnFloatingText(heroState.x, heroState.y - 84, 'Hopped!', '#d8f5df', false);
              }
            } else {
              p.x += (dx / dist) * p.speed * dt;
              p.y += (dy / dist) * p.speed * dt;
              p.graphic.x = p.x;
              p.graphic.y = p.y;
            }
            continue;
          }

          const mob = activeArea.mobs.find((m) => m.id === p.targetMobId);
          if (!mob || !mob.alive) {
            p.graphic.destroy();
            projectiles.splice(i, 1);
            continue;
          }
          const tx = mob.x;
          const ty = mob.y - 38;
          const dx = tx - p.x;
          const dy = ty - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 20) {
            spellLooks.sparks({ x: tx, y: ty }, (p.spellId && SPARK_COLOR[p.spellId]) || 0xffc857, p.isCrit ? 11 : 7, p.isCrit ? 50 : 34);
            applyDamageToMob(mob, p.amount, p.isCrit, p.spellId);
            p.graphic.destroy();
            projectiles.splice(i, 1);
            if (p.isMainBolt) spellTwists.onBoltLand(mob, p.amount);
          } else {
            p.x += (dx / dist) * p.speed * dt;
            p.y += (dy / dist) * p.speed * dt;
            p.graphic.x = p.x;
            p.graphic.y = p.y;
            p.graphic.rotation = Math.atan2(dy, dx);
          }
        }

        vfx.update(dt);
        spellLooks.step(dt);
        drawClassProcAura(procAuraG, classProc, heroState.x, heroState.y, elapsed);

        if (isOverworldArea(currentArea)) weather.update(dt, elapsed);
        const nfOn = isNightfallHere();
        const homeLight = currentArea === 'player_cottage' ? getRoomLight(getHousing().placed, cottageRoom, heroState) : null;
        homeDimness += ((homeLight?.dimness ?? 0) - homeDimness) * Math.min(1, dt * 3);
        const isDusk = homeLight !== null && homeDimness > 0.01;
        nightfallOverlay.setActive(nfOn || isDusk);
        nightfallOverlay.container.alpha = nfOn ? 1 : homeDimness;
        const onScreen = (lights: readonly NightLightSource[]) => lights.map((l) => ({ ...l, x: l.x * camera.zoom, y: l.y * camera.zoom, radius: l.radius * camera.zoom }));
        if (isDusk) nightfallOverlay.update(world.x, world.y, onScreen(homeLight.lights), elapsed, pixiApp.screen.width, pixiApp.screen.height, false);
        if (nfOn) {
          const lights = getActiveNightLights();
          nightfallOverlay.update(world.x, world.y, onScreen(lights), elapsed, pixiApp.screen.width, pixiApp.screen.height);
          if (heroState.hp > 0 && heroState.hp < stats.maxHp && isHeroInLanternLight(heroState, lights.slice(1))) {
            heroState.hp = Math.min(stats.maxHp, heroState.hp + stats.maxHp * NIGHTFALL_MODIFIERS.lanternLitRegenPctPerSec * dt);
          }
        }
        entityLayer.sortableChildren = true;

        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.08) {
          hudSyncAccum = 0;
          pushHud();
        }
      });
    }

    void boot();

    return () => {
      cancelled = true;
      cozyAudio.stopMarcusRattle();
      bridgeRef.current = null;
      for (const off of cleanupListeners) off();
      if (app) {
        app.destroy(true);
        app = null;
      }
    };
  }, [bridgeRef]);

  return <div ref={hostRef} className="hb-canvas-host" aria-label="Hearthbound World Canvas" />;
}

// Pixi canvas engine holds mutable world state inside useEffect; trigger clean reload on code edits
// so stale HMR closures never drift out of sync with the React Action Bar.
if (import.meta.hot) {
  import.meta.hot.accept(() => {
    import.meta.hot?.invalidate();
  });
}

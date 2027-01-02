import type { Lair } from './sim/lairs';
import type { VowRanks } from './data/vows';
import { createVowState, isShrineAwake } from './sim/vows';
import { createStallState } from './sim/stall';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { loadAudioSettings, saveAudioSettings, type AudioSettings } from './audio/audioSettings';
import { cozyAudio } from './audio/sfx';
import { createStarterGear } from './data/items';
import { createPowerBook } from './sim/powerBook';
import type { GardenAction } from './sim/gardenActions';
import type { CampAction } from './sim/campActions';
import { createFavorState } from './sim/favors';
import { createHarborState } from './sim/harbor';
import { createPetState } from './sim/pets';
import { createTripState } from './sim/trips';
import type { BestiaryChapterId } from './data/bestiary';
import type { DeedId } from './data/deeds';
import { createDeedState } from './sim/deeds';
import { createDefaultCampUpgrades, createDefaultCodex, createInitialBounties } from './sim/bounties';
import { GLOBAL_COOLDOWN_SEC, xpForLevel } from './sim/combat';
import { BAG_MAX_SLOTS, STASH_MAX_SLOTS } from './sim/inventory';
import type {
  BuiltRoomId,
  ActEnding,
  ActId,
  CampUpgradeId,
  ClassId,
  DyeChannel,
  DyeId,
  FurnitureId,
  GardenBuffId,
  GearSlot,
  HeroHudSnapshot,
  HomeRoomId,
  LookId,
  ChasePassiveId,
  FlaskId,
  LootFilterMode,
  MobKind,
  MealId,
  RodId,
  RuneId,
  SeedId,
  SpellId,
  SpellMorphChoice,
  SpellMorphSlot,
  StatKey,
  TalentId,
  TeaId,
  WorldTier,
  AreaId,
  BagDeed,
  Vec2,
} from './sim/types';
import type { BossRushMode } from './sim/bossRush';
import { GATE_REQUIRED_KILLS } from './sim/quest';
import { createCampState } from './sim/campLife';
import { createDefaultDyeState } from './sim/dyes';
import { createDefaultHousingState } from './sim/housing';
import { createStoryQuestState } from './sim/storyQuests';
import {
  createNewCharacterSlot,
  deleteSaveSlot,
  getActiveSaveSlot,
  loadSaveVault,
  loadSlotIntoActive,
  renameSaveSlot,
  updateSaveSettings,
  type SaveSettings,
  type SaveVault,
} from './sim/saveSlots';
import { WORLD_HEIGHT, WORLD_WIDTH } from './sim/world';
import { HearthboundCanvas, type GameBridge } from './render/HearthboundCanvas';
import { ActionBar } from './ui/ActionBar';
import { FinaleOverlay } from './ui/FinaleOverlay';
import { HintCard } from './ui/HintCard';
import { AwayCard } from './ui/AwayCard';
import type { SipId } from './sim/kettleSips';
import { SipCard } from './ui/SipCard';
import { LetterCard } from './ui/LetterCard';
import { TitleScreen } from './ui/TitleScreen';
import { UnitFrames, type ActiveDrawer } from './ui/UnitFrames';

// Code-split heavy drawers & modals on demand to keep initial bundle lean
const ActsPanel = lazy(() => import('./ui/ActsPanel').then((m) => ({ default: m.ActsPanel })));
const BossRushModal = lazy(() => import('./ui/BossRushModal').then((m) => ({ default: m.BossRushModal })));
const CampfireHubPanel = lazy(() => import('./ui/CampfireHubPanel').then((m) => ({ default: m.CampfireHubPanel })));
const CharacterPanel = lazy(() => import('./ui/CharacterPanel').then((m) => ({ default: m.CharacterPanel })));
const HousingPanel = lazy(() => import('./ui/HousingPanel').then((m) => ({ default: m.HousingPanel })));
const DeleteFurnitureModal = lazy(() => import('./ui/DeleteFurnitureModal').then((m) => ({ default: m.DeleteFurnitureModal })));
const VowModal = lazy(() => import('./ui/VowModal').then((m) => ({ default: m.VowModal })));
const StallModal = lazy(() => import('./ui/StallModal').then((m) => ({ default: m.StallModal })));
const FlaskWellModal = lazy(() => import('./ui/FlaskWellModal').then((m) => ({ default: m.FlaskWellModal })));
const KettleModal = lazy(() => import('./ui/KettleModal').then((m) => ({ default: m.KettleModal })));
const OrinForgePanel = lazy(() => import('./ui/OrinForgePanel').then((m) => ({ default: m.OrinForgePanel })));
const PauseMenu = lazy(() => import('./ui/PauseMenu').then((m) => ({ default: m.PauseMenu })));
const QuestLogPanel = lazy(() => import('./ui/QuestLogPanel').then((m) => ({ default: m.QuestLogPanel })));
const ResidentPanel = lazy(() => import('./ui/ResidentPanel').then((m) => ({ default: m.ResidentPanel })));
const RowanDialog = lazy(() => import('./ui/RowanDialog').then((m) => ({ default: m.RowanDialog })));
const SoundPanel = lazy(() => import('./ui/SoundPanel').then((m) => ({ default: m.SoundPanel })));
const StashPanel = lazy(() => import('./ui/StashPanel').then((m) => ({ default: m.StashPanel })));
const TalentPanel = lazy(() => import('./ui/TalentPanel').then((m) => ({ default: m.TalentPanel })));
const MapPanel = lazy(() => import('./ui/MapPanel').then((m) => ({ default: m.MapPanel })));
const TravelPanel = lazy(() => import('./ui/TravelPanel').then((m) => ({ default: m.TravelPanel })));

const INITIAL_HUD: HeroHudSnapshot = {
  name: 'Hearth Warden',
  classId: 'hearth_warden',
  worldTier: 'cozy',
  currentArea: 'overworld',
  areaName: 'Misty Pinewood',
  areaWidth: WORLD_WIDTH,
  areaHeight: WORLD_HEIGHT,
  actNumber: 1,
  actName: 'Misty Pinewood',
  subZoneName: 'Campfire Sanctuary (Safe Hub)',
  activeTea: 'pine_classic',
  level: 1,
  xp: 0,
  xpToNext: xpForLevel(1),
  hp: 160,
  maxHp: 160,
  flaskCharges: 3,
  flaskMaxCharges: 3,
  flaskKillsTowardNext: 0,
  hearthDust: 15,
  sunkenBrass: 0,
  driftBottlesOpened: [],
  openLetter: null,
  awayNews: [],
  nearGoals: [],
  eveningPlans: [],
  runesOwned: {},
  floodgatesOpened: 0,
  lanternGlowStacks: 0,
  magicFindPct: 0,
  unspentTalents: 1,
  claimableBounties: 0,
  hint: null,
  hintsOn: true,
  hintsSeen: 0,
  keepsakes: 0,
  showEpicLooks: true,
  transmog: {},
  unlockedTransmogs: [],
  dyes: createDefaultDyeState(),
  housing: createDefaultHousingState(),
  placingFurnitureId: null,
  deletingFurniture: null,
  cottageRoom: 'main',
  residents: [],
  camp: createCampState(),
  trips: createTripState(),
  harbor: createHarborState(),
  vows: createVowState(),
  lanternsLit: 0,
  stall: createStallState(),
  sights: [],
  potRecipes: [],
  mapScrolls: { held: [], seq: 0, done: 0, inked: [] },
  pets: createPetState(),
  favors: createFavorState(),
  sunAmber: 0,
  rest: 0,
  hunt: { offers: [], wanted: null, done: false, dust: 0 },
  peddlerWares: [],
  chestKeys: { brass: 0, royal: 0 },
  treasureHints: [],
  bagCount: 0,
  bagMax: BAG_MAX_SLOTS,
  equipped: createStarterGear(),
  bag: [],
  stash: [],
  stashMax: STASH_MAX_SLOTS,
  lockedItemIds: [],
  dpsMeter: null,
  talents: {},
  spellMorphs: {},
  campUpgrades: createDefaultCampUpgrades(),
  bounties: createInitialBounties(),
  codex: createDefaultCodex(),
  deeds: createDeedState(),
  totalKills: 0,
  runsCleared: 0,
  runProgress: { slain: 0, total: 36, marcusAlive: true, cleared: false },
  quest: {
    step: 1,
    waystoneLit: false,
    miniBossesSlain: 0,
    miniBossesRequired: 2,
    gateUnsealed: false,
    gateReady: false,
    gateKills: 0,
    gateKillsRequired: GATE_REQUIRED_KILLS,
    marcusDefeated: false,
    title: 'Act 1 · Step 1 / 3',
    objective: 'Light the Outskirts Waystone (NE in Lantern Outskirts)',
  },
  storyQuests: createStoryQuestState(),
  classQuests: {},
  storyQuestNote: null,
  favorNote: null,
  atQuestGiver: false,
  shrineActive: null,
  act1Completed: false,
  act2Completed: false,
  act2FinaleSeen: false,
  act3Completed: false,
  act3FinaleSeen: false,
  tideState: null,
  travelStops: [],
  interactPrompt: null,
  areaBanner: null,
  activeBossBar: null,
  lastGambledItem: null,
  poisonDebuff: null,
  offBalance: null,
  ironbarkWardSec: 0,
  slowRemainingSec: 0,
  hopCooldown: 0,
  hopCooldownMax: 1.05,
  blessing: null,
  bossWarning: null,
  minimapBlips: [],
  spellReach: {},
  spellNumbers: {},
  stats: {
    power: 14,
    vitality: 6,
    critPct: 16,
    hastePct: 0,
    moveSpeedPct: 0,
    magicFindPct: 0,
    full: [],
  },
  unlockedSpellRank: 1,
  gcdRemaining: 0,
  gcdTotal: GLOBAL_COOLDOWN_SEC,
  cooldowns: {},
  activeUltimate: null,
  target: null,
  recentLootBanner: null,
  deepKettle: {
    active: false,
    floor: 0,
    bestFloor: 0,
    totalFloorsCleared: 0,
    isBossFloor: false,
    floorCleared: false,
    mutatorName: 'Boiling Steam',
    mutatorIcon: '♨️',
    mutatorText: '',
    sipOffer: [],
    sipsWaiting: 0,
    sips: [],
    foesLeft: 0,
  },
  nightfall: {
    active: false,
    inLanternLight: false,
    canToggleHere: true,
    nightfallKills: 0,
  },
  classProc: {
    name: 'Lantern Resonance',
    icon: '✦',
    stacks: 0,
    maxStacks: 3,
    readySec: 0,
    empoweredSpells: ['hearthbolt', 'starlight_lance'],
    shortTip: '',
  },
  momentum: {
    activeSec: 0,
    streakCount: 0,
  },
  fallingStar: {
    active: false,
    remainingSec: 0,
    rivalName: null,
    starlightBuffSec: 0,
  },
  bossRush: {
    active: false,
    mode: null,
    stageIndex: 0,
    totalStages: 0,
    bossName: '',
    elapsedSec: 0,
    bests: {},
  },
  snailMount: {
    feedings: 0,
    unlocked: false,
    mounted: false,
    dismountCooldownSec: 0,
    onRoad: false,
    speedBonusPct: 0,
  },
  jokeLevel: {
    portalUnlocked: false,
    clears: 0,
    bestClearSec: null,
    active: false,
    foesLeft: 0,
    elapsedSec: 0,
  },
  lootFilter: 'off',
  powerBook: createPowerBook(),
  flask: 'sips',
  flaskShield: 0,
  loadouts: [],
  combatWarning: null,
  pendingReforge: null,
  finale: null,
  statusMessage: 'Loading Act 1: Misty Pinewood...',
};

export function App() {
  const [hud, setHud] = useState<HeroHudSnapshot>(INITIAL_HUD);
  const [pinned, setPinned] = useState<(Vec2 & { area: AreaId }) | null>(null);
  const mapPin = pinned?.area === hud.currentArea ? pinned : null;
  // Reached: the pin has done its work
  const hero = mapPin && hud.minimapBlips.find((b) => b.kind === 'hero');
  if (mapPin && hero && Math.hypot(hero.x - mapPin.x, hero.y - mapPin.y) < 110) setPinned(null);
  const [sound, setSound] = useState(loadAudioSettings);
  const [vault, setVault] = useState<SaveVault>(loadSaveVault);
  const [sessionKey, setSessionKey] = useState(0);
  const [drawer, setDrawer] = useState<ActiveDrawer>(null);
  const [showTitle, setShowTitle] = useState(true);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [kettleModalOpen, setKettleModalOpen] = useState(false);
  const [flaskWellOpen, setFlaskWellOpen] = useState(false);
  const [campWindow, setCampWindow] = useState<'vows' | 'stall' | null>(null);
  const handleLightVows = useCallback((ranks: VowRanks) => {
    setCampWindow(null);
    bridgeRef.current?.lightVows(ranks);
  }, []);
  const [bossRushModalOpen, setBossRushModalOpen] = useState(false);
  const canPause = !showTitle && !hud.finale?.locked;
  const paused = pauseOpen && canPause;
  const bridgeRef = useRef<GameBridge | null>(null);
  const refreshVault = useCallback(() => setVault(loadSaveVault()), []);

  useEffect(() => {
    if (drawer) cozyAudio.playPage();
  }, [drawer]);

  const handleToggleDrawer = useCallback((next: ActiveDrawer) => {
    setDrawer((prev) => (next === null ? null : prev === next ? null : next));
  }, []);

  const handleCast = useCallback((spellId: SpellId) => bridgeRef.current?.castSpell(spellId), []);
  const handleTabTarget = useCallback(() => bridgeRef.current?.tabTarget(), []);
  const handleUseFlask = useCallback(() => bridgeRef.current?.useFlask(), []);
  const handleInteract = useCallback(() => bridgeRef.current?.interact(), []);
  const handleBrewTea = useCallback((teaId: TeaId) => bridgeRef.current?.brewTea(teaId), []);
  const handleSwitchClass = useCallback((classId: ClassId) => bridgeRef.current?.switchClass(classId), []);
  const handleSetWorldTier = useCallback((tier: WorldTier) => bridgeRef.current?.setWorldTier(tier), []);
  const handleGambleSlot = useCallback((slot: GearSlot) => bridgeRef.current?.gambleSlot(slot), []);
  const handleHearthstone = useCallback(() => bridgeRef.current?.hearthstone(), []);
  const handleToggleMount = useCallback(() => bridgeRef.current?.toggleSnailMount(), []);
  const handleOpenTravel = useCallback(() => handleToggleDrawer('travel'), [handleToggleDrawer]);
  const handleTravelTo = useCallback((stopId: string) => {
    bridgeRef.current?.teleportWaystone(stopId);
    setDrawer(null);
  }, []);
  const handleNewRun = useCallback(() => bridgeRef.current?.resetRun(), []);
  const handleClaimBounty = useCallback((id: string) => bridgeRef.current?.claimBounty(id), []);
  const handleClaimCollection = useCallback(() => bridgeRef.current?.campAction({ kind: 'collection' }), []);
  const handleSwapBounty = useCallback((id: string) => bridgeRef.current?.swapBounty(id), []);
  const handleAcceptQuest = useCallback(() => bridgeRef.current?.acceptStoryQuest(), []);
  const handleFinishQuest = useCallback((reward: number, giftId?: string) => bridgeRef.current?.finishStoryQuest(reward, giftId), []);
  const handleAcceptClassQuest = useCallback(() => bridgeRef.current?.acceptClassQuest(), []);
  const handleClaimClassQuest = useCallback(() => bridgeRef.current?.claimClassQuest(), []);
  const handleClaimChapter = useCallback((id: BestiaryChapterId) => bridgeRef.current?.claimBestiaryChapter(id), []);
  const handleWearTitle = useCallback((id: DeedId) => bridgeRef.current?.wearTitle(id), []);
  const handleBuyUpgrade = useCallback((id: CampUpgradeId) => bridgeRef.current?.buyCampUpgrade(id), []);
  const handleCook = useCallback((id: MealId) => bridgeRef.current?.cookMeal(id), []);
  const handleTakeHunt = useCallback((id: string) => bridgeRef.current?.takeHunt(id), []);
  const handleBuyRod = useCallback((id: RodId) => bridgeRef.current?.buyRod(id), []);
  const handleHoldRod = useCallback((id: RodId) => bridgeRef.current?.holdRod(id), []);
  const handleBuyBait = useCallback(() => bridgeRef.current?.buyBait(), []);
  const handleBuyFromStall = useCallback((pick: number | 'key') => bridgeRef.current?.buyFromStall(pick), []);
  const handleEquip = useCallback((id: string) => bridgeRef.current?.equipFromBag(id), []);
  const handleSalvage = useCallback((id: string) => bridgeRef.current?.salvageItem(id), []);
  const handleMany = useCallback((what: BagDeed, ids: readonly string[]) => bridgeRef.current?.handleMany(what, ids), []);
  const handleSalvageJunk = useCallback(() => bridgeRef.current?.salvageJunk(), []);
  const handleSalvageDowngrades = useCallback(() => bridgeRef.current?.salvageDowngrades(), []);
  const handleToggleLock = useCallback((id: string) => bridgeRef.current?.toggleLock(id), []);
  const handleDepositStash = useCallback((id: string) => bridgeRef.current?.depositToStash(id), []);
  const handleWithdrawStash = useCallback((id: string) => bridgeRef.current?.withdrawFromStash(id), []);
  const handleSortStash = useCallback(() => bridgeRef.current?.sortStash(), []);
  const handleResetDpsMeter = useCallback(() => bridgeRef.current?.resetDpsMeter(), []);
  const handleEnchant = useCallback((slot: GearSlot) => bridgeRef.current?.enchantSlot(slot), []);
  const handleForgeSlot = useCallback((slot: GearSlot) => bridgeRef.current?.forgeSlot(slot), []);
  const handleSocketRune = useCallback((slot: GearSlot, runeId: RuneId) => bridgeRef.current?.socketRune(slot, runeId), []);
  const handleRollReforge = useCallback(
    (slot: GearSlot, statKey: StatKey) => bridgeRef.current?.rollReforgeSlot(slot, statKey),
    [],
  );
  const handleResolveReforge = useCallback((keepNew: boolean) => bridgeRef.current?.resolveReforge(keepNew), []);
  const handleStartBossRush = useCallback((mode: BossRushMode) => {
    setBossRushModalOpen(false);
    setDrawer(null);
    bridgeRef.current?.startBossRush(mode);
  }, []);
  const handleTravelAct = useCallback((act: ActId) => {
    bridgeRef.current?.travelToAct(act);
    setDrawer(null);
  }, []);
  const handleAllocateTalent = useCallback((id: TalentId) => bridgeRef.current?.allocateTalent(id), []);
  const handleTakeBackTalent = useCallback((id: TalentId) => bridgeRef.current?.takeBackTalent(id), []);
  const handleFindLair = useCallback((kind: MobKind) => bridgeRef.current?.findLair(kind) ?? null, []);
  const handlePinLair = ({ x, y, area }: Lair) => {
    setPinned({ x, y, area });
    if (area === hud.currentArea) setDrawer('map');
  };
  const handlePreviewTalent = useCallback((id: TalentId) => bridgeRef.current?.previewTalent(id) ?? [], []);
  const handleFollowBuild = useCallback((id: string) => bridgeRef.current?.followBuild(id), []);
  const handlePreviewForm = useCallback((hotkey: string, choice: SpellMorphChoice) => bridgeRef.current?.previewForm(hotkey, choice) ?? null, []);
  const handleResetTalents = useCallback(() => bridgeRef.current?.resetTalents(), []);
  const handleSelectMorph = useCallback(
    (slot: SpellMorphSlot, choice: SpellMorphChoice) => bridgeRef.current?.selectMorph(slot, choice),
    [],
  );
  const handleExportSave = useCallback(() => bridgeRef.current?.exportSaveJson() ?? null, []);
  const handleImportSave = useCallback(
    (rawText: string) => bridgeRef.current?.importSaveJson(rawText) ?? { ok: false, message: 'Game is still loading.' },
    [],
  );

  const handleSetLooks = useCallback((on: boolean) => bridgeRef.current?.setEpicLooks(on), []);
  const handleSetTransmog = useCallback(
    (slot: GearSlot, lookId: LookId | 'none' | null) => bridgeRef.current?.setTransmog(slot, lookId),
    [],
  );
  const handleClearTransmog = useCallback(() => bridgeRef.current?.clearAllTransmog(), []);
  const handleApplyDye = useCallback((channel: DyeChannel, dyeId: DyeId | null) => bridgeRef.current?.applyDye(channel, dyeId), []);
  const handleApplyDyeAll = useCallback((dyeId: DyeId | null) => bridgeRef.current?.applyDyeAll(dyeId), []);
  const handleEnterCottage = useCallback(() => bridgeRef.current?.enterCottage(), []);
  const handleExitCottage = useCallback(() => {
    bridgeRef.current?.exitCottage();
    setDrawer(null);
  }, []);
  const handleSetFlask = useCallback((id: FlaskId) => bridgeRef.current?.setFlask(id), []);
  const handleWearPower = useCallback((id: ChasePassiveId | null) => bridgeRef.current?.wearPower(id), []);
  const handleClaimEpic = useCallback((boss: MobKind, key: string) => bridgeRef.current?.claimEpic(boss, key), []);
  const handleSetLootFilter = useCallback((mode: LootFilterMode) => bridgeRef.current?.setLootFilter(mode), []);
  const handleSaveLoadout = useCallback((slotIndex: number, name: string) => bridgeRef.current?.saveLoadout(slotIndex, name), []);
  const handleApplyLoadout = useCallback((loadoutId: string) => bridgeRef.current?.applyLoadout(loadoutId), []);
  const handleDeleteLoadout = useCallback((loadoutId: string) => bridgeRef.current?.deleteLoadout(loadoutId), []);
  const handleBuyFurniture = useCallback((id: FurnitureId) => bridgeRef.current?.buyFurniture(id), []);
  const handleSelectPlaceFurniture = useCallback((id: FurnitureId | null) => bridgeRef.current?.setPlacingFurniture(id), []);
  const handlePlaceAtHero = useCallback((id: FurnitureId) => bridgeRef.current?.placeFurnitureAtHero(id), []);
  const handleRemovePlaced = useCallback((uid: string) => bridgeRef.current?.removePlacedFurniture(uid), []);
  const handleClearPlaced = useCallback(() => bridgeRef.current?.clearPlacedFurniture(), []);
  const handleDyeFurniture = useCallback((uid: string, dyeId: DyeId | null) => bridgeRef.current?.dyeFurniture(uid, dyeId), []);
  const handleMarkFurniture = useCallback((uid: string | null) => bridgeRef.current?.markFurniture(uid), []);
  const handleBuySeeds = useCallback((seedId: SeedId) => bridgeRef.current?.buySeeds(seedId), []);
  const handlePlantPlot = useCallback((plotIndex: number, seedId: SeedId) => bridgeRef.current?.plantPlot(plotIndex, seedId), []);
  const handleWaterPlot = useCallback((plotIndex: number) => bridgeRef.current?.waterPlot(plotIndex), []);
  const handleHarvestPlot = useCallback((plotIndex: number) => bridgeRef.current?.harvestPlot(plotIndex), []);
  const handleHarvestAll = useCallback(() => bridgeRef.current?.harvestAllPlots(), []);
  const handleCookGardenBuff = useCallback((buffId: GardenBuffId) => bridgeRef.current?.cookGardenBuff(buffId), []);
  const handleFlipFurniture = useCallback((uid: string) => bridgeRef.current?.flipFurniture(uid), []);
  const handleTurnFurniture = useCallback((uid: string) => bridgeRef.current?.turnFurniture(uid), []);
  const handleAskDelete = useCallback((uid: string) => bridgeRef.current?.askDeleteFurniture(uid), []);
  const handleAnswerDelete = useCallback((yes: boolean) => bridgeRef.current?.answerDeleteFurniture(yes), []);
  const handleBuildRoom = useCallback((id: BuiltRoomId) => bridgeRef.current?.buildRoom(id), []);
  const handleVisitRoom = useCallback((id: HomeRoomId) => bridgeRef.current?.visitRoom(id), []);
  const handleGardenAction = useCallback((action: GardenAction) => bridgeRef.current?.gardenAction(action), []);
  const handleCampAction = useCallback((action: CampAction) => bridgeRef.current?.campAction(action), []);
  const handleBuySoil = useCallback(() => bridgeRef.current?.buySoil(), []);
  const handlePackGardenBuff = useCallback((buffId: GardenBuffId) => bridgeRef.current?.packGardenBuff(buffId), []);
  const handleEatPackedMeal = useCallback((index?: number) => bridgeRef.current?.eatPackedMeal(index), []);
  const handleSetHints = useCallback((on: boolean) => bridgeRef.current?.setHints(on), []);
  const handleRestartHints = useCallback(() => bridgeRef.current?.restartHints(), []);
  const handleTakeSip = useCallback((id: SipId) => bridgeRef.current?.takeSip(id), []);
  const handleCloseNews = useCallback(() => bridgeRef.current?.closeNews(), []);
  const handleCloseLetter = useCallback(() => bridgeRef.current?.closeLetter(), []);
  const handleDismissHint = useCallback(() => bridgeRef.current?.dismissHint(), []);

  const handleContinueFinale = useCallback(() => bridgeRef.current?.continueFinale(), []);
  const handleSkipFinale = useCallback(() => bridgeRef.current?.skipFinale(), []);
  const handleChooseEnding = useCallback((next: ActEnding) => bridgeRef.current?.chooseEnding(next), []);

  const handleStartNewCharacter = useCallback(
    (params: { name: string; classId: ClassId; worldTier: WorldTier }) => {
      const canReuseFreshCanvas = vault.slots.length === 0 && hud.level === 1 && hud.totalKills === 0;
      const { vault: nextVault } = createNewCharacterSlot(params);
      setVault(nextVault);
      if (canReuseFreshCanvas) {
        if (params.classId !== hud.classId) bridgeRef.current?.switchClass(params.classId);
        if (params.worldTier !== hud.worldTier) bridgeRef.current?.setWorldTier(params.worldTier);
      } else {
        setSessionKey((k) => k + 1);
      }
      setShowTitle(false);
      setPauseOpen(false);
      setDrawer(null);
    },
    [vault.slots.length, hud.level, hud.totalKills, hud.classId, hud.worldTier],
  );

  const handleLoadSlot = useCallback((slotId: string) => {
    const { vault: nextVault, slot } = loadSlotIntoActive(slotId);
    setVault(nextVault);
    if (!slot) return;
    setSessionKey((k) => k + 1);
    setShowTitle(false);
    setPauseOpen(false);
    setDrawer(null);
  }, []);

  const handleManualSave = useCallback(() => {
    const res = bridgeRef.current?.saveGameNow();
    refreshVault();
    return res ?? { ok: false, slotName: '' };
  }, [refreshVault]);

  const handleToggleNightfall = useCallback(() => {
    bridgeRef.current?.toggleNightfall();
  }, []);

  const handleOpenScroll = useCallback((id: number) => {
    setKettleModalOpen(false);
    bridgeRef.current?.openMapScroll(id);
  }, []);

  const handleStartKettleFloor = useCallback((floor: number) => {
    setKettleModalOpen(false);
    bridgeRef.current?.enterDeepKettle(floor);
  }, []);

  const handleSaveAs = useCallback(
    (name: string) => {
      const res = bridgeRef.current?.saveGameAs(name);
      refreshVault();
      return res ?? { ok: false, slotName: name };
    },
    [refreshVault],
  );

  const handleRenameSlot = useCallback((slotId: string, newName: string) => {
    setVault(renameSaveSlot(slotId, newName));
  }, []);

  const handleDeleteSlot = useCallback(
    (slotId: string) => {
      const deletedWasActive = slotId === vault.activeSlotId;
      const nextVault = deleteSaveSlot(slotId);
      setVault(nextVault);
      if (deletedWasActive) {
        setSessionKey((k) => k + 1);
      }
      if (nextVault.slots.length === 0) {
        setPauseOpen(false);
        setDrawer(null);
        setShowTitle(true);
      }
    },
    [vault.activeSlotId],
  );

  const handleUpdateSaveSettings = useCallback((patch: Partial<SaveSettings>) => {
    setVault(updateSaveSettings(patch));
  }, []);

  const handleReturnToTitle = useCallback(() => {
    refreshVault();
    setPauseOpen(false);
    setDrawer(null);
    setShowTitle(true);
  }, [refreshVault]);

  const handlePause = useCallback(() => {
    cozyAudio.stopMarcusRattle();
    refreshVault();
    setDrawer(null);
    setPauseOpen(true);
  }, [refreshVault]);
  const handleResume = useCallback(() => setPauseOpen(false), []);
  const handleEscape = () => {
    if (bossRushModalOpen) setBossRushModalOpen(false);
    else if (flaskWellOpen) setFlaskWellOpen(false);
    else if (campWindow) setCampWindow(null);
    else if (kettleModalOpen) setKettleModalOpen(false);
    else if (paused) handleResume();
    else if (drawer) setDrawer(null);
    else if (canPause) handlePause();
  };

  const handleSoundChange = useCallback((next: AudioSettings) => {
    setSound(next);
    cozyAudio.setVolumes(next);
    cozyAudio.unlock();
    saveAudioSettings(next);
  }, []);

  useEffect(() => {
    const unlock = () => cozyAudio.unlock();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      cozyAudio.setPaused(document.hidden);
      // Nobody should come back to a fight already in full swing
      if (document.hidden && canPause) handlePause();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [canPause, handlePause]);

  useEffect(() => {
    const onQuickSaveKey = (e: KeyboardEvent) => {
      if (e.key !== 'F5' || showTitle || paused) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
      e.preventDefault();
      handleManualSave();
    };
    window.addEventListener('keydown', onQuickSaveKey);
    return () => window.removeEventListener('keydown', onQuickSaveKey);
  }, [showTitle, paused, handleManualSave]);

  const activeSaveName = getActiveSaveSlot(vault)?.name ?? null;

  return (
    <main className="hb-shell">
      <HearthboundCanvas
        key={sessionKey}
        onHudUpdate={setHud}
        bridgeRef={bridgeRef}
        paused={paused || kettleModalOpen || bossRushModalOpen}
        isHomePanelOpen={drawer === 'housing'}
        onTitle={showTitle}
        isReading={drawer !== null}
        onEscape={handleEscape}
        onToggleDrawer={handleToggleDrawer}
        onOpenKettleModal={() => setKettleModalOpen(true)}
        onOpenFlaskWell={() => setFlaskWellOpen(true)}
        onOpenCampWindow={setCampWindow}
        onOpenBossRushModal={() => setBossRushModalOpen(true)}
      />

      <FinaleOverlay hud={hud} onContinue={handleContinueFinale} onSkip={handleSkipFinale} onChoose={handleChooseEnding} />

      {!showTitle && !hud.finale?.locked && (
        <>
          <UnitFrames
            mapPin={mapPin}
            hud={hud}
            activeSaveName={activeSaveName}
            muted={sound.muted}
            activeDrawer={drawer}
            onPause={handlePause}
            onQuickSave={handleManualSave}
            onToggleNightfall={handleToggleNightfall}
            onOpenBossRush={() => setBossRushModalOpen(true)}
            onToggleDrawer={handleToggleDrawer}
            onBrewTea={handleBrewTea}
            onSwitchClass={handleSwitchClass}
            onSetWorldTier={handleSetWorldTier}
            onResetDpsMeter={handleResetDpsMeter}
            onHearthstone={handleHearthstone}
            onToggleMount={handleToggleMount}
            onEatPackedMeal={handleEatPackedMeal}
            onTeleportWaystone={handleOpenTravel}
            onNewRun={handleNewRun}
          />

          <Suspense fallback={null}>
            {drawer === 'character' && (
              <CharacterPanel
                hud={hud}
                onClose={() => setDrawer(null)}
                onEquipFromBag={handleEquip}
                onSalvageItem={handleSalvage}
                onHandleMany={handleMany}
                onSalvageJunk={handleSalvageJunk}
                onSalvageDowngrades={handleSalvageDowngrades}
                onToggleLock={handleToggleLock}
                onSetLooks={handleSetLooks}
                onSetTransmog={handleSetTransmog}
                onClearTransmog={handleClearTransmog}
                onSetLootFilter={handleSetLootFilter}
                onWearPower={handleWearPower}
                onClaimEpic={handleClaimEpic}
                onSaveLoadout={handleSaveLoadout}
                onApplyLoadout={handleApplyLoadout}
                onDeleteLoadout={handleDeleteLoadout}
                onOpenStash={() => setDrawer('stash')}
                onEnchantSlot={handleEnchant}
              />
            )}

            {drawer === 'stash' && (
              <StashPanel
                hud={hud}
                onClose={() => setDrawer(null)}
                onDeposit={handleDepositStash}
                onWithdraw={handleWithdrawStash}
                onToggleLock={handleToggleLock}
                onSortStash={handleSortStash}
              />
            )}

            {drawer === 'talents' && (
              <TalentPanel
                hud={hud}
                onClose={() => setDrawer(null)}
                onAllocate={handleAllocateTalent}
                onResetTalents={handleResetTalents}
                onTakeBack={handleTakeBackTalent}
                onPreview={handlePreviewTalent}
                onPreviewForm={handlePreviewForm}
                onFollowBuild={handleFollowBuild}
                onSelectMorph={handleSelectMorph}
              />
            )}

            {drawer === 'camp' && (
              <CampfireHubPanel
                hud={hud}
                onClose={() => setDrawer(null)}
                onClaimBounty={handleClaimBounty}
                onSwapBounty={handleSwapBounty}
                onClaimCollection={handleClaimCollection}
                onBuyUpgrade={handleBuyUpgrade}
                onClaimChapter={handleClaimChapter}
                findLair={handleFindLair}
                onPinLair={handlePinLair}
                onWearTitle={handleWearTitle}
              />
            )}

            {drawer === 'rowan' && (
              <RowanDialog
                hud={hud}
                onClose={() => setDrawer(null)}
                onGambleSlot={handleGambleSlot}
                onSetWorldTier={handleSetWorldTier}
                onAcceptQuest={handleAcceptQuest}
                onFinishQuest={handleFinishQuest}
              />
            )}

            {drawer === 'orin' && (
              <OrinForgePanel
                hud={hud}
                onClose={() => setDrawer(null)}
                onForgeSlot={handleForgeSlot}
                onSocketRune={handleSocketRune}
                onRollReforge={handleRollReforge}
                onResolveReforge={handleResolveReforge}
                onApplyDye={handleApplyDye}
                onApplyDyeAll={handleApplyDyeAll}
                onAcceptQuest={handleAcceptQuest}
                onFinishQuest={handleFinishQuest}
              />
            )}

            {drawer === 'housing' && (
              <HousingPanel
                hud={hud}
                onClose={() => {
                  handleSelectPlaceFurniture(null);
                  setDrawer(null);
                }}
                onBuyFurniture={handleBuyFurniture}
                onSelectPlaceFurniture={handleSelectPlaceFurniture}
                onPlaceAtHero={handlePlaceAtHero}
                onRemovePlaced={handleRemovePlaced}
                onClearPlaced={handleClearPlaced}
                onDyeFurniture={handleDyeFurniture}
                onMarkFurniture={handleMarkFurniture}
                onFlipFurniture={handleFlipFurniture}
                onTurnFurniture={handleTurnFurniture}
                onAskDelete={handleAskDelete}
                onBuildRoom={handleBuildRoom}
                onVisitRoom={handleVisitRoom}
                onGardenAction={handleGardenAction}
                onCampAction={handleCampAction}
                onBuySoil={handleBuySoil}
                onPackGardenBuff={handlePackGardenBuff}
                onEatPackedMeal={handleEatPackedMeal}
                onBuySeeds={handleBuySeeds}
                onPlantPlot={handlePlantPlot}
                onWaterPlot={handleWaterPlot}
                onHarvestPlot={handleHarvestPlot}
                onHarvestAll={handleHarvestAll}
                onCookGardenBuff={handleCookGardenBuff}
                onEnterCottage={handleEnterCottage}
                onExitCottage={handleExitCottage}
              />
            )}

            {(drawer === 'cook' || drawer === 'fisher' || drawer === 'board' || drawer === 'peddler') && (
              <ResidentPanel
                id={drawer}
                hud={hud}
                onClose={() => setDrawer(null)}
                onCook={handleCook}
                onCookGardenBuff={handleCookGardenBuff}
                onPackGardenBuff={handlePackGardenBuff}
                onTakeHunt={handleTakeHunt}
                onBuyFromStall={handleBuyFromStall}
                onBuyRod={handleBuyRod}
                onHoldRod={handleHoldRod}
                onBuyBait={handleBuyBait}
                onCampAction={handleCampAction}
              />
            )}

            {drawer === 'quests' && (
              <QuestLogPanel
                hud={hud}
                onAcceptClassQuest={handleAcceptClassQuest}
                onClaimClassQuest={handleClaimClassQuest}
                onClose={() => setDrawer(null)}
              />
            )}

            {drawer === 'travel' && <TravelPanel hud={hud} onClose={() => setDrawer(null)} onTravel={handleTravelTo} />}

            {drawer === 'map' && <MapPanel hud={hud} pin={mapPin} onPin={(at) => setPinned(at && { ...at, area: hud.currentArea })} onClose={() => setDrawer(null)} />}

            {drawer === 'acts' && (
              <ActsPanel
                hud={hud}
                onClose={() => setDrawer(null)}
                onSwitchClass={handleSwitchClass}
                onTravelAct={handleTravelAct}
                onToggleNightfall={handleToggleNightfall}
              />
            )}

            {hud.deletingFurniture && <DeleteFurnitureModal asking={hud.deletingFurniture} onAnswer={handleAnswerDelete} />}

            {campWindow === 'vows' && (
              <VowModal
                act={hud.actNumber}
                isAwake={isShrineAwake(hud, hud.actNumber)}
                vows={hud.vows}
                onLight={handleLightVows}
                onPutOut={() => handleLightVows({})}
                onClose={() => setCampWindow(null)}
              />
            )}
            {campWindow === 'stall' && <StallModal stall={hud.stall} bag={hud.bag} lockedIds={hud.lockedItemIds} onAct={handleCampAction} onClose={() => setCampWindow(null)} />}
            {flaskWellOpen && <FlaskWellModal flask={hud.flask} onChoose={handleSetFlask} onClose={() => setFlaskWellOpen(false)} />}

            {kettleModalOpen && (
              <KettleModal
                bestFloor={hud.deepKettle.bestFloor}
                totalFloorsCleared={hud.deepKettle.totalFloorsCleared}
                onStartFloor={handleStartKettleFloor}
                scrolls={hud.mapScrolls}
                onOpenScroll={handleOpenScroll}
                onDropScroll={(id) => bridgeRef.current?.dropMapScroll(id)}
                onClose={() => setKettleModalOpen(false)}
              />
            )}

            {bossRushModalOpen && (
              <BossRushModal
                classId={hud.classId}
                worldTier={hud.worldTier}
                act1Completed={hud.act1Completed}
                act2Completed={hud.act2Completed}
                act3Completed={hud.act3Completed}
                bests={hud.bossRush.bests}
                onStartMode={handleStartBossRush}
                onClose={() => setBossRushModalOpen(false)}
              />
            )}
          </Suspense>

          {hud.deepKettle.active && hud.deepKettle.sipOffer.length > 0 && !drawer && <SipCard kettle={hud.deepKettle} onTake={handleTakeSip} />}
          {hud.openLetter && !drawer && <LetterCard letter={hud.openLetter} onClose={handleCloseLetter} />}
          {hud.awayNews.length > 0 && !hud.openLetter && !drawer && <AwayCard news={hud.awayNews} onClose={handleCloseNews} />}
          {hud.hint && hud.awayNews.length === 0 && !drawer && <HintCard hint={hud.hint} onDismiss={handleDismissHint} onTurnOff={() => handleSetHints(false)} />}

          <ActionBar
            hud={hud}
            onCast={handleCast}
            onTabTarget={handleTabTarget}
            onUseFlask={handleUseFlask}
            onInteract={handleInteract}
          />
        </>
      )}

      {showTitle && (
        <TitleScreen
          hud={hud}
          vault={vault}
          onStartNewCharacter={handleStartNewCharacter}
          onLoadSlot={handleLoadSlot}
          onRenameSlot={handleRenameSlot}
          onDeleteSlot={handleDeleteSlot}
          onContinue={() => {
            setShowTitle(false);
            setDrawer(null);
          }}
          muted={sound.muted}
          onSetHints={handleSetHints}
          onToggleSound={() => handleToggleDrawer('sound')}
        />
      )}

      <Suspense fallback={null}>
        {paused && (
          <PauseMenu
            settings={sound}
            onChange={handleSoundChange}
            onPreviewEffects={() => cozyAudio.playChestOpen()}
            onResume={handleResume}
            hintsOn={hud.hintsOn}
            hintsSeen={hud.hintsSeen}
            onSetHints={handleSetHints}
            onRestartHints={handleRestartHints}
            vault={vault}
            onSaveNow={handleManualSave}
            onSaveAs={handleSaveAs}
            onLoadSlot={handleLoadSlot}
            onRenameSlot={handleRenameSlot}
            onDeleteSlot={handleDeleteSlot}
            onUpdateSaveSettings={handleUpdateSaveSettings}
            onReturnToTitle={handleReturnToTitle}
            onExportSave={handleExportSave}
            onImportSave={handleImportSave}
          />
        )}

        {drawer === 'sound' && (
          <SoundPanel
            settings={sound}
            onChange={handleSoundChange}
            onPreviewEffects={() => cozyAudio.playChestOpen()}
            onClose={() => setDrawer(null)}
          />
        )}
      </Suspense>
    </main>
  );
}

export default App;

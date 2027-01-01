import { useEffect, useRef } from 'react';
import { Application, Assets, Container, Graphics, Sprite, Texture } from 'pixi.js';
import { ShockwaveFilter } from 'pixi-filters';
import { cozyAudio } from '../audio/sfx';
import { ART_MANIFEST } from '../data/art-manifest';
import { CLASSES } from '../data/classes';
import { ACT1_CHASE_EPICS, RARITY_META } from '../data/items';
import { getSpellsForClass, SPELL_MAP } from '../data/spells';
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
  DREDGE_SHELL_DURATION_SEC,
  FROG_TONGUE_RANGE,
  getDredgeShardCount,
  isMobOverActiveValve,
  MOSSKEEPER_OVERHEAT_MULT,
  MOSSKEEPER_OVERHEAT_SEC,
  MOSSKEEPER_PLATED_MULT,
  VEYRA_ILLUSION_DAZE_SEC,
} from '../sim/act2Bosses';
import { computeAct2QuestState } from '../sim/act2Quest';
import {
  ACT2_FLOODGATES,
  ACT2_HEIGHT,
  ACT2_ROWAN_POS,
  ACT2_SKIFF_POS,
  ACT2_STASH_POS,
  ACT2_TIDAL_LANES,
  ACT2_WATER_POOLS,
  ACT2_WAYSTONE_POS,
  BELFRY_GATE_X,
  BELL_SHRINE_POS,
  createAct2BellShrineWave,
  createAct2RoadLanterns,
  DRY_PIER_POS,
  getAct2SubZoneName,
  isInShallowWater,
  ORIN_NPC_POS,
  resolveAct2WorldPosition,
} from '../sim/act2World';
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
  BEAR_RUSH,
  BEAR_SLAM,
  BEAR_WAKE_RADIUS,
  createSlamWaves,
  getBearPace,
  isInRushPath,
  planBearRush,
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
  getVenomRainSpots,
  MARCUS_LUNGE,
  MARCUS_PHASES,
  MARCUS_RATTLE_DURATION_SEC,
  getMarcusRattleRadius,
  stepVenomDebuff,
  VENOM_RAIN_DAMAGE,
  VENOM_RAIN_DURATION_SEC,
  VENOM_RAIN_RADIUS,
  VENOM_WARD_SEC,
} from '../sim/boss';
import { resolveWorldPosition } from '../sim/collision';
import {
  getOffBalanceMult,
  OFF_BALANCE_SEC,
  computeBossDamage,
  getStaggerSec,
  GAMBLE_SLOT_COSTS,
  getRegularMobHit,
  rollMysteryRelic,
  scaleMobForWorldTier,
  WORLD_TIERS,
} from '../sim/difficulty';
import { createMarcusHatchlings, createSlimelings, INTERIOR_AREAS, resolveInteriorPosition } from '../sim/dungeons';
import {
  aimCharge,
  getChargeSpec,
  getMobMovement,
  getOpenerDelays,
  getLeashRadius,
  getSealProgress,
  getSeparationPush,
  HERO_SLOW_MULT,
  leadTarget,
  PACK_LINK_RADIUS,
  RETURN_HOME_SPEED,
  stepCharge,
  type ChargeSpec,
} from '../sim/encounters';
import {
  continueFinale,
  countBellTolls,
  getFinaleBeat,
  getFinaleCameraFocus,
  getFinaleLitLanterns,
  isFinaleLocked,
  skipFinaleToCard,
  startFinale,
  stepFinale,
  type FinaleState,
} from '../sim/finale';
import { computeAct1QuestState, describeGateNeeds } from '../sim/quest';
import {
  BAG_MAX_SLOTS,
  computeDpsMeterSnapshot,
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
  getCampUpgradeCost,
  recordCodexEpic,
  recordCodexKill,
  replaceClaimedBounty,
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
  isWithinSpellRange,
  rollSpellEffect,
  selectNextTabTarget,
  xpForLevel,
} from '../sim/combat';
import {
  applyCampfireEnchant,
  ENCHANT_DUST_COST,
  generateSmartLootItem,
  getSalvageDustValue,
  shouldMobDropLoot,
} from '../sim/loot';
import { createRng } from '../sim/rng';
import { applyRunSnapshot, captureRunSnapshot } from '../sim/runSnapshot';
import { getSolarNovaDamage, getStarfallDamage, getTitanPulseDamage, getUltimateDamageMult } from '../sim/ultimates';
import { clearRpgState, createDefaultSaveState, loadRpgState, saveRpgState } from '../sim/save';
import { computeHeroStats, MAX_LANTERN_GLOW_STACKS } from '../sim/stats';
import { allocateTalentPoint, getUnspentTalentPoints, levelGrantsTalentPoint } from '../sim/talents';
import type {
  Act1Ending,
  ActId,
  AreaId,
  BossTelegraph,
  CampUpgradeId,
  ChestNode,
  ClassId,
  FinaleBeatId,
  GearItem,
  GearSlot,
  GroundLootEntity,
  HerbNode,
  HeroHudSnapshot,
  MinimapBlip,
  MobEntity,
  PersistentRpgState,
  PoisonDebuff,
  PortalDef,
  RuneId,
  SpellDefinition,
  SpellId,
  SpellMorphChoice,
  SpellMorphSlot,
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
  ELDER_NPC_POS,
  getSubZoneName,
  SERPENT_GATE_X,
  SERPENT_GATE_Y,
  STASH_POS,
  WAYSTONE_POS,
  WORLD_HEIGHT,
} from '../sim/world';
import {
  ALL_INTERIOR_SPECS,
  createAllAreaStates,
  getActRunMobs,
  getAllRunMobs,
  getAreaBannerInfo,
  getAreaDimensions,
  isAct2Area,
  isOverworldArea,
  type AreaRuntimeState,
  type AreasMap,
} from './areaRuntime';
import { getFrogFlop, INK_DAMAGE, planCogBurst, planInkTrails, planScuttle, type GroundSpot } from '../sim/act2Moves';
import { buildAct2World, type Act2WorldVisuals } from './act2WorldBuilder';
import { buildInteriorArea, type InteriorVisuals } from './dungeonBuilder';
import { drawRushLane, drawShockwave } from './bearHazards';
import { drawPuddle } from './slimeGoo';
import { createDirtMound } from './dirtMound';
import { createFleeingMob, stepFleeingMobs, type FleeingMob } from './fleeingMobs';
import { createDevConsoleController, type DevTuningState } from './devConsole';
import {
  createChestVisual,
  createGroundLootVisual,
  createHerbVisual,
  createMobVisualEntry,
  type MobVisualEntry,
  type SpriteTextures,
} from './entityVisuals';
import { VfxManager } from './vfxManager';
import { CozyWeatherOverlay } from './weather';
import { buildAct1World, type WorldDynamicVisuals } from './worldBuilder';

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
  finishAct2: () => void;
  teleportWaystone: () => void;
  resetRun: () => void;
  claimBounty: (bountyId: string) => void;
  buyCampUpgrade: (upgradeId: CampUpgradeId) => void;
  equipFromBag: (itemId: string) => void;
  salvageItem: (itemId: string) => void;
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
  travelToAct: (act: ActId) => void;
  allocateTalent: (talentId: TalentId) => void;
  resetTalents: () => void;
  selectMorph: (slot: SpellMorphSlot, choice: SpellMorphChoice) => void;
  resetSave: () => void;
  continueFinale: () => void;
  skipFinale: () => void;
  chooseAct1Ending: (next: Act1Ending) => void;
}

interface HearthboundCanvasProps {
  onHudUpdate: (snapshot: HeroHudSnapshot) => void;
  bridgeRef: React.MutableRefObject<GameBridge | null>;
  /** Freezes the whole world: nothing moves, ticks down or reacts to keys. */
  paused: boolean;
  /** Esc, outside of cutscenes. */
  onEscape: () => void;
  onToggleDrawer: (drawer: 'character' | 'talents' | 'acts' | 'camp' | 'rowan' | 'stash' | 'orin' | null) => void;
}

const BAG_MAX = BAG_MAX_SLOTS;
const STASH_MAX = STASH_MAX_SLOTS;
const FLASK_MAX_CHARGES = 3;
const FLASK_KILLS_PER_CHARGE = 3;
const FINALE_HERO_POS = { x: CAMPFIRE_POS.x + 62, y: CAMPFIRE_POS.y + 26 };

/** Every other sprite is drawn looking right, or straight ahead. */
const LEFT_FACING_ART: ReadonlySet<MobEntity['kind']> = new Set<MobEntity['kind']>([
  'bramble_boar',
  'thornback_matriarch',
  'honey_badger',
  'honey_badger_kit',
  'grumble_bear',
]);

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

interface GroundHazardVfx {
  graphic: Graphics;
  x: number;
  y: number;
  radius: number;
  remainingSec: number;
  tickAccum: number;
  tickDamage: number;
  spellId?: SpellId;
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

function pointToSegmentDistance(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 0.0001) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  return Math.hypot(px - (ax + t * abx), py - (ay + t * aby));
}

export function HearthboundCanvas({ onHudUpdate, bridgeRef, paused, onEscape, onToggleDrawer }: HearthboundCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const hudCallbackRef = useRef(onHudUpdate);
  const toggleDrawerRef = useRef(onToggleDrawer);
  const pausedRef = useRef(paused);
  const escapeRef = useRef(onEscape);
  hudCallbackRef.current = onHudUpdate;
  pausedRef.current = paused;
  escapeRef.current = onEscape;
  toggleDrawerRef.current = onToggleDrawer;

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
        wardenTex,
        pyroTex,
        knightTex,
        slimeTex,
        boarTex,
        wispTex,
        viperTex,
        matriarchTex,
        bearTex,
        bearAsleepTex,
        badgerTex,
        badgerKitTex,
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
      ] = await Promise.all([
        loadSafe(ART_MANIFEST.sprites.heroWarden),
        loadSafe(ART_MANIFEST.sprites.heroPyromancer),
        loadSafe(ART_MANIFEST.sprites.heroKnight),
        loadSafe(ART_MANIFEST.sprites.mobMossSlime),
        loadSafe(ART_MANIFEST.sprites.mobBrambleBoar),
        loadSafe(ART_MANIFEST.sprites.mobLanternWisp),
        loadSafe(ART_MANIFEST.sprites.mobPineViper),
        loadSafe(ART_MANIFEST.sprites.mobThornbackMatriarch),
        loadSafe(ART_MANIFEST.sprites.mobGrumbleBear),
        loadSafe(ART_MANIFEST.sprites.mobGrumbleBearAsleep),
        loadSafe(ART_MANIFEST.sprites.mobHoneyBadger),
        loadSafe(ART_MANIFEST.sprites.mobHoneyBadgerKit),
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
      pixiApp.stage.addChild(world, grottoVignette, weather.container);

      // Persistent RPG state
      let rpg: PersistentRpgState = loadRpgState();
      weather.setTea(rpg.activeTea);

      const rng = createRng((Date.now() & 0xffffff) ^ 16001);
      const roadLanterns = createAct1RoadLanterns();
      const act2RoadLanterns = createAct2RoadLanterns();
      // Foes are rebuilt from the run's seed, so a saved run comes back with the same levels and affixes
      const savedRun = rpg.run;
      let runSeed = savedRun?.seed ?? createRunSeed();
      let runHeroLevel = savedRun?.heroLevel ?? rpg.level;
      let areas: AreasMap = createAllAreaStates(runHeroLevel, rpg.worldTier, createRng(runSeed));
      if (savedRun) applyRunSnapshot(areas, [...roadLanterns, ...act2RoadLanterns], savedRun);
      let activeAct: ActId = rpg.activeAct ?? 1;
      let currentArea: AreaId = activeAct === 2 ? 'act2_overworld' : 'overworld';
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
      let gateReadyNotified = false;
      let snoreTimer = 0;
      let gateBlockToastCd = 0;
      let shrineState: 'idle' | 'wave1' | 'wave2' | 'done' = savedRun?.shrineCleared ? 'done' : 'idle';
      let shrineWaveMobIds: string[] = [];
      let act2ShrineState: 'idle' | 'wave1' | 'wave2' | 'done' = savedRun?.act2?.shrineCleared ? 'done' : 'idle';
      let act2ShrineWaveMobIds: string[] = [];
      const openedFloodgates = new Set<string>(savedRun?.act2?.openedFloodgateIds);
      const tidalBursted = new Map<string, number>();
      let overdriveTimer = 0;
      let ultimateState: {
        spellId: 'astral_hearthstorm' | 'supernova_cataclysm' | 'worldtree_titan';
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
      let marcusJustFell = false;
      const fleeingMobs: FleeingMob[] = [];
      const isSceneLocked = () => finale !== null && isFinaleLocked(finale);

      const heroState = {
        x: CAMPFIRE_POS.x + 88,
        y: CAMPFIRE_POS.y + 18,
        hp: 160,
        flaskCharges: FLASK_MAX_CHARGES,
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
        lanternGlowStacks: 0,
        owlPeckCooldown: 2.5,
        poisonDebuff: null as PoisonDebuff | null,
        gcdRemaining: 0,
        gcdTotal: GLOBAL_COOLDOWN_SEC,
        cooldowns: {} as Partial<Record<SpellId, number>>,
        moveTarget: null as { x: number; y: number } | null,
        selectedMobId: null as string | null,
        recentLootBanner: null as { item: GearItem; timestamp: number } | null,
        areaBanner: null as HeroHudSnapshot['areaBanner'],
        lastGambledItem: null as GearItem | null,
        statusMessage:
          (rpg.talentsRefunded
            ? 'Talents have changed, so your points were handed back. Press N to spend them again!'
            : activeAct === 2
            ? 'Forge with Orin (O) · Claim 3 Bell Seals to open The Sunken Belfry · Q Hearth Flask!'
            : 'Talk to Rowan (R/E) for World Tiers & Mystery Relics · Delve into 3 Act 1 Dungeons · Q Hearth Flask!') as
            | string
            | null,
        statusTimer: rpg.talentsRefunded ? 12 : 6,
      };

      const camera = { x: heroState.x, y: heroState.y };

      const getStats = () =>
        computeHeroStats(
          rpg.level,
          rpg.classId,
          rpg.equipped,
          rpg.talents,
          heroState.lanternGlowStacks,
          rpg.activeTea,
          rpg.campUpgrades,
          rpg.codex,
          rpg.worldTier,
        );

      const getTierCfg = () => WORLD_TIERS[rpg.worldTier];
      heroState.hp = getStats().maxHp;
      const persist = () => {
        rpg.run = captureRunSnapshot(areas, [...roadLanterns, ...act2RoadLanterns], {
          seed: runSeed,
          heroLevel: runHeroLevel,
          worldTier: rpg.worldTier,
          waystoneLit,
          shrineCleared: shrineState === 'done',
          clearRewarded: runClearRewarded,
          act2: {
            waystoneLit: act2WaystoneLit,
            shrineCleared: act2ShrineState === 'done',
            clearRewarded: act2RunClearRewarded,
            openedFloodgateIds: [...openedFloodgates],
          },
        });
        saveRpgState(rpg);
      };

      // Persistent hero & UI graphics (re-attached cleanly across area transitions)
      const moveMarker = new Graphics();
      moveMarker.visible = false;

      const targetRing = new Graphics();
      targetRing.visible = false;

      const ultimateAuraG = new Graphics();
      ultimateAuraG.visible = false;

      const heroShadow = new Graphics();
      heroShadow.ellipse(0, 0, 26, 11).fill({ color: 0x0b120e, alpha: 0.5 });

      const heroContainer = new Container();
      const getHeroTexture = (cid: ClassId) =>
        cid === 'ember_pyromancer'
          ? pyroTex ?? wardenTex
          : cid === 'ironbark_knight'
            ? knightTex ?? wardenTex
            : wardenTex;
      const initialTex = getHeroTexture(rpg.classId);
      const heroSprite = initialTex
        ? new Sprite(initialTex)
        : new Graphics().circle(0, -34, 24).fill({ color: 0x4ca66b }).stroke({ color: 0x261a14, width: 3 });

      if (heroSprite instanceof Sprite) {
        heroSprite.anchor.set(0.5, 0.92);
        heroSprite.scale.set(0.42);
      }
      heroContainer.addChild(heroSprite);

      // Orbiting Lantern Owl Companion
      const owlContainer = new Container();
      const owlG = new Graphics();
      owlG.circle(0, 0, 14).fill({ color: 0xffd56b, alpha: 0.22 });
      owlG.ellipse(0, 0, 11, 13).fill({ color: 0x8f6b47 }).stroke({ color: 0x261810, width: 2.2 });
      owlG.ellipse(0, 3, 7, 7).fill({ color: 0xf2dfc0 });
      owlG.circle(-4, -3, 3.2).fill({ color: 0xffe478 }).stroke({ color: 0x261810, width: 1.5 });
      owlG.circle(4, -3, 3.2).fill({ color: 0xffe478 }).stroke({ color: 0x261810, width: 1.5 });
      owlG.poly([0, -1, -2.5, 2.5, 2.5, 2.5]).fill({ color: 0xe89a38 });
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
      };
      const vfx = new VfxManager(vfxLayer, shadowLayer, rng);
      const devTuning: DevTuningState = { damageMult: 1, speedMult: 1, godMode: false };
      const herbVisuals = new Map<string, Container>();
      const chestVisuals = new Map<string, Container>();
      const mobVisuals = new Map<string, MobVisualEntry>();
      const groundLoots: Array<{ entity: GroundLootEntity; container: Container; beam: Graphics }> = [];
      const telegraphs: Array<{ data: BossTelegraph; graphic: Graphics }> = [];
      const delayedPulses: DelayedPulse[] = [];
      const projectiles: ProjectileVfx[] = [];
      const mortarArcs: MortarArcVfx[] = [];
      const groundHazards: GroundHazardVfx[] = [];

      const isMobActiveForTea = (mob: MobEntity) => !mob.dormant && (!mob.teaOnly || mob.teaOnly === rpg.activeTea);
      const isTargetable = (mob: MobEntity) => isMobActiveForTea(mob) && !mob.scattered;
      /** The sleeping badger still counts toward the run, so the total does not jump when she wakes. */
      const countsForRun = (mob: MobEntity) =>
        !mob.isDummy && mob.kind !== 'slimeling' && (mob.dormant || isMobActiveForTea(mob));

      const getAct2QuestState = () =>
        computeAct2QuestState({
          waystoneLit: act2WaystoneLit,
          mobs: getActRunMobs(areas, 2),
          act2AlreadyCompleted: rpg.act2Completed,
          floodgatesOpened: openedFloodgates.size,
        });
      const getQuestState = () =>
        activeAct === 2
          ? getAct2QuestState()
          : computeAct1QuestState({
              waystoneLit,
              mobs: getAllRunMobs(areas),
              act1AlreadyCompleted: rpg.act1Completed,
            });
      gateUnsealNotified = computeAct1QuestState({
        waystoneLit,
        mobs: getAllRunMobs(areas),
        act1AlreadyCompleted: rpg.act1Completed,
      }).gateUnsealed;
      gateReadyNotified = computeAct1QuestState({
        waystoneLit,
        mobs: getAllRunMobs(areas),
        act1AlreadyCompleted: rpg.act1Completed,
      }).gateReady;
      // Already open when the run was saved, so the reward is not paid again
      act2GateUnsealNotified = getAct2QuestState().gateUnsealed;

      function setStatus(msg: string) {
        heroState.statusMessage = msg;
        heroState.statusTimer = 3.8;
      }

      function spawnFloatingText(x: number, y: number, textValue: string, color: string, isCrit: boolean) {
        vfx.spawnFloatingText(x, y, textValue, color, isCrit);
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

      function attachChestVisual(chest: ChestNode) {
        const c = createChestVisual(chest, () => {
          if (!chest.opened && distance(heroState, chest) < 140) openChest(chest.id);
        });
        interactLayer.addChild(c);
        chestVisuals.set(chest.id, c);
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
        const { container, beam } = createGroundLootVisual(entity, () => pickupGroundLoot(entity.id));
        lootLayer.addChild(container);
        groundLoots.push({ entity, container, beam });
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

      function grantRandomRune(labelPrefix = 'Found Rune') {
        const runeId = rollRandomRune(rng);
        rpg.runesOwned = { ...rpg.runesOwned, [runeId]: (rpg.runesOwned[runeId] ?? 0) + 1 };
        const def = HEARTH_RUNE_MAP[runeId];
        spawnFloatingText(heroState.x, heroState.y - 118, `${def.icon} ${def.name}!`, def.color, true);
        setStatus(`${labelPrefix}: ${def.icon} ${def.name} — Visit Orin (O) to socket!`);
      }

      function triggerBellkeeperShockwave(worldX: number, worldY: number) {
        try {
          const sx = worldX + world.x;
          const sy = worldY + world.y;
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
        activeAct = targetAct;
        rpg.activeAct = targetAct;
        persist();
        if (targetAct === 2) {
          enterArea('act2_overworld', DRY_PIER_POS.x + 84, DRY_PIER_POS.y + 18);
          setStatus('⛵ Sailed to Act 2: Sunken Lantern Ruins! Visit Tinker-Smith Orin (O) on The Dry Pier.');
        } else {
          enterArea('overworld', CAMPFIRE_POS.x + 88, CAMPFIRE_POS.y + 18);
          setStatus('⛵ Returned to Act 1: Misty Pinewood Campfire Sanctuary.');
        }
      }

      function enterArea(targetArea: AreaId, spawnX: number, spawnY: number, opts?: { silent?: boolean }) {
        cozyAudio.stopMarcusRattle();

        // Clear active transient combat arrays
        projectiles.length = 0;
        mortarArcs.length = 0;
        groundHazards.length = 0;
        vfx.clear();
        telegraphs.length = 0;
        shockwaves = [];
        puddles = [];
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
        mobVisuals.clear();
        herbVisuals.clear();
        chestVisuals.clear();
        sporeTrapBursted.clear();
        tidalBursted.clear();

        // Preserve persistent hero graphics while wiping scene layers cleanly
        const keepSet = new Set<Container>([heroContainer, heroShadow, targetRing, ultimateAuraG, moveMarker, owlContainer]);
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
        vfxLayer.addChild(moveMarker, owlContainer);

        restoreBosses(activeArea);
        heroState.slowTimer = 0;
        currentArea = targetArea;
        activeAct = isAct2Area(targetArea) ? 2 : 1;
        rpg.activeAct = activeAct;
        activeArea = areas[targetArea];
        worldVisuals = null;
        act2WorldVisuals = null;
        interiorVisuals = null;

        if (targetArea === 'overworld') {
          worldVisuals = buildAct1World(
            groundLayer,
            entityLayer,
            roadLanterns,
            elderTex,
            () => toggleDrawerRef.current('rowan'),
            () => toggleDrawerRef.current('stash'),
            (portal) => tryUsePortal(portal),
            touchSerpentGate,
          );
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
            },
          );
          weather.container.visible = true;
        } else {
          interiorVisuals = buildInteriorArea(
            ALL_INTERIOR_SPECS[targetArea],
            groundLayer,
            entityLayer,
            (portal) => tryUsePortal(portal),
          );
          weather.container.visible = false;
        }

        // Re-attach persistent entities for the active area
        for (const herb of activeArea.herbs) attachHerbVisual(herb);
        for (const chest of activeArea.chests) attachChestVisual(chest);
        for (const mob of activeArea.mobs) attachMobVisual(mob);
        for (const loot of activeArea.groundLootEntities) attachGroundLootVisual(loot);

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

        pushHud();
      }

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
            activeAct === 2
              ? `🔒 ${portal.label} is sealed! Claim all 3 Bell Seals in Cistern, Grotto & Scriptorium (${quest.miniBossesSlain}/3).`
              : `🔒 ${portal.label} is sealed! To open it, ${describeGateNeeds(quest)}.`,
          );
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

      function grantXp(xpGain: number) {
        const next = awardExperience(rpg.level, rpg.xp, xpGain);
        let earnedPoint = false;
        for (let l = rpg.level + 1; l <= next.level; l++) earnedPoint ||= levelGrantsTalentPoint(l);
        rpg.level = next.level;
        rpg.xp = next.xp;
        spawnFloatingText(heroState.x, heroState.y - 102, `+${xpGain} XP`, '#a7e3ff', false);
        if (next.leveledUp) {
          const newStats = getStats();
          heroState.hp = newStats.maxHp;
          heroState.flaskCharges = FLASK_MAX_CHARGES;
          spawnRing(heroState.x, heroState.y - 20, 128, 0xffe082, 0.75);
          spawnFloatingText(heroState.x, heroState.y - 128, `Level ${rpg.level}!`, '#ffe082', true);
          cozyAudio.playLevelUp();
          setStatus(`Level ${rpg.level}! You feel stronger.${earnedPoint ? ' +1 Talent Point (press N)' : ''}`);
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
        rpg.bounties = advanceBounties(rpg.bounties, 'gather_herbs', 1);
        cozyAudio.playHerbPick();
        spawnRing(herb.x, herb.y, 44, 0x6ef096, 0.35);
        spawnFloatingText(herb.x, herb.y - 26, `+${heal} HP · +2 Dust`, '#85f2a6', false);
        setStatus('Gathered Dewleaf Herb (+2 Hearth Dust & soothing heal)');
        persist();
        pushHud();
      }

      function openChest(chestId: string) {
        const chest = activeArea.chests.find((c) => c.id === chestId);
        if (!chest || chest.opened) return;
        chest.opened = true;
        const stats = getStats();
        const tierCfg = getTierCfg();
        const inAct2 = isAct2Area(currentArea);
        const dustGain = chest.cursed ? (inAct2 ? 18 : 12) : inAct2 ? 12 : 8;
        rpg.hearthDust += dustGain;
        if (inAct2) {
          const brassGain = chest.cursed ? 5 : 3;
          rpg.sunkenBrass += brassGain;
          if (chest.cursed || rng() < 0.45) grantRandomRune('Chest Rune');
        }
        rpg.bounties = advanceBounties(rpg.bounties, 'open_chest', 1);
        cozyAudio.playChestOpen();
        spawnRing(chest.x, chest.y, chest.cursed ? 95 : 68, chest.cursed ? 0xc97dff : 0xffd966, 0.48);
        spawnFloatingText(
          chest.x,
          chest.y - 32,
          inAct2 ? `+${dustGain} Dust · +${chest.cursed ? 5 : 3} Brass!` : `+${dustGain} Hearth Dust!`,
          chest.cursed ? '#e2b5ff' : '#ffe07a',
          true,
        );

        if (chest.cursed) {
          const ambush = createCursedChestAmbushMobs(chest.x, chest.y).map((am) =>
            scaleMobForWorldTier(am, rpg.level, rpg.worldTier, rng),
          );
          for (const am of ambush) {
            activeArea.mobs.push(am);
            attachMobVisual(am);
            spawnRing(am.x, am.y, 46, 0xc97dff, 0.35);
          }
          cozyAudio.playTelegraphWarn();
          const epicOdds = Math.min(0.45, (0.16 + stats.magicFind * 0.12) * tierCfg.epicChanceMult);
          const forcedRarity = rng() < epicOdds ? 'epic' : 'rare';
          const item = generateSmartLootItem({
            itemLevel: Math.max(inAct2 ? 14 : 5, rpg.level + 1),
            classId: rpg.classId,
            tier: 'miniboss',
            actNumber: inAct2 ? 2 : 1,
            magicFind: stats.magicFind,
            epicChanceMult: tierCfg.epicChanceMult,
            rng,
            idSeed: `cursed-${Date.now()}-${lootSeq++}`,
            forcedRarity,
            sourceLabel: inAct2 ? '☠ Sunken Cursed Vault' : '☠ Cursed Chest Vault',
          });
          spawnGroundLoot(item, chest.x, chest.y + 18);
          setStatus('☠ Cursed Chest sprung an Ambush — guaranteed Rare/Epic loot dropped!');
        } else {
          const item = generateSmartLootItem({
            itemLevel: Math.max(inAct2 ? 12 : 2, rpg.level + 1),
            classId: rpg.classId,
            tier: 'miniboss',
            actNumber: inAct2 ? 2 : 1,
            magicFind: stats.magicFind,
            epicChanceMult: tierCfg.epicChanceMult,
            rng,
            idSeed: `${Date.now()}-${lootSeq++}`,
            sourceLabel: inAct2 ? 'Sunken Ruins Chest · Act 2' : 'Cozy Woodland Chest · Act 1',
          });
          spawnGroundLoot(item, chest.x, chest.y + 18);
          setStatus(inAct2 ? 'Popped open a Sunken Ruins Chest!' : 'Popped open a Cozy Woodland Chest!');
        }
        persist();
        pushHud();
      }

      function spawnGroundLoot(item: GearItem, x: number, y: number) {
        const rarity = RARITY_META[item.rarity];
        const entity: GroundLootEntity = {
          id: `loot-${lootSeq++}`,
          item,
          x: x + (rng() - 0.5) * 44,
          y: y + (rng() - 0.5) * 28,
          age: 0,
        };
        activeArea.groundLootEntities.push(entity);
        attachGroundLootVisual(entity);
        cozyAudio.playLootDrop(item.rarity);
        spawnRing(entity.x, entity.y, item.rarity === 'epic' ? 78 : 44, rarity.hex, 0.45);
      }

      function receiveItem(item: GearItem, x: number, y: number) {
        if (item.rarity === 'epic' && item.passiveId) {
          const { codex, isNew } = recordCodexEpic(rpg.codex, item.name);
          rpg.codex = codex;
          if (isNew) {
            setStatus(`★ NEW CODEX EPIC: ${item.name}! (+5% Permanent Magic Find!)`);
          }
        }

        if (!rpg.equipped[item.slot]) {
          rpg.equipped = { ...rpg.equipped, [item.slot]: item };
          setStatus(`Equipped ${item.name} (${RARITY_META[item.rarity].label})!`);
        } else if (rpg.bag.length < BAG_MAX) {
          rpg.bag = [item, ...rpg.bag];
          setStatus(`Looted ${item.name} — Press C to compare stats.`);
        } else {
          const dust = getSalvageDustValue(item);
          rpg.hearthDust += dust;
          setStatus(`Bag full — auto-salvaged ${item.name} → +${dust} Dust`);
        }

        heroState.recentLootBanner = { item, timestamp: gameMs() };
        cozyAudio.playLootPickup();
        spawnFloatingText(x, y - 24, `+${item.name}`, RARITY_META[item.rarity].color, item.rarity === 'epic');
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

      function damageHero(rawAmount: number, sourceName: string, opts?: { isPoison?: boolean; bypassWard?: boolean }) {
        if (finale || devTuning.godMode) return;
        const stats = getStats();
        const boarMult = !opts?.bypassWard && stats.passives.has('boarhide_ward') ? 0.85 : 1.0;
        const classMit = !opts?.bypassWard ? stats.damageTakenMult : 1.0;
        const rallyMult = !opts?.bypassWard && heroState.ironbarkWardTimer > 0 ? 0.7 : 1.0;
        const titanMult =
          !opts?.bypassWard && ultimateState?.spellId === 'worldtree_titan' ? 0.4 : 1.0;
        const amount = Math.max(2, Math.round(rawAmount * boarMult * classMit * rallyMult * titanMult));
        heroState.hp = Math.max(0, heroState.hp - amount);
        heroState.hurtFlash = 0.2;
        if (!opts?.isPoison) cozyAudio.playHeroHurt();
        spawnFloatingText(
          heroState.x,
          heroState.y - 78,
          opts?.isPoison ? `☠ -${amount}` : `-${amount}`,
          opts?.isPoison ? '#89f062' : '#ff8a80',
          false,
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
          cozyAudio.stopMarcusRattle();
          heroState.hp = stats.maxHp;
          heroState.flaskCharges = FLASK_MAX_CHARGES;
          heroState.flaskKillsTowardNext = 0;
          heroState.poisonDebuff = null;
          heroState.slowTimer = 0;
          offBalanceHits = 0;
          heroState.lanternGlowStacks = 0;
          ultimateState = null;
          heroState.cooldowns.astral_hearthstorm = 0;
          heroState.cooldowns.supernova_cataclysm = 0;
          heroState.cooldowns.worldtree_titan = 0;
          for (const m of getActRunMobs(areas, activeAct)) {
            m.aggroTimer = 0;
            m.rattlingTimer = 0;
          }
          const homeArea: AreaId = activeAct === 2 ? 'act2_overworld' : 'overworld';
          const homePos = activeAct === 2 ? DRY_PIER_POS : CAMPFIRE_POS;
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
            restoreBosses(activeArea);
          }
          spawnRing(heroState.x, heroState.y - 16, 96, 0xffd57a, 0.55);
          cozyAudio.playSpell('warmth_mend', false);
          setStatus(
            activeAct === 2
              ? `Warmed back at The Dry Pier after ${sourceName} — Flask refilled & slain foes stay dead!`
              : `Warmed back at the Campfire after ${sourceName} — Flask refilled & slain foes stay dead!`,
          );
        }
        pushHud();
      }

      function hitByGroundAttack(amount: number, sourceName: string) {
        if (finale || devTuning.godMode) return;
        const mult = getOffBalanceMult(offBalanceHits, rpg.worldTier);
        offBalanceHits += 1;
        offBalanceTimer = OFF_BALANCE_SEC;
        damageHero(amount * mult, sourceName);
        if (mult > 1 && !heroFell) spawnFloatingText(heroState.x, heroState.y - 128, 'Off balance! Keep dodging', '#ffb37a', false);
      }

      /** Set when the hero falls, so foes still taking their turn that frame stop acting. */
      let heroFell = false;
      let lastLightCooldown = 0;
      let offBalanceHits = 0;
      let offBalanceTimer = 0;
      let shockwaves: Shockwave[] = [];
      let puddles: GooPuddle[] = [];
      let gooTick = 0;
      let bossMusicTimer = 0;
      const SANCTUARY_RADIUS = 250;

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
        return resolveInteriorPosition(desired, ALL_INTERIOR_SPECS[currentArea], getClosedSeal()?.x);
      }

      function removeTelegraphsFrom(mobId: string) {
        shockwaves = shockwaves.filter((w) => w.mobId !== mobId);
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
          m.kind === 'slimeling' ||
          m.kind === 'veyra_illusion' ||
          m.kind === 'chime_pylon' ||
          m.kind === 'chime_wisp';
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
          m.scattered = false;
          m.overheatedTimer = 0;
          m.shellTimer = 0;
          m.veyraSplits = 0;
          if (m.kind === 'clockwork_mosskeeper') m.plated = true;
          if (m.bossPhase) m.bossPhase = 1;
          if (m.kind === 'honey_badger') m.dormant = true;
          if (m.kind === 'grumble_bear') {
            m.asleep = true;
            m.staggerTimer = 0;
            m.rushNext = true;
          }
        }
      }

      function poisonHero(sourceName: string) {
        if (heroState.venomWardTimer > 0) return;
        heroState.poisonDebuff = applyVenomStack(heroState.poisonDebuff, sourceName);
      }

      function alertMob(mob: MobEntity, seconds: number) {
        if (mob.asleep) return;
        if (mob.aggroTimer <= 0) {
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
          heroState.selectedMobId = selectNextTabTarget(heroState, activeArea.mobs.filter(isTargetable), null);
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
        const isCrab = bear.kind === 'gilded_dredge_crab';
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
            ? '💫 The Dredge-Crab is stuck on his back! Get him while his belly shows!'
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
      function strikeGround(mob: MobEntity, spots: readonly GroundSpot[], attack: { damage: number; label: string; color: number }) {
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
          });
        }
      }

      function onMarcusPhase(mob: MobEntity) {
        const phase = MARCUS_PHASES[mob.bossPhase ?? 1];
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

      function checkRunClear() {
        if (activeAct === 2) {
          if (act2RunClearRewarded) return;
          const allAct2 = getActRunMobs(areas, 2).filter(countsForRun);
          if (allAct2.length > 0 && allAct2.every((m) => !m.alive)) {
            act2RunClearRewarded = true;
            rpg.runsCleared += 1;
            rpg.hearthDust += 50;
            rpg.sunkenBrass += 15;
            grantRandomRune('Act 2 Clear Rune');
            rpg.bounties = advanceBounties(rpg.bounties, 'clear_run', 1);
            cozyAudio.playLevelUp();
            spawnRing(heroState.x, heroState.y - 20, 175, 0x6ff5dd, 0.78);
            spawnFloatingText(heroState.x, heroState.y - 135, '★ ACT 2 100% CLEARED! +50 Dust · +15 Brass', '#6ff5dd', true);
            const bonusItem = generateSmartLootItem({
              itemLevel: Math.max(18, rpg.level + 1),
              classId: rpg.classId,
              tier: 'actboss',
              actNumber: 2,
              magicFind: getStats().magicFind,
              epicChanceMult: getTierCfg().epicChanceMult,
              rng,
              idSeed: `clear-a2-${Date.now()}-${lootSeq++}`,
              sourceLabel: 'Act 2 100% Clear Bounty',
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
          rpg.bounties = advanceBounties(rpg.bounties, 'clear_run', 1);
          cozyAudio.playLevelUp();
          spawnRing(heroState.x, heroState.y - 20, 160, 0xffe27a, 0.75);
          spawnFloatingText(heroState.x, heroState.y - 135, '★ ACT 1 100% CLEARED! +30 Dust', '#ffe27a', true);
          const bonusItem = generateSmartLootItem({
            itemLevel: Math.max(4, rpg.level + 1),
            classId: rpg.classId,
            tier: 'actboss',
            magicFind: getStats().magicFind,
            epicChanceMult: getTierCfg().epicChanceMult,
            rng,
            idSeed: `clear-${Date.now()}-${lootSeq++}`,
            sourceLabel: 'Act 1 100% Clear Bounty',
          });
          spawnGroundLoot(bonusItem, heroState.x + 28, heroState.y);
          setStatus('★ 100% Act 1 + All 3 Dungeons Cleared! Click ↻ New Run whenever you want fresh foes!');
          persist();
        }
      }

      /** Sends every living foe of a kind running. Runaways are not kills, so they leave the run tally. */
      function scatterFoes(kind: MobEntity['kind']): number {
        const fled = new Set<string>();
        for (const mob of activeArea.mobs) {
          if (!mob.alive || mob.kind !== kind) continue;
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

      function touchSerpentGate() {
        const quest = getQuestState();
        if (quest.gateUnsealed) return;
        if (distance(heroState, { x: SERPENT_GATE_X, y: SERPENT_GATE_Y }) > 190) {
          heroState.moveTarget = { x: SERPENT_GATE_X - 60, y: SERPENT_GATE_Y };
          setStatus('Walking to the Serpent Gate... (press E when near)');
          pushHud();
          return;
        }
        const badger = activeArea.mobs.find((m) => m.id === HONEY_BADGER_ID);
        if (!quest.gateReady || !badger) {
          cozyAudio.playTelegraphWarn();
          setStatus(`🔒 Serpent Gate sealed! To open it, ${describeGateNeeds(quest)}.`);
          spawnRing(SERPENT_GATE_X, heroState.y, 48, 0xff7847, 0.35);
        } else if (badger.dormant) {
          disturbHoneyBadger(badger);
        } else {
          setStatus('🦡 The gate will not budge while the Honey Badger is up!');
        }
        pushHud();
      }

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
        marcusJustFell = true;
        const fled = scatterFoes('rattling_hatchling');
        heroState.areaBanner = {
          title: 'Marcus De Rattlesnake is silenced',
          subtitle: fled > 0 ? 'His hatchlings scatter into the dark' : 'The sanctum falls quiet',
          timestamp: gameMs(),
        };
        if (!rpg.act1FinaleSeen && !finale) finale = startFinale();
      }

      /** Brings the hero and any unclaimed sanctum loot home for the fireside half of the ending. */
      function settleAtCampfireForFinale() {
        const spoils = areas.marcus_sanctum.groundLootEntities.splice(0);
        spoils.forEach((loot, i) => {
          loot.x = CAMPFIRE_POS.x - 130 + (i % 3) * 180;
          loot.y = CAMPFIRE_POS.y + 115 + Math.floor(i / 3) * 44;
          areas.overworld.groundLootEntities.push(loot);
        });
        heroState.hp = getStats().maxHp;
        heroState.flaskCharges = FLASK_MAX_CHARGES;
        heroState.flaskKillsTowardNext = 0;
        heroState.poisonDebuff = null;
        ultimateState = null;
        heroState.cooldowns.astral_hearthstorm = 0;
        heroState.cooldowns.supernova_cataclysm = 0;
        heroState.cooldowns.worldtree_titan = 0;
        heroState.areaBanner = null;
        enterArea('overworld', FINALE_HERO_POS.x, FINALE_HERO_POS.y, { silent: true });
        heroState.facing = -1;
        persist();
      }

      function onFinaleBeat(beat: FinaleBeatId, atCampfire: boolean) {
        if (beat === 'fade') {
          pressedKeys.clear();
          heroState.moveTarget = null;
          moveMarker.visible = false;
          toggleDrawerRef.current(null);
        }
        if (beat === 'lanterns') for (const lan of roadLanterns) lan.lit = false;
        if (!atCampfire && beat !== 'fade') settleAtCampfireForFinale();
        if (beat === 'rowan_thanks') cozyAudio.playTeaBrew();
        if (beat === 'card') {
          rpg.act1FinaleSeen = true;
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
        if (beat !== prevBeat) onFinaleBeat(beat, prevBeat !== 'silenced' && prevBeat !== 'fade');
      }

      function chooseAct1Ending(next: Act1Ending) {
        if (!finale || getFinaleBeat(finale).id !== 'card') return;
        setFinale(null);
        // Both choices leave this run behind, so Marcus's spoils come along instead of staying on the ground
        for (const loot of [...groundLoots]) pickupGroundLoot(loot.entity.id);
        if (next === 'act2') travelToAct(2);
        else resetRun('🌲 A fresh run through Misty Pinewood. Marcus is back, and he remembers you.');
      }

      function updateFinale(dt: number) {
        if (marcusJustFell) {
          marcusJustFell = false;
          heroState.poisonDebuff = null;
          for (let i = projectiles.length - 1; i >= 0; i--) {
            if (!projectiles[i].targetHero) continue;
            projectiles[i].graphic.destroy();
            projectiles.splice(i, 1);
          }
        }
        stepFleeingMobs(fleeingMobs, dt);
        if (!finale) return;

        const before = finale;
        setFinale(stepFinale(before, dt));
        if (!finale || !isFinaleLocked(finale)) return;

        const shouldBurn = new Set(getFinaleLitLanterns(finale, roadLanterns));
        const waking = roadLanterns.filter((l) => !l.lit && shouldBurn.has(l.id));
        for (const lan of waking) {
          lan.lit = true;
          spawnRing(lan.x, lan.y - 20, 64, 0xffd269, 0.5);
        }
        if (waking.length > 0) cozyAudio.playLanternIgnite();

        if (getFinaleBeat(finale).id === 'bell' && countBellTolls(before.elapsedSec, finale.elapsedSec) > 0) {
          cozyAudio.playDistantBell();
        }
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

      function applyDamageToMob(mob: MobEntity, rawAmount: number, isCrit: boolean, spellId?: SpellId, skipProc = false) {
        if (!mob.alive) return;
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
              titanPowerMult *
              ultimateMult *
              devTuning.damageMult,
          ),
        );
        // Log hit into rolling Live DPS Meter
        const hitNow = gameMs();
        if (damageLog.length > 0 && hitNow - damageLog[damageLog.length - 1].timestampMs > 6000) {
          damageLog = [];
        }
        damageLog.push({ timestampMs: hitNow, amount });
        if (damageLog.length > 240) damageLog.shift();

        if (mob.isDummy) {
          mob.hp = mob.maxHp;
          mob.hitFlash = 0.24;
          if (isCrit) heroState.screenShake = Math.max(heroState.screenShake, 3.5);
          spawnFloatingText(mob.x, mob.y - 78, `${amount}`, isCrit ? '#ffd452' : '#fff2d6', isCrit);
          if (!skipProc && spellId === 'hearthbolt' && isCrit && stats.passives.has('lantern_siphon')) {
            heroState.hp = Math.min(stats.maxHp, heroState.hp + 10);
          }
          if (!skipProc && isCrit && stats.passives.has('rattle_shockwave')) {
            spawnRing(mob.x, mob.y - 20, 125, 0xffe066, 0.32);
          }
          return;
        }

        if (isBurrowed(mob)) {
          if (!skipProc) spawnFloatingText(mob.x, mob.y - 48, 'Underground!', '#e6c49a', false);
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
        } else {
          mob.hp = Math.max(0, mob.hp - amount);
        }
        mob.hitFlash = 0.16;
        alertMob(mob, 9.0);

        // Pack-Link Aggro: alerting a mob pulls nearby packmates!
        if (!skipProc) {
          for (const buddy of activeArea.mobs) {
            if (
              buddy.alive &&
              isMobActiveForTea(buddy) &&
              buddy.id !== mob.id &&
              buddy.aggroTimer <= 0 &&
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
        if (isCrit) heroState.screenShake = Math.max(heroState.screenShake, 4.5);

        const dx = mob.x - heroState.x;
        const dy = mob.y - heroState.y;
        const len = Math.hypot(dx, dy) || 1;
        const kbMult = isUnshakeable(mob) ? 0 : mob.tier === 'actboss' ? 0.22 : 1.0;
        mob.knockVx = (dx / len) * (isCrit ? 160 : 100) * kbMult;
        mob.knockVy = (dy / len) * (isCrit ? 160 : 100) * kbMult;

        spawnFloatingText(
          mob.x,
          mob.y - (mob.tier === 'actboss' ? 105 : 68),
          `${amount}`,
          isCrit ? '#ffd452' : (mob.lanternMarkTimer ?? 0) > 0 ? '#9cf7e6' : '#fff2d6',
          isCrit,
        );

        if (!skipProc) {
          if (spellId === 'hearthbolt' && isCrit && stats.passives.has('lantern_siphon')) {
            heroState.hp = Math.min(stats.maxHp, heroState.hp + 10);
            spawnFloatingText(heroState.x, heroState.y - 84, '+10', '#85f2a6', false);
          }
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

        // Pieces of a boss, not foes of their own: no XP, loot or kill credit
        if (mob.kind === 'slimeling' || mob.kind === 'veyra_illusion' || mob.kind === 'chime_pylon' || mob.kind === 'chime_wisp') {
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
          if (mob.kind === 'chime_pylon') {
            const left = activeArea.mobs.filter((m) => m.kind === 'chime_pylon' && m.alive).length;
            setStatus(
              left > 0
                ? `🔔 Chime Pylon shattered! (${left} remaining)`
                : '💥 All 3 Chime Pylons shattered! Bellkeeper Sentinel’s shield is DOWN!',
            );
          }
          if (heroState.selectedMobId === mob.id) {
            heroState.selectedMobId = selectNextTabTarget(heroState, activeArea.mobs.filter(isTargetable), null);
          }
          return;
        }

        if (mob.hp <= 0) {
          mob.alive = false;
          mob.aggroTimer = 0;
          mob.lanternMarkTimer = 0;
          mob.charge = undefined;
          removeTelegraphsFrom(mob.id);
          if (mob.kind === 'marcus_rattlesnake') {
            mob.rattlingTimer = 0;
            cozyAudio.stopMarcusRattle();
            onMarcusSilenced();
          }

          const seal = getSeal();
          if (seal && (mob.tier === 'normal' || mob.id === seal.guardianId) && getSealProgress(seal, activeArea.mobs).open) {
            if (interiorVisuals?.seal?.container.visible) {
              const areaSpec = ALL_INTERIOR_SPECS[currentArea as Exclude<AreaId, 'overworld' | 'act2_overworld'>];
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
          const inAct2 = isAct2Area(currentArea);
          if (inAct2) {
            const brassGain = mob.tier === 'actboss' ? 25 : mob.tier === 'miniboss' ? 5 : 1;
            rpg.sunkenBrass += brassGain;
            spawnFloatingText(mob.x, mob.y - 102, `+${brassGain} ⚙️ Brass`, '#ffe27a', mob.tier !== 'normal');
            if (mob.tier === 'actboss' || (mob.tier === 'miniboss' && rng() < 0.75) || (mob.tier === 'normal' && rng() < 0.08)) {
              grantRandomRune(mob.tier === 'actboss' ? 'Bellkeeper Rune' : 'Rune Drop');
            }
          }

          spawnRing(mob.x, mob.y - 20, mob.tier === 'actboss' ? 120 : mob.isElite ? 78 : 56, 0xf7c96d, 0.55);
          cozyAudio.playDefeatChime();

          rpg.totalKills += 1;
          rpg.codex = recordCodexKill(rpg.codex, mob.kind);
          // Slaying foes shaves time off your 2-minute Ultimate cooldown! (-3s mob / -15s boss)
          const ultShave = mob.isElite ? 15 : 3;
          for (const ultId of ['astral_hearthstorm', 'supernova_cataclysm', 'worldtree_titan'] as const) {
            if ((heroState.cooldowns[ultId] ?? 0) > 0) {
              heroState.cooldowns[ultId] = Math.max(0, (heroState.cooldowns[ultId] ?? 0) - ultShave);
            }
          }
          rpg.bounties = advanceBounties(rpg.bounties, 'slay_mobs', 1);
          if (mob.tier === 'miniboss') rpg.bounties = advanceBounties(rpg.bounties, 'defeat_miniboss', 1);
          if (mob.kind === 'marcus_rattlesnake') rpg.bounties = advanceBounties(rpg.bounties, 'defeat_marcus', 1);
          if (mob.kind === 'bellkeeper_sentinel') rpg.bounties = advanceBounties(rpg.bounties, 'defeat_bellkeeper', 1);
          if (mob.isElite) rpg.bossKills += 1;
          heroState.lanternGlowStacks = Math.min(MAX_LANTERN_GLOW_STACKS, heroState.lanternGlowStacks + 1);

          // Refill Q Hearth Flask every 3 kills
          if (heroState.flaskCharges < FLASK_MAX_CHARGES) {
            heroState.flaskKillsTowardNext += 1;
            if (heroState.flaskKillsTowardNext >= FLASK_KILLS_PER_CHARGE) {
              heroState.flaskKillsTowardNext = 0;
              heroState.flaskCharges = Math.min(FLASK_MAX_CHARGES, heroState.flaskCharges + 1);
              spawnFloatingText(heroState.x, heroState.y - 118, '+1 🧪 Flask Charge', '#7ef5e3', false);
            }
          }

          const xpBonusMult = 1 + stats.xpBonusPct;
          grantXp(Math.round(getKillXp(mob) * xpBonusMult));

          if (mob.kind === 'marcus_rattlesnake') {
            const pointNote = rpg.act1Completed ? '' : ' +1 Talent Point (press N)';
            rpg.act1Completed = true;
            setStatus(`🐍 Victory! Marcus De Rattlesnake silenced — Act 1 Complete & Act 2 Unlocked!${pointNote}`);
            rpg.hearthDust += 55;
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
            setStatus(`🔔 Victory! Bellkeeper Sentinel silenced — Act 2: Sunken Lantern Ruins Complete!${pointNote}`);
          }

          if (mob.kind === 'elder_bramble_slime') puddles = puddles.map((p) => ({ ...p, lifeSec: Math.min(p.lifeSec, p.ageSec + 0.6) }));
          if (mob.kind === 'grumble_bear') setStatus('🐻 Old Grumblepaw has had enough. Back to bed!');
          if (mob.kind === 'honey_badger_kit') onBadgerKitBeaten();
          if (mob.kind === 'honey_badger') scatterFoes('honey_badger_kit');
          if (mob.kind === 'archivist_veyra') shatterVeyraIllusions(mob);

          // Gate Unseal Checks (Act 1 Serpent Gate / Act 2 Belfry Gate)
          const postQuest = getQuestState();
          if (activeAct === 1) {
            if (postQuest.gateReady && !postQuest.gateUnsealed && !gateReadyNotified) {
              gateReadyNotified = true;
              cozyAudio.playGateUnseal();
              setStatus('✨ You have earned passage. Open the Serpent Gate in the east!');
            }
            if (postQuest.gateUnsealed && !gateUnsealNotified) {
              gateUnsealNotified = true;
              rpg.hearthDust += 25;
              cozyAudio.playGateUnseal();
              spawnRing(heroState.x, heroState.y, 145, 0xffd56b, 0.7);
              spawnFloatingText(heroState.x, heroState.y - 115, '🔓 Serpent Gate Unsealed! +25 Dust', '#ffe27a', true);
              setStatus('🔓 The Serpent Gate opens, and the cubs scurry home! Marcus’s Sunken Sanctum awaits in the east of Misty Pinewood.');
            }
          } else if (postQuest.gateUnsealed && !act2GateUnsealNotified) {
            act2GateUnsealNotified = true;
            rpg.hearthDust += 35;
            rpg.sunkenBrass += 8;
            cozyAudio.playDistantBell();
            spawnRing(heroState.x, heroState.y, 160, 0x6ff5dd, 0.75);
            spawnFloatingText(heroState.x, heroState.y - 115, '🔔 Belfry Gate Unsealed! +35 Dust · +8 Brass', '#6ff5dd', true);
            setStatus('🔔 All 3 Bell Seals resonate! The Sunken Belfry Gate in the east is now open!');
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
                  const loot = generateSmartLootItem({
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
                  const loot = generateSmartLootItem({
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
          const dropCount = mob.tier === 'actboss' ? 2 : 1;
          for (let d = 0; d < dropCount; d++) {
            if (shouldMobDropLoot(mob.tier, stats.magicFind, rng)) {
              const dropped = generateSmartLootItem({
                itemLevel: Math.max(1, mob.level),
                classId: rpg.classId,
                // Only an act boss's first drop rolls at act boss odds
                tier: d === 0 ? mob.tier : 'miniboss',
                bossKind: mob.kind,
                actNumber: inAct2 ? 2 : 1,
                magicFind: stats.magicFind,
                epicChanceMult: tierCfg.epicChanceMult,
                rng,
                idSeed: `${Date.now()}-${lootSeq++}`,
                sourceLabel:
                  mob.tier === 'actboss'
                    ? `☠ ${mob.name} (Act ${inAct2 ? 2 : 1} Boss)`
                    : mob.isElite
                      ? `★ ${mob.name} (Act ${inAct2 ? 2 : 1} Mini-Boss)`
                      : `${mob.name} · Act ${inAct2 ? 2 : 1}`,
              });
              spawnGroundLoot(dropped, mob.x, mob.y);
            }
          }

          if (heroState.selectedMobId === mob.id) {
            heroState.selectedMobId = selectNextTabTarget(heroState, activeArea.mobs.filter(isTargetable), null);
          }

          checkRunClear();
          persist();
        }
      }

      function useFlask() {
        const stats = getStats();
        if (heroState.flaskCharges <= 0) {
          setStatus(`🧪 Hearth Flask empty — slay ${FLASK_KILLS_PER_CHARGE - heroState.flaskKillsTowardNext} more foes or visit Campfire!`);
          pushHud();
          return;
        }
        if (heroState.hp >= stats.maxHp && !heroState.poisonDebuff) {
          setStatus('🧪 Health is already full!');
          pushHud();
          return;
        }

        heroState.flaskCharges -= 1;
        const heal = Math.max(18, Math.round(stats.maxHp * 0.35));
        heroState.hp = Math.min(stats.maxHp, heroState.hp + heal);
        if (stats.runes.has('mossguard')) {
          heroState.ironbarkWardTimer = Math.max(heroState.ironbarkWardTimer, 3.5);
          spawnFloatingText(heroState.x, heroState.y - 126, '🛡️ Mossguard Ward (-30% dmg)', '#85f2a6', false);
        }
        if (heroState.poisonDebuff) {
          if (heroState.poisonDebuff.stacks > 1) {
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
        if (currentArea === 'overworld') {
          const dRowan = distance(heroState, ELDER_NPC_POS);
          const dStash = distance(heroState, STASH_POS);
          if (dStash < 115 && dStash <= dRowan) {
            return {
              keyLabel: 'E',
              title: 'Campfire Vault (Stash)',
              subtitle: `Store & withdraw gear (${rpg.stash.length}/${STASH_MAX})`,
              kind: 'stash',
            };
          }
          if (dRowan < 115) {
            return {
              keyLabel: 'E',
              title: 'Kettle-Keeper Rowan',
              subtitle: 'Mystery Relic Gamble & World Tiers',
              kind: 'rowan',
            };
          }
        }
        if (currentArea === 'act2_overworld') {
          const candidates: Array<{ dist: number; prompt: NonNullable<HeroHudSnapshot['interactPrompt']> }> = [];
          const dOrin = distance(heroState, ORIN_NPC_POS);
          if (dOrin < 120) {
            candidates.push({
              dist: dOrin,
              prompt: {
                keyLabel: 'E',
                title: 'Tinker-Smith Orin',
                subtitle: 'Hearth-Forging (+0→+5) & Hearth Runes',
                kind: 'orin',
              },
            });
          }
          const dRowan = distance(heroState, ACT2_ROWAN_POS);
          if (dRowan < 120) {
            candidates.push({
              dist: dRowan,
              prompt: {
                keyLabel: 'E',
                title: 'Kettle-Keeper Rowan',
                subtitle: 'Mystery Relic Gamble & World Tiers',
                kind: 'rowan',
              },
            });
          }
          const dStash = distance(heroState, ACT2_STASH_POS);
          if (dStash < 120) {
            candidates.push({
              dist: dStash,
              prompt: {
                keyLabel: 'E',
                title: 'Campfire Vault (Stash)',
                subtitle: `Store & withdraw gear (${rpg.stash.length}/${STASH_MAX})`,
                kind: 'stash',
              },
            });
          }
          const dSkiff = distance(heroState, ACT2_SKIFF_POS);
          if (dSkiff < 125) {
            candidates.push({
              dist: dSkiff,
              prompt: {
                keyLabel: 'E',
                title: 'Lantern Skiff → Act 1',
                subtitle: 'Sail back to Misty Pinewood',
                kind: 'skiff',
              },
            });
          }
          for (const fg of ACT2_FLOODGATES) {
            if (openedFloodgates.has(fg.id)) continue;
            const dFg = distance(heroState, fg);
            if (dFg < 125) {
              candidates.push({
                dist: dFg,
                prompt: {
                  keyLabel: 'E',
                  title: fg.label,
                  subtitle: `Crank Floodgate (${openedFloodgates.size}/2 drained)`,
                  kind: 'floodgate',
                  portalId: fg.id,
                },
              });
            }
          }
          if (candidates.length > 0) {
            candidates.sort((a, b) => a.dist - b.dist);
            return candidates[0].prompt;
          }
        }
        if (currentArea === 'overworld' && distance(heroState, { x: SERPENT_GATE_X, y: SERPENT_GATE_Y }) < 130) {
          const quest = getQuestState();
          if (!quest.gateUnsealed) {
            return {
              keyLabel: 'E',
              title: 'Serpent Gate',
              subtitle: !quest.gateReady
                ? `🔒 Sealed: ${describeGateNeeds(quest)}`
                : activeArea.mobs.some((m) => m.id === HONEY_BADGER_ID && m.dormant)
                  ? 'Open the gate'
                  : 'Beat the Honey Badger first',
              kind: 'gate',
            };
          }
        }
        let bestPortal: PortalDef | null = null;
        let bestDist = 115;
        for (const p of activeArea.portals) {
          const d = distance(heroState, p);
          if (d < bestDist) {
            bestDist = d;
            bestPortal = p;
          }
        }
        if (bestPortal) {
          const vaultLocked = bestPortal.id === 'portal-to-vault' && openedFloodgates.size < 2;
          const locked = Boolean(bestPortal.requiresGateUnsealed && !getQuestState().gateUnsealed);
          return {
            keyLabel: 'E',
            title: bestPortal.label,
            subtitle: vaultLocked
              ? `🔒 Flooded: Crank both Floodgates (${openedFloodgates.size}/2)`
              : locked
                ? activeAct === 2
                  ? `🔒 Sealed: Claim 3 Bell Seals (${getQuestState().miniBossesSlain}/3)`
                  : `🔒 Sealed: ${describeGateNeeds(getQuestState())}`
                : bestPortal.subtitle,
            kind: 'portal',
            portalId: bestPortal.id,
          };
        }
        return null;
      }

      function interact() {
        const prompt = findNearestInteractable();
        if (!prompt) return;
        if (prompt.kind === 'rowan') {
          toggleDrawerRef.current('rowan');
          return;
        }
        if (prompt.kind === 'orin') {
          toggleDrawerRef.current('orin');
          return;
        }
        if (prompt.kind === 'stash') {
          toggleDrawerRef.current('stash');
          return;
        }
        if (prompt.kind === 'skiff') {
          travelToAct(1);
          return;
        }
        if (prompt.kind === 'floodgate' && prompt.portalId) {
          toggleFloodgate(prompt.portalId);
          return;
        }
        if (prompt.kind === 'gate') {
          touchSerpentGate();
          return;
        }
        if (prompt.kind === 'portal' && prompt.portalId) {
          const p = activeArea.portals.find((item) => item.id === prompt.portalId);
          if (p) tryUsePortal(p, true);
        }
      }

      function shaveCooldown(hotkey: SpellDefinition['hotkey'], seconds: number) {
        const spell = getSpellsForClass(rpg.classId).find((s) => s.hotkey === hotkey);
        if (spell) heroState.cooldowns[spell.id] = Math.max(0, (heroState.cooldowns[spell.id] ?? 0) - seconds);
      }

      function castSpell(spellId: SpellId) {
        const spell = SPELL_MAP[spellId];
        if (!spell) return;
        // Ultimates are off the Global Cooldown so pressing 6 fires instantly mid-combo!
        if (!spell.isUltimate && heroState.gcdRemaining > 0.01) return;
        if ((heroState.cooldowns[spellId] ?? 0) > 0.01) {
          setStatus(`${spell.name} is recharging...`);
          pushHud();
          return;
        }

        const stats = getStats();
        const rank = getUnlockedSpellRank(rpg.level);
        const spec = getSpellRankSpec(spell, rank);
        if (spell.isUltimate && rpg.level < (spell.unlockLevel ?? 5)) {
          setStatus(`🔒 ${spell.name} unlocks at Level ${spell.unlockLevel ?? 5}!`);
          pushHud();
          return;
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
        const morphsActive = rpg.level >= 3;
        const m2 = morphsActive ? rpg.spellMorphs.slot2 : undefined;
        const m3 = morphsActive ? rpg.spellMorphs.slot3 : undefined;
        const m5 = morphsActive ? rpg.spellMorphs.slot5 : undefined;
        const cdMorphMult = spell.hotkey === '5' && m5 === 'a' ? 0.78 : 1;
        // Ultimates keep their iconic 120s base CD (reduced by slaying foes / bosses)
        const effectiveCd = spell.isUltimate ? spec.cooldownSec : applyHasteToCooldown(spec.cooldownSec * cdMorphMult, effectiveHaste);
        const effectiveGcd = applyHasteToCooldown(GLOBAL_COOLDOWN_SEC, effectiveHaste);
        const activeMobs = activeArea.mobs.filter(isTargetable);

        if (spell.isUltimate) {
          heroState.castLunge = 0.28;
          heroState.cooldowns[spellId] = effectiveCd;
          heroState.screenShake = Math.max(heroState.screenShake, 15);
          triggerBellkeeperShockwave(heroState.x, heroState.y);
          cozyAudio.playSpell(spellId, true);

          if (spellId === 'astral_hearthstorm') {
            ultimateState = {
              spellId,
              name: spell.name,
              remainingSec: spell.durationSec ?? 10,
              totalSec: spell.durationSec ?? 10,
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
            setStatus('✦ ASTRAL HEARTHSTORM! 10s of Starfall Meteors, +35% Haste & +25% Crit!');
          } else if (spellId === 'supernova_cataclysm') {
            ultimateState = {
              spellId,
              name: spell.name,
              remainingSec: spell.durationSec ?? 10,
              totalSec: spell.durationSec ?? 10,
              pulseAccum: 0,
              color: '#ff9642',
            };
            const targetMob = activeMobs.find((m) => m.id === heroState.selectedMobId && m.alive) ?? activeMobs[0] ?? null;
            const center = targetMob ? { x: targetMob.x, y: targetMob.y } : { x: heroState.x + heroState.facing * 140, y: heroState.y };
            const offsets = [
              { x: 0, y: 0, dur: 0.36 },
              { x: -85, y: -45, dur: 0.54 },
              { x: 85, y: 45, dur: 0.72 },
            ];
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
            setStatus('🔥 SUPERNOVA CATACLYSM! 3-Meteor Barrage + 10s of 100% Crit & +40% Haste!');
          } else if (spellId === 'worldtree_titan') {
            ultimateState = {
              spellId,
              name: spell.name,
              remainingSec: spell.durationSec ?? 12,
              totalSec: spell.durationSec ?? 12,
              pulseAccum: 0.1,
              color: '#85f2a6',
            };
            const heal = Math.round(stats.maxHp * 0.5);
            heroState.hp = Math.min(stats.maxHp, heroState.hp + heal);
            heroState.poisonDebuff = null;
            heroState.slowTimer = 0;
            frogPullTimer = 0;
            spawnRing(heroState.x, heroState.y - 18, 240, 0x85f2a6, 0.65);
            spawnRing(heroState.x, heroState.y - 18, 175, 0xffe27a, 0.52);
            spawnFloatingText(heroState.x, heroState.y - 138, '🛡️ TITAN OF THE WORLDTREE!!', '#9cf7a8', true);
            spawnFloatingText(heroState.x, heroState.y - 98, `+${heal} HP · UNSTOPPABLE`, '#ffe27a', true);
            setStatus('🛡️ TITAN OF THE WORLDTREE! 12s Giant Avatar: -60% dmg, +45% Power & Briar Tempest!');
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
            setStatus('No living target in range. Press Tab or explore a dungeon portal.');
            pushHud();
            return;
          }
          if (!isWithinSpellRange(heroState, targetMob, spell)) {
            setStatus(`${spell.name} out of range (move closer).`);
            pushHud();
            return;
          }

          heroState.facing = targetMob.x >= heroState.x ? 1 : -1;
          heroState.castLunge = 0.18;
          heroState.gcdRemaining = effectiveGcd;
          heroState.gcdTotal = effectiveGcd;
          heroState.cooldowns[spellId] = effectiveCd;

          const emberMult = spell.school === 'ember' ? 1 + stats.emberBonusPct : 1;
          const critBonus = spell.hotkey === '2' && m2 === 'b' ? 0.22 : 0;
          const roll = rollSpellEffect(spell, rank, stats.power, rng, Math.min(1.0, ultCritOverride + critBonus), emberMult);
          cozyAudio.playSpell(spellId, roll.isCrit);

          if (spell.hotkey === '1') {
            shaveCooldown('2', stats.talentEffects.boltRefundSec);
            shaveCooldown('5', stats.talentEffects.finisherRefundSec);
          }
          if (spellId === 'shield_bash') {
            heroState.ironbarkWardTimer = Math.max(heroState.ironbarkWardTimer, stats.talentEffects.bashWardSec);
          }

          if (spellId === 'ember_strike' || spellId === 'oak_cleave' || spellId === 'shield_bash') {
            spawnRing(targetMob.x, targetMob.y - 24, spellId === 'shield_bash' ? 68 : 54, spellId === 'shield_bash' ? 0xffe07a : 0xff9b3d, 0.28);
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
            const launchOrb = (dmg: number, crit: boolean, offsetY = 0) => {
              const orb = new Graphics();
              orb.circle(0, 0, isDart ? 7 : 11).fill({ color: isDart ? 0xffe07a : 0xffc857, alpha: 0.96 });
              orb.circle(0, 0, isDart ? 12 : 18).fill({ color: 0xff7b29, alpha: 0.35 });
              orb.x = heroState.x;
              orb.y = heroState.y - 44 + offsetY;
              vfxLayer.addChild(orb);
              projectiles.push({
                graphic: orb,
                x: heroState.x,
                y: heroState.y - 44 + offsetY,
                targetMobId: targetMob.id,
                speed: isDart ? 690 : 580,
                amount: dmg,
                isCrit: crit,
                spellId,
              });
            };
            launchOrb(roll.amount, roll.isCrit, 0);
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
            setStatus('Select a target for Starlight Lance.');
            pushHud();
            return;
          }
          if (!isWithinSpellRange(heroState, targetMob, spell)) {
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

          const beamWidth = m5 === 'b' ? 24 : 16;
          const beamG = new Graphics();
          beamG.moveTo(startX, startY).lineTo(endX, endY).stroke({ color: 0x5cf2d6, width: beamWidth, cap: 'round', alpha: 0.35 });
          beamG.moveTo(startX, startY).lineTo(endX, endY).stroke({ color: 0xfff3ad, width: m5 === 'b' ? 9 : 6, cap: 'round', alpha: 0.95 });
          vfx.addBeam(beamG, 0.34);
          cozyAudio.playSpell(spellId, true);

          const dmgMult = m5 === 'b' ? 1.3 : 1.0;
          for (const mob of activeMobs) {
            if (!mob.alive) continue;
            const dLine = pointToSegmentDistance(mob.x, mob.y - 26, startX, startY, endX, endY);
            if (dLine <= spell.radius + (m5 === 'b' ? 18 : 0) + (mob.tier === 'actboss' ? 28 : 16)) {
              const roll = rollSpellEffect(spell, rank, stats.power, rng, ultCritOverride, dmgMult);
              mob.lanternMarkTimer = 4.5 + stats.talentEffects.markExtendSec;
              applyDamageToMob(mob, roll.amount, roll.isCrit, spellId);
              if (mob.alive) spawnFloatingText(mob.x, mob.y - 94, 'Lantern Marked!', '#7ef5e3', false);
            }
          }
        } else if (spell.targetMode === 'aoe_target') {
          const targetMob = resolveTargetMob();
          if (!targetMob) {
            setStatus(`Select a target for ${spell.name}.`);
            pushHud();
            return;
          }
          if (!isWithinSpellRange(heroState, targetMob, spell)) {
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
            (spell.hotkey === '5' && m5 === 'b' ? 1.3 : spell.hotkey === '3' && m3 === 'b' ? 1.18 : 1);
          const extraRad = stats.briarRadiusBonus + (spell.hotkey === '3' && m3 === 'b' ? 45 : spell.hotkey === '5' && m5 === 'b' ? 35 : 0);
          const effectiveRadius = spell.radius + extraRad;
          const roll = rollSpellEffect(spell, rank, stats.power, rng, ultCritOverride, emberMult);
          cozyAudio.playSpell(spellId, roll.isCrit);

          if (spellId === 'phoenix_mortar') {
            const meteor = new Graphics();
            meteor.circle(0, 0, 14).fill({ color: 0xffc857, alpha: 0.96 });
            meteor.circle(0, 0, 24).fill({ color: 0xff5a26, alpha: 0.42 });
            vfxLayer.addChild(meteor);
            mortarArcs.push({
              graphic: meteor,
              startX: heroState.x,
              startY: heroState.y - 46,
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
                startX: heroState.x,
                startY: heroState.y - 46,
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
            if (spell.hotkey === '3' && m3 === 'a' && hitCount > 0) {
              const leech = hitCount * 7;
              heroState.hp = Math.min(stats.maxHp, heroState.hp + leech);
              spawnFloatingText(heroState.x, heroState.y - 84, `+${leech}`, '#85f2a6', false);
            }
          }
        } else if (spell.targetMode === 'aoe_self') {
          const isBastion = spellId === 'bastion_slam';
          const morphRad = isBastion ? (m5 === 'b' ? 45 : 0) : m3 === 'b' ? 45 : 0;
          const morphDmgMult = isBastion
            ? (1 + stats.emberBonusPct) * (m5 === 'b' ? 1.3 : 1)
            : m3 === 'b'
              ? 1.18
              : 1;
          const effectiveRadius = spell.radius + stats.briarRadiusBonus + morphRad;
          heroState.castLunge = 0.22;
          heroState.gcdRemaining = effectiveGcd;
          heroState.gcdTotal = effectiveGcd;
          heroState.cooldowns[spellId] = effectiveCd;
          spawnRing(heroState.x, heroState.y - 12, effectiveRadius, isBastion ? 0xffc857 : 0x4cd68c, 0.45);
          if (isBastion) heroState.screenShake = Math.max(heroState.screenShake, 6);
          cozyAudio.playSpell(spellId, isBastion);

          let hitCount = 0;
          for (const mob of activeMobs) {
            if (mob.alive && distance(heroState, mob) <= effectiveRadius) {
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

          if (!isBastion && m3 === 'a' && hitCount > 0) {
            const leech = hitCount * 7;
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
          const heal = computeHeal(roll.amount, stats.maxHp);
          heroState.hp = Math.min(stats.maxHp, heroState.hp + heal);
          if (spellId === 'hearth_rally') {
            heroState.ironbarkWardTimer = 4.0 + stats.talentEffects.wardExtraSec;
            spawnFloatingText(heroState.x, heroState.y - 126, '🛡️ Ironbark Ward (-30% dmg)', '#ffe485', false);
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

        // Act 2 Rune & Chase Epic on-cast procs
        if (spell.hotkey === '5' && stats.runes.has('cinderheart')) {
          const patchG = new Graphics();
          hazardLayer.addChild(patchG);
          groundHazards.push({
            graphic: patchG,
            x: heroState.x,
            y: heroState.y,
            radius: 115,
            remainingSec: 3.0,
            tickAccum: 0.4,
            tickDamage: Math.max(10, Math.round(stats.power * 0.65)),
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
        const nextId = selectNextTabTarget(heroState, activeArea.mobs.filter(isTargetable), heroState.selectedMobId);
        heroState.selectedMobId = nextId;
        if (nextId) cozyAudio.playTargetSelect();
        else setStatus('No living enemies nearby — check Minimap or enter a Dungeon Portal!');
        pushHud();
      }

      function hearthstoneHome() {
        cozyAudio.stopMarcusRattle();
        heroState.poisonDebuff = null;
        heroState.flaskCharges = FLASK_MAX_CHARGES;
        heroState.flaskKillsTowardNext = 0;
        for (const m of activeArea.mobs) {
          m.aggroTimer = 0;
          m.rattlingTimer = 0;
          m.charge = undefined;
        }
        const homeArea: AreaId = activeAct === 2 ? 'act2_overworld' : 'overworld';
        const homePos = activeAct === 2 ? DRY_PIER_POS : CAMPFIRE_POS;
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
        setStatus(
          activeAct === 2
            ? 'Returned to The Dry Pier · Hearth Flask refilled (3/3).'
            : 'Returned to Campfire Sanctuary · Hearth Flask refilled (3/3).',
        );
        pushHud();
      }

      function teleportWaystone() {
        const isLit = activeAct === 2 ? act2WaystoneLit : waystoneLit;
        if (!isLit) return;
        cozyAudio.stopMarcusRattle();
        const overworldArea: AreaId = activeAct === 2 ? 'act2_overworld' : 'overworld';
        const wsPos = activeAct === 2 ? ACT2_WAYSTONE_POS : WAYSTONE_POS;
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
        setStatus(activeAct === 2 ? 'Fast-traveled to Drowned Causeway Waystone.' : 'Fast-traveled to Outskirts Waystone.');
        pushHud();
      }

      function resetRun(reason?: string) {
        cozyAudio.stopMarcusRattle();
        runClearRewarded = false;
        act2RunClearRewarded = false;
        shrineState = 'idle';
        shrineWaveMobIds = [];
        act2ShrineState = 'idle';
        act2ShrineWaveMobIds = [];
        openedFloodgates.clear();
        gateUnsealNotified = false;
        act2GateUnsealNotified = rpg.act2Completed;
        gateReadyNotified = false;
        finale = null;
        marcusJustFell = false;

        for (const lan of roadLanterns) lan.lit = lan.id === 'lan-1';
        for (const lan of act2RoadLanterns) lan.lit = lan.id === 'a2-lan-1';
        runSeed = createRunSeed();
        runHeroLevel = rpg.level;
        areas = createAllAreaStates(runHeroLevel, rpg.worldTier, createRng(runSeed));

        heroState.hp = getStats().maxHp;
        heroState.flaskCharges = FLASK_MAX_CHARGES;
        heroState.flaskKillsTowardNext = 0;
        heroState.poisonDebuff = null;
        ultimateState = null;
        heroState.cooldowns.astral_hearthstorm = 0;
        heroState.cooldowns.supernova_cataclysm = 0;
        heroState.cooldowns.worldtree_titan = 0;

        const homeArea: AreaId = activeAct === 2 ? 'act2_overworld' : 'overworld';
        const homePos = activeAct === 2 ? DRY_PIER_POS : CAMPFIRE_POS;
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
            `Fresh ${WORLD_TIERS[rpg.worldTier].label} Act ${activeAct} Expedition started! Overworld & all Dungeons reset.`,
        );
        persist();
        pushHud();
      }

      function setWorldTier(tier: WorldTier) {
        if (rpg.worldTier === tier) return;
        rpg.worldTier = tier;
        resetRun(`Switched to ${WORLD_TIERS[tier].badge} World Tier! All Overworld & Dungeon foes rescaled.`);
      }

      function gambleSlot(slot: GearSlot) {
        const cost = GAMBLE_SLOT_COSTS[slot];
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
        });
        heroState.lastGambledItem = rolled;
        cozyAudio.playGambleRoll();
        spawnRing(heroState.x, heroState.y - 20, 88, RARITY_META[rolled.rarity].hex, 0.5);
        receiveItem(rolled, heroState.x, heroState.y - 40);
      }

      function switchClass(classId: ClassId) {
        if (!CLASSES[classId]?.playable || rpg.classId === classId) return;
        const byClass = { ...(rpg.talentsByClass ?? {}), [rpg.classId]: rpg.talents };
        rpg.classId = classId;
        rpg.talentsByClass = byClass;
        rpg.talents = byClass[classId] ?? {};
        if (heroSprite instanceof Sprite) {
          const nextTex = getHeroTexture(classId);
          if (nextTex) heroSprite.texture = nextTex;
        }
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
        finishAct2: () => {
          rpg.act2FinaleSeen = true;
          persist();
          hearthstoneHome();
        },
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
        claimBounty: (bountyId) => {
          const { bounties, nextSeq, claimed } = replaceClaimedBounty(
            rpg.bounties,
            bountyId,
            rpg.bountyCycleSeq,
            activeAct,
          );
          if (!claimed) return;
          rpg.bounties = bounties;
          rpg.bountyCycleSeq = nextSeq;
          rpg.hearthDust += claimed.dustReward;
          cozyAudio.playChestOpen();
          grantXp(claimed.xpReward);
          if (claimed.grantsLootCache) {
            const cacheItem = generateSmartLootItem({
              itemLevel: Math.max(2, rpg.level + 1),
              classId: rpg.classId,
              tier: 'miniboss',
              actNumber: activeAct,
              magicFind: getStats().magicFind + 0.15,
              epicChanceMult: getTierCfg().epicChanceMult,
              rng,
              idSeed: `bounty-${Date.now()}-${lootSeq++}`,
              sourceLabel: 'Campfire Bounty Cache',
            });
            receiveItem(cacheItem, heroState.x, heroState.y - 40);
          }
          setStatus(`Claimed Bounty: +${claimed.dustReward} Hearth Dust & +${claimed.xpReward} XP!`);
          persist();
          pushHud();
        },
        buyCampUpgrade: (upgradeId) => {
          if (!canBuyCampUpgrade(upgradeId, rpg.campUpgrades, rpg.hearthDust)) return;
          const current = rpg.campUpgrades[upgradeId] ?? 0;
          const cost = getCampUpgradeCost(upgradeId, current);
          rpg.hearthDust -= cost;
          rpg.campUpgrades = { ...rpg.campUpgrades, [upgradeId]: current + 1 };
          heroState.hp = Math.min(getStats().maxHp, heroState.hp + 18);
          cozyAudio.playLevelUp();
          spawnRing(heroState.x, heroState.y - 20, 96, 0xffe082, 0.5);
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
          const dust = getSalvageDustValue(item);
          rpg.bag = rpg.bag.filter((i) => i.id !== itemId);
          rpg.hearthDust += dust;
          cozyAudio.playSalvage();
          setStatus(`Salvaged ${item.name} → +${dust} Hearth Dust`);
          persist();
          pushHud();
        },
        salvageJunk: () => {
          const lockSet = new Set(rpg.lockedItemIds);
          let gained = 0;
          let count = 0;
          const kept: GearItem[] = [];
          for (const item of rpg.bag) {
            if (!lockSet.has(item.id) && (item.rarity === 'common' || item.rarity === 'uncommon')) {
              gained += getSalvageDustValue(item);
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
          if (rpg.level < 3) return;
          rpg.spellMorphs = { ...rpg.spellMorphs, [slot]: choice };
          cozyAudio.playEnchant();
          setStatus('Spell-Rank Morph updated!');
          persist();
          pushHud();
        },
        resetSave: () => {
          clearRpgState();
          rpg = createDefaultSaveState();
          weather.setTea(rpg.activeTea);
          if (heroSprite instanceof Sprite && wardenTex) heroSprite.texture = wardenTex;
          heroState.lanternGlowStacks = 0;
          heroState.lastGambledItem = null;
          waystoneLit = false;
          resetRun('Fresh Hearthbound save started!');
        },
        continueFinale: () => finale && setFinale(continueFinale(finale)),
        skipFinale: () => finale && setFinale(skipFinaleToCard(finale)),
        chooseAct1Ending,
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
        levelUp: () => {
          grantXp(xpForLevel(rpg.level));
          persist();
          pushHud();
        },
        refillFlask: () => {
          heroState.flaskCharges = FLASK_MAX_CHARGES;
          heroState.flaskKillsTowardNext = 0;
          pushHud();
        },
        teleportArea: (area) => {
          if (area === 'overworld') enterArea('overworld', CAMPFIRE_POS.x + 88, CAMPFIRE_POS.y + 18);
          else if (area === 'act2_overworld') enterArea('act2_overworld', DRY_PIER_POS.x + 88, DRY_PIER_POS.y + 18);
          else if (area in ALL_INTERIOR_SPECS) {
            const spec = ALL_INTERIOR_SPECS[area as Exclude<AreaId, 'overworld' | 'act2_overworld'>];
            enterArea(spec.id, spec.spawnPos.x, spec.spawnPos.y);
          }
        },
        resetDps: () => {
          damageLog = [];
          pushHud();
        },
      });
      cleanupListeners.push(() => devConsole.dispose());

      // Input handlers
      const pressedKeys = new Set<string>();

      const onKeyDown = (e: KeyboardEvent) => {
        if (isSceneLocked()) {
          // The closing card is a choice: leave the keys to its buttons
          if (finale && getFinaleBeat(finale).id === 'card') return;
          const isSkip = e.key === 'Escape';
          const isContinue = e.code === 'Space' || e.key === 'Enter' || e.key.toLowerCase() === 'e';
          if (!isSkip && !isContinue) return;
          e.preventDefault();
          if (e.repeat) return;
          if (isSkip) bridgeRef.current?.skipFinale();
          else bridgeRef.current?.continueFinale();
          return;
        }
        if (e.key === 'F9') {
          e.preventDefault();
          devConsole.toggle();
          return;
        }
        if (e.key === 'Escape') {
          // Otherwise this same press would also close the pause dialog it just opened
          e.preventDefault();
          if (!e.repeat) escapeRef.current();
          return;
        }
        if (pausedRef.current) return;
        if (e.key === 'Tab') {
          e.preventDefault();
          tabTarget();
          return;
        }
        const lower = e.key.toLowerCase();
        if (lower === 'q') {
          useFlask();
          return;
        }
        if (lower === 'e') {
          interact();
          return;
        }
        if (lower === 'r') {
          toggleDrawerRef.current('rowan');
          return;
        }
        if (lower === 'o') {
          toggleDrawerRef.current('orin');
          return;
        }
        if (lower === 'v') {
          toggleDrawerRef.current('stash');
          return;
        }
        if (lower === 'b') {
          toggleDrawerRef.current('camp');
          return;
        }
        if (lower === 'c') {
          toggleDrawerRef.current('character');
          return;
        }
        if (lower === 'n') {
          toggleDrawerRef.current('talents');
          return;
        }
        if (lower === 'm') {
          toggleDrawerRef.current('acts');
          return;
        }
        if (lower === 'h') {
          hearthstoneHome();
          return;
        }
        if (e.code === 'Space') {
          e.preventDefault();
          if (heroState.hopCooldown <= 0) {
            const st = getStats();
            heroState.hopTimer = 0.28;
            heroState.slowTimer = 0;
            heroState.hopCooldown = 1.05 * st.hopCooldownMult;
            cozyAudio.playHop();
            spawnRing(heroState.x, heroState.y, 34, 0xdff2d8, 0.25);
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
          }
          return;
        }
        const activeSpells = getSpellsForClass(rpg.classId);
        const matchedSpell = activeSpells.find(
          (s) => s.hotkey === e.key || e.code === `Digit${s.hotkey}` || e.code === `Numpad${s.hotkey}`,
        );
        if (matchedSpell) {
          e.preventDefault();
          castSpell(matchedSpell.id);
          return;
        }
        pressedKeys.add(lower);
      };

      const onKeyUp = (e: KeyboardEvent) => {
        pressedKeys.delete(e.key.toLowerCase());
      };

      const onContextMenu = (e: MouseEvent) => {
        e.preventDefault();
        const rect = pixiApp.canvas.getBoundingClientRect();
        const worldX = e.clientX - rect.left - world.x;
        const worldY = e.clientY - rect.top - world.y;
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

      const onResize = () => weather.resize(pixiApp.screen.width, pixiApp.screen.height);

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', onResize);
      pixiApp.canvas.addEventListener('contextmenu', onContextMenu);
      cleanupListeners.push(
        () => window.removeEventListener('keydown', onKeyDown),
        () => window.removeEventListener('keyup', onKeyUp),
        () => window.removeEventListener('resize', onResize),
        () => pixiApp.canvas.removeEventListener('contextmenu', onContextMenu),
      );

      let hudSyncAccum = 0;
      function pushHud() {
        const stats = getStats();
        const allRunMobs = getActRunMobs(areas, activeAct).filter(countsForRun);
        const areaActiveMobs = activeArea.mobs.filter(isMobActiveForTea);
        const slain = allRunMobs.filter((m) => !m.alive).length;
        const actBoss = allRunMobs.find((m) => m.kind === (activeAct === 2 ? 'bellkeeper_sentinel' : 'marcus_rattlesnake'));
        const targetMob = areaActiveMobs.find((m) => m.id === heroState.selectedMobId && m.alive) ?? null;
        const now = gameMs();
        const dpsMeter = computeDpsMeterSnapshot(damageLog, now, 6000);
        const bannerActive =
          heroState.recentLootBanner && now - heroState.recentLootBanner.timestamp < 4500
            ? heroState.recentLootBanner
            : null;
        const areaBanner =
          heroState.areaBanner && now - heroState.areaBanner.timestamp < 3200
            ? heroState.areaBanner
            : null;

        const rattleTel = telegraphs.find((t) => t.data.isRattleEnrage);
        const bossWarning = rattleTel
          ? {
              title: '🐍 MARCUS DE RATTLESNAKE IS RATTLING!',
              subtitle: 'GET OUT OF THE CIRCLE OR TAKE 50% HP DAMAGE!',
              remainingSec: Math.max(0, rattleTel.data.duration - rattleTel.data.elapsed),
              totalSec: rattleTel.data.duration,
            }
          : null;

        const bossCandidate =
          areaActiveMobs.find((m) => m.alive && m.tier === 'actboss') ??
          areaActiveMobs.find(
            (m) => m.alive && !m.asleep && m.tier === 'miniboss' && !isBehindSeal(m) && (m.aggroTimer > 0 || m.hp < m.maxHp || distance(heroState, m) < 420),
          ) ??
          null;

        const activeBossBar = bossCandidate
          ? {
              name: `${bossCandidate.tier === 'actboss' ? '☠ ' : '★ '}${bossCandidate.name}`,
              subtitle: bossCandidate.enraged
                ? '🔥 FURIOUS: faster, but takes more damage'
                : bossCandidate.scattered
                  ? '💧 SPLIT: pop the slimelings before they reach him'
                  : (bossCandidate.overheatedTimer ?? 0) > 0
                    ? '🔥 OVERHEATED: takes bonus burn damage!'
                    : (bossCandidate.shellTimer ?? 0) > 0
                      ? '🛡️ JEWELED SHELL: -65% damage taken!'
                      : bossCandidate.kind === 'clockwork_mosskeeper' && bossCandidate.plated !== false
                        ? '⚙️ PLATED (-40% dmg): lure onto a Steam Valve!'
                        : bossCandidate.kind === 'bellkeeper_sentinel' &&
                            areaActiveMobs.some((m) => m.kind === 'chime_pylon' && m.alive)
                          ? '🔔 PYLON SHIELD (-50% dmg): shatter the Chime Pylons!'
                          : bossCandidate.dazed
                            ? '💫 DAZED: takes 50% more damage!'
                            : bossCandidate.affix ?? `Lv ${bossCandidate.level} Boss`,
              hp: Math.ceil(bossCandidate.hp),
              maxHp: bossCandidate.maxHp,
              phase: bossCandidate.bossPhase ?? 1,
            }
          : null;

        const closedSeal = getClosedSeal();
        const quest = closedSeal
          ? {
              ...getQuestState(),
              objective: `Break the ${closedSeal.label}: ${closedSeal.slain}/${closedSeal.required} foes defeated${
                closedSeal.guarded ? ' · 🐻 Beat Old Grumblepaw' : ''
              }`,
            }
          : getQuestState();
        const dims = getAreaDimensions(currentArea);

        const minimapBlips: MinimapBlip[] = [
          ...(currentArea === 'overworld'
            ? [
                { x: CAMPFIRE_POS.x, y: CAMPFIRE_POS.y, kind: 'campfire' as const },
                { x: WAYSTONE_POS.x, y: WAYSTONE_POS.y, kind: 'waystone' as const },
                ...(shrineState !== 'done'
                  ? [{ x: BRAZIER_SHRINE_POS.x, y: BRAZIER_SHRINE_POS.y, kind: 'shrine' as const }]
                  : []),
              ]
            : currentArea === 'act2_overworld'
              ? [
                  { x: DRY_PIER_POS.x, y: DRY_PIER_POS.y, kind: 'campfire' as const },
                  { x: ACT2_WAYSTONE_POS.x, y: ACT2_WAYSTONE_POS.y, kind: 'waystone' as const },
                  ...(act2ShrineState !== 'done'
                    ? [{ x: BELL_SHRINE_POS.x, y: BELL_SHRINE_POS.y, kind: 'shrine' as const }]
                    : []),
                  ...ACT2_FLOODGATES.filter((fg) => !openedFloodgates.has(fg.id)).map((fg) => ({
                    x: fg.x,
                    y: fg.y,
                    kind: 'shrine' as const,
                  })),
                ]
              : []),
          ...activeArea.portals.map((p) => ({ x: p.x, y: p.y, kind: 'portal' as const })),
          ...activeArea.herbs.filter((h) => h.available).map((h) => ({ x: h.x, y: h.y, kind: 'herb' as const })),
          ...activeArea.chests.filter((c) => !c.opened).map((c) => ({ x: c.x, y: c.y, kind: 'chest' as const })),
          ...groundLoots.map((l) => ({ x: l.entity.x, y: l.entity.y, kind: 'loot' as const })),
          ...areaActiveMobs
            .filter((m) => m.alive && !m.isDummy)
            .map((m) => ({
              x: m.x,
              y: m.y,
              kind: (m.tier === 'actboss' ? 'actboss' : m.tier === 'miniboss' ? 'miniboss' : 'mob') as MinimapBlip['kind'],
            })),
          { x: heroState.x, y: heroState.y, kind: 'hero' },
        ];

        const areaName =
          currentArea === 'overworld'
            ? 'Misty Pinewood'
            : currentArea === 'act2_overworld'
              ? 'Sunken Lantern Ruins'
              : ALL_INTERIOR_SPECS[currentArea].name;

        hudCallbackRef.current({
          name: CLASSES[rpg.classId].name,
          classId: rpg.classId,
          worldTier: rpg.worldTier,
          currentArea,
          areaName,
          areaWidth: dims.width,
          areaHeight: dims.height,
          actNumber: activeAct,
          actName: activeAct === 2 ? 'Sunken Lantern Ruins' : 'Misty Pinewood',
          subZoneName:
            currentArea === 'overworld'
              ? getSubZoneName(heroState)
              : currentArea === 'act2_overworld'
                ? getAct2SubZoneName(heroState)
                : ALL_INTERIOR_SPECS[currentArea].name,
          activeTea: rpg.activeTea,
          level: rpg.level,
          xp: rpg.xp,
          xpToNext: xpForLevel(rpg.level),
          hp: Math.min(stats.maxHp, Math.round(heroState.hp)),
          maxHp: stats.maxHp,
          flaskCharges: heroState.flaskCharges,
          flaskMaxCharges: FLASK_MAX_CHARGES,
          flaskKillsTowardNext: heroState.flaskKillsTowardNext,
          hearthDust: rpg.hearthDust,
          sunkenBrass: rpg.sunkenBrass,
          runesOwned: { ...rpg.runesOwned },
          floodgatesOpened: openedFloodgates.size,
          lanternGlowStacks: heroState.lanternGlowStacks,
          magicFindPct: Math.round(stats.magicFind * 100),
          unspentTalents: getUnspentTalentPoints(rpg, rpg.talents),
          claimableBounties: countClaimableBounties(rpg.bounties),
          bagCount: rpg.bag.length,
          bagMax: BAG_MAX,
          equipped: { ...rpg.equipped },
          bag: [...rpg.bag],
          stash: [...rpg.stash],
          stashMax: STASH_MAX,
          lockedItemIds: [...rpg.lockedItemIds],
          dpsMeter,
          talents: { ...rpg.talents },
          spellMorphs: { ...rpg.spellMorphs },
          campUpgrades: { ...rpg.campUpgrades },
          bounties: [...rpg.bounties],
          codex: { ...rpg.codex },
          runProgress: {
            slain,
            total: allRunMobs.length,
            marcusAlive: Boolean(actBoss?.alive),
            cleared: allRunMobs.length > 0 && slain === allRunMobs.length,
          },
          quest,
          shrineActive:
            activeAct === 2
              ? act2ShrineState === 'wave1'
                ? { wave: 1, totalWaves: 2 }
                : act2ShrineState === 'wave2'
                  ? { wave: 2, totalWaves: 2 }
                  : null
              : shrineState === 'wave1'
                ? { wave: 1, totalWaves: 2 }
                : shrineState === 'wave2'
                  ? { wave: 2, totalWaves: 2 }
                  : null,
          act1Completed: rpg.act1Completed,
          act2Completed: rpg.act2Completed,
          act2FinaleSeen: rpg.act2FinaleSeen,
          interactPrompt: findNearestInteractable(),
          areaBanner,
          activeBossBar,
          lastGambledItem: heroState.lastGambledItem,
          poisonDebuff: heroState.poisonDebuff
            ? {
                stacks: heroState.poisonDebuff.stacks,
                remainingSec: heroState.poisonDebuff.remainingSec,
                sourceName: heroState.poisonDebuff.sourceName,
              }
            : null,
          bossWarning,
          minimapBlips,
          stats: {
            power: stats.power,
            vitality: stats.vitality,
            critPct: Math.round(stats.critChance * 100),
            hastePct: Math.round(stats.haste * 100),
            moveSpeedPct: Math.round(stats.moveSpeedBonus * 100),
            magicFindPct: Math.round(stats.magicFind * 100),
          },
          unlockedSpellRank: getUnlockedSpellRank(rpg.level),
          gcdRemaining: heroState.gcdRemaining,
          gcdTotal: heroState.gcdTotal,
          cooldowns: { ...heroState.cooldowns },
          activeUltimate: ultimateState
            ? {
                spellId: ultimateState.spellId,
                name: ultimateState.name,
                remainingSec: ultimateState.remainingSec,
                totalSec: ultimateState.totalSec,
                color: ultimateState.color,
              }
            : null,
          target: targetMob
            ? {
                id: targetMob.id,
                name: targetMob.name,
                affix: targetMob.affix,
                level: targetMob.level,
                isElite: targetMob.isElite,
                tier: targetMob.tier,
                hp: Math.ceil(targetMob.hp),
                maxHp: targetMob.maxHp,
                distance: Math.round(distance(heroState, targetMob)),
                marked: (targetMob.lanternMarkTimer ?? 0) > 0,
              }
            : null,
          recentLootBanner: bannerActive,
          finale: finale
            ? {
                beat: getFinaleBeat(finale).id,
                locked: isFinaleLocked(finale),
                totalKills: rpg.totalKills,
                epicsFound: rpg.codex.discoveredEpics.length,
                epicsTotal: ACT1_CHASE_EPICS.length,
              }
            : null,
          statusMessage: heroState.statusMessage,
        });
      }

      // Mount initial Overworld scene (respecting saved activeAct)
      if (activeAct === 2) {
        enterArea('act2_overworld', DRY_PIER_POS.x + 88, DRY_PIER_POS.y + 18, { silent: true });
      } else {
        enterArea('overworld', heroState.x, heroState.y, { silent: true });
      }
      // Covers quitting with only temporary ambush foes left: they don't return, so the run may now be clear
      if (savedRun) checkRunClear();


      pixiApp.ticker.add((ticker) => {
        if (pausedRef.current) {
          // A key let go while paused, or in another tab, must not leave the hero walking
          pressedKeys.clear();
          return;
        }
        const dt = Math.min(ticker.deltaMS / 1000, 0.05);
        elapsed += dt;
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
            : '🔒 Sealed Serpent Gate\n(2 Hearth Shards + 20 foes)';
          worldVisuals.waystoneGlow.visible = waystoneLit;
          worldVisuals.waystoneLabel.text = waystoneLit
            ? '✦ Outskirts Waystone (Lit — Fast Travel Ready!)'
            : '✦ Outskirts Waystone (Walk near to light)';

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
          if (distCamp < 115) {
            if (heroState.flaskCharges < FLASK_MAX_CHARGES) {
              heroState.flaskCharges = FLASK_MAX_CHARGES;
              heroState.flaskKillsTowardNext = 0;
              spawnFloatingText(heroState.x, heroState.y - 106, '🧪 Flask Refilled (3/3)', '#7ef5e3', false);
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

          cozyAudio.updateAmbient(distCamp, rpg.activeTea, false);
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
          if (distPier < 140) {
            if (heroState.flaskCharges < FLASK_MAX_CHARGES) {
              heroState.flaskCharges = FLASK_MAX_CHARGES;
              heroState.flaskKillsTowardNext = 0;
              spawnFloatingText(heroState.x, heroState.y - 106, '🧪 Flask Refilled (3/3)', '#7ef5e3', false);
            }
            if (heroState.hp < stats.maxHp) {
              heroState.campfireHealAccum += dt;
              if (heroState.campfireHealAccum >= 1.0) {
                heroState.campfireHealAccum = 0;
                const heal = Math.max(8, Math.round(stats.maxHp * 0.08));
                heroState.hp = Math.min(stats.maxHp, heroState.hp + heal);
                spawnFloatingText(heroState.x, heroState.y - 84, `+${heal}`, '#ffe082', false);
              }
            }
          } else {
            heroState.campfireHealAccum = 0;
          }

          // Keep ambient water shimmer within Act 2 world bounds
          if (ACT2_HEIGHT > 0) cozyAudio.updateAmbient(distPier, rpg.activeTea, false);
        } else if (interiorVisuals) {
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

            if (phase < 0.65) {
              g.circle(trap.x, trap.y, 18)
                .fill({ color: 0x2a5c3d, alpha: 0.72 })
                .stroke({ color: 0x62e896, width: 1.5, alpha: 0.4 });
            } else {
              const warnPct = (phase - 0.65) / 0.35;
              g.circle(trap.x, trap.y, trap.radius)
                .fill({ color: 0x5be083, alpha: 0.12 + warnPct * 0.2 })
                .stroke({ color: 0xa6ff96, width: 2.5, alpha: 0.85 });
              g.circle(trap.x, trap.y, trap.radius * warnPct).fill({ color: 0x6ef096, alpha: 0.24 });
            }

            if (phase >= 0.94 && sporeTrapBursted.get(trap.id) !== cycleIdx) {
              sporeTrapBursted.set(trap.id, cycleIdx);
              const isSteamValve = currentArea === 'clockwork_cistern';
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
          if (currentArea === 'mire_grotto') {
            grottoVignette.visible = true;
            grottoVignette.clear();
            const sw = pixiApp.screen.width;
            const sh = pixiApp.screen.height;
            const hx = heroState.x + world.x;
            const hy = heroState.y - 26 + world.y;
            grottoVignette.rect(0, 0, sw, sh).fill({ color: 0x050e11, alpha: 0.48 });
            grottoVignette.circle(hx, hy, 250).cut();
            grottoVignette.circle(hx, hy, 250).stroke({ color: 0x6ef096, width: 3, alpha: 0.25 });
          } else {
            grottoVignette.visible = false;
          }

          cozyAudio.updateAmbient(9999, rpg.activeTea, true);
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
        cozyAudio.updateMusic({
          distToCampfire: distance(heroState, activeAct === 2 ? DRY_PIER_POS : CAMPFIRE_POS),
          inDungeon: !isOverworldArea(currentArea),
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

        // Timers
        overdriveTimer = Math.max(0, overdriveTimer - dt);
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
              ultimateState.pulseAccum = 0.8;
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
                  leavesNoPatch: true,
                });
              }
            } else if (ultimateState.spellId === 'worldtree_titan') {
              ultimateState.pulseAccum = 0.7;
              spawnRing(heroState.x, heroState.y - 16, 230, 0x85f2a6, 0.36);
              const pulseDmg = getTitanPulseDamage(stats.power, rank);
              for (const mob of activeMobsNow) {
                if (mob.alive && distance(heroState, mob) <= 230) {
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
        lastLightCooldown = Math.max(0, lastLightCooldown - dt);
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
        if (heroState.statusTimer > 0) {
          heroState.statusTimer -= dt;
          if (heroState.statusTimer <= 0) heroState.statusMessage = null;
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
        if (pressedKeys.has('w') || pressedKeys.has('arrowup')) iy -= 1;
        if (pressedKeys.has('s') || pressedKeys.has('arrowdown')) iy += 1;
        if (pressedKeys.has('a') || pressedKeys.has('arrowleft')) ix -= 1;
        if (pressedKeys.has('d') || pressedKeys.has('arrowright')) ix += 1;

        const speedMult =
          (1 + stats.moveSpeedBonus) *
          devTuning.speedMult *
          (overdriveTimer > 0 ? 1.15 : 1) *
          (ultimateState?.spellId === 'astral_hearthstorm' ? 1.2 : 1);
        heroState.slowTimer = Math.max(0, heroState.slowTimer - dt);
        const wadingWater =
          currentArea === 'act2_overworld' &&
          heroState.hopTimer <= 0 &&
          !stats.runes.has('tideglass') &&
          !stats.passives.has('mirehopper_leap') &&
          isInShallowWater(heroState, openedFloodgates);
        const slowMult = (heroState.slowTimer > 0 ? HERO_SLOW_MULT : 1) * (wadingWater ? 0.68 : 1);
        const baseSpeed = (heroState.hopTimer > 0 ? 355 : 225) * speedMult * slowMult;
        let moving = false;

        const prevX = heroState.x;
        const prevY = heroState.y;
        let nextX = prevX;
        let nextY = prevY;

        if (ix !== 0 || iy !== 0) {
          heroState.moveTarget = null;
          moveMarker.visible = false;
          const len = Math.hypot(ix, iy);
          nextX += (ix / len) * baseSpeed * dt;
          nextY += (iy / len) * baseSpeed * dt;
          if (ix !== 0) heroState.facing = ix > 0 ? 1 : -1;
          moving = true;
        } else if (heroState.moveTarget) {
          const dx = heroState.moveTarget.x - prevX;
          const dy = heroState.moveTarget.y - prevY;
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
            touchSerpentGate();
          }
        } else if (currentArea === 'act2_overworld') {
          const resolved = resolveAct2WorldPosition({ x: nextX, y: nextY }, { x: prevX, y: prevY }, liveQuest.gateUnsealed);
          heroState.x = resolved.x;
          heroState.y = resolved.y;
          gateBlockToastCd = Math.max(0, gateBlockToastCd - dt);
          if (resolved.blockedByGate && gateBlockToastCd <= 0) {
            gateBlockToastCd = 2.4;
            cozyAudio.playTelegraphWarn();
            setStatus(`🔒 Sealed Belfry Gate! Claim all 3 Bell Seals in Cistern, Grotto & Scriptorium (${liveQuest.miniBossesSlain}/3).`);
            spawnRing(BELFRY_GATE_X, heroState.y, 48, 0x6ff5dd, 0.35);
          }
        } else {
          const closedSeal = getClosedSeal();
          const resolved = resolveInteriorPosition({ x: nextX, y: nextY }, ALL_INTERIOR_SPECS[currentArea], closedSeal?.x);
          heroState.x = resolved.x;
          heroState.y = resolved.y;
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

        for (const chest of activeArea.chests) {
          const vis = chestVisuals.get(chest.id);
          if (!vis) continue;
          vis.visible = !chest.opened;
          if (!chest.opened && distance(heroState, chest) < 42) openChest(chest.id);
        }

        // Ground loot pickup (Lantern Owl widens magnet!)
        const lootPickupRadius = 46 + stats.owlRank * 45;
        for (let i = groundLoots.length - 1; i >= 0; i--) {
          const g = groundLoots[i];
          g.entity.age += dt;
          g.beam.alpha = 0.8 + 0.25 * Math.sin(elapsed * 5 + i);
          if (!isSceneLocked() && g.entity.age > 0.45 && distance(heroState, g.entity) < lootPickupRadius) {
            pickupGroundLoot(g.entity.id);
          }
        }

        // Orbiting Lantern Owl Companion
        if (stats.owlRank > 0) {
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
        const lungeScale = heroState.castLunge > 0 ? Math.sin((heroState.castLunge / 0.18) * Math.PI) * 0.1 : 0;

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
        if (heroSprite instanceof Sprite) {
          heroSprite.tint =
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
        }

        // Smooth camera follow clamped cleanly to active area dimensions
        const finaleFocus = finale && getFinaleCameraFocus(finale);
        const focus = finaleFocus ?? heroState;
        const dims = getAreaDimensions(currentArea);
        const halfW = pixiApp.screen.width * 0.5;
        const halfH = pixiApp.screen.height * 0.5;
        const desiredCamX = dims.width <= pixiApp.screen.width ? dims.width * 0.5 : Math.max(halfW, Math.min(dims.width - halfW, focus.x));
        const desiredCamY = dims.height <= pixiApp.screen.height ? dims.height * 0.5 : Math.max(halfH, Math.min(dims.height - halfH, focus.y));
        const follow = finaleFocus ? 1 : Math.min(1, dt * 7.5);
        camera.x += (desiredCamX - camera.x) * follow;
        camera.y += (desiredCamY - camera.y) * follow;

        const shakeX = heroState.screenShake > 0 ? (Math.random() - 0.5) * heroState.screenShake * 2 : 0;
        const shakeY = heroState.screenShake > 0 ? (Math.random() - 0.5) * heroState.screenShake * 2 : 0;
        world.x = Math.round(halfW - camera.x + shakeX);
        world.y = Math.round(halfH - camera.y + shakeY);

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
            .fill({ color: 0xff7326, alpha: Math.min(0.32, hz.remainingSec * 0.16) })
            .stroke({ color: 0xffd15c, width: 2, alpha: Math.min(0.75, hz.remainingSec * 0.4) });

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
              else hitByGroundAttack(finalDmg, t.data.label);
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
          if (step.touchesHero) {
            if (heroState.hopTimer > 0.05) spawnFloatingText(heroState.x, heroState.y - 96, 'Hopped it!', '#85f2a6', false);
            else hitByGroundAttack(pending.damage, pending.label);
          }
        }

        // Update Mobs (Proximity Pack Aggro + World Tier Scaling + Heroic Affixes!)
        let selectedMob: MobEntity | null = null;
        heroFell = false;
        const heroInWild =
          currentArea === 'overworld'
            ? distance(heroState, CAMPFIRE_POS) > SANCTUARY_RADIUS
            : currentArea === 'act2_overworld'
              ? distance(heroState, DRY_PIER_POS) > 290
              : true;
        const closedSealBossId = getClosedSeal()?.bossId;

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
          const showNameplate = !isSceneLocked();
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
            if (mob.id === heroState.selectedMobId) selectedMob = mob;
            continue;
          }

          mob.wanderPhase += dt * (mob.isElite ? 0.65 : 1.0);
          mob.x += mob.knockVx * dt;
          mob.y += mob.knockVy * dt;
          mob.knockVx *= Math.pow(0.002, dt);
          mob.knockVy *= Math.pow(0.002, dt);

          const distToHero = distance(mob, heroState);
          const distFromHome = distance(mob, { x: mob.homeX, y: mob.homeY });

          // Proximity Pack Aggro outside Campfire Sanctuary
          const movement = getMobMovement(mob.kind);
          if (mob.asleep && distToHero < BEAR_WAKE_RADIUS) wakeBear(mob);
          const strayed = distFromHome > 60;
          const sealed = mob.id === closedSealBossId;
          if (heroInWild && distToHero < movement.aggroRadius && mob.aggroTimer <= 0 && !strayed && !sealed && !mob.asleep) {
            alertMob(mob, 9.0);
            for (const buddy of activeArea.mobs) {
              if (buddy.alive && isMobActiveForTea(buddy) && buddy.id !== mob.id && buddy.aggroTimer <= 0 && distance(mob, buddy) <= PACK_LINK_RADIUS) {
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
          const pastLeash = currentArea !== 'marcus_sanctum' && currentArea !== 'sunken_belfry' && distFromHome > getLeashRadius(mob.kind);
          const atSanctuary =
            (currentArea === 'overworld' && distance(mob, CAMPFIRE_POS) < SANCTUARY_RADIUS) ||
            (currentArea === 'act2_overworld' && distance(mob, DRY_PIER_POS) < 280);
          if (sealed || ((pastLeash || atSanctuary) && !mob.charge)) {
            mob.aggroTimer = 0;
            mob.rattlingTimer = 0;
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
          const isStaggered = (mob.staggerTimer ?? 0) > 0;
          if (mob.braceTimer) mob.braceTimer = Math.max(0, mob.braceTimer - dt);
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
            mob.x = step.position.x;
            mob.y = step.position.y;
            mob.charge = step.done ? undefined : step.charge;
            if (step.charge.rush) {
              if (!step.done) drawRushLane(bossHazards, step.charge);
              if (isInRushPath(step.charge, mob, heroState) && heroState.hopTimer <= 0.05) {
                if (mob.charge) mob.charge = { ...step.charge, rush: { ...step.charge.rush, struck: true } };
                heroState.slowTimer = 1;
                const { damage, label } = step.charge.rush;
                hitByGroundAttack(Math.round(computeBossDamage(mob, damage, rpg.worldTier) * tierCfg.groundAttackMult), label);
                if (heroFell) break;
              }
              if (step.done && step.charge.rush.crashes) dazeFromCrash(mob);
              else if (step.done && mob.kind === 'gilded_dredge_crab' && (mob.chainedCharges ?? 0) > 0) {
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
              const spec = getMobCharge(mob);
              if (spec && (mob.chainedCharges ?? 0) > 0) {
                mob.chainedCharges = (mob.chainedCharges ?? 0) - 1;
                startCharge(mob, spec);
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
          } else if (isRattling) {
            mob.rattlingTimer = Math.max(0, (mob.rattlingTimer ?? 0) - dt);
            heroState.screenShake = Math.max(heroState.screenShake, 2.2);
          } else if (mob.aggroTimer > 0) {
            mob.aggroTimer = Math.max(0, mob.aggroTimer - dt);
            if (distToHero > movement.standoff) {
              const speed = movement.chaseSpeed * (mob.enraged ? BADGER_RAGE.speedMult : mob.heroicAffix === 'swift' ? 1.25 : 1);
              const push = getSeparationPush(
                mob,
                activeArea.mobs.filter((o) => o !== mob && o.alive && o.aggroTimer > 0),
              );
              const dirX = (heroState.x - mob.x) / distToHero + push.x;
              const dirY = (heroState.y - mob.y) / distToHero + push.y;
              const len = Math.max(1, Math.hypot(dirX, dirY));
              const next = resolveMobPosition(
                { x: mob.x + (dirX / len) * speed * dt, y: mob.y + (dirY / len) * speed * dt },
                mob,
              );
              mob.x = next.x;
              mob.y = next.y;
            }

            mob.attackCooldown -= dt;
            const dmgScale = tierCfg.dmgMult;

            const marcusPhase = MARCUS_PHASES[mob.bossPhase ?? 1];
            if (mob.kind === 'marcus_rattlesnake' && mob.attackCooldown <= 0 && distToHero < 480) {
              mob.attackCooldown = marcusPhase.spitCooldownSec * tierCfg.bossTempo;
              if (distToHero <= 96) {
                damageHero(computeBossDamage(mob, 34, rpg.worldTier, { melee: true }), mob.name);
                poisonHero(mob.name);
                cozyAudio.playPoisonHiss();
                spawnFloatingText(heroState.x, heroState.y - 102, '☠ Poisoned!', '#89f062', false);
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
                    vx: offset !== 0 ? Math.cos(baseAng + offset) * 320 : undefined,
                    vy: offset !== 0 ? Math.sin(baseAng + offset) * 320 : undefined,
                    lifeSec: offset !== 0 ? 1.35 : undefined,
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
                  appliesVenom: mob.heroicAffix === 'venomous',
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
                amount: Math.round(getRegularMobHit(mob.level) * 0.92 * dmgScale),
                isCrit: false,
                sourceName: mob.name,
              });
            } else if ((mob.kind === 'archivist_veyra' || mob.kind === 'veyra_illusion') && mob.attackCooldown <= 0 && distToHero < 420) {
              mob.attackCooldown = mob.kind === 'archivist_veyra' ? 2.4 * tierCfg.bossTempo : 3.2;
              const baseAng = Math.atan2(heroState.y - 36 - (mob.y - 52), heroState.x - mob.x);
              const spreads = mob.kind === 'archivist_veyra' ? [-0.24, 0, 0.24] : [0];
              for (const sp of spreads) {
                const orb = new Graphics();
                orb.circle(0, 0, 8).fill({ color: mob.kind === 'veyra_illusion' ? 0xffe27a : 0x9b8cff, alpha: 0.95 });
                orb.x = mob.x;
                orb.y = mob.y - 52;
                vfxLayer.addChild(orb);
                projectiles.push({
                  graphic: orb,
                  x: mob.x,
                  y: mob.y - 52,
                  vx: Math.cos(baseAng + sp) * 290,
                  vy: Math.sin(baseAng + sp) * 290,
                  lifeSec: 1.5,
                  targetHero: true,
                  speed: 290,
                  amount: Math.round(computeBossDamage(mob, ACT2_BOSS_DAMAGE[mob.kind].special, rpg.worldTier) * tierCfg.volleyMult),
                  isCrit: false,
                  sourceName: mob.name,
                });
              }
            } else if (mob.kind === 'chime_pylon') {
              // Stationary resonance crystal: shields Bellkeeper until shattered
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
                amount: Math.round(getRegularMobHit(mob.level) * 0.85 * dmgScale),
                isCrit: false,
                appliesVenom: mob.heroicAffix === 'venomous',
                sourceName: mob.name,
              });
            } else if ((mob.kind === 'pine_viper' || mob.kind === 'rattling_hatchling') && distToHero <= 82 && mob.attackCooldown <= 0) {
              mob.attackCooldown = mob.kind === 'rattling_hatchling' ? 1.75 : 2.1;
              damageHero(
                Math.round(getRegularMobHit(mob.level) * (mob.kind === 'rattling_hatchling' ? 0.5 : 0.75) * dmgScale),
                mob.name,
              );
              if (!heroState.poisonDebuff || heroState.poisonDebuff.stacks < 2) {
                poisonHero(mob.name);
                cozyAudio.playPoisonHiss();
              }
            } else if (distToHero <= 78 && mob.attackCooldown <= 0) {
              mob.attackCooldown = mob.isElite ? 2.1 : mob.kind === 'honey_badger_kit' ? 1.3 : 1.9;
              damageHero(
                mob.isElite
                  ? computeBossDamage(mob, getBossMelee(mob.kind), rpg.worldTier, { melee: true })
                  : Math.round(getRegularMobHit(mob.level) * (mob.kind === 'honey_badger_kit' ? 0.4 : 1) * dmgScale),
                mob.name,
              );
              if (mob.heroicAffix === 'venomous') {
                poisonHero(mob.name);
                cozyAudio.playPoisonHiss();
              }
            }

            // Specials + Heroic Ember-Ringed affix
            if (heroFell) break;

            const chargeSpec = getMobCharge(mob);
            if (mob.kind === 'marcus_rattlesnake') {
              mob.specialCooldown -= dt;
              mob.phaseMoveCooldown = (mob.phaseMoveCooldown ?? marcusPhase.moveCooldownSec) - dt;
              if (mob.phaseMoveCooldown <= 0 && mob.specialCooldown > 1.5) {
                mob.phaseMoveCooldown = marcusPhase.moveCooldownSec * tierCfg.bossTempo;
                if (mob.bossPhase === 3) {
                  mob.chainedCharges = tierCfg.chargeChain - 1;
                  startCharge(mob, MARCUS_LUNGE);
                } else {
                  const aim = leadTarget(heroState, { x: heroState.vx, y: heroState.vy }, VENOM_RAIN_DURATION_SEC * 0.7);
                  for (const [i, spot] of getVenomRainSpots(aim, rng() * Math.PI).entries()) {
                    spawnBossTelegraph({
                      mob,
                      x: spot.x,
                      y: spot.y,
                      radius: VENOM_RAIN_RADIUS,
                      duration: VENOM_RAIN_DURATION_SEC,
                      damage: computeBossDamage(mob, VENOM_RAIN_DAMAGE, rpg.worldTier),
                      tracksHero: i === 0,
                      label: 'Venom Rain',
                      color: 0x7df562,
                    });
                  }
                }
              } else if (mob.specialCooldown <= 0 && distToHero < 480) {
                mob.specialCooldown = marcusPhase.rattleCooldownSec * tierCfg.bossTempo;
                mob.rattlingTimer = MARCUS_RATTLE_DURATION_SEC;
                spawnBossTelegraph({
                  mob,
                  x: mob.x,
                  y: mob.y,
                  radius: getMarcusRattleRadius(rpg.worldTier),
                  duration: MARCUS_RATTLE_DURATION_SEC,
                  damage: computeMarcusRattleSlamDamage(stats.maxHp),
                  maxHpPctDamage: 0.5,
                  followSource: true,
                  isRattleEnrage: true,
                  label: "Marcus's Enrage Rattle",
                  color: 0xff3d3d,
                });
                spawnFloatingText(mob.x, mob.y - 145, 'RATTLING! RUN!!', '#ffdf66', true);
              }
            } else if (mob.kind === 'hollow_stalker') {
              mob.specialCooldown -= dt;
              if (mob.specialCooldown <= 0 && distToHero < 320) {
                mob.specialCooldown = 5.0;
                spawnBossTelegraph({
                  mob,
                  x: heroState.x,
                  y: heroState.y,
                  radius: 92,
                  duration: 1.3,
                  damage: computeBossDamage(mob, 40, rpg.worldTier),
                  label: 'Lantern Eclipse Ring',
                  color: 0xc97dff,
                });
              }
            } else if (mob.kind === 'clockwork_mosskeeper') {
              mob.specialCooldown -= dt;
              if (mob.specialCooldown <= 0 && distToHero < 360) {
                mob.specialCooldown = 4.6 * tierCfg.bossTempo;
                if (takeSecondMove(mob)) {
                  strikeGround(mob, planCogBurst(mob, rpg.worldTier), {
                    damage: ACT2_BOSS_DAMAGE.clockwork_mosskeeper.special,
                    label: 'Cogwheel Burst',
                    color: 0xffae52,
                  });
                  spawnFloatingText(mob.x, mob.y - 125, '⚙️ COGWHEEL! OUT, THEN IN!', '#ffcf8a', true);
                } else spawnBossTelegraph({
                  mob,
                  x: heroState.x,
                  y: heroState.y,
                  radius: 105,
                  duration: 1.35,
                  damage: computeBossDamage(mob, ACT2_BOSS_DAMAGE.clockwork_mosskeeper.special, rpg.worldTier),
                  slowSec: 1.0,
                  label: 'Clockwork Steam Stomp',
                  color: 0xffae52,
                });
              }
            } else if (mob.kind === 'mire_lantern_frog') {
              mob.specialCooldown -= dt;
              const ready = mob.specialCooldown <= 0 && distToHero < FROG_TONGUE_RANGE;
              if (ready) mob.specialCooldown = 5.2 * tierCfg.bossTempo;
              if (ready && takeSecondMove(mob)) {
                mob.chainedCharges = tierCfg.chargeChain - 1;
                startCharge(mob, getFrogFlop(rpg.worldTier));
                spawnFloatingText(mob.x, mob.y - 125, '🐸 BELLY FLOP!', '#6ef096', true);
              } else if (ready) {
                if (distToHero > 165) {
                  frogPullTimer = 0.65;
                  frogPullMobId = mob.id;
                  cozyAudio.playSquelch(0.7);
                  spawnFloatingText(mob.x, mob.y - 125, '👅 TONGUE YANK!', '#ff96b4', true);
                }
                const waveDmg = Math.round(computeBossDamage(mob, ACT2_BOSS_DAMAGE.mire_lantern_frog.special, rpg.worldTier) * tierCfg.groundAttackMult);
                shockwaves.push(...createBellTollWaves(mob.id, mob, rpg.worldTier, 1, waveDmg, 'Croak Wave'));
                spawnFloatingText(mob.x, mob.y - 102, '🐸 CROAK WAVE! HOP!', '#6ef096', false);
              }
            } else if (mob.kind === 'archivist_veyra') {
              // Only the real one could cast this, so it would give her away among her mirrors
              const hidden = activeArea.mobs.some((m) => m.kind === 'veyra_illusion' && m.alive);
              mob.specialCooldown = Math.max(hidden ? 1.5 : -1, mob.specialCooldown - dt);
              if (mob.specialCooldown <= 0 && distToHero < 480) {
                mob.specialCooldown = 5.6 * tierCfg.bossTempo;
                strikeGround(mob, planInkTrails(mob, heroState, rpg.worldTier), {
                  damage: INK_DAMAGE,
                  label: 'Spilled Ink',
                  color: 0x9b8cff,
                });
                spawnFloatingText(mob.x, mob.y - 135, '🖋️ SPILLED INK!', '#d9b5ff', true);
              }
            } else if (mob.kind === 'gilded_dredge_crab') {
              mob.specialCooldown -= dt;
              const ready = mob.specialCooldown <= 0 && distToHero < 380;
              if (ready) mob.specialCooldown = 5.4 * tierCfg.bossTempo;
              if (ready && takeSecondMove(mob)) {
                mob.chainedCharges = tierCfg.chargeChain - 1;
                startScuttle(mob);
                spawnFloatingText(mob.x, mob.y - 125, '🦀 TIDAL SCUTTLE!', '#ffb37a', true);
                setStatus('🦀 Sidestep the scuttle, or bait him into a stone pillar!');
              } else if (ready) {
                mob.shellTimer = DREDGE_SHELL_DURATION_SEC;
                spawnRing(mob.x, mob.y - 20, 110, 0xffd56b, 0.48);
                spawnFloatingText(mob.x, mob.y - 125, '🛡️ JEWELED SHELL + VOLLEY!', '#ffe27a', true);
                const shardCount = getDredgeShardCount(rpg.worldTier);
                for (let s = 0; s < shardCount; s++) {
                  const ang = (s / shardCount) * Math.PI * 2 + elapsed;
                  const shard = new Graphics();
                  shard.circle(0, 0, 7.5).fill({ color: 0x6ff5dd, alpha: 0.95 }).stroke({ color: 0xffe27a, width: 2 });
                  shard.x = mob.x;
                  shard.y = mob.y - 36;
                  vfxLayer.addChild(shard);
                  projectiles.push({
                    graphic: shard,
                    x: mob.x,
                    y: mob.y - 36,
                    vx: Math.cos(ang) * 285,
                    vy: Math.sin(ang) * 285,
                    lifeSec: 1.5,
                    targetHero: true,
                    speed: 285,
                    amount: Math.round(computeBossDamage(mob, ACT2_BOSS_DAMAGE.gilded_dredge_crab.special, rpg.worldTier) * tierCfg.volleyMult),
                    isCrit: false,
                    sourceName: 'Sea-Glass Volley',
                  });
                }
              }
            } else if (mob.kind === 'bellkeeper_sentinel') {
              mob.specialCooldown -= dt;
              if (mob.specialCooldown <= 0 && distToHero < 520) {
                const phase = mob.bossPhase ?? 1;
                mob.specialCooldown = (phase === 3 ? 4.4 : 5.2) * tierCfg.bossTempo;
                const rings = phase === 3 ? 2 : 1;
                const waveDmg = Math.round(computeBossDamage(mob, ACT2_BOSS_DAMAGE.bellkeeper_sentinel.special, rpg.worldTier) * tierCfg.groundAttackMult);
                shockwaves.push(...createBellTollWaves(mob.id, mob, rpg.worldTier, rings, waveDmg, 'Bell Toll'));
                spawnBossTelegraph({
                  mob,
                  x: heroState.x,
                  y: heroState.y,
                  radius: 108,
                  duration: 1.4,
                  damage: computeBossDamage(mob, ACT2_BOSS_DAMAGE.bellkeeper_sentinel.slam, rpg.worldTier),
                  label: 'Bellkeeper Clapper Slam',
                  color: 0xffe27a,
                });
                cozyAudio.playDistantBell();
                if (phase === 3) {
                  triggerBellkeeperShockwave(mob.x, mob.y);
                  mob.overheatedTimer = 4.2;
                }
                spawnFloatingText(mob.x, mob.y - 155, phase === 3 ? '🔔 GREAT PEAL!!' : '🔔 BELL TOLL!', '#ffe27a', true);
              }
            } else if (mob.kind === 'moss_golem') {
              mob.specialCooldown -= dt;
              if (mob.specialCooldown <= 0 && distToHero < 210) {
                mob.specialCooldown = 5.4;
                spawnBossTelegraph({
                  mob,
                  x: mob.x,
                  y: mob.y,
                  radius: 108,
                  duration: 1.35,
                  damage: Math.round(getRegularMobHit(mob.level) * 1.35 * tierCfg.dmgMult),
                  label: 'Moss Golem Quake',
                  color: 0x6ef096,
                });
              }
            } else if (mob.kind === 'amber_bog_toad') {
              mob.specialCooldown -= dt;
              if (mob.specialCooldown <= 0 && distToHero < 260) {
                mob.specialCooldown = 5.0;
                const sting = Math.round(getRegularMobHit(mob.level) * 0.65 * tierCfg.dmgMult);
                puddles = addPuddle(puddles, heroState, rpg.worldTier, sting);
                cozyAudio.playSquelch(1.1);
              }
            } else if (mob.kind === 'tide_clock_automaton') {
              mob.specialCooldown -= dt;
              if (mob.specialCooldown <= 0 && distToHero < 290) {
                mob.specialCooldown = 5.2;
                spawnBossTelegraph({
                  mob,
                  x: heroState.x,
                  y: heroState.y,
                  radius: 76,
                  duration: 1.15,
                  damage: Math.round(getRegularMobHit(mob.level) * 1.3 * tierCfg.dmgMult),
                  label: 'Clockwork Brass Ram',
                  color: 0xd9a84e,
                });
              }
            } else if (mob.kind === 'grumble_bear') {
              mob.specialCooldown -= dt;
              if (mob.specialCooldown <= 0 && distToHero < BEAR_RUSH.maxLength) startBearMove(mob);
            } else if (chargeSpec) {
              mob.specialCooldown -= dt;
              if (mob.specialCooldown <= 0 && heroInWild && distToHero < chargeSpec.range) {
                mob.specialCooldown = chargeSpec.cooldownSec;
                if (mob.kind === 'honey_badger') mob.chainedCharges = tierCfg.chargeChain - 1;
                if (mob.kind === 'elder_bramble_slime') mob.chainedCharges = getSlimePace(rpg.worldTier).bounces - 1;
                startCharge(mob, chargeSpec);
              }
            } else if (mob.heroicAffix === 'ember_ringed') {
              mob.specialCooldown -= dt;
              if (mob.specialCooldown <= 0 && distToHero < 260) {
                mob.specialCooldown = 5.8;
                spawnBossTelegraph({
                  mob,
                  x: heroState.x,
                  y: heroState.y,
                  radius: 70,
                  duration: 1.25,
                  damage: computeBossDamage(mob, 24, rpg.worldTier),
                  label: 'Heroic Ember Ring',
                  color: 0xff6b2b,
                });
              }
            }
          } else if (mob.asleep) {
            snoreTimer -= dt;
            if (snoreTimer <= 0) {
              snoreTimer = 1.7;
              spawnFloatingText(mob.x - 34, mob.y - 76, 'Zzz', '#d8f3f0', false);
            }
          } else if (strayed) {
            // Walk home and recover, ignoring the hero until back.
            const stepLen = Math.min(1, (RETURN_HOME_SPEED * dt) / distFromHome);
            mob.x += (mob.homeX - mob.x) * stepLen;
            mob.y += (mob.homeY - mob.y) * stepLen;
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
              : 0;
          const bounce = Math.sin(elapsed * 3.6 + mob.wanderPhase) * 0.05;

          vis.shadow.x = mob.x;
          vis.shadow.y = mob.y + 4;
          vis.container.x = mob.x + rattleJitterX;
          const leapT = mob.charge?.leap ? (mob.charge.elapsedSec - mob.charge.windupSec) / mob.charge.dashSec : 0;
          const leapLift = leapT > 0 && leapT < 1 ? Math.sin(leapT * Math.PI) * (mob.isElite ? 105 : 60) : 0;
          // Crouches before a jump, stretches on the way up
          const squash = mob.charge?.leap ? (leapT <= 0 ? 0.24 : -0.12) : 0;
          vis.container.y = mob.y + rattleJitterY - floatOffset - leapLift;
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
            const dir = mob.aggroTimer > 0 && (heroState.x - mob.x) * artDir < 0 ? -1 : 1;
            const rageScale = isRattling ? 1.08 + Math.sin(elapsed * 42) * 0.04 : 1;
            const size = mob.scale * rageScale * (mob.kind === 'elder_bramble_slime' ? getSlimeSize(mob) : 1);
            vis.sprite.scale.set(dir * size * (1 + bounce + squash), size * (1 - bounce - squash));
            if (mob.kind === 'gilded_dredge_crab') {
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
                              : 0xffffff;
            }
          }

          const pct = Math.max(0, mob.hp / mob.maxHp);
          vis.hpBarFill.clear();
          if (pct > 0) {
            vis.hpBarFill
              .roundRect(-vis.barW / 2 + 1, vis.barY + 1, Math.max(2, (vis.barW - 2) * pct), mob.tier === 'actboss' ? 7 : 5, 2)
              .fill({ color: mob.tier === 'actboss' ? 0xff6b4a : mob.isElite ? 0xf2a93b : 0xd95d52 });
          }

          if (mob.id === heroState.selectedMobId) selectedMob = mob;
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
                  damageHero(p.amount, p.sourceName ?? 'Projectile');
                  if (heroFell) break;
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
            if (dist < 22) {
              p.graphic.destroy();
              projectiles.splice(i, 1);
              if (heroState.hopTimer <= 0.05) {
                damageHero(p.amount, p.sourceName ?? 'Venom Spit');
                if (heroFell) break;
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
            spawnRing(tx, ty, 44, 0xffc857, 0.25);
            applyDamageToMob(mob, p.amount, p.isCrit, p.spellId);
            p.graphic.destroy();
            projectiles.splice(i, 1);
          } else {
            p.x += (dx / dist) * p.speed * dt;
            p.y += (dy / dist) * p.speed * dt;
            p.graphic.x = p.x;
            p.graphic.y = p.y;
          }
        }

        vfx.update(dt);

        if (isOverworldArea(currentArea)) weather.update(dt, elapsed);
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

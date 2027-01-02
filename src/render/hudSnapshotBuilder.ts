import { getSpellNumbers } from '../sim/spellFacts';
import { getFullStats } from '../sim/stats';
import { SPELL_MORPHS_BY_CLASS } from '../data/morphs';
import { getActiveMorph } from '../sim/morphs';
import { createMapScrollState } from '../sim/mapScrolls';
import { createVowState } from '../sim/vows';
import { createStallState } from '../sim/stall';
import { createFavorState } from '../sim/favors';
import { createHarborState } from '../sim/harbor';
import { createPetState } from '../sim/pets';
import { createTripState } from '../sim/trips';
import { createPowerBook } from '../sim/powerBook';
import { CLASSES } from '../data/classes';
import { FURNITURE_MAP } from '../data/housing';
import { ACT1_CHASE_EPICS, ACT2_CHASE_EPICS, ACT3_CHASE_EPICS } from '../data/items';
import { getSpellsForClass } from '../data/spells';
import { ACT2_FLOODGATES, ACT2_WAYSTONE_POS, BELL_SHRINE_POS, DRY_PIER_POS, getAct2SubZoneName } from '../sim/act2World';
import { ACT3_DRIFT_BOTTLES, FOGHORN_SHRINE_POS, ACT3_WAYSTONE_POS, getAct3SubZoneName, type TideState } from '../sim/act3World';
import { ACT_HOMES } from '../sim/actHomes';
import { BOSS_RUSH_ROSTER, type BossRushMode } from '../sim/bossRush';
import { countClaimableBounties } from '../sim/bounties';
import { getResidents } from '../sim/campLife';
import { CLASS_PROC_META, type ClassProcState } from '../sim/classProcs';
import { distance, getUnlockedSpellRank, xpForLevel } from '../sim/combat';
import type { MomentumState } from '../sim/perfectHop';
import { isKettleBossFloor, type KettleMutator } from '../sim/deepKettle';
import { getOffBalanceMult } from '../sim/difficulty';
import type { FallingStarEvent } from '../sim/fallingStars';
import { getFinaleBeat, isFinaleLocked, type FinaleState } from '../sim/finale';
import { getDeleteLoss } from '../sim/housing';
import { getSnailSpeedBonus } from '../sim/mount';
import { canToggleNightfall, isHeroInLanternLight, type NightLightSource } from '../sim/nightfall';
import { computeDpsMeterSnapshot, type DamageEvent } from '../sim/inventory';
import { getUnspentTalentPoints } from '../sim/talents';
import { getUnlockedTransmogs } from '../sim/transmog';
import { getTreasureSpot } from '../sim/treasure';
import type { SpellReach } from '../sim/twists';
import { LASTING_WAYSTONES } from '../sim/waystones';
import { hasLivingHelpers } from '../sim/wilds';
import { BRAZIER_SHRINE_POS, CAMPFIRE_POS, getSubZoneName, WAYSTONE_POS } from '../sim/world';
import { ACT_IDS } from '../sim/types';
import type {
  Act1QuestState,
  ActId,
  AreaId,
  BossTelegraph,
  DyeState,
  FurnitureId,
  GearItem,
  GroundLootEntity,
  HeroComputedStats,
  HeroHudSnapshot,
  HomeRoomId,
  HousingState,
  JokeLevelState,
  MinimapBlip,
  MobEntity,
  PersistentRpgState,
  PoisonDebuff,
  PortalDef,
  SnailMountState,
  SpellDefinition,
  SpellId,
  TravelStop,
  WildEvent,
} from '../sim/types';
import { ALL_INTERIOR_SPECS, getActRunMobs, getAreaDimensions, isOverworldArea, type AreaRuntimeState, type AreasMap } from './areaRuntime';
import { isBannerUp } from './labelSpots';

const ACT_EPIC_NAMES: Record<ActId, ReadonlySet<string>> = {
  1: new Set(ACT1_CHASE_EPICS.map((e) => e.name)),
  2: new Set(ACT2_CHASE_EPICS.map((e) => e.name)),
  3: new Set(ACT3_CHASE_EPICS.map((e) => e.name)),
};

const ACT_BOSS: Record<ActId, MobEntity['kind']> = { 1: 'marcus_rattlesnake', 2: 'bellkeeper_sentinel', 3: 'old_barnacle_king' };

export interface HudBuilderHeroState {
  x: number;
  y: number;
  hp: number;
  flaskCharges: number;
  flaskKillsTowardNext: number;
  lanternGlowStacks: number;
  selectedMobId: string | null;
  recentLootBanner: { item: GearItem; timestamp: number } | null;
  areaBanner: HeroHudSnapshot['areaBanner'];
  fallBanner: HeroHudSnapshot['areaBanner'];
  lastGambledItem: GearItem | null;
  poisonDebuff: PoisonDebuff | null;
  ironbarkWardTimer: number;
  slowTimer: number;
  hopCooldown: number;
  blessing: HeroHudSnapshot['blessing'];
  gcdRemaining: number;
  gcdTotal: number;
  cooldowns: Partial<Record<SpellId, number>>;
  combatWarning: string | null;
  statusMessage: string | null;
}

export interface HudSnapshotContext {
  now: number;
  elapsed: number;
  jokeStartElapsed: number;
  rpg: PersistentRpgState;
  stats: HeroComputedStats;
  areas: AreasMap;
  activeAct: ActId;
  currentArea: AreaId;
  activeArea: AreaRuntimeState;
  heroState: HudBuilderHeroState;
  damageLog: readonly DamageEvent[];
  telegraphs: ReadonlyArray<{ data: BossTelegraph }>;
  groundLoots: ReadonlyArray<{ entity: GroundLootEntity }>;
  countsForRun: (mob: MobEntity) => boolean;
  isMobActiveForTea: (mob: MobEntity) => boolean;
  isBehindSeal: (mob: MobEntity) => boolean;
  canSeeMob: (mob: MobEntity) => boolean;
  getPortalKeeper: (portal: PortalDef) => MobEntity | null | undefined;
  getQuestState: () => Act1QuestState;
  getClosedSeal: () => { label: string; slain: number; required: number; guarded: boolean } | null;
  getDeepFloorObjective: () => string | null;
  getShutDoors: () => readonly { x: number; y: number }[];
  getWildEvents: () => readonly WildEvent[];
  getQuestBlips: () => readonly MinimapBlip[];
  getTreasureBlips: () => readonly MinimapBlip[];
  getCampLifeBlips: () => readonly MinimapBlip[];
  getStops: () => TravelStop[];
  findNearestInteractable: () => HeroHudSnapshot['interactPrompt'];
  getReach: (spell: SpellDefinition, stats: HeroComputedStats) => SpellReach;
  getDyes: () => DyeState;
  getHousing: () => HousingState;
  getSnailMount: () => SnailMountState;
  getJokeLevel: () => JokeLevelState;
  getHint: () => HeroHudSnapshot['hint'];
  getHuntHud: () => HeroHudSnapshot['hunt'];
  getStall: () => HeroHudSnapshot['peddlerWares'];
  getStoryQuestNote: () => HeroHudSnapshot['storyQuestNote'];
  getFavorNote: () => HeroHudSnapshot['favorNote'];
  getFavorBlips: () => MinimapBlip[];
  isNearQuestGiver: () => boolean;
  isNightfallHere: () => boolean;
  getActiveNightLights: () => readonly NightLightSource[];
  isSceneLocked: () => boolean;
  bagMax: number;
  stashMax: number;
  flaskMaxCharges: number;
  flaskShield: number;
  openedFloodgates: ReadonlySet<string>;
  placingFurnitureId: FurnitureId | null;
  askedDelete: { id: FurnitureId; uid: string | null } | null;
  cottageRoom: HomeRoomId;
  shrineState: 'idle' | 'wave1' | 'wave2' | 'done';
  act2ShrineState: 'idle' | 'wave1' | 'wave2' | 'done';
  act3ShrineState: 'idle' | 'wave1' | 'wave2' | 'done';
  tide: TideState;
  openLetter: HeroHudSnapshot['openLetter'];
  awayNews: HeroHudSnapshot['awayNews'];
  nearGoals: HeroHudSnapshot['nearGoals'];
  eveningPlans: HeroHudSnapshot['eveningPlans'];
  offBalanceHits: number;
  offBalanceTimer: number;
  ultimateState: HeroHudSnapshot['activeUltimate'];
  kettleFloor: number;
  kettleFloorCleared: boolean;
  lanternsLit: number;
  kettleSips: Pick<HeroHudSnapshot['deepKettle'], 'sipOffer' | 'sipsWaiting' | 'sips'>;
  kettleMutator: KettleMutator;
  classProc: ClassProcState;
  momentum: MomentumState;
  fallingStar: FallingStarEvent | null;
  starlightBuffSec: number;
  bossRushState: { mode: BossRushMode; stageIndex: number; elapsedSec: number } | null;
  pendingReforge: HeroHudSnapshot['pendingReforge'];
  finale: FinaleState | null;
  lastActWin: NonNullable<HeroHudSnapshot['finale']>['win'];
  popQueuedFindBanner: (isBannerUp: boolean) => void;
}

export function buildHudSnapshot(ctx: HudSnapshotContext): HeroHudSnapshot {
  const {
    now,
    elapsed,
    jokeStartElapsed,
    rpg,
    stats,
    areas,
    activeAct,
    currentArea,
    activeArea,
    heroState,
  } = ctx;

  const allRunMobs = getActRunMobs(areas, activeAct).filter(ctx.countsForRun);
  const areaActiveMobs = activeArea.mobs.filter(ctx.isMobActiveForTea);
  const slain = allRunMobs.filter((m) => !m.alive).length;
  const actBoss = allRunMobs.find((m) => m.kind === ACT_BOSS[activeAct]);
  const targetMob = areaActiveMobs.find((m) => m.id === heroState.selectedMobId && m.alive) ?? null;
  const dpsMeter = computeDpsMeterSnapshot(ctx.damageLog, now, 6000);
  const bannerActive =
    heroState.recentLootBanner && now - heroState.recentLootBanner.timestamp < 4500
      ? heroState.recentLootBanner
      : null;

  const isUp = (banner: HeroHudSnapshot['areaBanner']) => isBannerUp(banner, heroState, now);
  const isFallNews = isUp(heroState.fallBanner);
  ctx.popQueuedFindBanner(isFallNews || isUp(heroState.areaBanner));
  const areaBanner = isFallNews ? heroState.fallBanner : isUp(heroState.areaBanner) ? heroState.areaBanner : null;

  const rattleTel = ctx.telegraphs.find((t) => t.data.isRattleEnrage);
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
      (m) =>
        m.alive &&
        !m.asleep &&
        m.tier === 'miniboss' &&
        !ctx.isBehindSeal(m) &&
        ctx.canSeeMob(m) &&
        (m.aggroTimer > 0 || m.hp < m.maxHp || distance(heroState, m) < 420),
    ) ??
    null;

  const activeBossBar = bossCandidate
    ? {
        mobId: bossCandidate.id,
        name: `${bossCandidate.tier === 'actboss' ? '☠ ' : '★ '}${bossCandidate.name.replace(/^[☠★] */u, '')}`,
        subtitle: bossCandidate.enraged
          ? '🔥 FURIOUS: faster, but takes more damage'
          : bossCandidate.scattered
            ? '💧 SPLIT: pop the slimelings before they reach him'
            : (bossCandidate.overheatedTimer ?? 0) > 0
              ? '🔥 OVERHEATED: takes bonus burn damage!'
              : bossCandidate.traits?.includes('warded') && hasLivingHelpers(bossCandidate, areaActiveMobs)
                ? '🛡️ WARDED: beat its friends first!'
                : (bossCandidate.shellTimer ?? 0) > 0
                  ? bossCandidate.kind === 'captain_clackclaw'
                    ? '🛡️ SHELL: takes a third of the damage. Crash him into a crystal!'
                    : '🛡️ SHELL: takes a third of the damage'
                  : bossCandidate.kind === 'clockwork_mosskeeper' && bossCandidate.plated !== false
                    ? '⚙️ PLATED: takes less damage. Lure it over a steam valve!'
                    : bossCandidate.kind === 'bellkeeper_sentinel' &&
                        areaActiveMobs.some((m) => m.kind === 'chime_pylon' && m.alive)
                      ? '🔔 SHIELDED: takes half damage. Break the chimes!'
                      : bossCandidate.kind === 'old_barnacle_king' && areaActiveMobs.some((m) => m.kind === 'harbor_buoy' && m.alive)
                        ? '🛟 SHIELDED: takes half damage. Break the buoys!'
                      : bossCandidate.dazed
                        ? '💫 DAZED: takes 50% more damage!'
                        : bossCandidate.affix ?? `Lv ${bossCandidate.level} Boss`,
        hp: Math.ceil(bossCandidate.hp),
        maxHp: bossCandidate.maxHp,
        phase: bossCandidate.bossPhase ?? 1,
      }
    : null;

  const closedSeal = ctx.getClosedSeal();
  const quest = closedSeal
    ? {
        ...ctx.getQuestState(),
        objective: `Break the ${closedSeal.label}: ${closedSeal.slain}/${closedSeal.required} foes defeated${
          closedSeal.guarded ? ' · 🐻 Beat Old Grumblepaw' : ''
        }`,
      }
    : { ...ctx.getQuestState() };
  const floorObjective = ctx.getDeepFloorObjective();
  if (floorObjective) quest.objective = floorObjective;
  const dims = getAreaDimensions(currentArea);

  const minimapBlips: MinimapBlip[] = [
    ...(currentArea === 'overworld'
      ? [
          { x: CAMPFIRE_POS.x, y: CAMPFIRE_POS.y, kind: 'campfire' as const },
          { x: WAYSTONE_POS.x, y: WAYSTONE_POS.y, kind: 'waystone' as const },
          ...LASTING_WAYSTONES.filter((w) => w.act === 1).map((w) => ({ ...w.pos, kind: 'waystone' as const })),
          ...(ctx.shrineState !== 'done'
            ? [{ x: BRAZIER_SHRINE_POS.x, y: BRAZIER_SHRINE_POS.y, kind: 'shrine' as const }]
            : []),
        ]
      : currentArea === 'act2_overworld'
        ? [
            { x: DRY_PIER_POS.x, y: DRY_PIER_POS.y, kind: 'campfire' as const },
            { x: ACT2_WAYSTONE_POS.x, y: ACT2_WAYSTONE_POS.y, kind: 'waystone' as const },
            ...LASTING_WAYSTONES.filter((w) => w.act === 2).map((w) => ({ ...w.pos, kind: 'waystone' as const })),
            ...(ctx.act2ShrineState !== 'done'
              ? [{ x: BELL_SHRINE_POS.x, y: BELL_SHRINE_POS.y, kind: 'shrine' as const }]
              : []),
            ...ACT2_FLOODGATES.filter((fg) => !ctx.openedFloodgates.has(fg.id)).map((fg) => ({
              x: fg.x,
              y: fg.y,
              kind: 'shrine' as const,
            })),
          ]
        : currentArea === 'act3_overworld'
          ? [
              { ...ACT_HOMES[3].pos, kind: 'campfire' as const },
              { ...ACT3_WAYSTONE_POS, kind: 'waystone' as const },
              ...(ctx.act3ShrineState !== 'done' ? [{ ...FOGHORN_SHRINE_POS, kind: 'shrine' as const }] : []),
              ...ACT3_DRIFT_BOTTLES.filter((b) => ctx.tide?.isLowTide && !rpg.driftBottlesOpened?.includes(b.id)).map(({ x, y }) => ({ x, y, kind: 'event' as const })),
            ]
          : []),
    ...activeArea.portals.filter((p) => !ctx.getPortalKeeper(p)).map((p) => ({ x: p.x, y: p.y, kind: 'portal' as const })),
    ...ctx.getShutDoors().map((d) => ({ ...d, kind: 'door' as const })),
    ...activeArea.herbs.filter((h) => h.available).map((h) => ({ x: h.x, y: h.y, kind: 'herb' as const })),
    ...activeArea.chests.filter((c) => !c.opened).map((c) => ({ x: c.x, y: c.y, kind: 'chest' as const })),
    ...ctx.groundLoots.map((l) => ({ x: l.entity.x, y: l.entity.y, kind: 'loot' as const })),
    ...areaActiveMobs
      .filter((m) => m.alive && !m.isDummy)
      .map((m) => ({
        x: m.x,
        y: m.y,
        kind: (m.wanted
          ? 'wanted'
          : m.tier === 'actboss'
            ? 'actboss'
            : m.tier === 'miniboss'
              ? 'miniboss'
              : m.kind === 'lantern_thief'
                ? 'event'
                : m.wildRank === 'champion'
                  ? 'champion'
                  : 'mob') as MinimapBlip['kind'],
      })),
    ...ctx.getWildEvents()
      .filter((e) => e.kind === 'merchant' && (e.stage === 'active' || (e.wares ?? 0) > 0))
      .map((e) => ({ x: e.x, y: e.y, kind: 'event' as const })),
    ...ctx.getQuestBlips(),
    ...ctx.getFavorBlips(),
    ...ctx.getTreasureBlips(),
    ...ctx.getCampLifeBlips(),
    ...(ctx.fallingStar && isOverworldArea(currentArea)
      ? [{ x: ctx.fallingStar.x, y: ctx.fallingStar.y, kind: 'event' as const }]
      : []),
    { x: heroState.x, y: heroState.y, kind: 'hero' },
  ];

  const areaName =
    isOverworldArea(currentArea)
      ? ACT_HOMES[activeAct].actName
        : ALL_INTERIOR_SPECS[currentArea].name;

  const shrineNow = { 1: ctx.shrineState, 2: ctx.act2ShrineState, 3: ctx.act3ShrineState }[activeAct];
  const sm = ctx.getSnailMount();
  const snailSpd = getSnailSpeedBonus(sm, activeAct, heroState);
  const jl = ctx.getJokeLevel();
  const dyes = ctx.getDyes();
  const housing = ctx.getHousing();

  return {
    name: CLASSES[rpg.classId].name,
    classId: rpg.classId,
    worldTier: rpg.worldTier,
    currentArea,
    areaName,
    areaWidth: dims.width,
    areaHeight: dims.height,
    actNumber: activeAct,
    actName: ACT_HOMES[activeAct].actName,
    subZoneName:
      currentArea === 'overworld'
        ? getSubZoneName(heroState)
        : currentArea === 'act2_overworld'
          ? getAct2SubZoneName(heroState)
          : currentArea === 'act3_overworld'
          ? getAct3SubZoneName(heroState)
          : ALL_INTERIOR_SPECS[currentArea].name,
    activeTea: rpg.activeTea,
    level: rpg.level,
    xp: rpg.xp,
    xpToNext: xpForLevel(rpg.level),
    hp: Math.min(stats.maxHp, Math.round(heroState.hp)),
    maxHp: stats.maxHp,
    flaskCharges: heroState.flaskCharges,
    flaskMaxCharges: ctx.flaskMaxCharges,
    flaskKillsTowardNext: heroState.flaskKillsTowardNext,
    hearthDust: rpg.hearthDust,
    sunkenBrass: rpg.sunkenBrass,
    driftBottlesOpened: [...(rpg.driftBottlesOpened ?? [])],
    openLetter: ctx.openLetter,
    awayNews: ctx.awayNews,
    nearGoals: ctx.nearGoals,
    eveningPlans: ctx.eveningPlans,
    runesOwned: { ...rpg.runesOwned },
    floodgatesOpened: ctx.openedFloodgates.size,
    lanternGlowStacks: heroState.lanternGlowStacks,
    magicFindPct: Math.round(stats.magicFind * 100),
    unspentTalents: getUnspentTalentPoints(rpg, rpg.talents),
    claimableBounties: countClaimableBounties(rpg.bounties),
    bagCount: rpg.bag.length,
    bagMax: ctx.bagMax,
    equipped: { ...rpg.equipped },
    bag: [...rpg.bag],
    stash: [...rpg.stash],
    stashMax: ctx.stashMax,
    lockedItemIds: [...rpg.lockedItemIds],
    hint: ctx.getHint(),
    hintsOn: rpg.hints.on,
    keepsakes: rpg.keepsakes,
    showEpicLooks: rpg.showEpicLooks,
    transmog: { ...(rpg.transmog ?? {}) },
    unlockedTransmogs: getUnlockedTransmogs(rpg),
    dyes: { unlocked: [...dyes.unlocked], applied: { ...dyes.applied } },
    housing,
    placingFurnitureId: ctx.placingFurnitureId,
    deletingFurniture: ctx.askedDelete && {
      id: ctx.askedDelete.id,
      loss: getDeleteLoss(housing, ctx.askedDelete.id, ctx.askedDelete.uid),
    },
    cottageRoom: ctx.cottageRoom,
    deeds: rpg.deeds,
    totalKills: rpg.totalKills,
    runsCleared: rpg.runsCleared,
    residents: getResidents(rpg.codex),
    camp: rpg.camp,
    trips: rpg.trips ?? createTripState(),
    harbor: rpg.harbor ?? createHarborState(),
    vows: rpg.vows ?? createVowState(),
    lanternsLit: ctx.lanternsLit,
    stall: rpg.stall ?? createStallState(),
    pets: rpg.pets ?? createPetState(),
    sights: rpg.sights ?? [],
    potRecipes: rpg.potRecipes ?? [],
    mapScrolls: rpg.mapScrolls ?? createMapScrollState(),
    favors: rpg.favors ?? createFavorState(),
    sunAmber: rpg.sunAmber ?? 0,
    rest: rpg.daily?.rest ?? 0,
    hunt: ctx.getHuntHud(),
    peddlerWares: ctx.getStall(),
    hintsSeen: rpg.hints.seen.length,
    chestKeys: { ...rpg.chestKeys },
    treasureHints: ACT_IDS.flatMap((act) => {
      const spot = getTreasureSpot(act, rpg.treasureMaps);
      return spot ? [{ act, hint: spot.hint }] : [];
    }),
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
      shrineNow === 'wave1' ? { wave: 1, totalWaves: 2 } : shrineNow === 'wave2' ? { wave: 2, totalWaves: 2 } : null,
    act1Completed: rpg.act1Completed,
    act2Completed: rpg.act2Completed,
    act2FinaleSeen: rpg.act2FinaleSeen,
    act3Completed: rpg.act3Completed ?? false,
    act3FinaleSeen: rpg.act3FinaleSeen ?? false,
    tideState: currentArea === 'act3_overworld' ? ctx.tide : null,
    travelStops: ctx.getStops(),
    interactPrompt: ctx.findNearestInteractable(),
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
    offBalance:
      ctx.offBalanceHits > 0 && ctx.offBalanceTimer > 0 && getOffBalanceMult(ctx.offBalanceHits, rpg.worldTier) > 1
        ? {
            stacks: Math.min(4, ctx.offBalanceHits),
            bonusPct: Math.round((getOffBalanceMult(ctx.offBalanceHits, rpg.worldTier) - 1) * 100),
            remainingSec: ctx.offBalanceTimer,
          }
        : null,
    ironbarkWardSec: heroState.ironbarkWardTimer,
    slowRemainingSec: heroState.slowTimer,
    hopCooldown: heroState.hopCooldown,
    hopCooldownMax: 1.05 * stats.hopCooldownMult,
    blessing: heroState.blessing && { id: heroState.blessing.id, remainingSec: Math.ceil(heroState.blessing.remainingSec) },
    bossWarning,
    minimapBlips,
    storyQuests: rpg.storyQuests,
    classQuests: { ...(rpg.classQuests ?? {}) },
    storyQuestNote: ctx.getStoryQuestNote(),
    favorNote: ctx.getFavorNote(),
    atQuestGiver: ctx.isNearQuestGiver(),
    stats: {
      power: stats.power,
      vitality: stats.vitality,
      critPct: Math.round(stats.critChance * 100),
      hastePct: Math.round(stats.haste * 100),
      moveSpeedPct: Math.round(stats.moveSpeedBonus * 100),
      magicFindPct: Math.round(stats.magicFind * 100),
      full: getFullStats(stats),
    },
    unlockedSpellRank: getUnlockedSpellRank(rpg.level),
    gcdRemaining: heroState.gcdRemaining,
    gcdTotal: heroState.gcdTotal,
    cooldowns: { ...heroState.cooldowns },
    activeUltimate: ctx.ultimateState ? { ...ctx.ultimateState } : null,
    spellReach: Object.fromEntries(getSpellsForClass(rpg.classId).map((s) => [s.id, ctx.getReach(s, stats)])),
    spellNumbers: Object.fromEntries(
      getSpellsForClass(rpg.classId).map((s) => {
        const slot = SPELL_MORPHS_BY_CLASS[rpg.classId].find((g) => g.hotkey === s.hotkey)?.slot;
        return [s.id, getSpellNumbers(s, getUnlockedSpellRank(rpg.level), stats, slot && getActiveMorph(rpg.classId, slot, rpg.level, rpg.spellMorphs))];
      }),
    ),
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
    deepKettle: {
      active: currentArea === 'deep_kettle',
      floor: ctx.kettleFloor,
      bestFloor: rpg.deepKettle?.bestFloor ?? 0,
      totalFloorsCleared: rpg.deepKettle?.totalFloorsCleared ?? 0,
      isBossFloor: isKettleBossFloor(ctx.kettleFloor),
      floorCleared: ctx.kettleFloorCleared,
      mutatorName: ctx.kettleMutator.name,
      mutatorIcon: ctx.kettleMutator.icon,
      mutatorText: ctx.kettleMutator.text,
      ...ctx.kettleSips,
      foesLeft: currentArea === 'deep_kettle' ? activeArea.mobs.filter((m) => m.alive && !m.isDummy).length : 0,
    },
    nightfall: {
      active: Boolean(rpg.nightfallMode),
      inLanternLight: ctx.isNightfallHere() && isHeroInLanternLight(heroState, ctx.getActiveNightLights().slice(1)),
      canToggleHere: canToggleNightfall(currentArea, heroState),
      nightfallKills: rpg.nightfallKills ?? 0,
    },
    classProc: {
      name: CLASS_PROC_META[rpg.classId].name,
      icon: CLASS_PROC_META[rpg.classId].icon,
      stacks: ctx.classProc.stacks,
      maxStacks: ctx.classProc.maxStacks,
      readySec: ctx.classProc.readySec,
      empoweredSpells: CLASS_PROC_META[rpg.classId].empoweredSpells,
      shortTip: CLASS_PROC_META[rpg.classId].shortTip,
    },
    momentum: {
      activeSec: ctx.momentum.activeSec,
      streakCount: ctx.momentum.streakCount,
    },
    fallingStar: {
      active: Boolean(ctx.fallingStar && isOverworldArea(currentArea)),
      remainingSec: ctx.fallingStar ? Math.max(0, ctx.fallingStar.durationSec - ctx.fallingStar.elapsedSec) : 0,
      rivalName: ctx.fallingStar?.rivalMobId
        ? (activeArea.mobs.find((m) => m.id === ctx.fallingStar!.rivalMobId && m.alive)?.name ?? null)
        : null,
      starlightBuffSec: ctx.starlightBuffSec,
    },
    bossRush: {
      active: currentArea === 'boss_rush' && ctx.bossRushState !== null,
      mode: ctx.bossRushState?.mode ?? null,
      stageIndex: ctx.bossRushState?.stageIndex ?? 0,
      totalStages: ctx.bossRushState ? BOSS_RUSH_ROSTER[ctx.bossRushState.mode].length : 0,
      bossName: ctx.bossRushState ? (BOSS_RUSH_ROSTER[ctx.bossRushState.mode][ctx.bossRushState.stageIndex]?.name ?? '') : '',
      elapsedSec: ctx.bossRushState?.elapsedSec ?? 0,
      bests: { ...(rpg.bossRushBests ?? {}) },
    },
    snailMount: {
      feedings: sm.feedings,
      unlocked: sm.unlocked,
      mounted: sm.mounted,
      dismountCooldownSec: sm.dismountCooldownSec,
      onRoad: snailSpd.onRoad,
      speedBonusPct: Math.round(snailSpd.bonus * 100),
    },
    jokeLevel: {
      portalUnlocked: jl.portalUnlocked,
      clears: jl.clears,
      bestClearSec: jl.bestClearSec,
      active: currentArea === 'steeped_pasture',
      foesLeft: currentArea === 'steeped_pasture' ? activeArea.mobs.filter((m) => m.alive && !m.isDummy).length : 0,
      elapsedSec: currentArea === 'steeped_pasture' ? Math.max(0, elapsed - jokeStartElapsed) : 0,
    },
    lootFilter: rpg.lootFilter ?? 'off',
    powerBook: rpg.powerBook ?? createPowerBook(),
    flask: rpg.flask ?? 'sips',
    flaskShield: ctx.flaskShield,
    loadouts: rpg.loadouts ?? [],
    combatWarning: heroState.combatWarning,
    pendingReforge: ctx.pendingReforge,
    finale: ctx.finale
      ? {
          act: ctx.finale.act,
          beat: getFinaleBeat(ctx.finale).id,
          locked: isFinaleLocked(ctx.finale),
          win: ctx.lastActWin,
          again: ctx.finale.again ?? false,
          totalKills: rpg.totalKills,
          epicsFound: rpg.codex.discoveredEpics.filter((name) => ACT_EPIC_NAMES[ctx.finale!.act].has(name)).length,
          epicsTotal: ACT_EPIC_NAMES[ctx.finale.act].size,
        }
      : null,
    statusMessage: heroState.statusMessage,
  };
}

export function formatQueuedFindBanner(id: FurnitureId, note: string, now: number): NonNullable<HeroHudSnapshot['areaBanner']> {
  return { title: `${FURNITURE_MAP[id].icon} ${FURNITURE_MAP[id].name}`, subtitle: note, timestamp: now };
}

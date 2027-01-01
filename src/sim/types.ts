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
  | 'tideglass_haste';

export type TeaId = 'pine_classic' | 'misty_mint' | 'spiced_cider' | 'starlight_chamomile';

export type WorldTier = 'cozy' | 'adventurer' | 'heroic';

export type ActId = 1 | 2;

export type RuneId =
  | 'bellstrike'
  | 'tideglass'
  | 'mossguard'
  | 'amberfang'
  | 'lantern_eye'
  | 'cinderheart';

export type AreaId =
  | 'overworld'
  | 'mossy_burrow'
  | 'thornback_hollow'
  | 'marcus_sanctum'
  | 'act2_overworld'
  | 'clockwork_cistern'
  | 'mire_grotto'
  | 'drowned_scriptorium'
  | 'barnacle_vault'
  | 'sunken_belfry';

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
  passiveId?: ChasePassiveId;
  passiveText?: string;
  sourceLabel?: string;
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

export type SpellMorphSlot = 'slot2' | 'slot3' | 'slot5';
export type SpellMorphChoice = 'a' | 'b';
export type SpellMorphSelections = Partial<Record<SpellMorphSlot, SpellMorphChoice>>;

export type SpellRank = 1 | 2 | 3 | 4;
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
  | 'knight_capstone_unbroken_oath';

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
  tier: 1 | 2 | 3 | 4;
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

export type CampUpgradeId = 'lantern_owl' | 'wider_kettle' | 'reforged_anvil' | 'swift_trailboots';
export type CampUpgradeRanks = Record<CampUpgradeId, number>;

export type BountyKind =
  | 'slay_mobs'
  | 'gather_herbs'
  | 'open_chest'
  | 'defeat_miniboss'
  | 'defeat_marcus'
  | 'defeat_bellkeeper'
  | 'clear_run';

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
}

export interface CodexState {
  killsByKind: Partial<Record<MobKind, number>>;
  discoveredEpics: string[];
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
  | 'chime_wisp';

export type MobTier = 'normal' | 'miniboss' | 'actboss';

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
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  hitFlash: number;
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
  /** Act 2 boss mechanics */
  plated?: boolean;
  overheatedTimer?: number;
  shellTimer?: number;
  veyraSplits?: number;
  bellPeals?: number;
  shieldHp?: number;
  heroicAffix?: 'swift' | 'venomous' | 'ember_ringed';
  lanternMarkTimer?: number;
  poisonBurnTimer?: number;
  poisonBurnTick?: number;
  teaOnly?: TeaId;
  isDummy?: boolean;
  /** Summoned mid-run (ambush, shrine wave, hatchling); never counts toward opening the Serpent Gate. */
  isSummon?: boolean;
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
}

export interface GroundLootEntity {
  id: string;
  item: GearItem;
  x: number;
  y: number;
  age: number;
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

export interface MinimapBlip {
  x: number;
  y: number;
  kind: 'hero' | 'campfire' | 'waystone' | 'shrine' | 'portal' | 'mob' | 'miniboss' | 'actboss' | 'loot' | 'herb' | 'chest';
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
}

export interface Act2RunProgress {
  waystoneLit: boolean;
  shrineCleared: boolean;
  clearRewarded: boolean;
  openedFloodgateIds: string[];
}

/** What the player picks on the card that closes Act 1. */
export type Act1Ending = 'act2' | 'farm';

export type FinaleBeatId =
  | 'silenced'
  | 'fade'
  | 'lanterns'
  | 'rowan_thanks'
  | 'rowan_worry'
  | 'bell'
  | 'rowan_bell'
  | 'card';

export interface PersistentRpgState {
  version: 2;
  activeAct: ActId;
  classId: ClassId;
  worldTier: WorldTier;
  level: number;
  xp: number;
  hearthDust: number;
  sunkenBrass: number;
  runesOwned: Partial<Record<RuneId, number>>;
  activeTea: TeaId;
  equipped: EquipmentMap;
  bag: GearItem[];
  stash: GearItem[];
  lockedItemIds: string[];
  talents: TalentAllocations;
  talentsByClass?: Partial<Record<ClassId, TalentAllocations>>;
  spellMorphs: SpellMorphSelections;
  campUpgrades: CampUpgradeRanks;
  bounties: BountyEntry[];
  bountyCycleSeq: number;
  codex: CodexState;
  totalKills: number;
  bossKills: number;
  runsCleared: number;
  act1Completed: boolean;
  act1FinaleSeen: boolean;
  act2Completed: boolean;
  act2FinaleSeen: boolean;
  /** Set on load when an old talent tree was handed back; the game tells the player once and clears it. */
  talentsRefunded?: boolean;
  /** Expedition in progress; absent on older saves. */
  run?: RunSnapshot;
}

export interface HeroHudSnapshot {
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
  runesOwned: Partial<Record<RuneId, number>>;
  floodgatesOpened: number;
  lanternGlowStacks: number;
  magicFindPct: number;
  unspentTalents: number;
  claimableBounties: number;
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
  } | null;
  talents: TalentAllocations;
  spellMorphs: SpellMorphSelections;
  campUpgrades: CampUpgradeRanks;
  bounties: BountyEntry[];
  codex: CodexState;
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
  act2FinaleSeen: boolean;
  interactPrompt: {
    keyLabel: string;
    title: string;
    subtitle: string;
    kind: 'rowan' | 'portal' | 'stash' | 'gate' | 'orin' | 'floodgate' | 'skiff' | 'bell_shrine';
    portalId?: string;
    targetId?: string;
  } | null;
  areaBanner: {
    title: string;
    subtitle: string;
    timestamp: number;
    slam?: boolean;
  } | null;
  activeBossBar: {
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
    beat: FinaleBeatId;
    /** True once the scene takes over the screen and the normal HUD hides. */
    locked: boolean;
    totalKills: number;
    epicsFound: number;
    epicsTotal: number;
  } | null;
  statusMessage: string | null;
}

export interface SpellRollResult {
  amount: number;
  isCrit: boolean;
  isHeal: boolean;
}

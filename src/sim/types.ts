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
  | 'eclipse_decoy';

export type TeaId = 'pine_classic' | 'misty_mint' | 'spiced_cider' | 'starlight_chamomile';

export type WorldTier = 'cozy' | 'adventurer' | 'heroic';

export type AreaId = 'overworld' | 'mossy_burrow' | 'thornback_hollow' | 'marcus_sanctum';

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
  | 'bastion_slam';

export type SpellMorphSlot = 'slot2' | 'slot3' | 'slot5';
export type SpellMorphChoice = 'a' | 'b';
export type SpellMorphSelections = Partial<Record<SpellMorphSlot, SpellMorphChoice>>;

export type SpellRank = 1 | 2 | 3;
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
  hotkey: '1' | '2' | '3' | '4' | '5';
  name: string;
  school: 'ember' | 'nature' | 'hearth';
  targetMode: SpellTargetMode;
  range: number;
  radius: number;
  castTimeSec: number;
  icon: string;
  summary: string;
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
  | 'knight_unyielding_bulwark';

export interface TalentDefinition {
  id: TalentId;
  classId: ClassId;
  branch: TalentBranch;
  tier: 1 | 2 | 3;
  name: string;
  maxRank: number;
  requires?: TalentId;
  icon: string;
  summary: (rank: number) => string;
  perRankStats?: StatBlock;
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
  passives: Set<ChasePassiveId>;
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
  | 'marcus_rattlesnake'
  | 'target_dummy';

export type MobTier = 'normal' | 'miniboss' | 'actboss';

export interface MobEntity {
  id: string;
  kind: MobKind;
  tier: MobTier;
  name: string;
  affix?: string;
  level: number;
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
  phase2Triggered?: boolean;
  heroicAffix?: 'swift' | 'venomous' | 'ember_ringed';
  lanternMarkTimer?: number;
  poisonBurnTimer?: number;
  poisonBurnTick?: number;
  teaOnly?: TeaId;
  isDummy?: boolean;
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
  damage: number;
  maxHpPctDamage?: number;
  followSource?: boolean;
  isRattleEnrage?: boolean;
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
  marcusDefeated: boolean;
  title: string;
  objective: string;
}

export interface MinimapBlip {
  x: number;
  y: number;
  kind: 'hero' | 'campfire' | 'waystone' | 'shrine' | 'portal' | 'mob' | 'miniboss' | 'actboss' | 'loot' | 'herb' | 'chest';
}

export interface PersistentRpgState {
  version: 2;
  classId: ClassId;
  worldTier: WorldTier;
  level: number;
  xp: number;
  hearthDust: number;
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
}

export interface HeroHudSnapshot {
  name: string;
  classId: ClassId;
  worldTier: WorldTier;
  currentArea: AreaId;
  areaName: string;
  areaWidth: number;
  areaHeight: number;
  actNumber: number;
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
  interactPrompt: {
    keyLabel: string;
    title: string;
    subtitle: string;
    kind: 'rowan' | 'portal' | 'stash';
    portalId?: string;
  } | null;
  areaBanner: {
    title: string;
    subtitle: string;
    timestamp: number;
  } | null;
  activeBossBar: {
    name: string;
    subtitle: string;
    hp: number;
    maxHp: number;
    phase2: boolean;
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
  statusMessage: string | null;
}

export interface SpellRollResult {
  amount: number;
  isCrit: boolean;
  isHeal: boolean;
}

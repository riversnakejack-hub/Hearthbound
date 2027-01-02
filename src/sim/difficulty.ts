import { generateSmartLootItem } from './loot';
import type { Rng } from './rng';
import type { ActId, ClassId, GearItem, GearSlot, MobEntity, MobKind, WorldTier } from './types';

export interface WorldTierConfig {
  id: WorldTier;
  label: string;
  badge: string;
  description: string;
  scaleToHeroLevel: boolean;
  levelOffset: number;
  hpMult: number;
  dmgMult: number;
  /** Extra boss health on top of hpMult, so harder tiers ask for a longer clean performance. */
  bossHpMult: number;
  /** Applied to telegraphed ground attacks only: damage a careful player can avoid entirely. */
  groundAttackMult: number;
  /** Applied to volleys Act 2 bosses fire in straight lines: a sidestep avoids them, but several can land at once. */
  volleyMult: number;
  /** Each ground attack that lands makes the next one within OFF_BALANCE_SEC hurt this much more. */
  offBalanceStep: number;
  /** Multiplies the pause between Marcus's attacks. Warning times never shrink. */
  bossTempo: number;
  /** How many lunges or eruptions a boss strings together. */
  chargeChain: number;
  /** How much of a stagger sticks to a boss. */
  bossStaggerMult: number;
  /** After a stagger breaks a boss's move, how long the boss holds firm against the next one. */
  bossBraceSec: number;
  /**
   * Boss lunges and venom rain follow the hero, then lock this long before landing. null = aimed once, never
   * follows. Short enough on Heroic that walking out is not an option: hop.
   */
  trackLockSec: number | null;
  /** Share of max HP each venom stack drains per tick. */
  venomPctPerStack: number;
  magicFindBonus: number;
  xpBonusPct: number;
  epicChanceMult: number;
  enableHeroicAffixes: boolean;
}

export const WORLD_TIERS: Record<WorldTier, WorldTierConfig> = {
  cozy: {
    id: 'cozy',
    label: 'Cozy',
    badge: '🌿 Cozy',
    description: 'Foes keep their own level, at a chill pace. Mistakes are forgiven.',
    scaleToHeroLevel: false,
    levelOffset: 0,
    hpMult: 1.0,
    dmgMult: 1.0,
    bossHpMult: 1.0,
    groundAttackMult: 1.0,
    volleyMult: 1,
    offBalanceStep: 0,
    bossTempo: 1.0,
    chargeChain: 1,
    bossStaggerMult: 1,
    bossBraceSec: 0,
    trackLockSec: null,
    venomPctPerStack: 0.015,
    magicFindBonus: 0,
    xpBonusPct: 0,
    epicChanceMult: 1.0,
    enableHeroicAffixes: false,
  },
  adventurer: {
    id: 'adventurer',
    label: 'Adventurer',
    badge: '⚔️ Adventurer',
    description: 'Foes match your Level · 35% sturdier and harder hitting, tougher bosses · +40% Magic Find & +25% XP.',
    scaleToHeroLevel: true,
    levelOffset: 0,
    hpMult: 1.35,
    dmgMult: 1.35,
    bossHpMult: 1.3,
    groundAttackMult: 1.95,
    volleyMult: 1.75,
    offBalanceStep: 0.35,
    bossTempo: 0.85,
    chargeChain: 2,
    bossStaggerMult: 0.7,
    bossBraceSec: 4,
    trackLockSec: 0.5,
    venomPctPerStack: 0.026,
    magicFindBonus: 0.4,
    xpBonusPct: 0.25,
    epicChanceMult: 1.35,
    enableHeroicAffixes: false,
  },
  heroic: {
    id: 'heroic',
    label: 'Heroic',
    badge: '🔥 Heroic',
    description: 'Foes two levels above you, some with special powers · Dodge, or fall · +90% Magic Find & 2× Epics!',
    scaleToHeroLevel: true,
    levelOffset: 2,
    hpMult: 1.75,
    dmgMult: 1.65,
    bossHpMult: 1.3,
    groundAttackMult: 2.7,
    volleyMult: 2.5,
    offBalanceStep: 0.4,
    bossTempo: 0.7,
    chargeChain: 3,
    bossStaggerMult: 0.4,
    bossBraceSec: 7,
    trackLockSec: 0.35,
    venomPctPerStack: 0.034,
    magicFindBonus: 0.9,
    xpBonusPct: 0.55,
    epicChanceMult: 2.0,
    enableHeroicAffixes: true,
  },
};

/**
 * Standing in one attack after another is what gear must not carry, so hits stack up. A hero who slips once and then
 * dodges for this long pays nothing extra.
 */
export const OFF_BALANCE_SEC = 7;
const OFF_BALANCE_MAX_STACKS = 4;
/** While off balance, a hero's own healing works less well: 30% less for each hit, 60% at most. The flask always helps in full. */
export const getOffBalanceHealMult = (recentHits: number, tier: WorldTier): number => (tier === 'cozy' ? 1 : 1 - Math.min(2, Math.max(0, recentHits)) * 0.3);

export function getOffBalanceMult(recentHits: number, tier: WorldTier): number {
  return 1 + Math.min(OFF_BALANCE_MAX_STACKS, recentHits) * WORLD_TIERS[tier].offBalanceStep;
}

/**
 * Ironbark Ward (-30% dmg) always guards against regular melee & Cozy hits,
 * but eating repeated warned boss ground attacks on Adventurer/Heroic cracks the ward
 * so Knight still has to dodge heavy telegraphs instead of face-tanking them.
 */
export function computeWardMitigationMult(
  wardActive: boolean,
  isBossGroundAttack: boolean,
  offBalanceHits: number,
  tier: WorldTier,
): number {
  if (!wardActive) return 1;
  if (!isBossGroundAttack || tier === 'cozy' || offBalanceHits <= 0) return 0.7;
  // 1st consecutive boss ground hit while already Off-Balance: half ward (-15%); 2nd+: ward cracked (0%)
  if (offBalanceHits === 1) return tier === 'heroic' ? 0.9 : 0.85;
  return 1;
}

const HEROIC_AFFIXES: ReadonlyArray<{ id: 'swift' | 'venomous' | 'ember_ringed'; label: string }> = [
  { id: 'swift', label: 'Swift' },
  { id: 'venomous', label: 'Venomous' },
  { id: 'ember_ringed', label: 'Ember-Ringed' },
];

/** Foes from this native level on belong to Act 2. */
export const ACT2_FIRST_LEVEL = 11;

interface Act2Toughness {
  /** Regular foes' health. Heroes arrive with full spell kits, so a pack needs this much to get a turn. */
  foeHp: number;
  bossHp: number;
  /** The Bellkeeper's fight is long already. */
  actBossHp: number;
  /** Multiplies the pause between boss moves. Warnings never get shorter. */
  bossPause: number;
  /** The same again below LAST_STAND_HP. */
  lastStandPause: number;
}

/** Heroes outgrow Act 2 quickly: talents, rare gear and haste multiply each other. */
export const ACT2_TOUGHNESS: Record<WorldTier, Act2Toughness> = {
  cozy: { foeHp: 2.4, bossHp: 1.1, actBossHp: 1.1, bossPause: 1, lastStandPause: 1 },
  adventurer: { foeHp: 4.2, bossHp: 1.7, actBossHp: 1.5, bossPause: 0.78, lastStandPause: 0.8 },
  heroic: { foeHp: 2.2, bossHp: 1.5, actBossHp: 1.2, bossPause: 1, lastStandPause: 0.9 },
};
/** Extra health for Act 1's mini-bosses. Without it they fell before their second move on the harder tiers. */
export const ACT1_MINI_BOSS_HP: Record<WorldTier, number> = { cozy: 1, adventurer: 1.35, heroic: 1.2 };
/**
 * How long each boss holds out, on top of everything else. Measured with `tools/playtest`: a relaxed player on Cozy, an average one on
 * Adventurer and a good one on Heroic, in ordinary rares, should need 20 to 45 seconds for a boss and 45 to 100 for an act's last one.
 */
const BOSS_STAMINA: Partial<Record<MobKind, Partial<Record<WorldTier, number>>>> = {
  grumble_bear: { cozy: 2.4, adventurer: 1.3 },
  elder_bramble_slime: { cozy: 2, adventurer: 1.2 },
  thornback_matriarch: { cozy: 2.5, adventurer: 1.2 },
  mouse_baron: { cozy: 3, adventurer: 1.3 },
  marcus_rattlesnake: { cozy: 1.9, adventurer: 1.2, heroic: 0.78 },
  mire_lantern_frog: { cozy: 1.25 },
  archivist_veyra: { cozy: 1.4, heroic: 0.85 },
  gilded_dredge_crab: { cozy: 1.3 },
  bellkeeper_sentinel: { cozy: 1.9, adventurer: 1.1 },
  captain_clackclaw: { cozy: 1.1 },
  lighthouse_wisp: { cozy: 1.3 },
  tideglass_kraken: { cozy: 1.2 },
  old_barnacle_king: { cozy: 1.3 },
};
/** The same for whoever runs a second floor, by the end of their id. */
const FLOOR_STAMINA: Record<string, Partial<Record<WorldTier, number>>> = {
  mother_morel: { cozy: 3.2, adventurer: 2.1, heroic: 1.4 },
  foreman_ticktock: { cozy: 3.2 },
  sir_overdue: { cozy: 2.1, adventurer: 0.75 },
};
/** Nobody roaming the woods borrows a boss's stamina, and neither does a boss's mirror image. */
export const getBossStamina = (mob: Pick<MobEntity, 'kind' | 'tier' | 'wildRank'> & { id?: string }, tier: WorldTier): number =>
  mob.id?.startsWith('wild-deep-') ? (FLOOR_STAMINA[mob.id.slice('wild-deep-'.length)]?.[tier] ?? 1) : mob.tier === 'normal' || mob.wildRank ? 1 : (BOSS_STAMINA[mob.kind]?.[tier] ?? 1);
const LAST_STAND_HP = 0.4;

const isAct2Foe = (mob: Pick<MobEntity, 'level' | 'nativeLevel'>) => (mob.nativeLevel ?? mob.level) >= ACT2_FIRST_LEVEL;

/** Seconds an Act 2 boss waits before its next move. */
export function getAct2BossPause(mob: Pick<MobEntity, 'hp' | 'maxHp'>, sec: number, tier: WorldTier): number {
  const { bossPause, lastStandPause } = ACT2_TOUGHNESS[tier];
  return sec * WORLD_TIERS[tier].bossTempo * bossPause * (mob.hp < mob.maxHp * LAST_STAND_HP ? lastStandPause : 1);
}

/** HP per level above native. Bosses start with far more HP, so they grow slower to keep fight length steady. */
export const NORMAL_HP_GROWTH = 1.13;
export const ELITE_HP_GROWTH = 1.07;

export function scaleMobForWorldTier(
  mob: MobEntity,
  heroLevel: number,
  tier: WorldTier,
  rng: Rng,
): MobEntity {
  if (mob.isDummy) return { ...mob };
  const cfg = WORLD_TIERS[tier];
  const baseLevel = mob.level;
  const scaledLevel = cfg.scaleToHeroLevel
    ? Math.max(baseLevel, heroLevel + cfg.levelOffset + (mob.tier === 'actboss' ? 1 : 0))
    : baseLevel;
  const levelDiff = Math.max(0, scaledLevel - baseLevel);
  const levelHpMult = Math.pow(mob.isElite ? ELITE_HP_GROWTH : NORMAL_HP_GROWTH, levelDiff);
  const toughness = ACT2_TOUGHNESS[tier];
  const act2HpMult = mob.tier === 'actboss' ? toughness.actBossHp : mob.isElite ? toughness.bossHp : toughness.foeHp;
  // Roaming elites have their own numbers
  const act1HpMult = mob.tier === 'miniboss' && !mob.wildRank ? ACT1_MINI_BOSS_HP[tier] : 1;
  const scaledHp = Math.round(mob.maxHp * levelHpMult * cfg.hpMult * (mob.isElite ? cfg.bossHpMult : 1) * (isAct2Foe(mob) ? act2HpMult : act1HpMult) * getBossStamina(mob, tier));

  let heroicAffix = mob.heroicAffix;
  let affix = mob.affix;
  if (cfg.enableHeroicAffixes && mob.tier !== 'actboss' && rng() < (mob.isElite ? 0.85 : 0.35)) {
    const picked = HEROIC_AFFIXES[Math.floor(rng() * HEROIC_AFFIXES.length) % HEROIC_AFFIXES.length];
    heroicAffix = picked.id;
    affix = affix ? `${affix} · ${picked.label}` : picked.label;
  }

  return {
    ...mob,
    level: scaledLevel,
    nativeLevel: baseLevel,
    hp: scaledHp,
    maxHp: scaledHp,
    heroicAffix,
    affix,
  };
}

export const GAMBLE_SLOT_COSTS: Record<GearSlot, number> = {
  weapon: 50,
  trinket: 50,
  chest: 40,
  helm: 35,
  boots: 35,
};

/**
 * What Rowan asks for a relic. It grows with the hero, as the worth of gear does: at one price for all, a relic at level 30 paid
 * for itself once salvaged, and epics were free for whoever clicked long enough.
 */
export const getRelicCost = (slot: GearSlot, level: number): number => Math.round((GAMBLE_SLOT_COSTS[slot] * (1 + (Math.max(1, level) - 1) / 18)) / 5) * 5;

/** Kettle-Keeper Rowan's Mystery Relic Gamble: targeted-slot Smart-Loot with boosted Rare/Epic odds. */
export function rollMysteryRelic(params: {
  slot: GearSlot;
  heroLevel: number;
  classId: ClassId;
  magicFind: number;
  worldTier: WorldTier;
  rng: Rng;
  idSeed: string;
  actNumber?: ActId;
  owned?: readonly GearItem[];
}): GearItem {
  const { slot, heroLevel, classId, magicFind, worldTier, rng, idSeed, actNumber, owned } = params;
  const tierCfg = WORLD_TIERS[worldTier];
  const epicChance = Math.min(0.26, 0.08 * tierCfg.epicChanceMult * (1 + magicFind * 0.35));
  const rareChance = 0.44;
  const roll = rng();
  const forcedRarity = roll < epicChance ? 'epic' : roll < epicChance + rareChance ? 'rare' : 'uncommon';

  return generateSmartLootItem({
    itemLevel: Math.max(2, heroLevel + (worldTier === 'heroic' ? 1 : 0)),
    classId,
    tier: 'miniboss',
    magicFind,
    rng,
    idSeed,
    forcedRarity,
    forcedSlot: slot,
    actNumber,
    owned,
    sourceLabel: "Rowan's Mystery Relic Gamble",
  });
}

/** What a regular melee foe of this level hits for, before the World Tier multiplier. */
export function getRegularMobHit(level: number): number {
  return 8 + level * 3;
}

/** A Cozy hero is at full risk from this level on. */
const COZY_FULL_DAMAGE_LEVEL = 8;
const COZY_FIRST_LEVEL_DAMAGE = 0.58;

/** Share of every hit a new hero takes on Cozy: gentle at level 1, growing to the full hit as levels come in. */
export function getNewHeroMercy(heroLevel: number, tier: WorldTier): number {
  if (tier !== 'cozy') return 1;
  const grown = Math.min(1, Math.max(0, (heroLevel - 1) / (COZY_FULL_DAMAGE_LEVEL - 1)));
  return COZY_FIRST_LEVEL_DAMAGE + (1 - COZY_FIRST_LEVEL_DAMAGE) * grown;
}

/** After one foe's plain hit or bolt, the others hold theirs this long, so a second pack cannot land everything at once. */
export const PLAIN_HIT_GAP_SEC: Record<WorldTier, number> = { cozy: 0.7, adventurer: 0, heroic: 0 };

/**
 * The most one hit may take, as a share of full health. Foes can be ten levels above a hero on a first time through, and
 * a single mistake should cost dearly without ending the fight.
 */
export const MAX_HIT_SHARE: Record<WorldTier, number> = { cozy: 0.4, adventurer: 0.5, heroic: 0.62 };
export const capHit = (amount: number, maxHp: number, tier: WorldTier): number => Math.min(amount, Math.round(maxHp * MAX_HIT_SHARE[tier]));

/**
 * A ring of shots starts right inside a hero who fights up close, so all of it would land at once. From one volley, two
 * shots count in full and the others only graze.
 */
export const VOLLEY_SEC = 0.25;
export const getVolleyShare = (landedAlready: number): number => (landedAlready < 2 ? 1 : 0.15);

/** A hit this big makes the hero reel, and for a moment nothing else gets through at full strength. */
const REEL_FROM = 0.22;
const REEL_SEC = 0.8;
const REEL_SHARE = 0.06;
export const isReeling = (bigHitSec: number, nowSec: number): boolean => nowSec - bigHitSec < REEL_SEC;
export const isBigHit = (amount: number, maxHp: number): boolean => amount >= maxHp * REEL_FROM;
/** Five wheels of cheese at once are one mistake, not five. */
export const softenWhileReeling = (amount: number, maxHp: number): number => Math.min(amount, Math.round(maxHp * REEL_SHARE));

/** Scaled-up bosses always out-hit a regular foe of their level by at least this much in melee. */
export const BOSS_MELEE_EDGE = 1.15;

/** Bosses shake staggers off sooner on harder tiers, or a Knight could hold one still for the whole fight. */
export function getStaggerSec(mob: Pick<MobEntity, 'isElite'>, sec: number, tier: WorldTier): number {
  return mob.isElite ? sec * WORLD_TIERS[tier].bossStaggerMult : sec;
}

/** Spitting and throwing pages gets only a little quicker on Heroic, or there is no room left for the big moves. */
export const SPIT_TEMPO: Record<WorldTier, number> = { cozy: 1, adventurer: 0.95, heroic: 0.9 };

/** These two hit too often for their full strength to be fair. Measured with heroes on a first time through. */
const BOSS_TEMPER: Partial<Record<MobKind, Partial<Record<WorldTier, number>>>> = {
  marcus_rattlesnake: { heroic: 0.7 },
  archivist_veyra: { adventurer: 0.85, heroic: 0.65 },
  veyra_illusion: { heroic: 0.65 },
};

/**
 * Elite & boss damage is authored at the foe's native level, then grows at the same rate as regular foes.
 * At native level (all of Cozy) the authored number is used untouched.
 */
export function computeBossDamage(
  mob: Pick<MobEntity, 'level' | 'nativeLevel'> & { kind?: MobKind },
  authoredDamage: number,
  tier: WorldTier,
  opts?: { melee?: boolean },
): number {
  const native = mob.nativeLevel ?? mob.level;
  const temper = (mob.kind && BOSS_TEMPER[mob.kind]?.[tier]) ?? 1;
  let damage = authoredDamage * temper;
  if (mob.level > native) {
    damage = (damage * getRegularMobHit(mob.level)) / getRegularMobHit(native);
    // However gentle, never gentler than the small fry of that level
    if (opts?.melee) damage = Math.max(damage, getRegularMobHit(mob.level) * Math.max(1.05, BOSS_MELEE_EDGE * temper));
  }
  return Math.round(damage * WORLD_TIERS[tier].dmgMult);
}

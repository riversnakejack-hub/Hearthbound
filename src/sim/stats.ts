import type { TwistId } from '../data/twists';
import { isTwistId } from './twists';
import { CLASSES } from '../data/classes';
import { TALENT_MAP } from '../data/talents';
import type {
  CampUpgradeRanks,
  ChasePassiveId,
  ClassId,
  CodexState,
  EquipmentMap,
  GearItem,
  HeroComputedStats,
  RuneId,
  SpellPowerId,
  StatKey,
  TalentAllocations,
  TalentEffectKey,
  TalentEffects,
  TalentId,
  TeaId,
} from './types';
import { createDefaultCampUpgrades, createDefaultCodex } from './bounties';
import { BASE_CRIT_CHANCE } from './combat';
import { WORLD_TIERS } from './difficulty';
import { getEffectiveItemStats } from './forging';
import { getActiveSetPowers, getRunePairs, getRuneSong, getSetProgress, getSpellPower, NAMED_RARE_MAP, SET_FOUR_SCORE, SPELL_POWER_SCORE } from './relics';
import { CAMPFIRE_TEAS } from './world';
import type { WorldTier } from './types';

export const HP_PER_VITALITY = 5;
export const POWER_PER_LEVEL = 2;
export const MAX_LANTERN_GLOW_STACKS = 6; // up to +30% Magic Find & XP

const NO_TALENT_EFFECTS: TalentEffects = {
  boltRefundSec: 0,
  finisherRefundSec: 0,
  healRefundSec: 0,
  rootSec: 0,
  pullSpeed: 0,
  aoeEchoPct: 0,
  markExtendSec: 0,
  patchExtraSec: 0,
  hopBurnPct: 0,
  twinMortarPct: 0,
  healBurstPct: 0,
  lastLightHealPct: 0,
  bashWardSec: 0,
  wardExtraSec: 0,
};

export function computeHeroStats(
  level: number,
  classId: ClassId,
  equipped: EquipmentMap,
  talents: TalentAllocations,
  lanternGlowStacks: number,
  activeTea: TeaId = 'pine_classic',
  campUpgrades: CampUpgradeRanks = createDefaultCampUpgrades(),
  codex: CodexState = createDefaultCodex(),
  worldTier: WorldTier = 'cozy',
  /** One power out of the Book of Powers, worn without its epic. */
  bookPower: ChasePassiveId | null = null,
): HeroComputedStats {
  const cls = CLASSES[classId];
  const tea = CAMPFIRE_TEAS[activeTea] ?? CAMPFIRE_TEAS.pine_classic;
  const tierCfg = WORLD_TIERS[worldTier] ?? WORLD_TIERS.cozy;
  const anvilRank = campUpgrades.reforged_anvil ?? 0;
  const kettleRank = campUpgrades.wider_kettle ?? 0;
  const bootsRank = campUpgrades.swift_trailboots ?? 0;
  const owlRank = campUpgrades.lantern_owl ?? 0;
  const codexMf = (codex.discoveredEpics?.length ?? 0) * 0.05;

  let power = cls.basePower + (level - 1) * POWER_PER_LEVEL + tea.powerBonus + anvilRank * 4;
  let vitality = 4 + (level - 1) * 2;
  let critChance = BASE_CRIT_CHANCE + (classId === 'ember_pyromancer' ? 0.05 : 0);
  let haste = tea.hasteBonus;
  let moveSpeedBonus = bootsRank * 0.06;
  let magicFind =
    Math.min(MAX_LANTERN_GLOW_STACKS, Math.max(0, lanternGlowStacks)) * 0.05 +
    tea.magicFindBonus +
    kettleRank * 0.08 +
    codexMf +
    tierCfg.magicFindBonus;
  const xpBonusPct =
    Math.min(MAX_LANTERN_GLOW_STACKS, Math.max(0, lanternGlowStacks)) * 0.05 +
    tea.xpBonusPct +
    kettleRank * 0.08 +
    tierCfg.xpBonusPct;
  let emberBonusPct = 0;
  let briarRadiusBonus = 0;
  let mortarPatchBonusPct = 0;
  let mendBonusPct = 0;
  let damageTakenMult = classId === 'ironbark_knight' ? 0.9 : 1.0;
  const talentEffects = { ...NO_TALENT_EFFECTS };
  const passives = new Set<ChasePassiveId>();
  const runes = new Set<RuneId>();
  const spellPowers = new Set<SpellPowerId>();
  const twists = new Set<TwistId>();

  const applyBlock = (stats?: Partial<Record<StatKey, number>>, mult = 1) => {
    if (!stats) return;
    if (stats.power) power += stats.power * mult;
    if (stats.vitality) vitality += stats.vitality * mult;
    if (stats.critChance) critChance += stats.critChance * mult;
    if (stats.haste) haste += stats.haste * mult;
    if (stats.moveSpeed) moveSpeedBonus += stats.moveSpeed * mult;
    if (stats.magicFind) magicFind += stats.magicFind * mult;
  };

  for (const item of Object.values(equipped)) {
    if (!item) continue;
    applyBlock(getEffectiveItemStats(item), 1);
    if (item.passiveId) passives.add(item.passiveId);
    if (item.runeId) runes.add(item.runeId);
    const spellPower = getSpellPower(item, classId);
    if (spellPower) spellPowers.add(spellPower);
  }
  for (const progress of getSetProgress(equipped)) if (progress.two) applyBlock(progress.set.twoStats);
  const pairs = getRunePairs(runes);
  for (const pair of pairs) applyBlock(pair.stats);
  if (bookPower) passives.add(bookPower);
  const song = getRuneSong(equipped);

  for (const [id, rank] of Object.entries(talents) as Array<[TalentId, number | undefined]>) {
    if (!rank || rank <= 0) continue;
    const def = TALENT_MAP[id];
    if (!def || def.classId !== classId) continue;
    if (isTwistId(id)) twists.add(id);
    applyBlock(def.perRankStats, rank);
    for (const [key, perRank] of Object.entries(def.perRankEffects ?? {}) as Array<[TalentEffectKey, number]>) {
      talentEffects[key] += perRank * rank;
    }
    if (id === 'ember_hearthfire_fury') emberBonusPct += 0.22 * rank;
    if (id === 'pyro_wildfire_crown') emberBonusPct += 0.24 * rank;
    if (id === 'knight_oak_champion') emberBonusPct += 0.25 * rank;
    if (id === 'briar_overgrowth') briarRadiusBonus += 30 * rank;
    if (id === 'pyro_wide_mortar' || id === 'knight_whirl_reach') briarRadiusBonus += 28 * rank;
    if (id === 'pyro_scorched_earth') mortarPatchBonusPct += 0.45 * rank;
    if (id === 'lantern_hearth_grace' || id === 'knight_unyielding_bulwark') mendBonusPct += 0.35 * rank;
    if (id === 'pyro_soothing_ember') mendBonusPct += 0.38 * rank;
    if (id === 'knight_unyielding_bulwark') damageTakenMult *= 0.82;
  }

  const maxHp = Math.round(cls.baseHp + (level - 1) * cls.hpPerLevel + vitality * HP_PER_VITALITY + anvilRank * 18);

  return {
    maxHp,
    power: Math.round(power),
    vitality: Math.round(vitality),
    critChance: Math.min(CRIT_CAP, critChance),
    haste: Math.min(getHasteCap(passives), haste),
    moveSpeedBonus: Math.min(SPEED_CAP, moveSpeedBonus),
    magicFind,
    xpBonusPct,
    emberBonusPct,
    briarRadiusBonus,
    mortarPatchBonusPct,
    mendBonusPct,
    damageTakenMult,
    owlRank,
    hopCooldownMult: Math.max(0.65, 1 - bootsRank * 0.1),
    talentEffects,
    passives,
    runes,
    setPowers: new Set(getActiveSetPowers(equipped)),
    spellPowers,
    twists,
    runePairs: new Set(pairs.map((p) => p.id)),
    runeSongs: new Set(song ? [song.id] : []),
  };
}

/** As high as these go from gear and talents together. */
export const CRIT_CAP = 0.75;
export const SPEED_CAP = 0.55;
export const getHasteCap = (passives: ReadonlySet<ChasePassiveId>): number => (passives.has('tideglass_haste') ? 0.62 : 0.5);

/** The stats that cannot grow any further, so more of them on gear would be lost. */
export function getFullStats(stats: Pick<HeroComputedStats, 'critChance' | 'haste' | 'moveSpeedBonus' | 'passives'>): StatKey[] {
  const full: StatKey[] = [];
  if (stats.critChance >= CRIT_CAP) full.push('critChance');
  if (stats.haste >= getHasteCap(stats.passives)) full.push('haste');
  if (stats.moveSpeedBonus >= SPEED_CAP) full.push('moveSpeed');
  return full;
}

export interface StatDeltaEntry {
  key: StatKey;
  label: string;
  delta: number;
  formatted: string;
}

const STAT_META: Record<StatKey, { label: string; isPct: boolean }> = {
  power: { label: 'Power', isPct: false },
  vitality: { label: 'Vitality', isPct: false },
  critChance: { label: 'Crit', isPct: true },
  haste: { label: 'Haste', isPct: true },
  moveSpeed: { label: 'Move Speed', isPct: true },
  magicFind: { label: 'Magic Find', isPct: true },
};

export function formatStatValue(key: StatKey, value: number, includeSign = false): string {
  const meta = STAT_META[key];
  const sign = includeSign && value > 0 ? '+' : '';
  if (meta.isPct) {
    return `${sign}${Math.round(value * 100)}%`;
  }
  return `${sign}${Math.round(value)}`;
}

export function getStatLabel(key: StatKey): string {
  return STAT_META[key].label;
}

/** Computes green/red WoW-style stat deltas when comparing candidate vs currently equipped item. */
export function compareItemStats(
  candidate: GearItem,
  currentlyEquipped: GearItem | null,
): StatDeltaEntry[] {
  const keys: StatKey[] = ['power', 'vitality', 'critChance', 'haste', 'moveSpeed', 'magicFind'];
  const deltas: StatDeltaEntry[] = [];
  const nextStats = getEffectiveItemStats(candidate);
  const prevStats = currentlyEquipped ? getEffectiveItemStats(currentlyEquipped) : {};

  for (const key of keys) {
    const nextVal = nextStats[key] ?? 0;
    const prevVal = prevStats[key] ?? 0;
    const diff = nextVal - prevVal;
    if (Math.abs(diff) < 0.0001) continue;
    deltas.push({
      key,
      label: STAT_META[key].label,
      delta: diff,
      formatted: `${formatStatValue(key, diff, true)} ${STAT_META[key].label}`,
    });
  }

  return deltas;
}

/**
 * Class-specific DPS stat weights (points per 1 flat Power/Vit, or per 1.00 = 100% rating stat).
 * Tuned directly to combat.ts scaling (Power +0.65/pt, Crit x1.65, Haste 1/(1+h)) + class uptime.
 */
export const CLASS_DPS_WEIGHTS: Record<ClassId, Record<StatKey, number>> = {
  hearth_warden: {
    power: 1.0,
    critChance: 135,
    haste: 115,
    vitality: 0.2,
    moveSpeed: 12,
    magicFind: 0,
  },
  ember_pyromancer: {
    power: 1.0,
    critChance: 155,
    haste: 145,
    vitality: 0.06,
    moveSpeed: 8,
    magicFind: 0,
  },
  ironbark_knight: {
    power: 1.0,
    critChance: 115,
    haste: 110,
    vitality: 0.42,
    moveSpeed: 24,
    magicFind: 0,
  },
};

export const CLASS_STAT_PRIORITY_LABEL: Record<ClassId, string> = {
  hearth_warden: 'Power > Crit > Haste > Vit',
  ember_pyromancer: 'Power > Crit > Haste',
  ironbark_knight: 'Power > Vit > Crit > Haste',
};

const CHASE_PASSIVE_DPS_BONUS: Record<ChasePassiveId, number> = {
  bramble_echo: 6.5,
  rattle_shockwave: 7.5,
  venom_fang: 6.5,
  eclipse_decoy: 6.0,
  grumble_crush: 6.5,
  badger_erupt: 6.5,
  lantern_siphon: 5.5,
  boarhide_ward: 5.5,
  chimebell_echo: 9.0,
  sunken_ward: 8.0,
  clockwork_overdrive: 8.5,
  mirehopper_leap: 7.5,
  veyra_mirror: 9.5,
  bellkeeper_toll: 12.0,
  dredge_shell: 6.5,
  tideglass_haste: 8.5,
  crumb_crown: 7.5,
  marrowby_roots: 8.0,
  admiral_tricorne: 8.5,
  tideglass_surge: 11,
  harborlight_glide: 9.5,
  clackclaw_snare: 11.5,
  lighthouse_prism: 9,
  kraken_undertow: 10.5,
  barnacle_king_crown: 15,
};

export function computeItemDpsScore(item: GearItem, classId: ClassId): number {
  const weights = CLASS_DPS_WEIGHTS[classId];
  const eff = getEffectiveItemStats(item);
  let score = 0;
  for (const [k, val] of Object.entries(eff) as Array<[StatKey, number]>) {
    if (!val) continue;
    score += val * (weights[k] ?? 0);
  }
  if (item.passiveId) {
    score += CHASE_PASSIVE_DPS_BONUS[item.passiveId] ?? 0;
  }
  const spellPower = getSpellPower(item, classId);
  if (spellPower) score += SPELL_POWER_SCORE[NAMED_RARE_MAP[spellPower]!.act];
  return Number(score.toFixed(1));
}

/** What the sets worn add on top of the pieces themselves. */
export function computeSetScore(equipped: EquipmentMap, classId: ClassId): number {
  const weights = CLASS_DPS_WEIGHTS[classId];
  return getSetProgress(equipped).reduce((sum, p) => {
    const two = p.two ? (Object.entries(p.set.twoStats) as Array<[StatKey, number]>).reduce((s, [k, v]) => s + v * weights[k], 0) : 0;
    return sum + two + (p.four ? SET_FOUR_SCORE[p.set.act] : 0);
  }, 0);
}

export interface ItemUpgradeEvaluation {
  candidateScore: number;
  equippedScore: number;
  percentDelta: number;
  verdict: 'upgrade' | 'downgrade' | 'sidegrade';
  isEmptySlot: boolean;
  priorityLabel: string;
}

export function evaluateItemUpgrade(
  candidate: GearItem,
  currentlyEquipped: GearItem | null,
  classId: ClassId,
  /** Everything worn, so a set bonus won or lost by the swap counts too. */
  equipped?: EquipmentMap,
): ItemUpgradeEvaluation {
  const setGain = equipped ? computeSetScore({ ...equipped, [candidate.slot]: candidate }, classId) - computeSetScore(equipped, classId) : 0;
  const candidateScore = Number((computeItemDpsScore(candidate, classId) + setGain).toFixed(1));
  const priorityLabel = CLASS_STAT_PRIORITY_LABEL[classId];

  if (!currentlyEquipped) {
    return {
      candidateScore,
      equippedScore: 0,
      percentDelta: 100,
      verdict: 'upgrade',
      isEmptySlot: true,
      priorityLabel,
    };
  }

  const equippedScore = computeItemDpsScore(currentlyEquipped, classId);
  const denom = Math.max(4, equippedScore);
  const rawPct = Math.round(((candidateScore - equippedScore) / denom) * 100);
  const percentDelta = Math.max(-99, Math.min(999, rawPct));
  const verdict = percentDelta > 0 ? 'upgrade' : percentDelta < 0 ? 'downgrade' : 'sidegrade';

  return {
    candidateScore,
    equippedScore,
    percentDelta,
    verdict,
    isEmptySlot: false,
    priorityLabel,
  };
}

import type { MobEntity, SpellMorphChoice, SpellRank } from './types';

/**
 * Ultimates flatten packs at full strength, but their own hits are softened on bosses: a boss should lose a good
 * bite of health to one, not skip its phases. The haste, crit and toughness they grant are never reduced.
 */
export const ULTIMATE_BOSS_DAMAGE_MULT = 0.2;

export function getUltimateDamageMult(mob: Pick<MobEntity, 'isElite'>, fromUltimate: boolean): number {
  return fromUltimate && mob.isElite ? ULTIMATE_BOSS_DAMAGE_MULT : 1;
}

const rankScale = (rank: SpellRank) => 1 + (rank - 1) * 0.25;

/** One Astral Hearthstorm meteor. */
export function getStarfallDamage(power: number, rank: SpellRank): number {
  return Math.round((46 + power * 1.45) * rankScale(rank));
}

/** One beat of Titan of the Worldtree's briar tempest. */
export function getTitanPulseDamage(power: number, rank: SpellRank): number {
  return Math.round((42 + power * 1.25) * rankScale(rank));
}

/** The ember nova chained to every cast during Supernova Cataclysm. */
export function getSolarNovaDamage(power: number): number {
  return Math.round(24 + power * 0.95);
}

export type UltimateId = 'astral_hearthstorm' | 'supernova_cataclysm' | 'worldtree_titan';

export interface UltimateForm {
  extraSec: number;
  cooldownCutSec: number;
  /** Share of full health mended as it begins. */
  healPct: number;
  /** Seconds between falling stars. */
  starSec: number;
  starsLeaveEmbers: boolean;
  meteors: number;
  thornMult: number;
  thornRadius: number;
}

const PLAIN: UltimateForm = { extraSec: 0, cooldownCutSec: 0, healPct: 0, starSec: 0.8, starsLeaveEmbers: false, meteors: 3, thornMult: 1, thornRadius: 230 };
const FORMS: Record<UltimateId, { base?: Partial<UltimateForm>; a: Partial<UltimateForm>; b: Partial<UltimateForm> }> = {
  astral_hearthstorm: { a: { starSec: 0.53, starsLeaveEmbers: true }, b: { extraSec: 3, healPct: 0.25 } },
  supernova_cataclysm: { a: { meteors: 5 }, b: { extraSec: 3, cooldownCutSec: 20 } },
  worldtree_titan: { base: { healPct: 0.5 }, a: { thornMult: 1.3, thornRadius: 280 }, b: { extraSec: 4, healPct: 0.75 } },
};

/** What an ultimate does in the form the hero picked. */
export function getUltimateForm(id: UltimateId, choice: SpellMorphChoice | undefined): UltimateForm {
  const { base, a, b } = FORMS[id];
  return { ...PLAIN, ...base, ...(choice === 'a' ? a : choice === 'b' ? b : {}) };
}

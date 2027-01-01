import type { MobEntity, SpellRank } from './types';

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

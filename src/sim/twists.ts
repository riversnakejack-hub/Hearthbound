import { THIRD_FORMS, TWISTS, type TwistId } from '../data/twists';
import type { SpellDefinition, SpellId, SpellMorphChoice, Vec2 } from './types';

export const isTwistId = (id: string): id is TwistId => id in TWISTS;

/** How far a spell reaches for a hero with these talents. */
export function getSpellRange(spell: Pick<SpellDefinition, 'id' | 'range'>, hasTwist: (id: TwistId) => boolean): number {
  return spell.range + (spell.id === 'shield_bash' && hasTwist('knight_shield_toss') ? TWISTS.knight_shield_toss.extraRange : 0);
}

/** What the wide version (the second choice) of a spell adds to its area. */
const WIDE_FORM: Partial<Record<SpellId, number>> = { briar_nova: 45, kindle_ring: 45, thorn_whirlwind: 45, phoenix_mortar: 35, bastion_slam: 45 };

export interface SpellReach {
  /** How far away the target may be. 0 for spells around the hero. */
  range: number;
  /** Size of the area it hits. 0 for a single target. */
  radius: number;
}

/** How far a spell reaches and how wide it hits, with everything the hero has picked. The fight and the action bar both ask here. */
export function getSpellReach(
  spell: Pick<SpellDefinition, 'id' | 'range' | 'radius' | 'isUltimate'>,
  { hasTwist, morph, radiusBonus }: { hasTwist: (id: TwistId) => boolean; morph: SpellMorphChoice | undefined; radiusBonus: number },
): SpellReach {
  if (spell.isUltimate) return { range: 0, radius: spell.radius };
  if (spell.id === 'bastion_slam' && morph === 'c') return { range: 0, radius: THIRD_FORMS.longCrack.length };
  const isArea = spell.id in WIDE_FORM;
  return {
    range: spell.id === 'kindle_ring' && morph === 'c' ? 0 : getSpellRange(spell, hasTwist),
    radius: isArea ? spell.radius + radiusBonus + (morph === 'b' ? (WIDE_FORM[spell.id] ?? 0) : 0) : 0,
  };
}

/** Distances in the game's own words. A pace is ten pixels. */
export const toPaces = (px: number): number => Math.round(px / 10);

/** What a guard gives back when it ends, from the damage that got through it. */
export function getGrudgeDamage(taken: number, power: number): number {
  const { returned, basePower, maxPower } = TWISTS.knight_long_grudge;
  return Math.round(Math.min(power * maxPower, power * basePower + taken * returned));
}

/** Where each beam of a fan ends, the middle one first. */
export function getFanEnds(from: Vec2, toward: Vec2, length: number): Vec2[] {
  const middle = Math.atan2(toward.y - from.y, toward.x - from.x);
  return THIRD_FORMS.lanceFan.angles.map((a) => ({ x: from.x + Math.cos(middle + a) * length, y: from.y + Math.sin(middle + a) * length }));
}

/** Moves a patch of fire toward a spot, never past it. */
export function creepToward(patch: Vec2, goal: Vec2, step: number): Vec2 {
  const d = Math.hypot(goal.x - patch.x, goal.y - patch.y);
  if (d <= step) return { x: goal.x, y: goal.y };
  return { x: patch.x + ((goal.x - patch.x) / d) * step, y: patch.y + ((goal.y - patch.y) / d) * step };
}

/** The speed of a leap that lands just short of a foe, or null when they are too close or too far for one. */
export function planLeap(from: Vec2, to: Vec2): { vx: number; vy: number; sec: number } | null {
  const { range, sec } = TWISTS.knight_bastion_leap;
  const d = Math.hypot(to.x - from.x, to.y - from.y);
  const travel = Math.min(range, d - 60);
  if (d < 110 || d > range + 130) return null;
  return { vx: ((to.x - from.x) / d) * (travel / sec), vy: ((to.y - from.y) / d) * (travel / sec), sec };
}

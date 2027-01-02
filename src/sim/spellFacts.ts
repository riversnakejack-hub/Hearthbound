import { TALENT_MAP } from '../data/talents';
import { THIRD_FORMS } from '../data/twists';
import { computeHeal, getSpellRankSpec, POWER_SHARE } from './combat';
import type { HeroComputedStats, SpellDefinition, SpellMorphChoice, SpellRank, TalentAllocations, TalentId } from './types';

/** What the picked form does to a spell's own hit. The fight and the tooltip both read this. */
export function getFormMult(spell: Pick<SpellDefinition, 'id' | 'hotkey'>, morph: SpellMorphChoice | undefined): number {
  if (morph === 'b') return spell.hotkey === '5' ? 1.3 : spell.hotkey === '3' ? 1.18 : 1;
  if (morph !== 'c') return 1;
  if (spell.id === 'starlight_lance') return THIRD_FORMS.lanceFan.share;
  if (spell.id === 'kindle_ring') return THIRD_FORMS.hearthMoat.share;
  return spell.id === 'bastion_slam' ? THIRD_FORMS.longCrack.share : 1;
}

export interface SpellNumbers {
  min: number;
  max: number;
  /** How much more the next rank does, in whole percent. 0 at the last rank. */
  nextPct: number;
}

/** What one cast really does for this hero, before luck, foes and short-lived boosts have their say. */
export function getSpellNumbers(
  spell: SpellDefinition,
  rank: SpellRank,
  stats: Pick<HeroComputedStats, 'power' | 'maxHp' | 'emberBonusPct' | 'mendBonusPct'>,
  morph: SpellMorphChoice | undefined,
): SpellNumbers {
  const isHeal = spell.targetMode === 'self';
  const mult = isHeal ? 1 + stats.mendBonusPct : (spell.school === 'ember' ? 1 + stats.emberBonusPct : 1) * (spell.isUltimate ? 1 : getFormMult(spell, morph));
  const at = (r: SpellRank): [number, number] => {
    const { minValue, maxValue } = getSpellRankSpec(spell, r);
    const [lo, hi] = [minValue, maxValue].map((v) => Math.round((v + stats.power * POWER_SHARE) * mult));
    return isHeal ? [computeHeal(lo, stats.maxHp), computeHeal(hi, stats.maxHp)] : [lo, hi];
  };
  const [min, max] = at(rank);
  const next = rank < 5 ? at((rank + 1) as SpellRank) : [min, max];
  return { min, max, nextPct: Math.round(((next[0] + next[1]) / (min + max) - 1) * 100) };
}

/** Learned talents that name this spell, for its tooltip. */
export function getTalentsOnSpell(spellName: string, talents: TalentAllocations): string[] {
  return (Object.entries(talents) as Array<[TalentId, number]>)
    .filter(([id, rank]) => rank > 0 && TALENT_MAP[id]?.summary(rank).includes(spellName))
    .map(([id]) => TALENT_MAP[id].name);
}

/** One line of what would change: what it is, now, and then. */
export interface ChangeLine {
  label: string;
  from: string;
  to: string;
  isBetter: boolean;
}

type ComparedStats = Pick<HeroComputedStats, 'power' | 'maxHp' | 'emberBonusPct' | 'mendBonusPct' | 'critChance' | 'haste' | 'moveSpeedBonus' | 'magicFind'>;

/** What another set of stats would do, told in spells and health rather than in points. */
export function compareStats(
  spells: readonly SpellDefinition[],
  rank: SpellRank,
  getMorph: (spell: SpellDefinition) => SpellMorphChoice | undefined,
  now: ComparedStats,
  then: ComparedStats,
): ChangeLine[] {
  const lines: ChangeLine[] = [];
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const add = (label: string, from: string, to: string, isBetter: boolean) => from !== to && lines.push({ label, from, to, isBetter });
  // The first spell that changes stands for the others, but a heal is another matter
  for (const isHeal of [false, true]) {
    const changed = spells
      .filter((s) => !s.isUltimate && (s.targetMode === 'self') === isHeal)
      .map((s) => ({ s, a: getSpellNumbers(s, rank, now, getMorph(s)), b: getSpellNumbers(s, rank, then, getMorph(s)) }))
      .filter(({ a, b }) => a.min !== b.min || a.max !== b.max);
    const first = changed[0];
    if (first) add(first.s.name, `${first.a.min}–${first.a.max}`, `${first.b.min}–${first.b.max}`, first.b.max > first.a.max);
  }
  add('Crit', pct(now.critChance), pct(then.critChance), then.critChance > now.critChance);
  add('Haste', pct(now.haste), pct(then.haste), then.haste > now.haste);
  add('Health', `${now.maxHp}`, `${then.maxHp}`, then.maxHp > now.maxHp);
  add('Speed', `+${pct(now.moveSpeedBonus)}`, `+${pct(then.moveSpeedBonus)}`, then.moveSpeedBonus > now.moveSpeedBonus);
  add('Magic Find', `+${pct(now.magicFind)}`, `+${pct(then.magicFind)}`, then.magicFind > now.magicFind);
  return lines;
}

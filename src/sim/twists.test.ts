import { describe, expect, it } from 'vitest';
import { SPELL_MORPHS_BY_CLASS } from '../data/morphs';
import { getClassSpell, getSpellsForClass, SPELL_MAP } from '../data/spells';
import { getTalentsForClass, TALENT_MAP } from '../data/talents';
import { MASTERY_TIER, THIRD_FORMS, TWISTS, type TwistId } from '../data/twists';
import { createDefaultSaveState } from './save';
import { parseRpgSaveWithZod } from './saveSchema';
import { computeHeroStats } from './stats';
import { creepToward, getFanEnds, getGrudgeDamage, getSpellRange, getSpellReach, planLeap, toPaces } from './twists';
import { getTalentLockReason, MASTERY_MIN_LEVEL } from './talents';
import type { ClassId } from './types';

const CLASSES: readonly ClassId[] = ['hearth_warden', 'ember_pyromancer', 'ironbark_knight'];
const NO_GEAR = { weapon: null, helm: null, chest: null, boots: null, trinket: null };
const IDS = Object.keys(TWISTS) as TwistId[];
const MASTERIES = IDS.filter((id) => TALENT_MAP[id].tier === MASTERY_TIER);

describe('talents that change a spell', () => {
  it('gives every class five, one rank each, beside the old third-row talents', () => {
    for (const cls of CLASSES) {
      const own = getTalentsForClass(cls).filter((t) => t.id in TWISTS && t.tier < MASTERY_TIER);
      expect(own, cls).toHaveLength(5);
      expect(own.every((t) => t.tier === 3 && t.maxRank === 1), cls).toBe(true);
      expect(new Set(own.map((t) => t.icon)).size, cls).toBe(5);
    }
  });

  it('ends every branch with a mastery that waits for Act 3 and its capstone', () => {
    expect(MASTERIES).toHaveLength(9);
    expect(new Set(MASTERIES.map((id) => TALENT_MAP[id].branch)).size).toBe(9);
    for (const id of MASTERIES) {
      const capstone = TALENT_MAP[id].requires!;
      expect(TALENT_MAP[capstone], id).toMatchObject({ tier: 4, branch: TALENT_MAP[id].branch });
      expect(getTalentLockReason(id, MASTERY_MIN_LEVEL - 1, { [capstone]: 1 })).toContain('level 21');
      expect(getTalentLockReason(id, MASTERY_MIN_LEVEL, {})).toContain(TALENT_MAP[capstone].name);
      expect(getTalentLockReason(id, MASTERY_MIN_LEVEL, { [capstone]: 1 })).toBeNull();
    }
  });

  it('reaches the hero only once learned, and only for the right class', () => {
    for (const id of IDS) {
      const { classId } = TALENT_MAP[id];
      expect([...computeHeroStats(20, classId, NO_GEAR, { [id]: 1 }, 0).twists]).toEqual([id]);
      expect(computeHeroStats(20, classId, NO_GEAR, {}, 0).twists.size).toBe(0);
      expect(computeHeroStats(20, CLASSES.find((c) => c !== classId)!, NO_GEAR, { [id]: 1 }, 0).twists.size).toBe(0);
    }
  });

  it('throws the shield further, and nothing else', () => {
    const all = () => true;
    expect(getSpellRange(SPELL_MAP.shield_bash, all)).toBe(SPELL_MAP.shield_bash.range + 190);
    expect(getSpellRange(SPELL_MAP.shield_bash, () => false)).toBe(SPELL_MAP.shield_bash.range);
    expect(getSpellRange(SPELL_MAP.oak_cleave, all)).toBe(SPELL_MAP.oak_cleave.range);
  });

  it('pays a grudge back in line with Power, whatever hit the hero', () => {
    expect(getGrudgeDamage(0, 100)).toBe(60);
    expect(getGrudgeDamage(60, 100)).toBe(132);
    expect(getGrudgeDamage(5000, 100)).toBe(250);
    expect(getGrudgeDamage(5000, 200)).toBe(500);
  });

  it('leaps to just short of a foe, never past one', () => {
    const land = (x: number) => {
      const plan = planLeap({ x: 0, y: 0 }, { x, y: 0 });
      return plan && plan.vx * plan.sec;
    };
    expect(land(80)).toBeNull();
    expect(land(200)).toBeCloseTo(140);
    expect(land(360)).toBeCloseTo(240);
    expect(land(900)).toBeNull();
  });

  it('creeps up to a foe and stops there', () => {
    expect(creepToward({ x: 0, y: 0 }, { x: 30, y: 40 }, 10)).toEqual({ x: 6, y: 8 });
    expect(creepToward({ x: 0, y: 0 }, { x: 3, y: 4 }, 10)).toEqual({ x: 3, y: 4 });
  });
});

describe('third spell forms', () => {
  it('has one per class, and keeps it in the save', () => {
    for (const cls of CLASSES) expect(SPELL_MORPHS_BY_CLASS[cls].flatMap((g) => g.options).filter((o) => o.choice === 'c'), cls).toHaveLength(1);
    const defaults = createDefaultSaveState();
    const save = parseRpgSaveWithZod(JSON.parse(JSON.stringify({ ...defaults, level: 9, spellMorphs: { slot5: 'c' } })), defaults)!;
    expect(save.spellMorphs.slot5).toBe('c');
  });

  it('spreads the three beams evenly around the target', () => {
    const [mid, left, right] = getFanEnds({ x: 0, y: 0 }, { x: 50, y: 0 }, 400);
    expect(mid).toEqual({ x: 400, y: 0 });
    expect(left.x).toBeCloseTo(right.x);
    expect(left.y).toBeCloseTo(-right.y);
    expect(THIRD_FORMS.lanceFan.share).toBeLessThan(1);
  });
});

describe('how far a spell reaches', () => {
  const plain = { hasTwist: () => false, morph: undefined, radiusBonus: 0 };
  it('grows with talents and the wide form, and only for spells that hit an area', () => {
    const nova = SPELL_MAP.briar_nova!;
    expect(getSpellReach(nova, plain)).toEqual({ range: 0, radius: 175 });
    expect(getSpellReach(nova, { ...plain, radiusBonus: 60 }).radius).toBe(235);
    expect(getSpellReach(nova, { ...plain, radiusBonus: 60, morph: 'b' }).radius).toBe(280);
    expect(getSpellReach(SPELL_MAP.phoenix_mortar!, { ...plain, morph: 'b' })).toEqual({ range: 440, radius: 180 });
    expect(getSpellReach(SPELL_MAP.hearthbolt!, { ...plain, radiusBonus: 60, morph: 'b' }).radius).toBe(0);
  });
  it('follows the spells whose third form changes their shape', () => {
    expect(getSpellReach(SPELL_MAP.kindle_ring!, { ...plain, morph: 'c' }).range).toBe(0);
    expect(getSpellReach(SPELL_MAP.bastion_slam!, { ...plain, morph: 'c' }).radius).toBe(THIRD_FORMS.longCrack.length);
  });
  it('casts every spell the way its own class has it', () => {
    for (const c of CLASSES) for (const s of getSpellsForClass(c)) expect(getClassSpell(c, s.id)).toBe(s);
    expect(getClassSpell('ember_pyromancer', 'hearthbolt')!.range).toBeGreaterThan(getClassSpell('hearth_warden', 'hearthbolt')!.range);
    expect(getClassSpell('ironbark_knight', 'hearthbolt')).toBeUndefined();
  });
  it('speaks in paces, never in pixels', () => {
    expect(toPaces(437)).toBe(44);
    const texts = [
      ...CLASSES.flatMap((c) => getTalentsForClass(c).flatMap((t) => [1, 2, 3].map((r) => t.summary(r)))),
      ...CLASSES.flatMap((c) => SPELL_MORPHS_BY_CLASS[c].flatMap((g) => g.options.map((o) => o.description))),
      ...CLASSES.flatMap((c) => getSpellsForClass(c)).flatMap((s) => [s.summary, ...Object.values(s.ranks).map((r) => r.bonusText ?? '')]),
    ];
    expect(texts.filter((t) => /\dpx/.test(t))).toEqual([]);
  });
});

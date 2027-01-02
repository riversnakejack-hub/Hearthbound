import { describe, expect, it } from 'vitest';
import { createActRun } from '../render/areaRuntime';
import { getSpellsForClass } from '../data/spells';
import { ACT_HOMES } from './actHomes';
import { RUSH_HIT } from './coastFoes';
import { applyHasteToCooldown, getSpellRankSpec, getUnlockedSpellRank } from './combat';
import { computeBossDamage, getRegularMobHit, WORLD_TIERS } from './difficulty';
import { computeHeroStats } from './stats';
import { makeEverydayGear } from './testGear';
import type { ActId, ClassId, WorldTier } from './types';

const CLASSES: readonly ClassId[] = ['hearth_warden', 'ember_pyromancer', 'ironbark_knight'];
const TIERS: readonly WorldTier[] = ['cozy', 'adventurer', 'heroic'];
const mean = (list: readonly number[]) => list.reduce((a, b) => a + b, 0) / list.length;

/** One hero in ordinary rares, no talents, against one ordinary foe of their own level. Moving and dodging costs a quarter of the damage. */
function measure(act: ActId, level: number, tier: WorldTier, classId: ClassId) {
  const foes = createActRun(act, level, tier, 5).areas[ACT_HOMES[act].area]!.mobs.filter(
    (m) => m.tier === 'normal' && !m.isDummy && !m.wildRank && Math.abs((m.nativeLevel ?? m.level) - level) <= 1,
  );
  const heroes = [1, 2, 3, 4, 5, 6].map((seed) => computeHeroStats(level, classId, makeEverydayGear(classId, level, act, seed), {}, 0));
  const dps = mean(
    heroes.map((st) =>
      getSpellsForClass(classId)
        .filter((s) => s.targetMode !== 'self' && s.hotkey !== '6')
        .reduce((sum, s) => {
          const r = getSpellRankSpec(s, getUnlockedSpellRank(level));
          return sum + (((r.minValue + r.maxValue) / 2 + st.power * 0.65) * (1 + st.critChance * 0.6)) / applyHasteToCooldown(r.cooldownSec, st.haste);
        }, 0),
    ),
  );
  const share = (hit: number) => (hit * mean(heroes.map((h) => h.damageTakenMult))) / mean(heroes.map((h) => h.maxHp));
  const foe = foes[0];
  return {
    killSec: mean(foes.map((m) => m.maxHp)) / (dps * 0.75),
    /** Share of the hero's health. */
    plainHit: share(mean(foes.map((m) => getRegularMobHit(m.level))) * WORLD_TIERS[tier].dmgMult),
    rushHit: share(computeBossDamage(foe, getRegularMobHit(foe.nativeLevel ?? foe.level) * RUSH_HIT.pinch, tier) * WORLD_TIERS[tier].groundAttackMult),
  };
}

describe('The step from Act 2 to Act 3, in ordinary gear', () => {
  for (const classId of CLASSES) {
    it(`keeps fights as long and as dangerous as before for the ${classId}`, () => {
      for (const tier of TIERS) {
        const before = measure(2, 20, tier, classId);
        for (const level of [21, 24, 26]) {
          const now = measure(3, level, tier, classId);
          const at = `${tier} ${level}`;
          expect(now.killSec / before.killSec, at).toBeGreaterThan(0.8);
          expect(now.killSec / before.killSec, at).toBeLessThan(1.35);
          expect(now.plainHit / before.plainHit, at).toBeGreaterThan(0.8);
          expect(now.plainHit / before.plainHit, at).toBeLessThan(1.3);
        }
      }
    });
  }

  it('keeps Heroic a real fight, and nobody falls to a single hit', () => {
    for (const classId of CLASSES) {
      const [cozy, adventurer, heroic] = TIERS.map((tier) => measure(3, 24, tier, classId));
      expect(cozy.killSec).toBeLessThan(2.6);
      expect(heroic.killSec).toBeGreaterThan(cozy.killSec * 1.6);
      expect(heroic.plainHit).toBeGreaterThan(cozy.plainHit * 1.6);
      // Worth dodging everywhere: three or four mistakes in a row end a Heroic fight
      expect(cozy.rushHit).toBeGreaterThan(cozy.plainHit * 0.9);
      expect(adventurer.rushHit).toBeGreaterThan(cozy.rushHit);
      expect(heroic.rushHit).toBeGreaterThan(0.22);
      expect(heroic.rushHit).toBeLessThan(0.5);
    }
  });

  it('makes a hero stronger with every level and better gear', () => {
    for (const classId of CLASSES) {
      // Single drops vary a lot, so this looks at twenty outfits at a time
      const typical = (level: number, gearLevel: number, stat: 'power' | 'maxHp') =>
        mean(Array.from({ length: 20 }, (_, seed) => computeHeroStats(level, classId, makeEverydayGear(classId, gearLevel, 3, seed + 1), {}, 0)[stat]));
      for (const stat of ['power', 'maxHp'] as const) {
        expect(typical(24, 24, stat), stat).toBeGreaterThan(typical(24, 18, stat));
        expect(typical(24, 24, stat), stat).toBeGreaterThan(typical(21, 21, stat));
      }
    }
  });
});

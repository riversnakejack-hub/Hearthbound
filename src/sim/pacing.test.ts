import { isTwistId } from './twists';
import { describe, expect, it } from 'vitest';
import { getTalentsForClass, TALENT_MAP } from '../data/talents';
import { createActRun } from '../render/areaRuntime';
import { getKillXp, xpForLevel } from './combat';
import { generateSmartLootItem, shouldMobDropLoot } from './loot';
import { getOffBalanceMult } from './difficulty';
import { createRng } from './rng';
import { createDefaultSaveState } from './save';
import { parseRpgSaveWithZod } from './saveSchema';
import { computeHeroStats } from './stats';
import {
  allocateTalentPoint,
  getNextTalentPointLevel,
  getTalentLockReason,
  getTotalTalentPoints,
  getUnspentTalentPoints,
  refundTalentsIfOutdated,
  type TalentProgress,
} from './talents';
import type { ClassId, EquipmentMap, TalentAllocations, TalentId } from './types';

const CLASS_IDS: readonly ClassId[] = ['hearth_warden', 'ember_pyromancer', 'ironbark_knight'];
const NO_GEAR: EquipmentMap = { weapon: null, helm: null, chest: null, boots: null, trinket: null };
const hero = (level: number, act1Completed = false, act2Completed = false): TalentProgress => ({ level, act1Completed, act2Completed });
const FINISHED = hero(20, true, true);

/** Spends every point it can, trying talents in the given order. */
function spend(progress: TalentProgress, order: readonly TalentId[]): TalentAllocations {
  let tree: TalentAllocations = {};
  for (let pass = 0; pass < 30; pass++) for (const id of order) tree = allocateTalentPoint(id, progress, tree);
  return tree;
}

describe('talent pacing', () => {
  it('hands out a point every second level, plus one for each act boss', () => {
    expect([1, 2, 3, 4, 5].map((l) => getTotalTalentPoints(hero(l)))).toEqual([1, 1, 2, 2, 3]);
    expect(getTotalTalentPoints(hero(20))).toBe(10);
    expect(getTotalTalentPoints(FINISHED)).toBe(12);
    expect(getNextTalentPointLevel(1)).toBe(3);
    expect(getNextTalentPointLevel(4)).toBe(5);
  });

  it('leaves a finished Act 2 hero with a good third of the tree, and two of the three capstones at most', () => {
    for (const cls of CLASS_IDS) {
      // The fifth row belongs to Act 3
      const nodes = getTalentsForClass(cls).filter((t) => t.tier < 5);
      const size = nodes.reduce((sum, t) => sum + t.maxRank, 0);
      const share = getTotalTalentPoints(FINISHED) / size;
      expect(share, cls).toBeGreaterThan(0.35);
      expect(share, cls).toBeLessThan(0.5);

      const capstones = nodes.filter((t) => t.tier === 4);
      expect(new Set(capstones.map((t) => t.branch)).size, cls).toBe(3);
      // Needs both capstones' branches filled first, so start from one branch and finish with the next
      const [a, b] = capstones.map((c) => nodes.filter((t) => t.branch === c.branch && !isTwistId(t.id)).map((t) => t.id));
      let tree: TalentAllocations = {};
      for (const branch of [a, b]) {
        const byTier = [...branch].sort((x, y) => TALENT_MAP[x].tier - TALENT_MAP[y].tier);
        for (const id of byTier.filter((t) => TALENT_MAP[t].tier < 4)) tree = allocateTalentPoint(id, FINISHED, tree);
        while (getTalentLockReason(byTier[byTier.length - 1], 20, tree)) tree = allocateTalentPoint(byTier[0], FINISHED, tree);
        tree = allocateTalentPoint(byTier[byTier.length - 1], FINISHED, tree);
      }
      expect(capstones.filter((c) => tree[c.id]).length, cls).toBe(2);
      expect(getUnspentTalentPoints(FINISHED, tree), cls).toBe(0);
    }
  });

  it('lets a hero at the end of Act 3 master two of the three branches, and never all of them', () => {
    const done: TalentProgress = { ...hero(30, true, true), act3Completed: true };
    for (const cls of CLASS_IDS) {
      const nodes = getTalentsForClass(cls);
      const branches = [...new Set(nodes.map((t) => t.branch))];
      // Cheapest way down: one of each row, then enough in the branch for its capstone
      const spendOn = (wanted: readonly string[]) => {
        let tree: TalentAllocations = {};
        for (const branch of wanted) {
          const own = nodes.filter((t) => t.branch === branch).sort((x, y) => x.tier - y.tier);
          const mastery = own[own.length - 1];
          const path: TalentId[] = [mastery.id];
          while (TALENT_MAP[path[0]].requires) path.unshift(TALENT_MAP[path[0]].requires!);
          for (const id of [...path.slice(0, 3), path[0], path[0], path[1], path[3], path[4]]) tree = allocateTalentPoint(id, done, tree);
        }
        return nodes.filter((t) => t.tier === 5 && tree[t.id]).length;
      };
      expect(spendOn(branches.slice(0, 2)), cls).toBe(2);
      expect(spendOn(branches), cls).toBe(2);
    }
  });

  it('gives every talent a real effect', () => {
    const plain = (cls: ClassId) => JSON.stringify(computeHeroStats(20, cls, NO_GEAR, {}, 0), (_, v) => (v instanceof Set ? [...v] : v));
    for (const cls of CLASS_IDS) {
      for (const t of getTalentsForClass(cls)) {
        const withTalent = computeHeroStats(20, cls, NO_GEAR, { [t.id]: 1 }, 0);
        expect(JSON.stringify(withTalent, (_, v) => (v instanceof Set ? [...v] : v)), t.id).not.toBe(plain(cls));
        expect(t.requires === undefined || TALENT_MAP[t.requires].branch === t.branch, t.id).toBe(true);
      }
    }
  });
});

describe('older saves', () => {
  const load = (patch: object) => {
    const defaults = createDefaultSaveState();
    return parseRpgSaveWithZod(JSON.parse(JSON.stringify({ ...defaults, ...patch })), defaults)!;
  };
  const oldFullTree = { ember_kindling: 3, ember_searing_edge: 2, ember_hearthfire_fury: 1, briar_swift_roots: 3, briar_overgrowth: 2, briar_bloom_surge: 1, lantern_warm_cloak: 3, lantern_treasure_sense: 2 };

  it('hands back a tree with more points than the hero now has, for every class, and keeps the rest of the hero', () => {
    const save = load({ level: 20, xp: 26000, act1Completed: true, hearthDust: 900, talents: oldFullTree, talentsByClass: { hearth_warden: oldFullTree, ironbark_knight: { knight_heavy_oak: 2 } } });
    expect(save.talents).toEqual({});
    expect(save.talentsByClass?.hearth_warden).toEqual({});
    expect(save.talentsByClass?.ironbark_knight).toEqual({ knight_heavy_oak: 2 });
    expect(save.talentsRefunded).toBe(true);
    expect(getUnspentTalentPoints(save, save.talents)).toBe(11);
    expect(save.level).toBe(20);
    expect(save.hearthDust).toBe(900);
    expect(save.xp).toBeLessThan(xpForLevel(20));
  });

  it('leaves a tree that still fits alone, including everything the new rules can build', () => {
    for (const cls of CLASS_IDS) {
      for (const progress of [hero(1), hero(9, true), FINISHED]) {
        const tree = spend(progress, getTalentsForClass(cls).map((t) => t.id));
        expect(getUnspentTalentPoints(progress, tree)).toBe(0);
        expect(refundTalentsIfOutdated(progress, tree)).toBe(tree);
      }
    }
    expect(load({ level: 9, talents: { ember_kindling: 2 }, talentsByClass: undefined }).talentsRefunded).toBeUndefined();
  });

  it('hands back talents it does not recognise or that lost their requirements', () => {
    expect(refundTalentsIfOutdated(FINISHED, { gone_forever: 1 } as TalentAllocations)).toEqual({});
    expect(refundTalentsIfOutdated(FINISHED, { ember_hearthfire_fury: 1 })).toEqual({});
  });
});

describe('off balance', () => {
  it('never punishes the first hit, never applies on Cozy, and stacks hardest on Heroic up to a cap', () => {
    for (const tier of ['cozy', 'adventurer', 'heroic'] as const) expect(getOffBalanceMult(0, tier)).toBe(1);
    expect(getOffBalanceMult(3, 'cozy')).toBe(1);
    expect(getOffBalanceMult(2, 'heroic')).toBeGreaterThan(getOffBalanceMult(2, 'adventurer'));
    expect(getOffBalanceMult(50, 'heroic')).toBe(getOffBalanceMult(4, 'heroic'));
  });
});

describe('levels and loot', () => {
  it('always asks for more experience each level, and far more past the end of Act 3', () => {
    for (let l = 1; l < 40; l++) expect(xpForLevel(l + 1)).toBeGreaterThan(xpForLevel(l));
    expect(xpForLevel(30) / xpForLevel(20)).toBeLessThan(1.5);
    expect(xpForLevel(36) / xpForLevel(30)).toBeGreaterThan(4);
  });

  it('leaves every level of Act 3 within reach: a few clears each, never dozens', () => {
    const { areas } = createActRun(3, 22, 'cozy', 5);
    const clear = Object.values(areas).flatMap((a) => a!.mobs).filter((m) => !m.isDummy).reduce((sum, m) => sum + getKillXp(m), 0);
    let needed = 0;
    for (let l = 22; l < 30; l++) needed += xpForLevel(l);
    expect(needed / clear).toBeGreaterThan(3);
    expect(needed / clear).toBeLessThan(8);
  });

  it('drops gear from fewer than one in five regular foes, mostly uncommon or better', () => {
    const rng = createRng(5);
    let drops = 0;
    let good = 0;
    for (let i = 0; i < 4000; i++) {
      if (!shouldMobDropLoot('normal', 0, rng)) continue;
      drops++;
      const item = generateSmartLootItem({ itemLevel: 5, classId: 'hearth_warden', tier: 'normal', magicFind: 0, rng, idSeed: `${i}` });
      if (item.rarity !== 'common') good++;
    }
    expect(drops / 4000).toBeGreaterThan(0.15);
    expect(drops / 4000).toBeLessThan(0.21);
    expect(good / drops).toBeGreaterThan(0.6);
  });
});

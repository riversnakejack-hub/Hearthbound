import { describe, expect, it } from 'vitest';
import { followBuild, getSpentTalentPoints, getTotalTalentPoints } from '../sim/talents';
import type { ClassId } from '../sim/types';
import { STARTER_BUILDS } from './starterBuilds';
import { TALENT_MAP } from './talents';

const at = (level: number) => ({ level, act1Completed: level > 10, act2Completed: level > 20, act3Completed: level >= 30 });

describe('starter builds', () => {
  for (const [classId, builds] of Object.entries(STARTER_BUILDS) as Array<[ClassId, (typeof STARTER_BUILDS)[ClassId]]>) {
    for (const build of builds) {
      it(`${build.name} always knows what to learn next`, () => {
        for (const [id, rank] of build.wants) {
          expect(TALENT_MAP[id].classId).toBe(classId);
          expect(rank).toBeLessThanOrEqual(TALENT_MAP[id].maxRank);
        }
        let tree = {};
        for (let level = 1; level <= 30; level++) {
          tree = followBuild(build, at(level), tree);
          expect(getSpentTalentPoints(tree), `level ${level}`).toBe(getTotalTalentPoints(at(level)));
        }
        // Grown level by level, it has its two best talents in the end
        for (const [id] of build.wants.slice(0, 2)) expect(tree).toHaveProperty(id);
        expect(Object.keys(followBuild(build, at(22), {}))).toContain(build.wants[0][0]);
      });
    }
  }

  it('builds on what is there already', () => {
    const tree = followBuild(STARTER_BUILDS.hearth_warden[0], at(5), { briar_swift_roots: 1 });
    expect(tree).toMatchObject({ briar_swift_roots: 1, ember_kindling: 1 });
  });
});

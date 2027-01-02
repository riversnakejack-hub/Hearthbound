import type { StarterBuild } from '../data/starterBuilds';
import { TALENT_MAP } from '../data/talents';
import type { PersistentRpgState, TalentAllocations, TalentId } from './types';

/** What a hero has done that earns talent points. */
export type TalentProgress = Pick<PersistentRpgState, 'level' | 'act1Completed' | 'act2Completed' | 'act3Completed'>;

const LEVELS_PER_TALENT_POINT = 2;
export const CAPSTONE_MIN_LEVEL = 15;
/** The fifth row waits for Act 3. */
export const MASTERY_MIN_LEVEL = 21;
/** Points already spent in a branch before its capstone opens, so a full Act 2 hero can reach two of the three. */
export const CAPSTONE_BRANCH_POINTS = 5;

function getLevelPoints(level: number): number {
  return Math.ceil(Math.max(1, level) / LEVELS_PER_TALENT_POINT);
}

/** One point at level 1, another every second level, and one for the first win over each act boss. */
export function getTotalTalentPoints({ level, act1Completed, act2Completed, act3Completed }: TalentProgress): number {
  return getLevelPoints(level) + (act1Completed ? 1 : 0) + (act2Completed ? 1 : 0) + (act3Completed ? 1 : 0);
}

/** True when reaching this level hands out a talent point. */
export function levelGrantsTalentPoint(level: number): boolean {
  return getLevelPoints(level) > getLevelPoints(level - 1);
}

export function getNextTalentPointLevel(level: number): number {
  let next = level + 1;
  while (!levelGrantsTalentPoint(next)) next += 1;
  return next;
}

export function getSpentTalentPoints(allocations: TalentAllocations): number {
  let total = 0;
  for (const rank of Object.values(allocations)) {
    if (rank && rank > 0) total += rank;
  }
  return total;
}

export function getUnspentTalentPoints(progress: TalentProgress, allocations: TalentAllocations): number {
  return Math.max(0, getTotalTalentPoints(progress) - getSpentTalentPoints(allocations));
}

/** Points in a talent's branch, leaving out the capstone itself. */
function getBranchPoints(talentId: TalentId, allocations: TalentAllocations): number {
  const { classId, branch } = TALENT_MAP[talentId];
  let total = 0;
  for (const [id, rank] of Object.entries(allocations) as Array<[TalentId, number]>) {
    const def = TALENT_MAP[id];
    if (def && def.classId === classId && def.branch === branch && def.tier < 4) total += rank;
  }
  return total;
}

/** Why a talent cannot be learned yet, in words for the player, or null once its requirements are met. */
export function getTalentLockReason(
  talentId: TalentId,
  level: number,
  allocations: TalentAllocations,
): string | null {
  const def = TALENT_MAP[talentId];
  if (def.tier === 4 && level < CAPSTONE_MIN_LEVEL) return `Opens at level ${CAPSTONE_MIN_LEVEL}`;
  if (def.tier === 5 && level < MASTERY_MIN_LEVEL) return `Opens at level ${MASTERY_MIN_LEVEL}`;
  if (def.requires && (allocations[def.requires] ?? 0) <= 0) return `Needs ${TALENT_MAP[def.requires].name}`;
  if (def.tier === 4 && getBranchPoints(talentId, allocations) < CAPSTONE_BRANCH_POINTS) {
    return `Needs ${CAPSTONE_BRANCH_POINTS} points in this branch`;
  }
  return null;
}

export function canAllocateTalent(
  talentId: TalentId,
  progress: TalentProgress,
  allocations: TalentAllocations,
): boolean {
  const def = TALENT_MAP[talentId];
  if (!def || getUnspentTalentPoints(progress, allocations) <= 0) return false;
  if ((allocations[talentId] ?? 0) >= def.maxRank) return false;
  return getTalentLockReason(talentId, progress.level, allocations) === null;
}

export function allocateTalentPoint(
  talentId: TalentId,
  progress: TalentProgress,
  allocations: TalentAllocations,
): TalentAllocations {
  if (!canAllocateTalent(talentId, progress, allocations)) return allocations;
  return {
    ...allocations,
    [talentId]: (allocations[talentId] ?? 0) + 1,
  };
}

/** Takes one point back out. The tree stays as it was when another talent leans on that point. */
export function takeBackTalentPoint(talentId: TalentId, level: number, allocations: TalentAllocations): TalentAllocations {
  const rank = allocations[talentId] ?? 0;
  if (rank <= 0) return allocations;
  const { [talentId]: _, ...rest } = allocations;
  const next: TalentAllocations = rank > 1 ? { ...rest, [talentId]: rank - 1 } : rest;
  const holds = (Object.entries(next) as Array<[TalentId, number]>).every(([id, r]) => r <= 0 || getTalentLockReason(id, level, next) === null);
  return holds ? next : allocations;
}

/**
 * A saved tree that today's rules would not allow comes back empty, so every point it is owed can be spent again.
 * Trees that still fit are left exactly as they were.
 */
export function refundTalentsIfOutdated(progress: TalentProgress, allocations: TalentAllocations): TalentAllocations {
  const fits =
    getSpentTalentPoints(allocations) <= getTotalTalentPoints(progress) &&
    (Object.entries(allocations) as Array<[TalentId, number]>).every(([id, rank]) => {
      const def = TALENT_MAP[id];
      return rank <= 0 || (def && rank <= def.maxRank && getTalentLockReason(id, progress.level, allocations) === null);
    });
  return fits ? allocations : {};
}

/**
 * Spends every open point along a plan. What is learned already stays, and the plan goes on from there; points it has no
 * use for are left for the player.
 */
export function followBuild(build: Pick<StarterBuild, 'wants'>, progress: TalentProgress, allocations: TalentAllocations): TalentAllocations {
  let tree = allocations;
  for (;;) {
    const next = build.wants.find(([id, rank]) => (tree[id] ?? 0) < rank && canAllocateTalent(id, progress, tree));
    if (!next) return tree;
    tree = allocateTalentPoint(next[0], progress, tree);
  }
}

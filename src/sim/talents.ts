import { TALENT_MAP } from '../data/talents';
import type { TalentAllocations, TalentId } from './types';

/** 1 starter talent point at Level 1, +1 point per level thereafter. */
export function getTotalTalentPointsForLevel(level: number): number {
  return Math.max(1, level);
}

export function getSpentTalentPoints(allocations: TalentAllocations): number {
  let total = 0;
  for (const rank of Object.values(allocations)) {
    if (rank && rank > 0) total += rank;
  }
  return total;
}

export function getUnspentTalentPoints(level: number, allocations: TalentAllocations): number {
  return Math.max(0, getTotalTalentPointsForLevel(level) - getSpentTalentPoints(allocations));
}

export function canAllocateTalent(
  talentId: TalentId,
  level: number,
  allocations: TalentAllocations,
): boolean {
  if (getUnspentTalentPoints(level, allocations) <= 0) return false;
  const def = TALENT_MAP[talentId];
  if (!def) return false;
  const currentRank = allocations[talentId] ?? 0;
  if (currentRank >= def.maxRank) return false;
  if (def.tier === 4 && level < 15) return false;
  if (def.requires) {
    const reqRank = allocations[def.requires] ?? 0;
    if (reqRank <= 0) return false;
  }
  return true;
}

export function allocateTalentPoint(
  talentId: TalentId,
  level: number,
  allocations: TalentAllocations,
): TalentAllocations {
  if (!canAllocateTalent(talentId, level, allocations)) return allocations;
  return {
    ...allocations,
    [talentId]: (allocations[talentId] ?? 0) + 1,
  };
}

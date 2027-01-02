import { HUNTER, STANDING_FOR, STANDING_STEPS, type Kindness, type StandingStep } from '../data/standing';

export const getStandingLevel = (points: number): number => STANDING_STEPS.filter((s) => points >= s.need).length;

export const hasHardJobs = (points: number): boolean => getStandingLevel(points) >= 1;
export const getJobCount = (points: number): number => (getStandingLevel(points) >= 3 ? 4 : 3);
export function getJobDustMult(points: number): number {
  const level = getStandingLevel(points);
  return level >= 7 ? 1.4 : level >= 4 ? 1.2 : 1;
}

/** Adds up a kindness, and names every step it reached. */
export function addStanding(points: number, kindness: Kindness, times = 1): { points: number; reached: StandingStep[] } {
  const next = points + STANDING_FOR[kindness] * times;
  return { points: next, reached: STANDING_STEPS.filter((s) => s.need > points && s.need <= next) };
}

export const getHunterRank = (hunts: number): number => Math.min(HUNTER.ranks, Math.floor(hunts / HUNTER.perRank));
export const getHuntDust = (base: number, hunts: number): number => Math.round(base * (1 + getHunterRank(hunts) * HUNTER.dustPerRank));
export const getPostersPerRun = (hunts: number): number => (getHunterRank(hunts) >= HUNTER.secondPosterAt ? 2 : 1);

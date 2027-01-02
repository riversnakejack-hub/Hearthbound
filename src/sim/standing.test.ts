import { describe, expect, it } from 'vitest';
import { FURNITURE_MAP } from '../data/housing';
import { STANDING_FOR, STANDING_STEPS } from '../data/standing';
import { cleanBounties, createInitialBounties, fillBoard, replaceClaimedBounty, swapBounty, type JobSeeker } from './bounties';
import { canTakeHunt, createCampState, finishHunt, sanitizeCamp, takeHunt } from './campLife';
import { xpForLevel } from './combat';
import { addStanding, getHuntDust, getJobCount, getJobDustMult, getPostersPerRun, getStandingLevel } from './standing';
import type { ActId, BountyEntry } from './types';

const seeker = (over: Partial<JobSeeker> = {}): JobSeeker => ({ act: 1, level: 8, residents: [], standing: 0, ...over });
/** Finishes and claims jobs one after another, and hands back every job it was given. */
function work(who: JobSeeker, jobs: number): BountyEntry[] {
  let { bounties } = fillBoard(createInitialBounties(), 0, who);
  const seen: BountyEntry[] = [];
  for (let seq = 1; seq <= jobs; seq++) {
    const at = seq % bounties.length;
    bounties = bounties.map((b, i) => (i === at ? { ...b, progress: b.goal } : b));
    ({ bounties } = replaceClaimedBounty(bounties, bounties[at].id, seq, who));
    seen.push(bounties[at]);
    expect(new Set(bounties.map((b) => b.kind)).size).toBe(bounties.length);
    expect(bounties.filter((b) => b.hard).length).toBeLessThanOrEqual(1);
  }
  return seen;
}

describe('standing with the camp', () => {
  it('names every step once, in order, and gives only furniture that exists', () => {
    expect(STANDING_STEPS.map((s) => s.need)).toEqual([...STANDING_STEPS.map((s) => s.need)].sort((a, b) => a - b));
    for (const s of STANDING_STEPS) if (s.gift?.furniture) expect(FURNITURE_MAP[s.gift.furniture]).toBeDefined();
    const all = addStanding(0, 'job', 1000).reached;
    expect(all).toEqual(STANDING_STEPS);
    const last = STANDING_STEPS[STANDING_STEPS.length - 1].need;
    expect(addStanding(last, 'job').reached).toEqual([]);
    expect(addStanding(5, 'favor')).toEqual({ points: 5 + STANDING_FOR.favor, reached: [STANDING_STEPS[0]] });
  });

  it('opens a fourth job and better pay on the way', () => {
    expect([0, 32].map(getJobCount)).toEqual([3, 4]);
    expect([0, 54, 156].map(getJobDustMult)).toEqual([1, 1.2, 1.4]);
    expect(getStandingLevel(0)).toBe(0);
  });
});

describe('the job board', () => {
  it('keeps hard jobs for those the camp knows, and pays more for them', () => {
    expect(work(seeker(), 40).some((b) => b.hard)).toBe(false);
    const jobs = work(seeker({ standing: 40, level: 18, act: 2 }), 60);
    const hard = jobs.filter((b) => b.hard);
    expect(new Set(hard.map((b) => b.kind))).toEqual(new Set(['perfect_hops', 'beat_named', 'dry_boss']));
    const plain = jobs.filter((b) => !b.hard && !b.grantsLootCache);
    expect(Math.min(...hard.map((b) => b.dustReward))).toBeGreaterThan(Math.max(...plain.map((b) => b.dustReward)));
  });

  it('asks for fish only once Barnaby is home, and for an act’s boss only there', () => {
    const kinds = (who: JobSeeker) => new Set(work(who, 80).map((b) => b.kind));
    expect(kinds(seeker())).not.toContain('catch_fish');
    expect(kinds(seeker({ residents: ['fisher'] }))).toContain('catch_fish');
    for (const [act, boss] of [[1, 'defeat_marcus'], [2, 'defeat_bellkeeper'], [3, 'defeat_king']] as Array<[ActId, string]>) {
      const own = [...kinds(seeker({ act }))].filter((k) => k.startsWith('defeat_') && k !== 'defeat_miniboss');
      expect(own, `act ${act}`).toEqual([boss]);
    }
  });

  it('pays experience that still counts at level 28', () => {
    for (const b of work(seeker({ act: 3, level: 28, standing: 40 }), 30)) expect(b.xpReward).toBeGreaterThanOrEqual(Math.round(xpForLevel(28) * 0.02));
  });

  it('swaps a job for a different one, but never one that is done', () => {
    const board = createInitialBounties();
    const res = swapBounty(board, board[0].id, 7, seeker());
    expect(res.nextSeq).toBe(8);
    expect(board.map((b) => b.kind)).not.toContain(res.bounties[0].kind);
    expect(res.bounties.slice(1)).toEqual(board.slice(1));
    const done = board.map((b) => ({ ...b, progress: b.goal }));
    expect(swapBounty(done, done[0].id, 7, seeker())).toEqual({ bounties: done, nextSeq: 7 });
  });

  it('fills up to what the camp offers, and leaves a full board alone', () => {
    const { bounties, nextSeq } = fillBoard(createInitialBounties(), 4, seeker({ standing: 40 }));
    expect(bounties).toHaveLength(4);
    expect(fillBoard(bounties, nextSeq, seeker({ standing: 40 }))).toEqual({ bounties, nextSeq });
  });

  it('keeps good jobs from a save and drops broken ones', () => {
    const good = createInitialBounties();
    expect(cleanBounties([...good, null, { id: 'x' }, { ...good[0], kind: 'nonsense' }, { ...good[0], goal: 'many' }], [])).toEqual(good);
    expect(cleanBounties('no', good)).toBe(good);
    expect(cleanBounties([], good)).toBe(good);
  });
});

describe('the hunter', () => {
  it('earns more with every rank, and a second poster from rank 3', () => {
    expect([0, 2, 3, 15, 99].map((n) => getHuntDust(100, n))).toEqual([100, 100, 115, 175, 175]);
    expect([0, 8, 9].map(getPostersPerRun)).toEqual([1, 1, 2]);

    let camp = createCampState();
    camp = finishHunt(takeHunt(camp, 1, 'a'), 1);
    expect(camp.hunted).toBe(1);
    expect(canTakeHunt(camp, 1)).toBe(false);
    expect(canTakeHunt(camp, 2)).toBe(true);
    camp = { ...camp, hunted: 9 };
    expect(canTakeHunt(camp, 1)).toBe(true);
    camp = takeHunt(camp, 1, 'b');
    expect(canTakeHunt(camp, 1)).toBe(false);
    expect(canTakeHunt(finishHunt(camp, 1), 1)).toBe(false);
  });

  it('survives saves from before any of this', () => {
    expect(sanitizeCamp({ hunts: { 1: { mobId: 'a', done: true } } })).toMatchObject({ standing: 0, hunted: 0, hunts: { 1: { mobId: 'a', done: true, count: 1 } } });
    expect(sanitizeCamp({ standing: 41, hunted: 3 })).toMatchObject({ standing: 41, hunted: 3 });
  });
});

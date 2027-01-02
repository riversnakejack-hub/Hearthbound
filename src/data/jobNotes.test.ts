import { describe, expect, it } from 'vitest';
import { advanceBounties, createInitialBounties, getFinishedJobs, getJobNote } from '../sim/bounties';
import { JOB_NOTES } from './jobNotes';
import { STORY_QUESTS } from './storyQuests';

describe('jobs on the board', () => {
  it('has short notes, and a thank-you that fits on the screen', () => {
    for (const [kind, notes] of Object.entries(JOB_NOTES)) {
      expect(notes.length, kind).toBeGreaterThan(0);
      for (const { who, ask, thanks } of notes) {
        expect(ask.length, `${kind}, ${who}`).toBeLessThanOrEqual(115);
        expect(thanks.length, `${kind}, ${who}`).toBeLessThanOrEqual(75);
      }
    }
  });

  it('keeps its note as long as it hangs there, and the next one of its kind has another', () => {
    const at = (id: string) => getJobNote({ id, kind: 'slay_mobs' });
    expect(at('bounty-7')).toBe(at('bounty-7'));
    expect(at('bounty-7')).not.toBe(at('bounty-8'));
    expect(at('broken')).toBe(JOB_NOTES.slay_mobs[0]);
  });

  it('says once that a job is done', () => {
    const board = createInitialBounties();
    const job = board.find((b) => b.kind === 'slay_mobs')!;
    const almost = advanceBounties(board, 'slay_mobs', job.goal - 1);
    const done = advanceBounties(almost, 'slay_mobs');
    expect(getFinishedJobs(board, almost)).toEqual([]);
    expect(getFinishedJobs(almost, done).map((b) => b.id)).toEqual([job.id]);
    expect(getFinishedJobs(done, advanceBounties(done, 'slay_mobs'))).toEqual([]);
  });
});

it('has words for every light in a story', () => {
  for (const { id, steps } of STORY_QUESTS) for (const step of steps) if (step.kind === 'light') expect(step.words.length, id).toBe(step.spots.length);
});

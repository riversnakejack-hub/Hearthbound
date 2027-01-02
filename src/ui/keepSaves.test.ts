import { describe, expect, it } from 'vitest';
import { BACKUP_AFTER_DAYS, describeBackup } from './keepSaves';

const DAY = 86_400_000;

describe('keeping saves safe', () => {
  it('suggests a backup only when there is something to lose and it has been a while', () => {
    const now = 500 * DAY;
    expect(describeBackup(null, now, 1).isDue).toBe(false);
    expect(describeBackup(null, now, 12).isDue).toBe(true);
    expect(describeBackup(now - DAY, now, 30)).toEqual({ text: 'Last backup: 1 day ago.', isDue: false });
    expect(describeBackup(now - BACKUP_AFTER_DAYS * DAY, now, 30).isDue).toBe(true);
    // A clock set back is no reason to worry anybody
    expect(describeBackup(now + 9 * DAY, now, 30)).toEqual({ text: 'Last backup: today.', isDue: false });
  });
});

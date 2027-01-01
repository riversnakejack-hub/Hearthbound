import { describe, expect, it } from 'vitest';
import { getNewHeroMercy, PLAIN_HIT_GAP_SEC } from './difficulty';

describe('a gentle start on Cozy', () => {
  it('softens hits for new heroes and fades out as they level', () => {
    const shares = Array.from({ length: 20 }, (_, i) => getNewHeroMercy(i + 1, 'cozy'));
    expect(shares[0]).toBeLessThan(0.65);
    for (let i = 1; i < shares.length; i++) expect(shares[i]).toBeGreaterThanOrEqual(shares[i - 1]);
    expect(shares[7]).toBe(1);
    expect(shares[19]).toBe(1);
  });

  it('leaves the harder tiers alone', () => {
    for (const tier of ['adventurer', 'heroic'] as const) {
      expect(getNewHeroMercy(1, tier)).toBe(1);
      expect(PLAIN_HIT_GAP_SEC[tier]).toBe(0);
    }
  });
});

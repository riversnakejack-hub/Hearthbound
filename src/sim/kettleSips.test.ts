import { describe, expect, it } from 'vitest';
import { MOST_OF_ONE } from '../data/kettleSips';
import { NAMED_RARES } from '../data/relics';
import { createDefaultSaveState } from './save';
import { applySips, countSips, describeSips, getStartingSips, givesSip, offerSips, takeSip, type Sips } from './kettleSips';
import { computeHeroStats } from './stats';
import type { ClassId } from './types';

const CLASSES: ClassId[] = ['hearth_warden', 'ember_pyromancer', 'ironbark_knight'];
const statsOf = (classId: ClassId) => computeHeroStats(20, classId, createDefaultSaveState().equipped, {}, 0);

describe('sips from the Deep Kettle', () => {
  it('come after every second floor and every boss, and starting deeper makes up for the floors above', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 10].filter(givesSip)).toEqual([2, 4, 5, 6, 10]);
    expect([1, 5, 10, 40].map(getStartingSips)).toEqual([0, 2, 5, 6]);
  });

  it('always offers three different ones, one of them wild, and a reload offers the same', () => {
    for (const classId of CLASSES) {
      const stats = statsOf(classId);
      let sips: Sips = {};
      for (let taken = 0; taken < 24; taken += 1) {
        const offer = offerSips(sips, classId, stats, 99, taken);
        expect(new Set(offer.map((s) => s.id)).size).toBe(3);
        expect(offerSips(sips, classId, stats, 99, taken)).toEqual(offer);
        const strange = NAMED_RARES.filter((r) => r.classId !== classId).map((r) => `rare:${r.id}`);
        expect(offer.some((s) => strange.includes(s.id))).toBe(false);
        expect(offer.some((s) => s.isWild && sips[s.id])).toBe(false);
        sips = takeSip(sips, offer[taken % 3].id);
      }
      expect(Math.max(...Object.values(sips))).toBeLessThanOrEqual(MOST_OF_ONE);
      expect(describeSips(sips, classId).reduce((n, s) => n + s.count, 0)).toBe(countSips(sips));
    }
  });

  it('never offers a power that is worn already', () => {
    const stats = { ...statsOf('hearth_warden'), runeSongs: new Set(['long_night', 'high_water', 'hold_the_door', 'lamplighters_round'] as const) };
    for (let seed = 0; seed < 60; seed += 1) expect(offerSips({}, 'hearth_warden', stats, seed, 0).some((s) => s.id.startsWith('song:'))).toBe(false);
  });

  it('change the hero for the run and leave the real numbers alone', () => {
    const stats = statsOf('ironbark_knight');
    const before = { ...stats };
    const next = applySips(stats, { strong: 2, thick: 1, hearty: 1, 'song:long_night': 1, 'set:night_watch': 1 });
    expect(next.power).toBe(Math.round(stats.power * 1.2));
    expect(next.maxHp).toBeGreaterThan(stats.maxHp);
    expect(next.damageTakenMult).toBeLessThan(stats.damageTakenMult);
    expect(next.runeSongs.has('long_night') && next.setPowers.has('night_watch')).toBe(true);
    expect(stats).toEqual(before);
    expect(stats.runeSongs.size).toBe(0);
    expect(applySips(stats, {})).toBe(stats);
  });
});

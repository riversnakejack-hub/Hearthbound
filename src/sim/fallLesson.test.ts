import { describe, expect, it } from 'vitest';
import { BOSS_MOVES } from '../data/bossMoves';
import { cleanFellTo, findFallLesson, forgetFall, HurtLog, noteFall } from './fallLesson';
import { createDefaultCodex } from './bounties';

const sources = import.meta.glob(['../render/*.{ts,tsx}', './*.ts', '!./*.test.ts', '!./fallLesson.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const game = Object.values(sources).join('\n');

describe('what a fall teaches', () => {
  it('only names damage the game really deals', () => {
    for (const moves of Object.values(BOSS_MOVES)) {
      for (const hit of moves.flatMap((m) => m.hits ?? [])) {
        if (hit === 'shot' || hit === 'venom') continue;
        expect([`'${hit}'`, `"${hit}"`].some((text) => game.includes(text)), hit).toBe(true);
      }
    }
  });

  it('never gives one kind of damage to two moves of the same boss', () => {
    for (const [kind, moves] of Object.entries(BOSS_MOVES)) {
      const hits = moves.flatMap((m) => m.hits ?? []);
      expect(new Set(hits).size, kind).toBe(hits.length);
    }
  });

  it('points at what cost the most, not at the last blow', () => {
    const notes = [
      { source: 'Scepter Blow', how: 'blow' as const, amount: 90, atSec: 1 },
      { source: 'Wall of Water', how: 'blow' as const, amount: 60, atSec: 2 },
      { source: 'Wall of Water', how: 'blow' as const, amount: 60, atSec: 4 },
      { source: 'Scepter Blow', how: 'blow' as const, amount: 20, atSec: 6 },
    ];
    expect(findFallLesson('old_barnacle_king', notes)?.move).toBe('Wall of Water');
    expect(findFallLesson('marcus_rattlesnake', [{ source: 'Marcus the Rattlesnake', how: 'venom', amount: 5, atSec: 0 }])?.move).toBe('Venom spit');
    expect(findFallLesson('marcus_rattlesnake', [{ source: 'Marcus the Rattlesnake', how: 'blow', amount: 5, atSec: 0 }])).toBeNull();
    expect(findFallLesson('bramble_boar', notes)).toBeNull();
  });

  it('forgets blows from long ago, and everything after a fall', () => {
    const log = new HurtLog();
    log.add({ source: 'Old', how: 'blow', amount: 9, atSec: 0 });
    log.add({ source: 'New', how: 'blow', amount: 1, atSec: 30 });
    expect(log.take().map((n) => n.source)).toEqual(['New']);
    expect(log.take()).toEqual([]);
  });

  it('marks the page until the boss is beaten, and keeps nonsense out of a save', () => {
    const marked = noteFall(createDefaultCodex(), 'old_barnacle_king', 'Undertow');
    expect(marked.fellTo).toEqual({ old_barnacle_king: 'Undertow' });
    expect(forgetFall(marked, 'old_barnacle_king').fellTo).toEqual({});
    expect(forgetFall(marked, 'mouse_baron')).toBe(marked);
    expect(cleanFellTo({ old_barnacle_king: 'Undertow', mouse_baron: 'Gone', x: 3 })).toEqual({ old_barnacle_king: 'Undertow' });
    expect(cleanFellTo('no')).toEqual({});
  });
});

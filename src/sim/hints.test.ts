import { describe, expect, it } from 'vitest';
import { HINT_MAP, HINTS } from '../data/hints';
import { createHintState, getHintSeconds, markHintSeen, pickHint, sanitizeHints } from './hints';
import { createDefaultSaveState } from './save';
import { parseRpgSaveWithZod } from './saveSchema';

const HERO = { x: 0, y: 0 };
const none = new Set<never>();

describe('first-time hints', () => {
  it('shows a thing once, when the hero comes near it', () => {
    let state = createHintState(true);
    const spots = [{ id: 'lantern' as const, x: 400, y: 0 }, { id: 'lantern' as const, x: 200, y: 0 }];
    expect(pickHint(state, HERO, [spots[0]], none, false)).toBeNull();
    expect(pickHint(state, HERO, spots, none, false)).toEqual({ id: 'lantern', at: { x: 200, y: 0 } });
    state = markHintSeen(state, 'lantern');
    expect(pickHint(state, HERO, spots, none, false)).toBeNull();
    expect(markHintSeen(state, 'lantern')).toBe(state);
  });

  it('keeps quiet when switched off', () => {
    expect(pickHint(createHintState(false), HERO, [{ id: 'chest', x: 10, y: 0 }], new Set(['talent']), false)).toBeNull();
  });

  it('only lets urgent hints into a fight, and puts them first', () => {
    const state = createHintState(true);
    const spots = [{ id: 'herb' as const, x: 20, y: 0 }];
    expect(pickHint(state, HERO, spots, new Set(['talent']), true)).toBeNull();
    expect(pickHint(state, HERO, spots, new Set(['talent', 'low_health']), true)?.id).toBe('low_health');
    expect(pickHint(state, HERO, spots, new Set(['low_health', 'ground_mark']), false)?.id).toBe('ground_mark');
  });

  it('starts on for a new hero and off for one who already knows the way', () => {
    const fresh = createDefaultSaveState();
    expect(fresh.hints).toEqual({ on: true, seen: [] });
    const { hints: _hints, ...old } = fresh;
    expect(parseRpgSaveWithZod(old, createDefaultSaveState())?.hints).toEqual({ on: false, seen: [] });
    expect(sanitizeHints({ on: true, seen: ['lantern', 'lantern', 'nonsense', 4] })).toEqual({ on: true, seen: ['lantern'] });
  });

  it('is short, and stays up long enough to read', () => {
    expect(new Set(HINTS.map((h) => h.id)).size).toBe(HINTS.length);
    for (const hint of HINTS) {
      expect(hint.text.length, hint.id).toBeLessThanOrEqual(150);
      expect(getHintSeconds(hint.id)).toBeGreaterThan(hint.text.length / 20);
      expect(HINT_MAP[hint.id]).toBe(hint);
    }
  });
});

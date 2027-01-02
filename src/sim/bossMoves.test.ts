import { describe, expect, it } from 'vitest';
import { BOSS_MOVES } from '../data/bossMoves';
import { getClawPace, getKingPace, getKrakenPace } from './act3Moves';
import { BOSS_PAGES } from './collection';

const from = (kind: keyof typeof BOSS_MOVES, name: string) => BOSS_MOVES[kind]!.find((m) => m.name === name)!.from;

describe('the boss pages', () => {
  it('list the moves of every boss', () => {
    for (const p of BOSS_PAGES) expect(BOSS_MOVES[p.kind]?.length ?? 0, p.name).toBeGreaterThan(0);
    for (const kind of Object.keys(BOSS_MOVES)) expect(BOSS_PAGES.some((p) => p.kind === kind), kind).toBe(true);
  });

  it('say truly which moves wait for a harder tier', () => {
    expect(getClawPace('cozy').moves.includes('spin')).toBe(false);
    expect(getClawPace('adventurer').moves.includes('spin')).toBe(true);
    expect(from('captain_clackclaw', 'Whirling Claws')).toBe('adventurer');
    expect([getClawPace('adventurer').shards, getClawPace('adventurer').crew, getKingPace('adventurer').crew]).toEqual([0, 0, 0]);
    expect([from('captain_clackclaw', 'Falling glass'), from('captain_clackclaw', 'The crew'), from('old_barnacle_king', 'Reef guards')]).toEqual(['heroic', 'heroic', 'heroic']);
    expect([getKrakenPace('cozy').inkSec, getKrakenPace('adventurer').inkSec > 0, from('tideglass_kraken', 'Ink')]).toEqual([0, true, 'adventurer']);
    expect(Object.values(getKingPace('cozy').moves).flat().includes('lamp')).toBe(false);
    expect(from('old_barnacle_king', 'The Great Lamp')).toBe('adventurer');
  });
});

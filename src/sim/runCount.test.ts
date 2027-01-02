import { describe, expect, it } from 'vitest';
import { createActRun, createAllAreaStates, getActRunMobs, type AreasMap } from '../render/areaRuntime';
import { createAct2BellShrineWave } from './act2World';
import { computeAct2QuestState } from './act2Quest';
import { isPartOfRun } from './quest';
import { createRng } from './rng';
import { captureRunSnapshot, sanitizeRunSnapshot } from './runSnapshot';
import { createShrineWaveMobs } from './world';

const areas = { ...createActRun(1, 8, 'heroic', 5).areas, ...createActRun(2, 15, 'heroic', 5).areas } as AreasMap;

describe('What counts toward a run', () => {
  it('leaves out everybody who is called up during the run', () => {
    for (const wave of [1, 2] as const) {
      expect(createShrineWaveMobs(wave).filter(isPartOfRun)).toEqual([]);
      expect(createAct2BellShrineWave(wave).filter(isPartOfRun)).toEqual([]);
    }
    for (const act of [1, 2] as const) expect(getActRunMobs(areas, act).filter(isPartOfRun).length).toBeGreaterThan(80);
  });

  it('does not open the Belfry Gate with shrine foes, who are gone after a reload', () => {
    const mobs = getActRunMobs(areas, 2);
    const kills = (list: typeof mobs) => computeAct2QuestState({ waystoneLit: true, mobs: list, act2AlreadyCompleted: false, floodgatesOpened: 0 }).gateKills;
    const wave = createAct2BellShrineWave(1).map((m) => ({ ...m, alive: false }));
    expect(kills([...mobs, ...wave])).toBe(kills(mobs));
  });

  it('keeps the Lantern Glow through a save', () => {
    const flags = { seed: 5, heroLevel: 8, worldTier: 'cozy' as const, waystoneLit: true, shrineCleared: true, clearRewarded: false };
    const store = (lanternGlow?: unknown) => {
      const run = captureRunSnapshot(createAllAreaStates(8, 'cozy', createRng(5)), [], flags);
      return sanitizeRunSnapshot(JSON.parse(JSON.stringify({ ...run, lanternGlow })), 'cozy')?.lanternGlow;
    };
    expect(store(4)).toBe(4);
    expect([undefined, 'many', null, -3, 99, 2.7].map(store)).toEqual([0, 0, 0, 0, 6, 2]);
  });
});

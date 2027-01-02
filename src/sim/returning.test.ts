import { describe, expect, it } from 'vitest';
import { createDailyState } from './daily';
import { createDefaultHousingState } from './housing';
import { getAwayNews, getNearGoals, NEAR_GOALS } from './returning';
import { createDefaultSaveState } from './save';
import { xpForLevel } from './combat';

const NOW = 1_800_000_000_000;

describe('coming back', () => {
  it('tells what got ripe and who left a parcel, but only after a real break', () => {
    const housing = createDefaultHousingState();
    housing.plots[0] = { ...housing.plots[0], seedId: 'sunpetal', plantedAtMs: NOW - 86_400_000 };
    const s = { housing, level: 5, daily: { ...createDailyState(), parcels: 2, rest: 0.4 } };
    const news = getAwayNews(s, 9, NOW).join(' ');
    expect(news).toMatch(/Ripe in the garden/);
    expect(news).toMatch(/2 parcels/);
    expect(news).toMatch(/rested/);
    expect(getAwayNews(s, 0.3, NOW)).toEqual([]);
    expect(getAwayNews({ level: 1 }, 99, NOW)).toEqual([]);
  });
});

describe('nearly there', () => {
  it('shows the closest first, one of each sort, and never more than three', () => {
    const s = { ...createDefaultSaveState(), level: 5, xp: Math.round(xpForLevel(5) * 0.9) };
    s.codex = { ...s.codex, killsByKind: { moss_slime: 24, mouse_baron: 2, honey_badger: 1 } };
    s.camp = { ...s.camp, standing: 5 };
    const goals = getNearGoals(s, NOW);
    expect(goals).toHaveLength(NEAR_GOALS);
    const shares = goals.map((g) => g.have / g.need);
    expect(shares).toEqual([...shares].sort((a, b) => b - a));
    expect(new Set(goals.map((g) => g.icon)).size).toBe(goals.length);
    expect(goals.every((g) => g.have < g.need)).toBe(true);
    expect(goals.map((g) => g.name)).toContain('Level 6');
  });

  it('has nothing to say to a hero who just set out', () => {
    expect(getNearGoals(createDefaultSaveState(), NOW)).toEqual([]);
  });
});

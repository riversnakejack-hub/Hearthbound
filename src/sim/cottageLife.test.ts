import { describe, expect, it } from 'vitest';
import { HOME_COMPANIONS } from '../data/housing';
import { createHomeCompanion, getBedToPet, getHomeCompanions, getRestSpots, petCompanion, pickRestSpot, stepHomeCompanion, type HomeCompanion } from './cottageLife';
import { createRng } from './rng';
import type { PlacedFurniture } from './types';

const CUSHION: PlacedFurniture = { uid: 'bed', furnitureId: 'cat_cushion', x: 300, y: 500 };
const FAR_HERO = { x: 255, y: 420 };

function live(c: HomeCompanion, placed: readonly PlacedFurniture[], seconds: number, seed = 7): HomeCompanion[] {
  const rng = createRng(seed);
  const seen: HomeCompanion[] = [];
  for (let t = 0; t < seconds; t += 0.05) seen.push((c = stepHomeCompanion(c, FAR_HERO, placed, rng, 0.05)));
  return seen;
}

describe('Company at the cottage', () => {
  it('asks for a pat where they rest, not while they follow the hero', () => {
    const seen = live(createHomeCompanion('pip', [CUSHION], createRng(1)), [CUSHION], 300);
    for (const c of seen) expect(getBedToPet(c)).toBe(c.mode === 'sit' || c.mode === 'sleep' ? c.spot.uid : null);
    const asleep = seen.find((c) => getBedToPet(c) === 'bed');
    if (!asleep) throw new Error('nobody used the cushion');
    expect(getBedToPet(petCompanion(asleep, createRng(1)).companion)).toBeNull();
  });

  it('only lets in those who have earned a place', () => {
    expect(getHomeCompanions({ storyQuests: { done: [] }, campUpgrades: { lantern_owl: 0 } })).toEqual([]);
    expect(getHomeCompanions({ storyQuests: { done: ['a1_pip'] }, campUpgrades: { lantern_owl: 0 } })).toEqual(['pip']);
    expect(getHomeCompanions({ storyQuests: { done: ['a1_pip'] }, campUpgrades: { lantern_owl: 1 } })).toEqual(['pip', 'owl']);
  });

  it.each(HOME_COMPANIONS.map((c) => c.id))('%s says hello, settles down and falls asleep, even in an empty cottage', (id) => {
    const seen = live(createHomeCompanion(id, [], createRng(1)), [], 30);
    const modes = [...new Set(seen.map((c) => c.mode))];
    expect(modes).toEqual(['greet', 'travel', 'sit', 'sleep']);
    for (const c of seen) expect(Number.isFinite(c.x + c.y + c.lift)).toBe(true);
  });

  it('does not stay in one place for good', () => {
    const spots = new Set(live(createHomeCompanion('pip', [CUSHION], createRng(1)), [CUSHION], 200).filter((c) => c.mode === 'sleep').map((c) => c.spot.uid));
    expect(spots).toEqual(new Set([null, 'bed']));
  });

  it('prefers the cushion made for him', () => {
    const rng = createRng(3);
    const picks = Array.from({ length: 300 }, () => pickRestSpot(getRestSpots('pip', [CUSHION]), undefined, rng).uid);
    expect(picks.filter((u) => u === 'bed').length).toBeGreaterThan(200);
  });

  it('gets up when the bed is carried off or moved', () => {
    const asleep: HomeCompanion = { id: 'pip', room: 'main', x: 300, y: 500, lift: 5, facing: 1, mode: 'sleep', modeSec: 1, happySec: 0, spot: getRestSpots('pip', [CUSHION])[1] };
    expect(stepHomeCompanion(asleep, FAR_HERO, [CUSHION], createRng(1), 0.05).mode).toBe('sleep');
    expect(stepHomeCompanion(asleep, FAR_HERO, [], createRng(1), 0.05).mode).toBe('travel');
    expect(stepHomeCompanion(asleep, FAR_HERO, [{ ...CUSHION, x: 420 }], createRng(1), 0.05).mode).toBe('travel');
  });

  it('can be petted without being woken', () => {
    const asleep: HomeCompanion = { ...createHomeCompanion('pip', [], createRng(1)), mode: 'sleep' };
    const { companion, line } = petCompanion(asleep, createRng(2));
    expect(companion.mode).toBe('sleep');
    expect(companion.happySec).toBeGreaterThan(0);
    expect(HOME_COMPANIONS[0].asleep).toContain(line);
  });
});

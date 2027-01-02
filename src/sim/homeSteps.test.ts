import { describe, expect, it } from 'vitest';
import { FISH } from '../data/camp';
import { RODS } from '../data/fishing';
import { createAngler } from './fishing';
import { createFavorState } from './favors';
import { countWaitingAtHome, getFishingStep, getHomeStep } from './homeSteps';
import { createDefaultHousingState } from './housing';
import { createTripState, sendOnTrip, getTripOffers, type TripWorld } from './trips';
import type { HousingState } from './types';

const NOW = 1_000_000_000;
const ALONE: TripWorld = { residents: [], favors: createFavorState(), codex: { killsByKind: {} }, act2Open: false, act3Open: false };
const WITH_COOK: TripWorld = { ...ALONE, residents: ['cook'] };
const house = (over: Partial<HousingState> = {}): HousingState => ({ ...createDefaultHousingState(), ...over });
const bed = (index: number, over: object = {}) => ({ index, seedId: null, plantedAtMs: 0, bonusSec: 0, watered: false, ...over });
const grown = (plantedAtMs: number, watered = false): HousingState['plots'] => [0, 1, 2, 3, 4, 5].map((i) => bed(i, { seedId: 'sunpetal', plantedAtMs, watered }));

describe('the next step at home', () => {
  const at = (h: HousingState, world = ALONE, trips = createTripState(), dust = 0) => getHomeStep(h, trips, world, dust, NOW);

  it('starts a new hero off in the garden', () => {
    expect(at(house())?.tab).toBe('garden');
  });

  it('takes in what is ready before anything else', () => {
    const h = house({ plots: grown(0), harvests: { sunpetal: 9 } });
    expect(at(h)?.text).toBe('6 beds are ready to harvest.');
  });

  it('then thinks of the next run, as long as nothing is packed yet', () => {
    const h = house({ plots: grown(NOW), harvests: { sunpetal: 9 } });
    expect(at(h)).toMatchObject({ tab: 'cook', icon: '🍱' });
    expect(at({ ...h, lunchbox: [{ id: 'sunpetal_broth' }] as HousingState['lunchbox'] })?.icon).toBe('💧');
  });

  it('knows when a friend could go, and when one is back', () => {
    const h = house({ plots: grown(NOW, true), harvests: {} });
    const trips = createTripState();
    expect(at(h, WITH_COOK, trips)?.tab).toBe('trips');
    const sent = sendOnTrip(trips, WITH_COOK, getTripOffers(trips, WITH_COOK)[0].id, 'cook', NOW - 1e9, 1)!;
    expect(at(h, WITH_COOK, sent)?.text).toContain('back from a trip');
  });

  it('counts what is waiting for the button at the top', () => {
    const trips = sendOnTrip(createTripState(), WITH_COOK, getTripOffers(createTripState(), WITH_COOK)[0].id, 'cook', NOW - 1e9, 1)!;
    expect(countWaitingAtHome(house({ plots: grown(0) }), trips, NOW)).toBe(7);
    expect(countWaitingAtHome(house(), createTripState(), NOW)).toBe(0);
  });

  it('falls back on making the house cozier', () => {
    expect(at(house({ plots: grown(NOW, true), harvests: {} }))?.tab).toBe('decorate');
  });
});

describe('the next step at the water', () => {
  const all = (act: number, skip: (f: (typeof FISH)[number]) => boolean) => Object.fromEntries(FISH.filter((f) => f.act === act && !skip(f)).map((f) => [f.id, 10]));
  const angler = { ...createAngler(), skill: 300, rods: RODS.map((r) => r.id) };

  it('names a rod the hero can use and pay for', () => {
    expect(getFishingStep({ ...createAngler(), skill: 300 }, { bestCm: {} }, 1, 9999)).toContain('pay for it');
  });

  it('goes from the easy fish to the picky ones to the big one, and never runs dry', () => {
    for (const act of [1, 2, 3] as const) {
      expect(getFishingStep(angler, { bestCm: {} }, act, 0), `${act}`).toContain('at any hour');
      expect(getFishingStep(angler, { bestCm: all(act, (f) => !!f.legend) }, act, 0), `${act}`).toContain('the big one');
      expect(getFishingStep(angler, { bestCm: all(act, () => false) }, act, 0), `${act}`).toContain('every fish here');
      const picky = FISH.find((f) => f.act === act && f.when);
      if (picky) expect(getFishingStep(angler, { bestCm: all(act, (f) => f === picky) }, act, 0), `${act}`).toContain('only at');
    }
  });
});

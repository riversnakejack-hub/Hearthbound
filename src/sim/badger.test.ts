import { describe, expect, it } from 'vitest';
import { createAllAreaStates, getAllRunMobs } from '../render/areaRuntime';
import {
  BADGER_RAGE,
  getAmbushSpots,
  getBadgerBurrow,
  HONEY_BADGER_ID,
  isBadgerEnraged,
  isBurrowed,
  isUnshakeable,
} from './badger';
import { WORLD_TIERS } from './difficulty';
import { getMobMovement } from './encounters';
import { computeAct1QuestState, describeGateNeeds, GATE_REQUIRED_KILLS } from './quest';
import { createRng } from './rng';
import { applyRunSnapshot, captureRunSnapshot, sanitizeRunSnapshot } from './runSnapshot';
import { createAct1RoadLanterns, createBadgerKits, SERPENT_GATE_X } from './world';

const HERO_SPEED = 225;

function runWithGateEarned() {
  const areas = createAllAreaStates(7, 'cozy', createRng(3));
  const mobs = getAllRunMobs(areas);
  for (const id of ['elder-moss-slime', 'thornback-matriarch']) mobs.find((m) => m.id === id)!.alive = false;
  mobs
    .filter((m) => m.tier === 'normal' && !m.isDummy)
    .slice(0, GATE_REQUIRED_KILLS)
    .forEach((m) => (m.alive = false));
  return { areas, mobs, badger: mobs.find((m) => m.id === HONEY_BADGER_ID)! };
}
const questOf = (mobs: ReturnType<typeof getAllRunMobs>) =>
  computeAct1QuestState({ waystoneLit: true, mobs, act1AlreadyCompleted: true });

describe('The Honey Badger', () => {
  it('sleeps hidden at the gate, and the gate stays shut until she is beaten', () => {
    const { mobs, badger } = runWithGateEarned();
    expect(badger.dormant).toBe(true);
    expect(badger.homeX).toBeLessThan(SERPENT_GATE_X);
    expect(questOf(mobs)).toMatchObject({ gateReady: true, gateUnsealed: false });
    expect(describeGateNeeds(questOf(mobs))).toContain('open the gate itself');

    badger.dormant = false;
    expect(questOf(mobs).objective).toContain('Honey Badger');
    badger.alive = false;
    expect(questOf(mobs).gateUnsealed).toBe(true);
  });

  it('stays beaten after a reload, and is back on a new run', () => {
    const { areas, badger } = runWithGateEarned();
    badger.dormant = false;
    badger.alive = false;
    const flags = { seed: 3, heroLevel: 7, worldTier: 'cozy' as const, waystoneLit: true, shrineCleared: false, clearRewarded: false };
    const lanterns = createAct1RoadLanterns();
    const run = sanitizeRunSnapshot(JSON.parse(JSON.stringify(captureRunSnapshot(areas, lanterns, flags))), 'cozy')!;
    const restored = createAllAreaStates(7, 'cozy', createRng(run.seed));
    applyRunSnapshot(restored, lanterns, run);
    expect(questOf(getAllRunMobs(restored)).gateUnsealed).toBe(true);

    expect(runWithGateEarned().badger).toMatchObject({ alive: true, dormant: true });
  });

  it('does not haunt an older saved run where Marcus had already fallen', () => {
    const areas = createAllAreaStates(7, 'cozy', createRng(3));
    const run = sanitizeRunSnapshot(
      { version: 1, seed: 3, heroLevel: 7, worldTier: 'cozy', waystoneLit: true, slainMobIds: ['marcus-de-rattlesnake'] },
      'cozy',
    )!;
    applyRunSnapshot(areas, createAct1RoadLanterns(), run);
    const mobs = getAllRunMobs(areas);
    expect(questOf(mobs)).toMatchObject({ gateUnsealed: true, marcusDefeated: true });
    expect(mobs.find((m) => m.id === HONEY_BADGER_ID)).toMatchObject({ alive: false, dormant: false });
  });

  it('digs slowly on Cozy and quickly on Heroic, always leaving time to escape the eruption', () => {
    const [cozy, adventurer, heroic] = (['cozy', 'adventurer', 'heroic'] as const).map(getBadgerBurrow);
    expect(cozy.dashSec).toBeGreaterThan(adventurer.dashSec);
    expect(adventurer.dashSec).toBeGreaterThan(heroic.dashSec);
    expect(cozy.lockSec! * HERO_SPEED).toBeGreaterThan(cozy.radius * 2);
    expect(adventurer.lockSec! * HERO_SPEED).toBeGreaterThan(adventurer.radius);
    expect(heroic.lockSec).toBeGreaterThanOrEqual(0.3);
    expect([WORLD_TIERS.cozy.chargeChain, WORLD_TIERS.heroic.chargeChain]).toEqual([1, 3]);
    // Chained eruptions must leave time for the hop to recharge
    expect(heroic.windupSec + heroic.dashSec).toBeGreaterThan(1.05);
  });

  it('only rages once both cubs are beaten, and never outruns the hero', () => {
    const kits = createBadgerKits(7);
    expect(kits.every((k) => k.isSummon)).toBe(true);
    expect(isBadgerEnraged(kits)).toBe(false);
    kits[0].alive = false;
    expect(isBadgerEnraged(kits)).toBe(false);
    kits[1].alive = false;
    expect(isBadgerEnraged(kits)).toBe(true);
    expect(getMobMovement('honey_badger').chaseSpeed * BADGER_RAGE.speedMult).toBeLessThan(HERO_SPEED);
    expect(BADGER_RAGE.damageTakenMult).toBeGreaterThan(1);
  });

  it('cannot be hit underground, does not care about staggers, and cuts off the retreat', () => {
    const charge = { from: { x: 0, y: 0 }, to: { x: 1, y: 1 }, elapsedSec: 0, windupSec: 1, dashSec: 1 };
    expect(isBurrowed({ charge: { ...charge, burrow: true } })).toBe(true);
    expect(isBurrowed({ charge })).toBe(false);
    expect(isUnshakeable({ kind: 'honey_badger' })).toBe(true);
    expect(isUnshakeable({ kind: 'marcus_rattlesnake' })).toBe(false);
    expect(getAmbushSpots({ x: 500, y: 500 }).mama.x).toBeLessThan(500);
  });
});

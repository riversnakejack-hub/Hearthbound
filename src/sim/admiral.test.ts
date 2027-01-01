import { describe, expect, it } from 'vitest';
import { createAllAreaStates, getActRunMobs } from '../render/areaRuntime';
import {
  ADMIRAL_ID,
  createAdmiral,
  createDeckhands,
  getAdmiralPace,
  getBoardingSpot,
  getGulpPull,
  GULP_PULL_RANGE,
  GULP_SNAP_RADIUS,
  GULP_TAKEN_MULT,
  keepOnDeck,
  planBombRun,
  shouldCallDeckhands,
} from './admiral';
import { BELFRY_REQUIRED_KILLS, ACT2_SEAL_BOSS_IDS, computeAct2QuestState } from './act2Quest';
import { BELFRY_GATE_X, BELFRY_GATE_Y, createAct2RoadLanterns } from './act2World';
import { getMobMovement } from './encounters';
import {
  ACT2_FINALE_BEATS,
  continueFinale,
  countLightSweeps,
  getFinaleBeat,
  getFinaleCameraFocus,
  getFinaleLitLanterns,
  LIGHT_SWEEP_TIMES,
  startFinale,
  startFinaleLate,
  stepFinale,
} from './finale';
import { FINALE_SCRIPTS } from '../data/finale';
import { describeGateNeeds } from './quest';
import { createRng } from './rng';
import { applyRunSnapshot, captureRunSnapshot, sanitizeRunSnapshot } from './runSnapshot';
import { DRY_PIER_POS } from './act2World';
import type { MobEntity, WorldTier } from './types';

const HERO_SPEED = 225;
const TIERS: readonly WorldTier[] = ['cozy', 'adventurer', 'heroic'];
const flags = { seed: 9, heroLevel: 18, worldTier: 'adventurer' as const, waystoneLit: true, shrineCleared: false, clearRewarded: false };

const buildRun = () => createAllAreaStates(flags.heroLevel, flags.worldTier, createRng(flags.seed));
const questOf = (mobs: readonly MobEntity[], done = false) =>
  computeAct2QuestState({ waystoneLit: true, mobs, act2AlreadyCompleted: done, floodgatesOpened: 0 });
const claimSeals = (mobs: readonly MobEntity[]) =>
  mobs.filter((m) => (ACT2_SEAL_BOSS_IDS as readonly string[]).includes(m.id)).forEach((m) => (m.alive = false));
const beatFoes = (mobs: readonly MobEntity[], count: number) =>
  mobs.filter((m) => m.tier === 'normal' && !m.isDummy && m.alive).slice(0, count).forEach((m) => (m.alive = false));

describe('The Belfry Gate', () => {
  it('wants the seals, a quieter road, and the Admiral out of the way, in every run', () => {
    const mobs = getActRunMobs(buildRun(), 2);
    const admiral = mobs.find((m) => m.id === ADMIRAL_ID)!;
    expect(admiral).toMatchObject({ dormant: true, alive: true, isElite: true });
    claimSeals(mobs);
    beatFoes(mobs, BELFRY_REQUIRED_KILLS - 1);
    expect(questOf(mobs, true)).toMatchObject({ gateReady: false, gateUnsealed: false, gateKills: BELFRY_REQUIRED_KILLS - 1 });
    expect(describeGateNeeds(questOf(mobs), 2)).toBe(`defeat more foes (${BELFRY_REQUIRED_KILLS - 1}/${BELFRY_REQUIRED_KILLS})`);
    beatFoes(mobs, 1);
    expect(questOf(mobs)).toMatchObject({ step: 2, gateReady: true, gateUnsealed: false, objective: 'Open the Belfry Gate (East)' });
    admiral.dormant = false;
    expect(questOf(mobs).objective).toContain('Admiral');
    admiral.alive = false;
    expect(questOf(mobs)).toMatchObject({ step: 3, gateUnsealed: true });
  });

  it('leaves enough foes outside the Belfry to open it without clearing everything', () => {
    const mobs = getActRunMobs(buildRun(), 2);
    const nearSide = mobs.filter((m) => m.tier === 'normal' && !m.isDummy && m.x < BELFRY_GATE_X);
    expect(nearSide.length).toBeGreaterThan(BELFRY_REQUIRED_KILLS * 1.5);
  });

  it('stays open in runs saved after the Bellkeeper fell, and keeps every other foe as it was', () => {
    const areas = buildRun();
    const before = { ...areas, act2_overworld: { ...areas.act2_overworld, mobs: areas.act2_overworld.mobs.filter((m) => m.id !== ADMIRAL_ID) } };
    before.sunken_belfry.mobs.find((m) => m.id === 'bellkeeper-sentinel')!.alive = false;
    const run = sanitizeRunSnapshot(JSON.parse(JSON.stringify(captureRunSnapshot(before, [], flags))), 'adventurer')!;
    const restored = buildRun();
    applyRunSnapshot(restored, [], run);
    const mobs = getActRunMobs(restored, 2);
    expect(mobs.find((m) => m.id === ADMIRAL_ID)).toMatchObject({ alive: false, dormant: false });
    expect(questOf(mobs)).toMatchObject({ step: 4, gateUnsealed: true });
    // Dealt last, so he shifts nobody else's rolls
    expect(restored.act2_overworld.mobs.at(-1)!.id).toBe(ADMIRAL_ID);
  });
});

describe('Admiral Billowbeak', () => {
  const hero = { x: BELFRY_GATE_X - 60, y: BELFRY_GATE_Y + 40 };

  it('boards between the hero and the way home, and never flies past his own gate', () => {
    const spot = getBoardingSpot(hero);
    expect(spot.x).toBeLessThan(hero.x - 100);
    for (const tier of TIERS) {
      const run = planBombRun(spot, hero, tier);
      expect(run.landing).toEqual(keepOnDeck(run.landing));
      expect(run.landing.x).toBeLessThan(BELFRY_GATE_X - 60);
      for (const s of run.spots) expect(s.x).toBeLessThan(BELFRY_GATE_X);
    }
  });

  it('drops a line that covers the hero, and that one sidestep clears', () => {
    const from = { x: 3100, y: 1500 };
    const target = { x: 3340, y: 1440 };
    const len = Math.hypot(240, -60);
    const side = { x: 60 / len, y: 240 / len };
    for (const tier of TIERS) {
      const { spots } = planBombRun(from, target, tier);
      const hits = (p: { x: number; y: number }) => spots.filter((s) => Math.hypot(s.x - p.x, s.y - p.y) <= s.radius);
      expect(hits(target).length).toBeGreaterThan(0);
      const walked = Math.min(...hits(target).map((s) => s.landsAtSec)) * HERO_SPEED;
      // A third of the warning may go on noticing it
      const reach = walked * 0.66;
      expect(hits({ x: target.x + side.x * reach, y: target.y + side.y * reach })).toHaveLength(0);
    }
  });

  it('gulps slower than the hero walks, so there is always time to get clear', () => {
    for (const tier of TIERS) {
      const { pullSpeed, gulpSec } = getAdmiralPace(tier);
      const standoff = getMobMovement('admiral_pelican').standoff;
      const away = standoff + (HERO_SPEED - pullSpeed) * gulpSec * 0.7;
      expect(away, tier).toBeGreaterThan(GULP_SNAP_RADIUS);
      const pull = getGulpPull({ x: 0, y: 0 }, { x: 300, y: 0 }, false, tier, 0.5);
      expect(pull.x).toBeCloseTo(-pullSpeed * 0.5);
      expect(getGulpPull({ x: 0, y: 0 }, { x: 300, y: 0 }, true, tier, 0.5)).toEqual({ x: 0, y: 0 });
      expect(getGulpPull({ x: 0, y: 0 }, { x: GULP_PULL_RANGE + 1, y: 0 }, false, tier, 0.5)).toEqual({ x: 0, y: 0 });
    }
    expect(GULP_TAKEN_MULT).toBeGreaterThan(1);
  });

  it('gets harder by the tier, and calls his mates back once at half health', () => {
    const [cozy, adventurer, heroic] = TIERS.map(getAdmiralPace);
    expect(cozy.runs).toBeLessThan(adventurer.runs);
    expect(adventurer.runs).toBeLessThan(heroic.runs);
    expect(cozy.hiccupSec).toBeGreaterThan(heroic.hiccupSec);
    expect(shouldCallDeckhands(51, 100, 0)).toBe(false);
    expect(shouldCallDeckhands(50, 100, 0)).toBe(true);
    expect(shouldCallDeckhands(20, 100, 1)).toBe(false);
    const gulls = createDeckhands(createAdmiral(), 19);
    expect(gulls.every((m) => m.isSummon && m.tier === 'normal')).toBe(true);
    expect(getMobMovement('deck_gull').chaseSpeed).toBeLessThan(HERO_SPEED);
  });
});

describe('Act 2 ending', () => {
  it('tells its own story: Orin, Rowan, then a light across the water', () => {
    let state = startFinale(2);
    for (let i = 0; i < 2000; i++) state = stepFinale(state, 0.05);
    const visited: string[] = [];
    let next: ReturnType<typeof continueFinale> = state;
    while (next) {
      visited.push(getFinaleBeat(next).id);
      for (let i = 0; i < 200; i++) next = stepFinale(next, 0.05);
      next = continueFinale(next);
    }
    expect(visited).toEqual(['orin_quiet', 'rowan_clock', 'lighthouse', 'card']);
    expect(countLightSweeps(0, 10)).toBe(LIGHT_SWEEP_TIMES.length);
  });

  it('takes a late viewer straight to the pier, and lights the causeway on the way', () => {
    expect(getFinaleBeat(stepFinale(startFinaleLate(2), 0.016)).id).toBe('fade');
    const lanterns = createAct2RoadLanterns();
    const at = { act: 2 as const, beatIndex: ACT2_FINALE_BEATS.findIndex((b) => b.id === 'lanterns'), elapsedSec: 6.9 };
    expect(getFinaleLitLanterns(at, lanterns)).toHaveLength(lanterns.length);
    expect(getFinaleCameraFocus(at)!.x).toBeCloseTo(DRY_PIER_POS.x, 3);
  });

  it('has words for every beat that waits on the player, and a choice at the end, in both acts', () => {
    for (const act of [1, 2] as const) {
      const { lines, captions, card } = FINALE_SCRIPTS[act];
      let state: ReturnType<typeof continueFinale> = startFinale(act);
      while (state) {
        const beat = getFinaleBeat(state);
        if (beat.durationSec === null && beat.id !== 'card') expect(lines[beat.id], beat.id).toBeDefined();
        if (beat.id === 'lanterns') expect(captions[beat.id]).toBeDefined();
        state = beat.durationSec === null ? continueFinale({ ...state, elapsedSec: 9 }) : stepFinale(state, 60);
      }
      expect(card.choices.length).toBeGreaterThan(1);
    }
  });
});

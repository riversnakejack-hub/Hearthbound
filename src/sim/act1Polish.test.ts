import { describe, expect, it } from 'vitest';
import { FINALE_SCRIPTS } from '../data/finale';
import { isCollectible } from './relics';
import { ACT1_CHASE_EPICS, SLOT_BASE_NOUNS, SLOT_ICONS } from '../data/items';
import { createAllAreaStates, getAllRunMobs } from '../render/areaRuntime';
import { computeBossDamage, getRegularMobHit, rollMysteryRelic, scaleMobForWorldTier, WORLD_TIERS } from './difficulty';
import { INTERIOR_AREAS } from './dungeons';
import {
  ACT1_FINALE_BEATS,
  BELL_TOLL_TIMES,
  continueFinale,
  countBellTolls,
  getFinaleBeat,
  getFinaleCameraFocus,
  getFinaleLitLanterns,
  isFinaleLocked,
  skipFinaleToCard,
  startFinale,
  canChooseEnding,
  stepFinale,
} from './finale';
import { computeAct1QuestState } from './quest';
import { createRng } from './rng';
import { applyRunSnapshot, captureRunSnapshot, sanitizeRunSnapshot } from './runSnapshot';
import type { GearSlot, WorldTier } from './types';
import { CAMPFIRE_POS, createAct1RoadLanterns } from './world';

const SLOTS: readonly GearSlot[] = ['weapon', 'helm', 'chest', 'boots', 'trinket'];

describe("Rowan's gamble", () => {
  it('always names, draws and powers gear for the slot that was bought', () => {
    const rng = createRng(4242);
    for (const slot of SLOTS) {
      for (let i = 0; i < 600; i++) {
        const item = rollMysteryRelic({
          slot,
          heroLevel: 12,
          classId: 'hearth_warden',
          magicFind: 1,
          worldTier: 'heroic',
          rng,
          idSeed: `${slot}-${i}`,
        });
        const chase = ACT1_CHASE_EPICS.find((c) => c.name === item.name);
        expect(item.slot).toBe(slot);
        expect(item.icon).toBe(SLOT_ICONS[slot]);
        if (chase) expect(chase.slot).toBe(slot);
        else {
          // Set pieces and named rares bring their own names
          if (!isCollectible(item)) expect(SLOT_BASE_NOUNS[slot].some((noun) => item.name.endsWith(noun))).toBe(true);
          expect(item.passiveId).toBeUndefined();
        }
      }
    }
  });
});

describe('Boss damage scaling', () => {
  const marcus = INTERIOR_AREAS.marcus_sanctum.createMobs()[0];
  const matriarch = INTERIOR_AREAS.thornback_hollow.createMobs().find((m) => m.id === 'thornback-matriarch')!;

  it('leaves Cozy exactly as authored', () => {
    const cozy = scaleMobForWorldTier(marcus, 20, 'cozy', createRng(1));
    expect(computeBossDamage(cozy, 14, 'cozy', { melee: true })).toBe(14);
    expect(computeBossDamage(cozy, 28, 'cozy')).toBe(28);
  });

  it('keeps bosses hitting harder than same-level regular foes at every scaled level', () => {
    for (const tier of ['adventurer', 'heroic'] as WorldTier[]) {
      for (const level of [8, 12, 15, 20]) {
        const boss = scaleMobForWorldTier(marcus, level, tier, createRng(1));
        const queen = scaleMobForWorldTier(matriarch, level, tier, createRng(1));
        const regular = (lv: number) => getRegularMobHit(lv) * WORLD_TIERS[tier].dmgMult;
        expect(computeBossDamage(boss, 14, tier, { melee: true })).toBeGreaterThan(regular(boss.level));
        expect(computeBossDamage(queen, 28, tier)).toBeGreaterThan(regular(queen.level));
      }
    }
  });
});

describe('Run snapshots', () => {
  it('survives a save round trip: kills, shards, chests, lanterns and dropped loot', () => {
    const flags = {
      seed: 777,
      heroLevel: 9,
      worldTier: 'heroic' as const,
      waystoneLit: true,
      shrineCleared: true,
      clearRewarded: false,
    };
    const areas = createAllAreaStates(flags.heroLevel, flags.worldTier, createRng(flags.seed));
    const lanterns = createAct1RoadLanterns();
    const slime = areas.mossy_burrow.mobs.find((m) => m.id === 'elder-moss-slime')!;
    slime.alive = false;
    areas.mossy_burrow.chests[0].opened = true;
    areas.overworld.herbs[2].available = false;
    lanterns[4].lit = true;
    const item = rollMysteryRelic({
      slot: 'boots',
      heroLevel: 9,
      classId: 'hearth_warden',
      magicFind: 0,
      worldTier: 'heroic',
      rng: createRng(3),
      idSeed: 'drop',
    });
    areas.mossy_burrow.groundLootEntities.push({ id: 'loot-1', item, x: 900, y: 500, age: 3 });

    const stored = JSON.parse(JSON.stringify(captureRunSnapshot(areas, lanterns, flags)));
    const run = sanitizeRunSnapshot(stored, 'heroic')!;
    const restored = createAllAreaStates(run.heroLevel, run.worldTier, createRng(run.seed));
    const restoredLanterns = createAct1RoadLanterns();
    applyRunSnapshot(restored, restoredLanterns, run);

    const strip = (mobs: ReturnType<typeof getAllRunMobs>) =>
      mobs.map((m) => [m.id, m.level, m.maxHp, m.heroicAffix, m.alive]);
    expect(strip(getAllRunMobs(restored))).toEqual(strip(getAllRunMobs(areas)));
    expect(restored.mossy_burrow.chests[0].opened).toBe(true);
    expect(restored.overworld.herbs[2].available).toBe(false);
    expect(restoredLanterns[4].lit).toBe(true);
    expect(restored.mossy_burrow.groundLootEntities[0].item).toEqual(item);

    const quest = computeAct1QuestState({
      waystoneLit: run.waystoneLit,
      mobs: getAllRunMobs(restored),
      act1AlreadyCompleted: false,
    });
    expect(quest.step).toBe(2);
    expect(quest.miniBossesSlain).toBe(1);
  });

  it('falls back to a fresh run for missing, damaged or wrong-tier data', () => {
    expect(sanitizeRunSnapshot(undefined, 'cozy')).toBeUndefined();
    expect(sanitizeRunSnapshot({ version: 1, worldTier: 'cozy', seed: null, heroLevel: 4 }, 'cozy')).toBeUndefined();
    expect(sanitizeRunSnapshot({ version: 1, worldTier: 'heroic', seed: 5, heroLevel: 4 }, 'cozy')).toBeUndefined();

    const partial = sanitizeRunSnapshot(
      {
        version: 1,
        worldTier: 'cozy',
        seed: 5,
        heroLevel: 4,
        slainMobIds: ['gone-mob', 7],
        groundLoot: [{ areaId: 'nowhere' }, { areaId: 'overworld', item: { id: 'x' }, x: 1, y: 1 }],
      },
      'cozy',
    )!;
    expect(partial.slainMobIds).toEqual(['gone-mob']);
    expect(partial.groundLoot).toEqual([]);
    const areas = createAllAreaStates(4, 'cozy', createRng(5));
    expect(() => applyRunSnapshot(areas, createAct1RoadLanterns(), partial)).not.toThrow();
    expect(getAllRunMobs(areas).every((m) => m.alive)).toBe(true);
  });
});

describe('Act 1 finale script', () => {
  const at = (id: string) => ({ act: 1 as const, beatIndex: ACT1_FINALE_BEATS.findIndex((b) => b.id === id), elapsedSec: 0 });

  it('plays timed beats alone, waits for the player on dialogue, and ends after the card', () => {
    let state = startFinale(1);
    expect(isFinaleLocked(state)).toBe(false);
    for (let i = 0; i < 2000; i++) state = stepFinale(state, 0.05);
    expect(getFinaleBeat(state).id).toBe('rowan_thanks');

    const visited: string[] = [];
    let next: ReturnType<typeof continueFinale> = state;
    while (next) {
      visited.push(getFinaleBeat(next).id);
      for (let i = 0; i < 200; i++) next = stepFinale(next, 0.05);
      next = continueFinale(next);
    }
    expect(visited).toEqual(['rowan_thanks', 'rowan_worry', 'bell', 'card']);
  });

  it('ignores presses before a line can be read and never skips the fight aftermath', () => {
    expect(continueFinale(at('rowan_thanks'))).toEqual(at('rowan_thanks'));
    expect(skipFinaleToCard(startFinale(1))).toEqual(startFinale(1));
    expect(getFinaleBeat(skipFinaleToCard(at('fade'))).id).toBe('card');
  });

  it.each([1, 2] as const)('goes straight to the choice when the Act %i boss falls again', (act) => {
    let state = startFinale(act, true);
    const seen = new Set<string>();
    for (let i = 0; i < 60 * 10; i++) {
      state = stepFinale(state, 1 / 60);
      seen.add(getFinaleBeat(state).id);
      if (getFinaleBeat(state).id === 'card' && state.elapsedSec < 0.2) expect(canChooseEnding(state)).toBe(false);
    }
    expect([...seen]).toEqual(['silenced', 'card']);
    expect(canChooseEnding(state)).toBe(true);
    expect(FINALE_SCRIPTS[act].card.again.choices.map((c) => c.id).sort()).toEqual(['farm', 'stay', 'travel']);
  });

  it('wakes every lantern on the way home and tolls three times', () => {
    const lanterns = createAct1RoadLanterns();
    expect(getFinaleLitLanterns(at('fade'), lanterns)).toHaveLength(0);
    expect(getFinaleLitLanterns({ ...at('lanterns'), elapsedSec: 5.9 }, lanterns)).toHaveLength(lanterns.length);
    expect(getFinaleLitLanterns(at('card'), lanterns)).toHaveLength(lanterns.length);
    expect(getFinaleCameraFocus({ ...at('lanterns'), elapsedSec: 5.9 })!.x).toBeCloseTo(CAMPFIRE_POS.x, 3);
    expect(getFinaleCameraFocus(at('bell'))).toBeNull();
    expect(countBellTolls(0, 10)).toBe(BELL_TOLL_TIMES.length);
  });
});

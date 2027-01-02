import { describe, expect, it } from 'vitest';
import { createActRun, createAllAreaStates, getActRunMobs } from '../render/areaRuntime';
import { SPELL_MAP } from '../data/spells';
import { ACT2_BOSS_DAMAGE, createVeyraIllusions, getBossMelee } from './act2Bosses';
import { ACT2_INTERIOR_AREAS } from './act2Dungeons';
import { computeAct2QuestState } from './act2Quest';
import {
  BELFRY_GATE_X,
  BELFRY_GATE_Y,
  createAct2RoadLanterns,
  createAct2WorldMobs,
  resolveAct2WorldPosition,
} from './act2World';
import { createInitialBounties, replaceClaimedBounty } from './bounties';
import { getKillXp } from './combat';
import { ACT2_FIRST_LEVEL, getAct2BossPause, rollMysteryRelic, scaleMobForWorldTier } from './difficulty';
import { INTERIOR_AREAS } from './dungeons';
import { createRng } from './rng';
import { applyRunSnapshot, captureRunSnapshot, sanitizeRunSnapshot } from './runSnapshot';
import type { MobEntity, Vec2, WorldTier } from './types';
import { getUltimateDamageMult } from './ultimates';
import { createAct1RoadLanterns } from './world';

const flags = {
  seed: 90210,
  heroLevel: 15,
  worldTier: 'heroic' as const,
  waystoneLit: true,
  shrineCleared: false,
  clearRewarded: false,
};
const act2 = { waystoneLit: true, shrineCleared: true, clearRewarded: false, openedFloodgateIds: ['floodgate-north'] };

const findBoss = (mobs: readonly MobEntity[]) => mobs.find((m) => m.isElite)!;

describe('Act 2 runs survive a reload', () => {
  it('brings back kills, seals, chests, herbs, lanterns, drops and floodgates in every Act 2 area', () => {
    const areas = createAllAreaStates(flags.heroLevel, flags.worldTier, createRng(flags.seed));
    const lanterns = createAct2RoadLanterns();
    const act2Areas = Object.values(areas).filter((a) => a.id === 'act2_overworld' || a.id in ACT2_INTERIOR_AREAS);
    expect(act2Areas).toHaveLength(7);
    for (const area of act2Areas) {
      area.mobs.filter((m) => !m.isDummy).slice(0, 2).forEach((m) => (m.alive = false));
      area.herbs[0].available = false;
      if (area.chests[0]) area.chests[0].opened = true;
    }
    const slayed = ['clockwork-mosskeeper', 'mire-lantern-frog', 'archivist-veyra', 'admiral-billowbeak'];
    for (const m of getActRunMobs(areas, 2)) if (slayed.includes(m.id)) m.alive = false;
    lanterns[3].lit = true;
    const item = rollMysteryRelic({
      slot: 'helm',
      heroLevel: 15,
      classId: 'ironbark_knight',
      magicFind: 0,
      worldTier: 'heroic',
      rng: createRng(4),
      idSeed: 'drop',
    });
    areas.sunken_belfry.groundLootEntities.push({ id: 'loot', item, x: 700, y: 500, age: 1 });

    const stored = JSON.parse(JSON.stringify(captureRunSnapshot(areas, lanterns, { ...flags, act2 })));
    const run = sanitizeRunSnapshot(stored, 'heroic')!;
    const restored = createAllAreaStates(run.heroLevel, run.worldTier, createRng(run.seed));
    const restoredLanterns = createAct2RoadLanterns();
    applyRunSnapshot(restored, [...createAct1RoadLanterns(), ...restoredLanterns], run);

    const strip = (a: typeof areas) =>
      getActRunMobs(a, 2).map((m) => [m.id, m.level, m.maxHp, m.heroicAffix, m.alive]);
    expect(strip(restored)).toEqual(strip(areas));
    for (const area of act2Areas) {
      expect(restored[area.id].herbs[0].available).toBe(false);
      if (area.chests[0]) expect(restored[area.id].chests[0].opened).toBe(true);
    }
    expect(restoredLanterns[3].lit).toBe(true);
    expect(restored.sunken_belfry.groundLootEntities[0].item).toEqual(item);
    expect(run.act2).toEqual(act2);
    const quest = computeAct2QuestState({
      waystoneLit: run.act2!.waystoneLit,
      mobs: getActRunMobs(restored, 2),
      act2AlreadyCompleted: false,
      floodgatesOpened: run.act2!.openedFloodgateIds.length,
    });
    expect(quest.gateUnsealed).toBe(true);
  });

  it('still loads runs saved before Act 2 was stored, and ignores damaged Act 2 data', () => {
    const old = { version: 1, seed: 5, heroLevel: 15, worldTier: 'cozy', slainMobIds: ['out-slime-1'] };
    const run = sanitizeRunSnapshot(old, 'cozy')!;
    expect(run.act2).toBeUndefined();
    expect(run.slainMobIds).toEqual(['out-slime-1']);
    const odd = sanitizeRunSnapshot({ ...old, act2: { waystoneLit: 'yes', openedFloodgateIds: [3, 'floodgate-south'] } }, 'cozy')!;
    expect(odd.act2).toEqual({
      waystoneLit: false,
      shrineCleared: false,
      clearRewarded: false,
      openedFloodgateIds: ['floodgate-south'],
    });
  });
});

describe('Act 2 bosses put up a fight', () => {
  const act2Bosses = Object.values(ACT2_INTERIOR_AREAS).map((a) => findBoss(a.createMobs()));

  it('gives every Act 2 boss more health than Marcus, and the act boss the most', () => {
    const marcus = findBoss(INTERIOR_AREAS.marcus_sanctum.createMobs());
    for (const boss of act2Bosses) expect(boss.maxHp, boss.name).toBeGreaterThan(marcus.maxHp);
    const toughest = [...act2Bosses].sort((a, b) => b.maxHp - a.maxHp)[0];
    expect(toughest.kind).toBe('bellkeeper_sentinel');
  });

  it('hits harder than the old shared boss melee, with the heaviest blows on dodgeable attacks', () => {
    for (const boss of act2Bosses) {
      const hit = ACT2_BOSS_DAMAGE[boss.kind as keyof typeof ACT2_BOSS_DAMAGE];
      expect(hit.melee).toBeGreaterThan(getBossMelee('thornback_matriarch'));
    }
    const bell = ACT2_BOSS_DAMAGE.bellkeeper_sentinel;
    expect(Math.min(bell.special, bell.slam)).toBeGreaterThan(bell.melee);
  });

  it('never names or tags a mirror copy differently from the real Veyra', () => {
    const veyra = findBoss(ACT2_INTERIOR_AREAS.drowned_scriptorium.createMobs());
    for (const copy of createVeyraIllusions(veyra, 18, 1).illusions) {
      expect(copy.name).toBe(veyra.name);
      expect(copy.affix).toBeUndefined();
    }
  });

  it('softens only ultimate damage, and only on bosses', () => {
    const boss = act2Bosses[0];
    const foe = createAct2WorldMobs().find((m) => !m.isElite && !m.isDummy)!;
    expect(getUltimateDamageMult(boss, true)).toBeLessThan(0.5);
    expect(getUltimateDamageMult(boss, false)).toBe(1);
    expect(getUltimateDamageMult(foe, true)).toBe(1);
    expect(Object.values(SPELL_MAP).filter((s) => s.isUltimate)).toHaveLength(3);
  });
});

describe('Act 2 leftovers', () => {
  it('always pays more experience for a boss than for a regular foe of its level', () => {
    for (const tier of ['cozy', 'heroic'] as const) {
      const bell = scaleMobForWorldTier(findBoss(ACT2_INTERIOR_AREAS.sunken_belfry.createMobs()), 20, tier, createRng(1));
      const foe = { tier: 'normal' as const, isElite: false, level: bell.level };
      const mini = { tier: 'miniboss' as const, isElite: true, level: bell.level };
      expect(getKillXp(mini)).toBeGreaterThan(getKillXp(foe));
      expect(getKillXp(bell)).toBeGreaterThan(getKillXp(mini));
    }
  });

  it('stops a hero from walking around the Belfry Gate, open or shut, but lets them through it once open', () => {
    const walk = (from: Vec2, dx: number, open: boolean) => {
      let pos = { ...from };
      for (let i = 0; i < 300; i++) pos = resolveAct2WorldPosition({ x: pos.x + dx, y: pos.y }, pos, open);
      return pos.x;
    };
    for (const y of [120, 700, 1100, 1900, 2850]) {
      expect(walk({ x: 3400, y }, 4, false)).toBeLessThan(BELFRY_GATE_X);
      expect(walk({ x: 3400, y }, 4, true)).toBeLessThan(BELFRY_GATE_X);
      expect(walk({ x: 4000, y }, -4, true)).toBeGreaterThan(BELFRY_GATE_X);
    }
    expect(walk({ x: 3400, y: BELFRY_GATE_Y }, 4, false)).toBeLessThan(BELFRY_GATE_X);
    expect(walk({ x: 3400, y: BELFRY_GATE_Y }, 4, true)).toBeGreaterThan(BELFRY_GATE_X + 200);
    expect(walk({ x: 4000, y: BELFRY_GATE_Y }, -4, true)).toBeLessThan(BELFRY_GATE_X - 200);
  });

  it('hands out Act 2 bounties in Act 2, never the other act’s final boss', () => {
    const kindsFor = (act: 1 | 2) => {
      const kinds = new Set<string>();
      let bounties = createInitialBounties();
      for (let seq = 1; seq < 40; seq++) {
        bounties = bounties.map((b, i) => (i === seq % 3 ? { ...b, progress: b.goal } : b));
        const next = replaceClaimedBounty(bounties, bounties[seq % 3].id, seq, { act, level: 10, residents: [], standing: 0 });
        expect(next.claimed).not.toBeNull();
        bounties = next.bounties;
        kinds.add(bounties[seq % 3].kind);
        expect(new Set(bounties.map((b) => b.kind)).size).toBe(3);
      }
      return kinds;
    };
    expect(kindsFor(2)).toContain('defeat_bellkeeper');
    expect(kindsFor(2)).not.toContain('defeat_marcus');
    expect(kindsFor(1)).toContain('defeat_marcus');
    expect(kindsFor(1)).not.toContain('defeat_bellkeeper');
  });
});

describe('how sturdy Act 2 is', () => {
  const TIERS = ['cozy', 'adventurer', 'heroic'] as const;

  it('leaves every Act 1 foe as it was', () => {
    for (const area of Object.values(createActRun(1, 1, 'cozy', 5).areas))
      for (const m of area?.mobs ?? []) if (!m.isDummy) expect(m.nativeLevel ?? m.level, m.name).toBeLessThan(ACT2_FIRST_LEVEL);
  });

  it('gives its regular foes the health to get a turn, and keeps bosses well above them', () => {
    const golem = createAct2WorldMobs().find((m) => m.id === 'a2-golem-1')!;
    for (const tier of TIERS) {
      const at13 = scaleMobForWorldTier(golem, 13, tier, () => 1);
      expect(at13.maxHp, tier).toBeGreaterThan(golem.maxHp * 2);
      const boss = scaleMobForWorldTier({ ...golem, isElite: true, tier: 'miniboss', maxHp: 7000 }, 13, tier, () => 1);
      expect(boss.maxHp / at13.maxHp, tier).toBeGreaterThan(5);
    }
  });

  it('hurries bosses on harder tiers, most of all near the end', () => {
    const pause = (hp: number, tier: WorldTier) => getAct2BossPause({ hp, maxHp: 100 }, 5, tier);
    expect(pause(10, 'cozy')).toBe(pause(100, 'cozy'));
    for (const tier of ['adventurer', 'heroic'] as const) expect(pause(10, tier)).toBeLessThan(pause(100, tier));
    expect(pause(100, 'adventurer')).toBeLessThan(pause(100, 'cozy'));
    // Never so fast that one warning runs into the next
    for (const tier of TIERS) expect(pause(10, tier)).toBeGreaterThan(2.2);
  });
});

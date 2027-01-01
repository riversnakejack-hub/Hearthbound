import { describe, expect, it } from 'vitest';
import {
  applyBellkeeperHit,
  applyVeyraHit,
  computeTonguePullPosition,
  createBellTollWaves,
  createChimePylons,
  createVeyraIllusions,
  getDredgeShardCount,
  isMobOverActiveValve,
} from './act2Bosses';
import { ACT2_INTERIOR_AREAS } from './act2Dungeons';
import { createFrontierMobs } from './act2Frontier';
import { computeAct2QuestState } from './act2Quest';
import {
  ACT2_FLOODGATES,
  ACT2_WATER_POOLS,
  BELFRY_GATE_X,
  BELFRY_GATE_Y,
  createAct2WorldMobs,
  isInShallowWater,
  resolveAct2WorldPosition,
} from './act2World';
import { getSpellRankSpec, getUnlockedSpellRank } from './combat';
import { generateSmartLootItem } from './loot';
import { createRng } from './rng';
import { canAllocateTalent } from './talents';
import { getSpellsForClass, SPELL_MAP } from '../data/spells';

describe('Act 2: Sunken Lantern Ruins — World, Dungeons, Bosses & Quest', () => {
  it('drains floodgate-linked Shallow Water pools and enforces Belfry Gate collision', () => {
    const northPool = ACT2_WATER_POOLS.find((p) => p.drainedBy === 'floodgate-north')!;
    expect(isInShallowWater(northPool, new Set())).toBe(true);
    expect(isInShallowWater(northPool, new Set(['floodgate-north']))).toBe(false);
    expect(ACT2_FLOODGATES).toHaveLength(2);

    const blocked = resolveAct2WorldPosition(
      { x: BELFRY_GATE_X + 20, y: BELFRY_GATE_Y },
      { x: BELFRY_GATE_X - 40, y: BELFRY_GATE_Y },
      false,
    );
    expect(blocked.blockedByGate).toBe(true);
    expect(blocked.x).toBeLessThan(BELFRY_GATE_X);

    const unblocked = resolveAct2WorldPosition(
      { x: BELFRY_GATE_X + 20, y: BELFRY_GATE_Y },
      { x: BELFRY_GATE_X - 40, y: BELFRY_GATE_Y },
      true,
    );
    expect(unblocked.blockedByGate).toBe(false);
  });

  it('implements all 5 Act 2 Boss mechanics (Mosskeeper, Frog, Veyra, Dredge-Crab, 3-Phase Bellkeeper)', () => {
    // 1. Clockwork Mosskeeper steam valves
    const cisternValves = ACT2_INTERIOR_AREAS.clockwork_cistern.sporeTraps;
    expect(isMobOverActiveValve({ x: cisternValves[0].x, y: cisternValves[0].y }, cisternValves)).toBe(true);
    expect(isMobOverActiveValve({ x: 100, y: 100 }, cisternValves)).toBe(false);

    // 2. Mire-Lantern Frog tongue pull moves hero closer without overlapping
    const pulled = computeTonguePullPosition({ x: 400, y: 500 }, { x: 800, y: 500 }, 0.25);
    expect(pulled.x).toBeGreaterThan(400);
    expect(pulled.x).toBeLessThan(800);

    // 3. Archivist Veyra burst-proof split floors + 2 mirror illusions
    const split = applyVeyraHit(1000, 1000, 0, 9999);
    expect(split.triggersSplit).toBe(true);
    expect(split.hp).toBe(660);
    const { illusions } = createVeyraIllusions({ x: 1400, y: 560 }, 18, 2);
    expect(illusions).toHaveLength(2);

    // 4. Gilded Dredge-Crab shard scaling
    expect(getDredgeShardCount('heroic')).toBeGreaterThan(getDredgeShardCount('cozy'));

    // 5. Bellkeeper Sentinel 3-phase floors, 3 Chime Pylons & Toll Shockwaves
    const p2 = applyBellkeeperHit(3000, 3000, 1, 9999);
    expect(p2.enteredPhase).toBe(2);
    expect(p2.hp).toBe(1980);
    const p3 = applyBellkeeperHit(p2.hp, 3000, 2, 9999);
    expect(p3.enteredPhase).toBe(3);
    expect(p3.hp).toBe(990);
    expect(createChimePylons({ x: 1020, y: 520 }, 20)).toHaveLength(3);
    expect(createBellTollWaves('bellkeeper-sentinel', { x: 1020, y: 520 }, 'heroic', 2, 40, 'Bell Toll')).toHaveLength(2);
  });

  it('tracks Act 2 3-Seal Quest progression and routes Act 2 boss Chase Epics', () => {
    const allMobs = [
      ...createAct2WorldMobs(),
      ...createFrontierMobs(),
      ...ACT2_INTERIOR_AREAS.clockwork_cistern.createMobs(),
      ...ACT2_INTERIOR_AREAS.mire_grotto.createMobs(),
      ...ACT2_INTERIOR_AREAS.drowned_scriptorium.createMobs(),
      ...ACT2_INTERIOR_AREAS.sunken_belfry.createMobs(),
    ];

    const q1 = computeAct2QuestState({ waystoneLit: false, mobs: allMobs, act2AlreadyCompleted: false, floodgatesOpened: 0 });
    expect(q1.step).toBe(1);

    const q2 = computeAct2QuestState({ waystoneLit: true, mobs: allMobs, act2AlreadyCompleted: false, floodgatesOpened: 1 });
    expect(q2.step).toBe(2);
    expect(q2.gateUnsealed).toBe(false);

    for (const id of ['clockwork-mosskeeper', 'mire-lantern-frog', 'archivist-veyra']) {
      allMobs.find((m) => m.id === id)!.alive = false;
    }
    allMobs.filter((m) => m.tier === 'normal' && !m.isDummy).slice(0, 45).forEach((m) => (m.alive = false));
    const q3 = computeAct2QuestState({ waystoneLit: true, mobs: allMobs, act2AlreadyCompleted: false, floodgatesOpened: 2 });
    expect(q3.step).toBe(3);
    expect(q3.gateUnsealed).toBe(true);

    allMobs.find((m) => m.id === 'bellkeeper-sentinel')!.alive = false;
    const q4 = computeAct2QuestState({ waystoneLit: true, mobs: allMobs, act2AlreadyCompleted: false, floodgatesOpened: 2 });
    expect(q4.step).toBe(4);

    // Act 2 Boss Chase Epic routing
    const crabEpic = generateSmartLootItem({
      itemLevel: 19,
      classId: 'ironbark_knight',
      tier: 'miniboss',
      bossKind: 'gilded_dredge_crab',
      actNumber: 2,
      magicFind: 0,
      rng: createRng(7),
      idSeed: 'crab-epic',
      forcedRarity: 'epic',
    });
    expect(crabEpic.passiveId).toBe('dredge_shell');
  });

  it('unlocks Spell Rank IV at Level 12 and gates Tier 4 Capstone talents at Level 15', () => {
    expect(getUnlockedSpellRank(11)).toBe(3);
    expect(getUnlockedSpellRank(12)).toBe(4);
    const rank4 = getSpellRankSpec(SPELL_MAP.hearthbolt, 4);
    const rank3 = getSpellRankSpec(SPELL_MAP.hearthbolt, 3);
    expect(rank4.maxValue).toBeGreaterThan(rank3.maxValue);

    const at = (level: number) => ({ level, act1Completed: true, act2Completed: false });
    const preReq = { ember_kindling: 2, ember_searing_edge: 2, ember_hearthfire_fury: 1 };
    expect(canAllocateTalent('warden_capstone_hearthlord', at(14), preReq)).toBe(false);
    expect(canAllocateTalent('warden_capstone_hearthlord', at(15), preReq)).toBe(true);
    // One point in each step is not enough commitment to the branch
    expect(canAllocateTalent('warden_capstone_hearthlord', at(15), { ...preReq, ember_kindling: 1 })).toBe(false);
  });

  it('gives every class a distinct 6th Ultimate ability on a 120s cooldown', () => {
    for (const cid of ['hearth_warden', 'ember_pyromancer', 'ironbark_knight'] as const) {
      const ult = getSpellsForClass(cid).find((s) => s.hotkey === '6');
      expect(ult).toBeDefined();
      expect(ult?.isUltimate).toBe(true);
      expect(ult?.ranks[4].cooldownSec).toBe(120);
      expect(ult?.durationSec).toBeGreaterThanOrEqual(10);
    }
  });
});

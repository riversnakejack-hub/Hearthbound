import { describe, expect, it } from 'vitest';
import { isInCreekWater, isOnBridge, resolveWorldPosition } from './collision';
import { INTERIOR_AREAS } from './dungeons';
import { computeAct1QuestState } from './quest';
import { ACT1_BRIDGES, createAct1WorldMobs, CREEK_CENTER_X, SERPENT_GATE_X, SERPENT_GATE_Y } from './world';

describe('Act 1 Expanded World, Collision & Quest Chain', () => {
  it('blocks walking into Whispering Creek water while allowing bridge crossings', () => {
    const northBridge = ACT1_BRIDGES[0];
    const bridgeMidX = (northBridge.xMin + northBridge.xMax) / 2;
    const bridgeMidY = (northBridge.yMin + northBridge.yMax) / 2;

    expect(isOnBridge(bridgeMidX, bridgeMidY)).toBe(true);
    expect(isInCreekWater(bridgeMidX, bridgeMidY)).toBe(false);
    expect(isInCreekWater(CREEK_CENTER_X, 1100)).toBe(true);

    const blocked = resolveWorldPosition({ x: CREEK_CENTER_X, y: 1100 }, { x: 1940, y: 1100 }, true);
    expect(blocked.x).toBe(1940);
  });

  it('physically seals Marcus Den gate until both Bramblewood Mini-Bosses are slain', () => {
    const sealed = resolveWorldPosition(
      { x: SERPENT_GATE_X + 30, y: SERPENT_GATE_Y },
      { x: SERPENT_GATE_X - 35, y: SERPENT_GATE_Y },
      false,
    );
    expect(sealed.blockedByGate).toBe(true);
    expect(sealed.x).toBeLessThan(SERPENT_GATE_X);

    const unsealed = resolveWorldPosition(
      { x: SERPENT_GATE_X + 30, y: SERPENT_GATE_Y },
      { x: SERPENT_GATE_X - 35, y: SERPENT_GATE_Y },
      true,
    );
    expect(unsealed.blockedByGate).toBe(false);
    expect(unsealed.x).toBeGreaterThan(SERPENT_GATE_X);
  });

  it('advances the 3-step Act 1 Quest Chain cleanly from Waystone -> Mini-Bosses -> Marcus', () => {
    const mobs = [
      ...createAct1WorldMobs(),
      ...INTERIOR_AREAS.mossy_burrow.createMobs(),
      ...INTERIOR_AREAS.thornback_hollow.createMobs(),
      ...INTERIOR_AREAS.marcus_sanctum.createMobs(),
    ];
    expect(mobs.length).toBeGreaterThanOrEqual(30);

    const q1 = computeAct1QuestState({ waystoneLit: false, mobs, act1AlreadyCompleted: false });
    expect(q1.step).toBe(1);
    expect(q1.gateUnsealed).toBe(false);

    const q2 = computeAct1QuestState({ waystoneLit: true, mobs, act1AlreadyCompleted: false });
    expect(q2.step).toBe(2);
    expect(q2.gateUnsealed).toBe(false);

    mobs.find((m) => m.id === 'elder-moss-slime')!.alive = false;
    mobs.find((m) => m.id === 'thornback-matriarch')!.alive = false;

    const q3 = computeAct1QuestState({ waystoneLit: true, mobs, act1AlreadyCompleted: false });
    expect(q3.step).toBe(3);
    expect(q3.gateUnsealed).toBe(true);

    mobs.find((m) => m.id === 'marcus-de-rattlesnake')!.alive = false;
    const q4 = computeAct1QuestState({ waystoneLit: true, mobs, act1AlreadyCompleted: false });
    expect(q4.step).toBe(4);
    expect(q4.marcusDefeated).toBe(true);
  });
});

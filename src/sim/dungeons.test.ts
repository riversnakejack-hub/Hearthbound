import { describe, expect, it } from 'vitest';
import { rollMysteryRelic, scaleMobForWorldTier } from './difficulty';
import { INTERIOR_AREAS, OVERWORLD_PORTALS, resolveInteriorPosition } from './dungeons';
import { computeAct1QuestState } from './quest';
import { createRng } from './rng';
import { createAct1WorldMobs } from './world';

describe('World Tiers, Enterable Dungeons & Rowan Mystery Gambling', () => {
  it('scales mobs to Hero Level on Adventurer and Level+2 with affixes on Heroic', () => {
    const baseMob = INTERIOR_AREAS.mossy_burrow.createMobs().find((m) => m.id === 'elder-moss-slime')!;
    const cozy = scaleMobForWorldTier(baseMob, 10, 'cozy', createRng(5));
    const adv = scaleMobForWorldTier(baseMob, 10, 'adventurer', createRng(5));
    const heroic = scaleMobForWorldTier(baseMob, 10, 'heroic', createRng(5));

    expect(cozy.level).toBe(5);
    expect(adv.level).toBe(10);
    expect(heroic.level).toBe(12);
    expect(adv.maxHp).toBeGreaterThan(cozy.maxHp);
    expect(heroic.maxHp).toBeGreaterThan(adv.maxHp);
  });

  it('gambles Mystery Relics for the exact requested gear slot', () => {
    const item = rollMysteryRelic({
      slot: 'trinket',
      heroLevel: 10,
      classId: 'ember_pyromancer',
      magicFind: 0.4,
      worldTier: 'heroic',
      rng: createRng(123),
      idSeed: 'g1',
    });
    expect(item.slot).toBe('trinket');
    expect(item.itemLevel).toBeGreaterThanOrEqual(10);
  });

  it('connects all 3 Act 1 interior dungeons and resolves interior collision cleanly', () => {
    expect(OVERWORLD_PORTALS).toHaveLength(3);
    const burrow = INTERIOR_AREAS.mossy_burrow;
    const clamped = resolveInteriorPosition({ x: 10, y: 10 }, burrow);
    expect(clamped.x).toBeGreaterThanOrEqual(86);

    const allMobs = [
      ...createAct1WorldMobs(),
      ...INTERIOR_AREAS.mossy_burrow.createMobs(),
      ...INTERIOR_AREAS.thornback_hollow.createMobs(),
      ...INTERIOR_AREAS.marcus_sanctum.createMobs(),
    ];
    allMobs.find((m) => m.id === 'elder-moss-slime')!.alive = false;
    allMobs.find((m) => m.id === 'thornback-matriarch')!.alive = false;
    for (const m of allMobs) if ((m.tier === 'normal' && !m.isDummy) || m.id === 'honey-badger') m.alive = false;
    const q = computeAct1QuestState({ waystoneLit: true, mobs: allMobs, act1AlreadyCompleted: false });
    expect(q.gateUnsealed).toBe(true);
    expect(q.step).toBe(3);
  });
});

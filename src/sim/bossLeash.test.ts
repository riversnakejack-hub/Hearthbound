import { describe, expect, it } from 'vitest';
import { ACT2_INTERIOR_AREAS } from './act2Dungeons';
import { INTERIOR_AREAS } from './dungeons';
import { getLeashRadius, getMobMovement } from './encounters';

const bosses = Object.values({ ...INTERIOR_AREAS, ...ACT2_INTERIOR_AREAS }).flatMap((room) =>
  room
    .createMobs()
    // Marcus never gives up inside his own sanctum, whatever his leash
    .filter((m) => m.isElite && m.kind !== 'marcus_rattlesnake')
    .map((boss) => ({ name: boss.name, boss, room })),
);

describe('Dungeon bosses', () => {
  it('covers every boss room', () => {
    expect(bosses.length).toBeGreaterThanOrEqual(8);
  });

  // A boss past its leash walks home and heals to full
  it.each(bosses)('$name follows a retreating hero all the way to the entrance', ({ boss, room }) => {
    const toEntrance = Math.hypot(boss.homeX - room.spawnPos.x, boss.homeY - room.spawnPos.y);
    expect(getLeashRadius(boss.kind)).toBeGreaterThan(toEntrance - getMobMovement(boss.kind).standoff);
  });
});

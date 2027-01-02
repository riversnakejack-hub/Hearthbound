import { describe, expect, it } from 'vitest';
import { FAVOR_SPOTS } from '../data/favors';
import { SIGHT_RANGE, SIGHTS } from '../data/sights';
import { ACT2_OBSTACLES, createAct2Chests, createAct2WorldMobs, resolveAct2WorldPosition } from '../sim/act2World';
import { createFrontierMobs } from '../sim/act2Frontier';
import { createAct3WorldMobs, resolveAct3WorldPosition } from '../sim/act3World';
import { ACT_HOMES } from '../sim/actHomes';
import { resolveWorldPosition } from '../sim/collision';
import { createRng } from '../sim/rng';
import { cleanSights, countSights, findNewSight, hasSeenAll } from '../sim/sights';
import { createSouthlandMobs } from '../sim/southlands';
import { ACT1_OBSTACLES, createAct1Chests, createAct1WorldMobs } from '../sim/world';
import { WILD_SPOTS } from '../sim/wilds';
import { hasRoomFor, planBeachClutter, planPines } from './coastBuilder';
import { hasDrawing } from './sightArt';

const AROUND = {
  1: [...createAct1WorldMobs(), ...createSouthlandMobs(), ...ACT1_OBSTACLES, ...createAct1Chests()],
  2: [...createAct2WorldMobs(), ...createFrontierMobs(), ...ACT2_OBSTACLES, ...createAct2Chests()],
  3: createAct3WorldMobs(),
};
const RESOLVE = { 1: resolveWorldPosition, 2: resolveAct2WorldPosition, 3: resolveAct3WorldPosition };
const gap = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

describe('the sights', () => {
  it('stand on open ground, away from foes, chests and people', () => {
    for (const s of SIGHTS.filter((x) => x.half > 0)) {
      expect(hasDrawing(s.id), s.id).toBe(true);
      if (s.act === 3) expect(hasRoomFor(s), s.id).toBe(true);
      for (const p of [...AROUND[s.act], ...FAVOR_SPOTS[s.act], ...WILD_SPOTS[s.act]]) expect(gap(p, s.at), `${s.id} and ${p.x},${p.y}`).toBeGreaterThan(s.half + 40);
    }
  });

  it('can all be reached, and only ever one at a time', () => {
    for (const s of SIGHTS) {
      const ways = Array.from({ length: 16 }, (_, i) => ({ x: s.at.x + Math.cos(i / 2.546) * 120, y: s.at.y + Math.sin(i / 2.546) * 120 }));
      expect(ways.some((p) => gap(RESOLVE[s.act](p, p, true), p) < 1), s.id).toBe(true);
      expect(gap(s.at, ACT_HOMES[s.act].pos), s.id).toBeGreaterThan(SIGHT_RANGE + ACT_HOMES[s.act].safeRadius);
      for (const o of SIGHTS) if (o !== s && o.act === s.act) expect(gap(o.at, s.at), `${s.id} and ${o.id}`).toBeGreaterThan(SIGHT_RANGE * 2);
    }
  });

  it('are not hidden by pines or buried in shells', () => {
    for (const p of [...planPines(46, createRng(36012)), ...planBeachClutter(190, createRng(36011))]) {
      for (const s of SIGHTS.filter((x) => x.act === 3)) expect(Math.abs(p.x - s.at.x) < s.half && p.y > s.at.y - 100 && p.y < s.at.y + 90, `${s.id} at ${p.x},${p.y}`).toBe(false);
    }
  });

  it('give each postcard once, and it stays', () => {
    const [first] = SIGHTS;
    expect(findNewSight([], first.act, { x: first.at.x + 60, y: first.at.y })?.id).toBe(first.id);
    expect(findNewSight([first.id], first.act, first.at)).toBeNull();
    expect(findNewSight([], 3, first.at)?.id).not.toBe(first.id);
    const all = SIGHTS.filter((s) => s.act === 1).map((s) => s.id);
    expect([hasSeenAll(all, 1), hasSeenAll(all.slice(1), 1), hasSeenAll(all, 2), countSights(all)]).toEqual([true, false, false, all.length]);
    expect(cleanSights([first.id, first.id, 'nowhere', 4])).toEqual([first.id]);
    expect(cleanSights('x')).toEqual([]);
  });
});

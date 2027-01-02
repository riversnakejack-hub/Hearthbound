import { describe, expect, it } from 'vitest';
import { FAVOR_GATE_FOES, FAVOR_SPOTS, FAVORS, FAVORS_PER_RUN, QUARRELS } from '../data/favors';
import { createActRun } from '../render/areaRuntime';
import { ACT_HOMES } from './actHomes';
import { ACT2_OBSTACLES, ACT2_PORTALS, isInShallowWater, resolveAct2WorldPosition } from './act2World';
import { ACT3_OBSTACLES, ACT3_PORTALS, resolveAct3WorldPosition } from './act3World';
import { resolveWorldPosition } from './collision';
import { OVERWORLD_PORTALS } from './dungeons';
import { cleanFavors, CONES, countHelped, createEggSniffers, dealFavors, EGG, FLIES, getCampGuest, getFavorDust, getPicks, isFriend, KITE, makeRiddle, noteHelped, pickThing, solveRiddle, startFavor, stepFavor, type FavorGame, type FavorWorld } from './favors';
import { computeAct1QuestState } from './quest';
import { createRng } from './rng';
import type { ActId, FavorId, Vec2 } from './types';
import { WILD_SPOTS } from './wilds';
import { ACT1_OBSTACLES } from './world';

const ACTS: readonly ActId[] = [1, 2, 3];
const SEEDS = Array.from({ length: 40 }, (_, i) => i * 7919 + 13);
const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
const WALK = { 1: resolveWorldPosition, 2: resolveAct2WorldPosition, 3: resolveAct3WorldPosition };
const resolveIn = (act: ActId) => (to: Vec2, from: Vec2) => WALK[act](to, from, true);

describe('who waits on the road', () => {
  it('stands on open ground, away from packs, rocks and each other', () => {
    for (const act of ACTS) {
      const world = { 1: [ACT1_OBSTACLES, OVERWORLD_PORTALS], 2: [ACT2_OBSTACLES, ACT2_PORTALS], 3: [ACT3_OBSTACLES, ACT3_PORTALS] }[act] as unknown as [Array<Vec2 & { radius: number }>, Vec2[]];
      const pack = createActRun(act, 5, 'cozy', 3).areas[ACT_HOMES[act].area]!.mobs.filter((m) => !m.isDummy && !m.wildRank && !m.eventId);
      FAVOR_SPOTS[act].forEach((spot, i) => {
        const at = `act ${act} spot ${spot.x},${spot.y}`;
        for (const o of world[0]) expect(gap(spot, o) - o.radius, at).toBeGreaterThan(90);
        for (const p of world[1]) expect(gap(spot, p), at).toBeGreaterThan(180);
        for (const m of pack) expect(gap(spot, { x: m.homeX, y: m.homeY }), `${at} ${m.id}`).toBeGreaterThan(280);
        for (const w of WILD_SPOTS[act]) expect(gap(spot, w), at).toBeGreaterThan(180);
        for (const other of FAVOR_SPOTS[act].slice(i + 1)) expect(gap(spot, other), at).toBeGreaterThan(400);
        expect(gap(spot, ACT_HOMES[act].pos), at).toBeGreaterThan(400);
        if (act === 2) expect(isInShallowWater(spot, new Set()), at).toBe(false);
      });
    }
  });

  it('deals three different travelers, the same for a seed, one of them near home, and everybody sooner or later', () => {
    for (const act of ACTS) {
      const met = new Set<string>();
      for (const seed of SEEDS) {
        const hand = dealFavors(act, seed);
        expect(hand).toEqual(dealFavors(act, seed));
        expect(new Set(hand.map((f) => f.id)).size).toBe(FAVORS_PER_RUN);
        expect(new Set(hand.map((f) => `${f.x},${f.y}`)).size).toBe(FAVORS_PER_RUN);
        expect(FAVOR_SPOTS[act].slice(0, 2)).toContainEqual({ x: hand[0].x, y: hand[0].y });
        hand.forEach((f) => met.add(f.id));
      }
      expect(met.size).toBe(FAVORS.length);
    }
  });
});

describe('the riddle of the pots', () => {
  it('always has exactly one answer', () => {
    const rng = createRng(4);
    const answers = [0, 0, 0];
    for (let i = 0; i < 400; i++) {
      const { claims, right, pots } = makeRiddle(rng);
      expect(solveRiddle(claims)).toEqual([right]);
      expect(pots.map((p) => p.says).every((s) => s.startsWith('“'))).toBe(true);
      answers[right] += 1;
    }
    for (const n of answers) expect(n).toBeGreaterThan(60);
  });
});

type Skill = 'skilled' | 'clumsy' | 'idle';
/** Plays one favor like a person would. */
function play(kind: FavorId, act: ActId, seed: number, skill: Skill): { result: string; stars: number; sec: number } {
  const rng = createRng(seed);
  const resolve = resolveIn(act);
  const home = FAVOR_SPOTS[act][seed % FAVOR_SPOTS[act].length];
  const hero = { x: home.x + 60, y: home.y + 20 };
  const world: FavorWorld = { hero, hits: 0, hopped: false, resolve };
  const game: FavorGame = startFavor(kind, home, world, rng);
  const speed = 205;
  const lag = skill === 'skilled' ? 0.25 : 0.75;
  const DT = 1 / 30;
  const walk = (to: Vec2) => {
    const d = gap(hero, to);
    if (d < 6) return;
    const step = Math.min(d, speed * DT);
    const next = resolve({ x: hero.x + ((to.x - hero.x) / d) * step, y: hero.y + ((to.y - hero.y) / d) * step }, hero);
    hero.x = next.x;
    hero.y = next.y;
  };
  let seen = '';
  let seenAt = 0;
  for (let t = 0; t < 120; t += DT) {
    world.hits = 0;
    world.hopped = false;
    if (skill !== 'idle') {
      if (game.kind === 'kite') {
        // Takes a moment to notice where the string goes next
        const now = `${game.to.x}`;
        if (now !== seen) [seen, seenAt] = [now, t];
        if (t - seenAt > lag) walk(game.to);
      } else if (game.kind === 'egg') {
        walk(game.nest);
        if (skill === 'clumsy') world.hopped = Math.floor(t / 1.6) !== Math.floor((t - DT) / 1.6);
      } else if (game.kind === 'bird') walk(game.at);
      else if (game.kind === 'fireflies') {
        const near = game.flies.some((f) => gap(f, hero) < FLIES.hearAt - 20);
        if (!near) walk([...game.flies].sort((a, b) => gap(a, hero) - gap(b, hero))[0] ?? home);
      } else if (game.kind === 'pinecones') {
        const cone = game.cones.find((c) => gap(c, hero) < 74 && c.sec < CONES.fallSec - lag);
        if (cone) {
          const a = Math.atan2(hero.y - cone.y, hero.x - cone.x) + (hero.x === cone.x ? 1 : 0);
          walk({ x: hero.x + Math.cos(a) * 60, y: hero.y + Math.sin(a) * 60 });
        } else if (gap(hero, home) > 200) walk(home);
      } else {
        const right = game.kind === 'riddle' ? game.right : game.kind === 'quarrel' ? game.ownerAt : 0;
        const turn = pickThing(game, skill === 'skilled' ? right : Math.floor(rng() * getPicks(game)!.length), rng);
        if (turn.result !== 'going') return { result: turn.result, stars: turn.stars, sec: t };
      }
    }
    const turn = stepFavor(game, world, DT, rng);
    if (turn.result !== 'going') return { result: turn.result, stars: turn.stars, sec: t };
  }
  return { result: 'going', stars: 0, sec: 120 };
}

describe('the seven games', () => {
  for (const { id } of FAVORS) {
    it(`${id}: fair for a careful hero, kind to a clumsy one, in every act`, () => {
      let great = 0;
      let clumsyWins = 0;
      let games = 0;
      for (const act of ACTS) {
        for (const seed of SEEDS) {
          const good = play(id, act, seed, 'skilled');
          expect(good.result, `act ${act} seed ${seed}`).toBe('won');
          // Nobody wants an errand that takes longer than a boss
          expect(good.sec).toBeLessThan(75);
          great += good.stars === 3 ? 1 : 0;
          clumsyWins += play(id, act, seed, 'clumsy').result === 'won' ? 1 : 0;
          games += 1;
        }
      }
      expect(great / games).toBeGreaterThan(0.55);
      expect(clumsyWins / games).toBeGreaterThan(id === 'egg' ? 0.2 : 0.6);
    });
  }

  it('asks something of everybody: nobody wins by standing about', () => {
    for (const { id } of FAVORS.filter((f) => f.id !== 'fireflies')) {
      const wins = SEEDS.filter((seed) => play(id, 1, seed, 'idle').result === 'won').length;
      expect(wins, id).toBeLessThan(SEEDS.length * 0.1);
    }
  });

  it('cracks the egg for a hit, and for hopping like a rabbit', () => {
    const rng = createRng(1);
    const world: FavorWorld = { hero: { x: 960, y: 2040 }, hits: 1, hopped: false, resolve: resolveIn(3) };
    const game = startFavor('egg', { x: 960, y: 2040 }, world, rng);
    for (let i = 1; i < EGG.cracks; i++) expect(stepFavor(game, world, 0.03, rng).result).toBe('going');
    expect(stepFavor(game, world, 0.03, rng).result).toBe('missed');
    world.hits = 0;
    world.hopped = true;
    const again = startFavor('egg', { x: 960, y: 2040 }, world, rng);
    stepFavor(again, world, 0.03, rng);
    expect(again.kind === 'egg' && again.cracks).toBe(0);
    for (let i = 0; i < 2; i++) stepFavor(again, world, 0.03, rng);
    expect(again.kind === 'egg' && again.cracks).toBe(1);
    expect(KITE.grabs).toBeLessThan(KITE.maxDips);
  });
});

describe('what stays', () => {
  it('makes a friend after three favors, who then visits', () => {
    let state = cleanFavors(undefined);
    expect(getCampGuest(state, 1, 5)).toBeNull();
    for (let i = 1; i <= 3; i++) {
      const res = noteHelped(state, 'kite');
      state = res.state;
      expect(res.isNewFriend).toBe(i === 3);
    }
    expect(isFriend(state, 'kite')).toBe(true);
    expect(getCampGuest(state, 2, 5)).toEqual({ key: 'guest-2', id: 'kite' });
    expect(countHelped(state)).toBe(3);
  });

  it('reads any save without trusting it', () => {
    expect(cleanFavors({ helped: { kite: 2.7, egg: -1, riddle: NaN, nobody: 4 } })).toEqual({ helped: { kite: 2 } });
    for (const raw of [null, 3, 'x', { helped: 'y' }]) expect(cleanFavors(raw)).toEqual({ helped: {} });
  });

  it('counts toward the gate, but never opens it alone', () => {
    const quest = (favorsDone: number) => computeAct1QuestState({ waystoneLit: true, mobs: [], act1AlreadyCompleted: false, favorsDone });
    expect(quest(2).gateKills).toBe(2 * FAVOR_GATE_FOES);
    expect(quest(99).gateUnsealed).toBe(false);
  });

  it('pays little enough to stay a favor, and sends sniffers that belong to nobody’s run', () => {
    for (const act of ACTS) {
      expect(getFavorDust(act, 3)).toBe(2 * getFavorDust(act, 1));
      expect(getFavorDust(act, 3)).toBeLessThanOrEqual(35);
      const [favor] = dealFavors(act, 9);
      for (const mob of createEggSniffers(favor, favor, 10, 'heroic')) expect([mob.eventId, mob.isSummon, mob.isElite]).toEqual([favor.key, true, false]);
    }
    expect(new Set(QUARRELS.map((q) => q.thing)).size).toBe(QUARRELS.length);
  });
});

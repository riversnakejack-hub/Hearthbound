import { ACT3_OBSTACLES, ACT3_PORTALS, resolveAct3WorldPosition } from './act3World';
import { ACT_HOMES } from './actHomes';
import { ADMIRAL_ID } from './admiral';
import { describe, expect, it } from 'vitest';
import { BLESSINGS, ELITE_TRAITS, NAMED_ELITES, WANDERERS } from '../data/wilds';
import { createActRun, type AreasMap } from '../render/areaRuntime';
import { ACT2_OBSTACLES, ACT2_PORTALS, resolveAct2WorldPosition } from './act2World';
import { recordNamedElite } from './bounties';
import { resolveWorldPosition } from './collision';
import { getKillXp } from './combat';
import { OVERWORLD_PORTALS } from './dungeons';
import { getLeashRadius, givesUpChase } from './encounters';
import { createRng } from './rng';
import { applyRunSnapshot, captureRunSnapshot, sanitizeRunSnapshot } from './runSnapshot';
import { createDefaultSaveState } from './save';
import { parseRpgSaveWithZod } from './saveSchema';
import { computeHeroStats } from './stats';
import type { ActId, MobEntity, Vec2, WorldTier } from './types';
import {
  CHAMPION_MIN_LEVEL,
  CHAMPIONS_PER_PACK,
  ELITE_SPACING,
  WANDERER_CAMP_GAP,
  applyBlessing,
  createEventFoes,
  dealWilds,
  getGroundAt,
  getTraitDamageTakenMult,
  isThiefGiggling,
  NAMED_PER_RUN,
  rollTraits,
  rollWildLoot,
  SHRINES_PER_RUN,
  steerThief,
  stepPatrol,
  stepTraitStrike,
  SURPRISES_PER_RUN,
  THIEF_ESCAPE_SEC,
  THIEF_SPEED,
  WILD_SPOTS,
} from './wilds';
import { ACT1_OBSTACLES, CAMPFIRE_POS } from './world';

const ACTS: readonly ActId[] = [1, 2, 3];
const SEEDS = Array.from({ length: 60 }, (_, i) => i * 7919 + 13);
const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
const buildRun = (seed1: number, seed2: number, tier: WorldTier = 'cozy') => {
  const one = createActRun(1, 5, tier, seed1);
  const two = createActRun(2, 14, tier, seed2);
  const three = createActRun(3, 21, tier, seed2 + 1);
  return { areas: { ...one.areas, ...two.areas, ...three.areas } as AreasMap, events: [...one.events, ...two.events, ...three.events] };
};

describe('separate runs', () => {
  const ids = (mobs: readonly MobEntity[]) => mobs.map((m) => `${m.id}|${m.maxHp}|${m.affix ?? ''}`);

  it('rebuilds one act from a new seed without touching the other', () => {
    const before = buildRun(1, 2, 'heroic');
    const after = buildRun(99, 2, 'heroic');
    expect(ids(after.areas.act2_overworld.mobs)).toEqual(ids(before.areas.act2_overworld.mobs));
    expect(ids(after.areas.overworld.mobs)).not.toEqual(ids(before.areas.overworld.mobs));
  });

  it('saves each act’s seed, its fallen foes and its finished surprises', () => {
    const { areas, events } = buildRun(11, 22);
    const beaten = [areas.overworld.mobs.find((m) => m.wildRank === 'named')!, areas.act2_overworld.mobs.find((m) => m.wildRank === 'named')!];
    for (const m of beaten) m.alive = false;
    const act2 = { seed: 22, heroLevel: 14, waystoneLit: true, shrineCleared: false, clearRewarded: false, openedFloodgateIds: ['x'] };
    const flags = { seed: 11, heroLevel: 5, worldTier: 'cozy' as const, waystoneLit: true, shrineCleared: false, clearRewarded: false, doneEventIds: [events[0].id], areaId: 'mire_grotto' as const, act2 };
    const run = sanitizeRunSnapshot(JSON.parse(JSON.stringify(captureRunSnapshot(areas, [], flags))), 'cozy')!;
    expect(run.act2).toEqual(act2);
    expect(run.doneEventIds).toEqual([events[0].id]);
    expect(run.areaId).toBe('mire_grotto');
    expect(sanitizeRunSnapshot({ ...run, areaId: 'nowhere' }, 'cozy')!.areaId).toBeUndefined();

    const again = buildRun(run.seed, run.act2!.seed!).areas;
    applyRunSnapshot(again, [], run);
    for (const m of beaten) {
      const back = [...again.overworld.mobs, ...again.act2_overworld.mobs].find((o) => o.id === m.id)!;
      expect([back.name, back.alive]).toEqual([m.name, false]);
    }
  });

  it('keeps a run from before the acts were split', () => {
    const old = { version: 1, seed: 5, heroLevel: 3, worldTier: 'cozy', slainMobIds: ['out-slime-1', 'a2-golem-1'], act2: { waystoneLit: true } };
    const run = sanitizeRunSnapshot(old, 'cozy')!;
    expect(run.act2?.seed).toBeUndefined();
    expect(run.doneEventIds).toEqual([]);
    const { areas } = buildRun(run.seed, run.act2?.seed ?? run.seed);
    applyRunSnapshot(areas, [], run);
    expect(areas.overworld.mobs.find((m) => m.id === 'out-slime-1')!.alive).toBe(false);
    expect(areas.act2_overworld.mobs.find((m) => m.id === 'a2-golem-1')!.alive).toBe(false);
  });

  it('remembers named elites in the codex, including for saves that had none', () => {
    const defaults = createDefaultSaveState();
    const load = (codex: object) => parseRpgSaveWithZod(JSON.parse(JSON.stringify({ ...defaults, codex })), defaults)!.codex;
    expect(load({ killsByKind: {}, discoveredEpics: [] }).namedElites).toEqual([]);
    expect(load({ killsByKind: {}, discoveredEpics: [], namedElites: ['bruno', 4] }).namedElites).toEqual(['bruno']);
    const codex = recordNamedElite(recordNamedElite(defaults.codex, 'bruno'), 'bruno');
    expect(codex.namedElites).toEqual(['bruno']);
  });
});

describe('where the wilds turn up', () => {
  it('only uses open ground, away from home, portals, packs and each other', () => {
    for (const act of ACTS) {
      const obstacles = { 1: ACT1_OBSTACLES, 2: ACT2_OBSTACLES, 3: ACT3_OBSTACLES }[act];
      const portals = { 1: OVERWORLD_PORTALS, 2: ACT2_PORTALS, 3: ACT3_PORTALS }[act];
      const home = ACT_HOMES[act].pos;
      for (const [i, spot] of WILD_SPOTS[act].entries()) {
        const at = `act ${act} spot ${spot.x},${spot.y}`;
        for (const o of obstacles) expect(gap(spot, o) - o.radius, at).toBeGreaterThan(100);
        for (const p of portals) expect(gap(spot, p), at).toBeGreaterThan(200);
        expect(gap(spot, home), at).toBeGreaterThan(450);
        for (const other of WILD_SPOTS[act].slice(i + 1)) expect(gap(spot, other), at).toBeGreaterThan(250);
        const walked = (act === 1 ? resolveWorldPosition : act === 2 ? resolveAct2WorldPosition : resolveAct3WorldPosition)(spot, spot, false);
        expect([walked.x, walked.y], at).toEqual([spot.x, spot.y]);
      }
    }
  });

  it('deals the same hand for a seed, a full hand every time, and different hands across runs', () => {
    for (const act of ACTS) {
      const hands = SEEDS.map((seed) => dealWilds(act, 5, 'adventurer', seed));
      expect(dealWilds(act, 5, 'adventurer', SEEDS[0])).toEqual(hands[0]);
      const met = new Set<string>();
      for (const { mobs, events } of hands) {
        const named = mobs.filter((m) => m.wildRank === 'named' && !m.eventId);
        expect(named).toHaveLength(NAMED_PER_RUN[act]);
        expect(events.filter((e) => e.kind === 'shrine')).toHaveLength(SHRINES_PER_RUN[act]);
        expect(events.filter((e) => e.kind !== 'shrine')).toHaveLength(SURPRISES_PER_RUN[act]);
        expect(new Set(mobs.map((m) => m.id)).size).toBe(mobs.length);
        for (const m of named) {
          met.add(m.name);
          expect(mobs.filter((h) => h.leaderId === m.id)).toHaveLength(2);
        }
      }
      // Everyone written for this act can actually be met
      expect(met.size).toBe(NAMED_ELITES.filter((e) => e.act === act).length);
    }
  });

  it('sends wanderers along paths that never cross a rock', () => {
    for (const act of ACTS) {
      const obstacles = { 1: ACT1_OBSTACLES, 2: ACT2_OBSTACLES, 3: ACT3_OBSTACLES }[act];
      for (const seed of SEEDS) {
        for (const mob of dealWilds(act, 5, 'cozy', seed).mobs.filter((m) => m.patrol)) {
          let closest = Infinity;
          for (let t = 0; t < 120; t++) {
            stepPatrol(mob, 0.5);
            for (const o of obstacles) closest = Math.min(closest, gap({ x: mob.homeX, y: mob.homeY }, o) - o.radius);
          }
          expect(closest, mob.name).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe('room to breathe', () => {
  const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
  const SEEDS = Array.from({ length: 60 }, (_, i) => (i + 1) * 7919);

  it('gives every named elite its own space in both acts', () => {
    for (const act of [1, 2] as ActId[]) {
      for (const seed of SEEDS) {
        const settled = Object.values(createActRun(act, 3, 'cozy', seed).areas)[0]!.mobs.filter((m) => m.isElite && !m.isDummy && !m.eventId);
        // Everyone else on the road stands aside while the Admiral is up
        const named = settled.filter((m) => m.wildRank === 'named');
        for (const a of named) for (const b of settled) if (a !== b && b.id !== ADMIRAL_ID) expect(gap(a, b)).toBeGreaterThanOrEqual(ELITE_SPACING);
      }
    }
  });

  it('keeps the wandering mini-boss away from the first campfire on its whole walk', () => {
    for (const seed of SEEDS) {
      const wanderer = dealWilds(1, 1, 'cozy', seed).mobs.find((m) => m.wildRank === 'named' && m.eventId);
      for (const p of wanderer?.patrol?.points ?? []) expect(gap(p, CAMPFIRE_POS)).toBeGreaterThanOrEqual(WANDERER_CAMP_GAP);
    }
  });

  it('crowns fewer champions on Cozy', () => {
    const most = (tier: WorldTier) =>
      Math.max(...SEEDS.map((s) => createActRun(1, 3, tier, s).areas.overworld!.mobs.filter((m) => m.wildRank === 'champion').length));
    expect(most('cozy')).toBeLessThanOrEqual(3 * CHAMPIONS_PER_PACK.cozy);
    expect(most('heroic')).toBeGreaterThan(most('cozy'));
  });

  it('keeps champions out of a new hero’s way on Cozy', () => {
    for (const seed of SEEDS) {
      const crowned = createActRun(1, 1, 'cozy', seed).areas.overworld!.mobs.filter((m) => m.wildRank === 'champion');
      expect(crowned.length).toBeGreaterThan(0);
      for (const m of crowned) expect(m.nativeLevel ?? m.level).toBeGreaterThanOrEqual(CHAMPION_MIN_LEVEL.cozy);
    }
  });
});

describe('elites and champions', () => {
  it('fit the ground they stand on, and get more traits on harder tiers', () => {
    for (const act of ACTS) {
      for (const [tier, traits] of [['cozy', 1], ['adventurer', 2], ['heroic', 3]] as const) {
        for (const m of dealWilds(act, 1, tier, 77).mobs.filter((x) => x.wildRank === 'named' && !x.eventId)) {
          const spec = NAMED_ELITES.find((e) => e.name === m.name)!;
          expect(m.traits).toHaveLength(traits);
          expect(m.traits![0]).toBe(spec.signature);
          const ground = getGroundAt(act, { x: m.homeX, y: m.homeY });
          expect(m.nativeLevel).toBe(ground.level + 1);
          // Several regular foes' worth of fight, still well short of a dungeon boss
          if (tier === 'cozy') expect(Math.round(m.maxHp / ground.foeHp)).toBe({ 1: 6, 2: 11, 3: 13 }[act]);
        }
      }
    }
  });

  it('follow a hero who fights while backing away', () => {
    for (const e of NAMED_ELITES) expect(getLeashRadius(e.kind, 'named'), e.name).toBeGreaterThanOrEqual(1000);
  });

  it('never stacks two traits that only make a fight longer', () => {
    for (const seed of SEEDS) {
      const traits = rollTraits('stoneskin', 3, createRng(seed));
      expect(new Set(traits).size).toBe(3);
      expect(traits).not.toContain('lanternfed');
    }
  });

  it('crowns champion packs in both acts but leaves the first slimes of the game alone', () => {
    for (const seed of SEEDS) {
      const { areas } = buildRun(seed, seed + 1);
      for (const id of ['overworld', 'act2_overworld'] as const) {
        const champions = areas[id].mobs.filter((m) => m.wildRank === 'champion');
        // Three packs on each map, each of two or three foes
        const packs = 3;
        expect(champions.length).toBeGreaterThanOrEqual(packs * 2);
        expect(champions.length).toBeLessThanOrEqual(packs * 3);
        for (const c of champions) {
          expect(c.tier).toBe('normal');
          expect(c.nativeLevel).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });

  it('shields a warded leader until the last helper falls', () => {
    const leader = { id: 'a', traits: ['warded'] } as MobEntity;
    const helper = { id: 'b', leaderId: 'a', alive: true } as MobEntity;
    expect(getTraitDamageTakenMult(leader, [leader, helper])).toBeLessThan(0.5);
    helper.alive = false;
    expect(getTraitDamageTakenMult(leader, [leader, helper])).toBe(1);
  });

  it('always warns before a trait attack lands', () => {
    const mob = { x: 0, y: 0, level: 4, traits: ['ember_ringed', 'stormkissed', 'moonstep'] } as MobEntity;
    const rng = createRng(3);
    const seen = new Set<string>();
    for (let t = 0; t < 400; t++) {
      const strike = stepTraitStrike(mob, { x: 120, y: 0 }, 0.5, rng);
      if (!strike) continue;
      seen.add(strike.trait);
      expect(strike.warnSec).toBeGreaterThan(0.9);
    }
    expect(seen.size).toBe(3);
    expect(stepTraitStrike({ ...mob, traitCooldown: 0 }, { x: 2000, y: 0 }, 1, rng)).toBeNull();
  });

  it('are worth more experience than the foes around them', () => {
    const regular = { tier: 'normal', isElite: false, level: 4 } as const;
    expect(getKillXp({ ...regular, wildRank: 'champion' })).toBeGreaterThan(getKillXp(regular));
    expect(getKillXp({ ...regular, wildRank: 'helper' })).toBeLessThan(getKillXp(regular));
  });
});

describe('surprises', () => {
  it('bring foes of their own that never count as summons of a dungeon or as run foes', () => {
    for (const act of ACTS) {
      for (const seed of SEEDS.slice(0, 12)) {
        for (const event of dealWilds(act, 5, 'heroic', seed).events) {
          const foes = createEventFoes(event, event, 5, 'heroic');
          expect(foes.length).toBe({ merchant: 4, burrow: 3, thief: 1, wanderer: 0, shrine: 0 }[event.kind]);
          for (const f of foes) expect([f.eventId, f.isSummon]).toEqual([event.id, true]);
          if (event.kind === 'shrine') expect(BLESSINGS[event.blessing!]).toBeDefined();
          if (event.kind === 'wanderer') expect(WANDERERS.some((w) => event.mobIds[0].endsWith(w.id))).toBe(true);
        }
      }
    }
  });

  it('lets a running hero catch the thief, but not one who stands still', () => {
    const resolve = (to: Vec2, from: Vec2) => resolveWorldPosition(to, from, false);
    const closest = (heroSpeed: number) => {
      let thief: Vec2 = { x: 1280, y: 920 };
      let hero: Vec2 = { x: 1000, y: 920 };
      let heading: number | null = null;
      let think = 0;
      let best = Infinity;
      for (let t = 0; t < THIEF_ESCAPE_SEC; t += 0.05) {
        think -= 0.05;
        if (!isThiefGiggling(t)) {
          if (think <= 0) {
            heading = steerThief(thief, hero, heading, resolve);
            think = 0.4;
          }
          const to = { x: thief.x + Math.cos(heading!) * THIEF_SPEED * 0.05, y: thief.y + Math.sin(heading!) * THIEF_SPEED * 0.05 };
          thief = resolve(to, thief);
        }
        const d = Math.max(1, gap(thief, hero));
        if (d > 60) hero = resolve({ x: hero.x + ((thief.x - hero.x) / d) * heroSpeed * 0.05, y: hero.y + ((thief.y - hero.y) / d) * heroSpeed * 0.05 }, hero);
        best = Math.min(best, gap(thief, hero));
      }
      return { best, end: gap(thief, hero) };
    };
    expect(closest(225).best).toBeLessThan(75);
    expect(closest(0).end).toBeGreaterThan(600);
  });

  it('keeps epics rare', () => {
    const rng = createRng(9);
    const share = (source: 'champion' | 'named' | 'wanderer') => {
      let epics = 0;
      for (let i = 0; i < 6000; i++) if (rollWildLoot(source, 0, 'cozy', rng) === 'epic') epics++;
      return epics / 6000;
    };
    expect(share('champion')).toBeLessThan(0.008);
    expect(share('named')).toBeLessThan(0.045);
    expect(share('wanderer')).toBeLessThan(0.08);
  });

  it('changes only what a blessing says it does', () => {
    const plain = computeHeroStats(5, 'hearth_warden', { weapon: null, helm: null, chest: null, boots: null, trinket: null }, {}, 0);
    expect(applyBlessing(plain, null)).toBe(plain);
    expect(applyBlessing(plain, 'ember').power).toBeGreaterThan(plain.power);
    expect(applyBlessing(plain, 'gale').moveSpeedBonus).toBeCloseTo(plain.moveSpeedBonus + 0.2);
    expect(applyBlessing(plain, 'fortune').maxHp).toBe(plain.maxHp);
  });

  it('explains every trait', () => {
    for (const t of Object.values(ELITE_TRAITS)) expect(t.hint.length).toBeGreaterThan(5);
  });
});

describe('giving up a chase', () => {
  const near = 200;
  const gone = 2000;

  it('never sends a named elite home to heal while the hero is still fighting it', () => {
    expect(givesUpChase({ kind: 'dusk_owl', tier: 'normal', wildRank: 'named' }, 1500, near)).toBe(false);
    expect(givesUpChase({ kind: 'dusk_owl', tier: 'normal', wildRank: 'named' }, 1500, gone)).toBe(true);
    expect(givesUpChase({ kind: 'dusk_owl', tier: 'normal', wildRank: 'named' }, 300, gone)).toBe(false);
  });

  it('still turns regular foes back at their leash', () => {
    expect(givesUpChase({ kind: 'dusk_owl', tier: 'normal' }, 600, near)).toBe(true);
    expect(givesUpChase({ kind: 'dusk_owl', tier: 'normal' }, 500, near)).toBe(false);
  });

  it('never sends a boss home to heal inside its own lair, however far the hero backs up', () => {
    const boss = { kind: 'thornback_matriarch', tier: 'miniboss' } as const;
    expect(givesUpChase(boss, 1500, 200, true)).toBe(false);
    expect(givesUpChase(boss, 1500, 200, false)).toBe(true);
    expect(givesUpChase({ kind: 'bramble_boar', tier: 'normal' }, 1500, 200, true)).toBe(true);
  });
});

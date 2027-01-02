import { describe, expect, it } from 'vitest';
import { STORY_QUEST_MAP, STORY_QUESTS, type QuestStep } from '../data/storyQuests';
import { createActRun } from '../render/areaRuntime';
import { ACT2_OBSTACLES, ACT2_PORTALS, DRY_PIER_POS, resolveAct2WorldPosition } from './act2World';
import { ACT3_OBSTACLES, ACT3_PORTALS, getSecToLowTide, getTideState, HARBOR_POS, isInHighTidePool, resolveAct3WorldPosition } from './act3World';
import { resolveWorldPosition } from './collision';
import { INTERIOR_AREAS, OVERWORLD_PORTALS } from './dungeons';
import { createDefaultSaveState } from './save';
import { parseRpgSaveWithZod } from './saveSchema';
import {
  acceptQuest,
  completeQuest,
  createHuntedFoes,
  createQuestFoes,
  createQuestRewards,
  createStoryQuestState,
  createWalker,
  describeObjective,
  finishStep,
  getActiveStep,
  getCurrentQuest,
  getGiftPerks,
  getQuestStatus,
  getQuestXp,
  getRequiredLevel,
  getWarmth,
  isCellarOpen,
  isQuestFoe,
  isSnuffer,
  markSpot,
  sanitizeStoryQuests,
  SNUFF_PER_SEC,
  stepLight,
  stepWalker,
} from './storyQuests';
import type { ActId, StoryQuestState, Vec2, WorldTier } from './types';
import { MERCHANT_PRICE } from './wilds';
import { ACT1_OBSTACLES, CAMPFIRE_POS } from './world';

const ACTS: readonly ActId[] = [1, 2, 3];
const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
const obstaclesOf = (act: ActId) => ({ 1: ACT1_OBSTACLES, 2: ACT2_OBSTACLES, 3: ACT3_OBSTACLES })[act];
const resolveOf = (act: ActId, p: Vec2) => ({ 1: resolveWorldPosition, 2: resolveAct2WorldPosition, 3: resolveAct3WorldPosition })[act](p, p, false);

/** Plays one act's stories through by the rules alone. */
function playThrough(act: ActId, count = 6): StoryQuestState {
  let s = createStoryQuestState();
  for (let i = 0; i < count; i++) {
    s = acceptQuest(s, act, 30);
    const quest = getCurrentQuest(s, act)!;
    while (getActiveStep(s, act)) s = finishStep(s, act);
    s = completeQuest(s, act, quest.gifts?.[0].id)!;
  }
  return s;
}

describe('the stories', () => {
  it('tells six quests per act, each act at its own pace of levels', () => {
    for (const act of ACTS) {
      const quests = STORY_QUESTS.filter((q) => q.act === act);
      expect(quests).toHaveLength(6);
      for (let i = 1; i < quests.length; i++) expect(quests[i].level).toBeGreaterThanOrEqual(quests[i - 1].level);
      expect(new Set(quests.flatMap((q) => q.steps.map((s) => s.kind))).size).toBeGreaterThanOrEqual(6);
      expect(quests.filter((q) => q.gifts)).toHaveLength(1);
    }
    expect(new Set(STORY_QUESTS.map((q) => q.id)).size).toBe(18);
  });

  it('is open to a brand-new hero from the first minute', () => {
    expect(getQuestStatus(createStoryQuestState(), STORY_QUEST_MAP.a1_round, 1)).toBe('offered');
    for (const q of STORY_QUESTS) expect(getRequiredLevel(q)).toBeLessThanOrEqual(q.level);
  });

  it('offers them in order, once the hero is ready', () => {
    const fresh = createStoryQuestState();
    expect(getQuestStatus(fresh, STORY_QUEST_MAP.a1_flames, 20)).toBe('locked');
    expect(acceptQuest(fresh, 2, 5)).toBe(fresh);
    const on = acceptQuest(fresh, 2, 10);
    expect(getQuestStatus(on, STORY_QUEST_MAP.a2_beacons, 10)).toBe('active');
    expect(acceptQuest(on, 2, 10)).toBe(on);
  });

  it('counts spots and ends the step with the last one', () => {
    let s = acceptQuest(createStoryQuestState(), 1, 1);
    expect(describeObjective(s, 1)).toContain('(0/4)');
    s = markSpot(markSpot(s, 1, 2), 1, 2);
    expect(describeObjective(s, 1)).toContain('(1/4)');
    for (const i of [0, 1]) s = markSpot(s, 1, i);
    expect(completeQuest(s, 1)).toBeNull();
    s = markSpot(s, 1, 3);
    expect(getQuestStatus(s, STORY_QUEST_MAP.a1_round, 1)).toBe('ready');
    const done = completeQuest(s, 1)!;
    expect(getCurrentQuest(done, 1)!.id).toBe('a1_flames');
    expect(done.active[1]).toBeUndefined();
  });

  it('asks who gets the lantern before the last quest can end', () => {
    for (const act of ACTS) {
      let s = acceptQuest(playThrough(act, 5), act, 30);
      while (getActiveStep(s, act)) s = finishStep(s, act);
      expect(completeQuest(s, act)).toBeNull();
      expect(completeQuest(s, act, 'nobody')).toBeNull();
      const quest = getCurrentQuest(s, act)!;
      for (const g of quest.gifts!) expect(completeQuest(s, act, g.id)!.gifts[quest.id]).toBe(g.id);
    }
  });

  it('opens the cellar for good once the hatch is found', () => {
    let s = acceptQuest(playThrough(1, 4), 1, 20);
    expect(isCellarOpen(s)).toBe(false);
    s = markSpot(s, 1, 0);
    expect(isCellarOpen(s)).toBe(true);
    expect(isCellarOpen(playThrough(1, 5))).toBe(true);
  });
});

describe('quests in the save', () => {
  it('starts the stories for saves from before there were any', () => {
    const defaults = createDefaultSaveState();
    const { storyQuests: _gone, ...old } = defaults;
    const parsed = parseRpgSaveWithZod({ ...old, level: 9 }, defaults);
    expect(parsed?.storyQuests).toEqual(createStoryQuestState());
    expect(parsed?.level).toBe(9);
  });

  it('comes back exactly as it was left', () => {
    let s = markSpot(acceptQuest(playThrough(1, 1), 1, 20), 1, 1);
    s = { ...s, active: { ...s.active, ...acceptQuest(s, 2, 20).active } };
    expect(sanitizeStoryQuests(JSON.parse(JSON.stringify(s)))).toEqual(s);
    expect(sanitizeStoryQuests(playThrough(2))).toEqual(playThrough(2));
  });

  it('survives nonsense', () => {
    for (const raw of [null, 7, 'x', [], { active: 3, done: 'all', gifts: [] }, { active: { 1: { id: 'a1_last', step: NaN, marks: [9, 'a'] } } }]) {
      expect(sanitizeStoryQuests(raw)).toEqual(createStoryQuestState());
    }
    const odd = sanitizeStoryQuests({ done: ['a1_round', 'a1_pip'], active: { 1: { id: 'a1_flames', step: 99, marks: [1] } }, gifts: { a1_last: 'rowan' } });
    expect(odd.done).toEqual(['a1_round']);
    expect(odd.active[1]).toEqual({ id: 'a1_flames', step: 1, marks: [] });
    expect(odd.gifts).toEqual({});
  });
});

describe('rewards', () => {
  it('shows the same hero the same three things, never an epic', () => {
    for (const quest of STORY_QUESTS) {
      for (const classId of ['hearth_warden', 'ember_pyromancer', 'ironbark_knight'] as const) {
        const rewards = createQuestRewards(quest, classId, quest.level);
        expect(rewards).toEqual(createQuestRewards(quest, classId, quest.level));
        expect(rewards.map((r) => r.kind)).toEqual(['item', 'item', 'purse']);
        rewards.forEach((r, i) => {
          if (r.kind === 'item') expect([r.item.rarity, r.item.slot]).toEqual(['rare', quest.rewardSlots[i]]);
        });
      }
    }
  });

  it('does not rush the levels', () => {
    for (const q of STORY_QUESTS) expect(getQuestXp(q)).toBeGreaterThan(0);
  });

  it('gives each lantern its own lasting thanks', () => {
    const plain = getGiftPerks(createStoryQuestState());
    expect(plain).toEqual({ xpMult: 1, relicPrice: MERCHANT_PRICE, blessingMult: 1, moveSpeed: 0, bossBrass: 0, chestRunes: false, flaskMult: 1, magicFind: 0, takenMult: 1 });
    for (const id of ['a1_last', 'a2_watch', 'a3_lamp'] as const) {
      for (const g of STORY_QUEST_MAP[id].gifts!) {
        const perks = getGiftPerks({ gifts: { [id]: g.id } });
        const changed = (Object.keys(plain) as Array<keyof typeof plain>).filter((k) => perks[k] !== plain[k]);
        expect(changed, g.id).toHaveLength(1);
      }
    }
  });
});

describe('where the quests lead', () => {
  const outdoors = (act: ActId) => STORY_QUESTS.filter((q) => q.act === act).flatMap((q) => q.steps.filter((s) => s.area !== 'keepers_cellar').map((s) => [q.id, s] as const));
  const placesOf = (s: QuestStep): readonly Vec2[] => ('spots' in s ? s.spots : s.kind === 'escort' ? s.path : [s.at]);

  it('puts nothing inside a rock, a gate or a doorway', () => {
    for (const act of ACTS) {
      const doors = { 1: OVERWORLD_PORTALS, 2: ACT2_PORTALS, 3: ACT3_PORTALS }[act];
      for (const [id, step] of outdoors(act)) {
        for (const p of placesOf(step)) {
          const where = `${id} ${p.x},${p.y}`;
          expect(gap(resolveOf(act, p), p), where).toBeLessThan(4);
          for (const o of obstaclesOf(act)) expect(gap(o, p) - o.radius, where).toBeGreaterThan(28);
          for (const d of doors) expect(gap(d, p), where).toBeGreaterThan(119);
        }
      }
    }
  });

  it('keeps fights out of the sanctuaries, where foes lose interest', () => {
    for (const act of ACTS) {
      const [home, reach] = ({ 1: [CAMPFIRE_POS, 250], 2: [DRY_PIER_POS, 280], 3: [HARBOR_POS, 280] } as const)[act];
      for (const [id, step] of outdoors(act)) {
        const fights = step.kind === 'escort' ? step.ambushes.map((a) => step.path[a.at]) : step.kind === 'light' || step.kind === 'search' || step.kind === 'race' ? [] : placesOf(step);
        for (const p of fights) expect(gap(home, p), id).toBeGreaterThan(reach + 25);
      }
    }
  });

  it('walks companions and raiders along open ground', () => {
    for (const act of ACTS) {
      for (const [id, step] of outdoors(act)) {
        const legs: Array<[Vec2, Vec2]> =
          step.kind === 'escort' ? step.path.slice(1).map((p, i) => [step.path[i], p]) : step.kind === 'defend' ? step.from.map((f) => [f, step.at]) : [];
        for (const [a, b] of legs) {
          for (let t = 0; t <= 1; t += 0.02) {
            const p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
            expect(gap(resolveOf(act, p), p), `${id} ${Math.round(p.x)},${Math.round(p.y)}`).toBeLessThan(4);
          }
        }
      }
    }
  });

  it('can run every race on foot with time to spare, and on no tier by standing about', () => {
    for (const q of STORY_QUESTS) {
      for (const s of q.steps) {
        if (s.kind !== 'race') continue;
        const way = s.spots.slice(1).reduce((sum, p, i) => sum + gap(s.spots[i], p), 0);
        const sec = way / 225;
        expect(s.sec.heroic).toBeGreaterThan(sec * 1.5);
        expect(s.sec.cozy).toBeGreaterThan(sec * 2.5);
        expect(s.sec.cozy).toBeGreaterThan(s.sec.adventurer);
        expect(s.sec.adventurer).toBeGreaterThan(s.sec.heroic);
      }
    }
  });

  it('hides low-tide things where the tide really comes in, and knows how long it takes', () => {
    const high = getTideState(30);
    for (const q of STORY_QUESTS) for (const s of q.steps) if (s.kind === 'search' && s.lowTide) for (const p of s.spots) expect(isInHighTidePool(p, high), `${p.x}`).toBe(true);
    for (let t = 0; t < 60; t += 0.5) {
      const wait = getSecToLowTide(getTideState(t));
      expect(getTideState(t + wait + 0.01).isLowTide, `${t}`).toBe(true);
      if (wait > 0.5) expect(getTideState(t + wait - 0.3).isLowTide).toBe(false);
    }
  });

  it('hides searched things inside the ring on the map', () => {
    for (const q of STORY_QUESTS) {
      for (const s of q.steps) if (s.kind === 'search') s.spots.forEach((spot, i) => expect(gap(s.areas[i], spot)).toBeLessThan(s.radius));
    }
  });

  it('fits everything in the cellar', () => {
    const cellar = INTERIOR_AREAS.keepers_cellar;
    for (const s of STORY_QUEST_MAP.a1_cellar.steps) {
      if (s.area !== 'keepers_cellar') continue;
      for (const p of placesOf(s)) for (const o of cellar.obstacles) expect(gap(o, p) - o.radius).toBeGreaterThan(60);
    }
  });
});

describe('quest foes', () => {
  it('never count toward clearing the act, and sit in no run from the start', () => {
    for (const act of ACTS) {
      for (const area of Object.values(createActRun(act, 5, 'cozy', 99).areas)) expect(area!.mobs.some(isQuestFoe)).toBe(false);
    }
    for (const q of STORY_QUESTS) {
      for (const s of q.steps) {
        const casts = s.kind === 'recover' ? s.guards : s.kind === 'escort' ? s.ambushes.map((a) => a.cast) : s.kind === 'defend' ? s.waves : [];
        for (const cast of casts) {
          const foes = createQuestFoes(q, 'x', cast, [{ x: 900, y: 900 }], q.level, 'cozy');
          expect(foes.every((f) => isQuestFoe(f) && !f.isElite && f.level === q.level)).toBe(true);
          expect(new Set(foes.map((f) => f.id)).size).toBe(cast.length);
        }
        if (s.kind === 'defend') for (const wave of s.waves) expect(wave.some(([, name]) => isSnuffer({ name }))).toBe(true);
      }
    }
  });

  it('grow sturdier with the quest, even beside a campfire', () => {
    for (const act of ACTS) {
      const hp = STORY_QUESTS.filter((q) => q.act === act).map((q) => createQuestFoes(q, 'x', [['lantern_wisp', 'Wisp']], [{ x: 0, y: 0 }], q.level, 'cozy')[0].maxHp);
      for (let i = 1; i < hp.length; i++) expect(hp[i]).toBeGreaterThanOrEqual(hp[i - 1] * 0.97);
      expect(hp[5]).toBeGreaterThan(hp[0] * 1.3);
    }
  });

  it('gives hunted elites more traits on harder tiers', () => {
    const quest = STORY_QUEST_MAP.a1_owl;
    const step = quest.steps[0] as Extract<QuestStep, { kind: 'hunt' }>;
    const [cozy, heroic] = (['cozy', 'heroic'] as WorldTier[]).map((t) => createHuntedFoes(quest, step, 6, t)[0]);
    expect(cozy.name).toBe('Old Snuffwing');
    expect(heroic.traits!.length).toBeGreaterThan(cozy.traits!.length);
    expect(heroic.maxHp).toBeGreaterThan(cozy.maxHp);
  });
});

describe('walking, watching and looking', () => {
  const pip = STORY_QUEST_MAP.a1_pip.steps[0] as Extract<QuestStep, { kind: 'escort' }>;

  it('walks the whole path, and starts again from the last beaten ambush', () => {
    const walker = createWalker(pip, []);
    const reached: number[] = [];
    for (let t = 0; t < 60; t += 0.05) {
      const at = stepWalker(walker, pip.path, 0.05);
      if (at !== null) reached.push(at);
    }
    expect(reached).toEqual([1, 2, 3, 4]);
    expect(createWalker(pip, [0])).toMatchObject({ ...pip.path[1], next: 2 });
  });

  it('dims the light faster with more snuffers and on harder tiers', () => {
    expect(stepLight(100, 0, 'heroic', 5)).toBe(100);
    expect(stepLight(100, 2, 'cozy', 1)).toBe(100 - 2 * SNUFF_PER_SEC.cozy);
    expect(SNUFF_PER_SEC.heroic).toBeGreaterThan(SNUFF_PER_SEC.adventurer);
    expect(stepLight(1, 3, 'heroic', 5)).toBe(0);
  });

  it('warms up on the way in', () => {
    expect([400, 250, 150, 60].map((d) => getWarmth(d, 200))).toEqual(['cold', 'cool', 'warm', 'hot']);
  });
});

import { describe, expect, it } from 'vitest';
import { MAX_SCROLLS, SCROLL_DUNGEONS, SCROLL_RULES, type ScrollRuleId } from '../data/mapScrolls';
import { resolveInteriorPosition } from './dungeons';
import { applyScrollRules, buildScrollSpec, cleanMapScrolls, createMapScrollState, dealScrollFoes, describeScrollReward, findScroll, finishScroll, rollScrollDrop, rollScrollGear, type MapScroll, type MapScrollState } from './mapScrolls';
import { createRng } from './rng';
import { computeHeroStats } from './stats';
import type { CodexState, WorldTier } from './types';

const ALL_KNOWN = { killsByKind: Object.fromEntries(SCROLL_DUNGEONS.map((d) => [d.bossKind, 1])) } as Pick<CodexState, 'killsByKind'>;
const scroll = (rules: ScrollRuleId[], dungeon: MapScroll['dungeon'] = 'mossy_burrow', reward: MapScroll['reward'] = { kind: 'keepsakes' }): MapScroll => ({ id: 7, dungeon, rules, reward });
const small = (s: MapScroll, tier: WorldTier = 'adventurer') => dealScrollFoes(s, 10, tier).filter((m) => m.tier === 'normal');
const sum = (list: { maxHp: number }[]) => list.reduce((n, m) => n + m.maxHp, 0);

describe('finding map scrolls', () => {
  it('only leads to dungeons the hero has beaten', () => {
    expect(findScroll(createMapScrollState(), { killsByKind: {} }, createRng(1))).toBeNull();
    for (let seed = 1; seed < 30; seed++) {
      expect(findScroll(createMapScrollState(), { killsByKind: { mouse_baron: 2 } }, createRng(seed))!.scroll.dungeon).toBe('mill_cellar');
    }
  });

  it('fills the bundle and then stops, with a different dungeon each time', () => {
    let state = createMapScrollState();
    const rng = createRng(3);
    for (let i = 0; i < MAX_SCROLLS; i++) state = findScroll(state, ALL_KNOWN, rng)!.state;
    expect(new Set(state.held.map((s) => s.dungeon)).size).toBe(MAX_SCROLLS);
    expect(findScroll(state, ALL_KNOWN, rng)).toBeNull();
  });

  it('brings two rules only later, and never two about the same thing', () => {
    const about = (id: ScrollRuleId) => SCROLL_RULES.find((r) => r.id === id)!.about;
    let pairs = 0;
    for (let seed = 1; seed < 200; seed++) {
      expect(findScroll(createMapScrollState(), ALL_KNOWN, createRng(seed))!.scroll.rules).toHaveLength(1);
      const { rules } = findScroll({ ...createMapScrollState(), done: 5 }, ALL_KNOWN, createRng(seed))!.scroll;
      if (rules.length === 2) {
        pairs++;
        expect(about(rules[0])).not.toBe(about(rules[1]));
      }
    }
    expect(pairs).toBeGreaterThan(30);
  });

  it('falls for sure from the first act boss, and never from called-up or small foes', () => {
    const none = createMapScrollState();
    expect(rollScrollDrop({ tier: 'actboss' }, none, () => 0.99)).toBe(true);
    expect(rollScrollDrop({ tier: 'actboss' }, { ...none, seq: 1 }, () => 0.99)).toBe(false);
    expect(rollScrollDrop({ tier: 'normal' }, none, () => 0)).toBe(false);
    expect(rollScrollDrop({ tier: 'miniboss', isSummon: true }, none, () => 0)).toBe(false);
    expect(rollScrollDrop({ tier: 'miniboss' }, none, () => 0.1)).toBe(true);
  });
});

describe('the redrawn dungeon', () => {
  const pairs = SCROLL_DUNGEONS.flatMap((d) => SCROLL_RULES.map((r) => [d, r.id] as const));

  it('holds its boss, enough foes for the seal, and everybody stands on free ground', () => {
    for (const [d, rule] of pairs) {
      const s = scroll([rule], d.id);
      const spec = buildScrollSpec(s, d.act);
      const foes = dealScrollFoes(s, 12, 'heroic');
      const where = `${d.id} with ${rule}`;
      expect(foes.filter((m) => m.id === d.bossId && m.kind === d.bossKind), where).toHaveLength(1);
      expect(foes.every((m) => m.tier !== 'actboss'), where).toBe(true);
      expect(foes.filter((m) => m.tier === 'normal').length, where).toBeGreaterThanOrEqual(spec.seal?.requiredKills ?? 1);
      expect(new Set(foes.map((m) => m.id)).size, where).toBe(foes.length);
      for (const m of [...foes, spec.spawnPos]) {
        const free = resolveInteriorPosition(m, spec);
        expect(Math.hypot(free.x - m.x, free.y - m.y), `${where}: ${'name' in m ? m.name : 'the hero'}`).toBeLessThan(30);
      }
    }
  });

  it('leads only back to camp, and the near way out opens with the boss', () => {
    const spec = buildScrollSpec(scroll(['thin_glass']), 2);
    expect(spec.portals.map((p) => p.targetArea)).toEqual(['act2_overworld', 'act2_overworld']);
    expect(spec.portals[1].requiresSlain).toBe('elder-moss-slime');
  });

  it('deals the same foes every time, and keeps up with the hero on Cozy', () => {
    const s = scroll(['somebody']);
    expect(dealScrollFoes(s, 20, 'cozy')).toEqual(dealScrollFoes(s, 20, 'cozy'));
    expect(dealScrollFoes(s, 20, 'cozy').every((m) => m.level >= 19)).toBe(true);
  });
});

describe('the rules of a scroll', () => {
  const plain = small(scroll(['thin_glass']));
  it('doubles the small foes, or makes half of them big', () => {
    const full = small(scroll(['full_house']));
    expect(full).toHaveLength(plain.length * 2);
    expect(sum(full) / sum(plain)).toBeCloseTo(1.3, 1);
    const big = small(scroll(['big_folk'], 'thornback_hollow'));
    expect(big.length).toBeLessThan(small(scroll(['thin_glass'], 'thornback_hollow')).length);
  });
  it('gives small foes a trick, but never a ward without helpers', () => {
    const foes = SCROLL_DUNGEONS.flatMap((d) => small(scroll(['somebody'], d.id)));
    expect(foes.every((m) => m.traits?.length === 1 && m.traits[0] !== 'warded')).toBe(true);
    expect(small(scroll(['double_time'])).every((m) => m.traits?.[0] === 'swift')).toBe(true);
  });
  it('changes the hero just as it says', () => {
    const stats = computeHeroStats(12, 'hearth_warden', {} as never, {}, 0);
    const glass = applyScrollRules(stats, scroll(['thin_glass']));
    expect(glass.power).toBe(Math.round(stats.power * 1.5));
    expect(glass.damageTakenMult).toBeCloseTo(stats.damageTakenMult * 1.35);
    const quick = applyScrollRules(stats, scroll(['double_time']));
    expect(quick.haste).toBeCloseTo(stats.haste + 0.25);
    expect(quick.moveSpeedBonus).toBeCloseTo(stats.moveSpeedBonus + 0.15);
    expect(applyScrollRules(stats, null)).toBe(stats);
  });
});

describe('finishing a scroll', () => {
  it('uses it up, inks the map once and pays double for two rules', () => {
    const state: MapScrollState = { held: [scroll(['thin_glass', 'big_folk'])], seq: 7, done: 2, inked: [] };
    const win = finishScroll(state, 7)!;
    expect(win).toMatchObject({ isNew: true, dust: 60, keepsakes: 4, runes: 0, gear: null, state: { held: [], done: 3, inked: ['mossy_burrow'] } });
    expect(finishScroll(win.state, 7)).toBeNull();
    expect(describeScrollReward(state.held[0])).toContain('4 Keepsakes');
  });
  it('pays gear for the slot it promised, never below a Rare', () => {
    const s = scroll(['thin_glass'], 'signal_tower', { kind: 'gear', slot: 'boots' });
    const rng = createRng(5);
    const items = Array.from({ length: 200 }, (_, i) => rollScrollGear({ scroll: s, slot: 'boots', hero: { level: 24, classId: 'ironbark_knight', worldTier: 'adventurer' }, magicFind: 0, rng, idSeed: `t${i}`, owned: [] }));
    expect(items.every((i) => i.slot === 'boots' && (i.rarity === 'rare' || i.rarity === 'epic'))).toBe(true);
    const epics = items.filter((i) => i.rarity === 'epic').length / items.length;
    expect(epics).toBeGreaterThan(0.06);
    expect(epics).toBeLessThan(0.28);
  });
  it('comes back from a save, and survives a broken one', () => {
    const state: MapScrollState = { held: [scroll(['lights_out'], 'mill_cellar', { kind: 'gear', slot: 'helm' })], seq: 9, done: 4, inked: ['mill_cellar'] };
    expect(cleanMapScrolls(JSON.parse(JSON.stringify(state)))).toEqual(state);
    expect(cleanMapScrolls(undefined)).toEqual(createMapScrollState());
    expect(cleanMapScrolls({ held: [{ id: 1, dungeon: 'toString', rules: ['x'], reward: {} }, 3, null], seq: NaN, done: -4, inked: ['nowhere'] })).toEqual(createMapScrollState());
  });
});

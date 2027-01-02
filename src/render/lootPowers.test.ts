import { describe, expect, it, vi } from 'vitest';
import { SPELL_MAP } from '../data/spells';
import { EPIC_POWER, SONG_POWER, SPELL_POWER } from '../sim/relics';
import type { ChasePassiveId, HeroComputedStats, MobEntity, RuneSongId, SpellId, SpellPowerId } from '../sim/types';
import { GearPowers, type GearPowersHost } from './gearPowers';

const foe = (id: string, x: number, more: Partial<MobEntity> = {}): MobEntity => ({ id, x, y: 0, alive: true, aggroTimer: 5, isElite: true, ...more }) as MobEntity;
const ink = new Proxy({}, { get: (_t, _k, self) => () => self }) as never;

function setup(wears: { passive?: ChasePassiveId; rare?: SpellPowerId; song?: RuneSongId }, foes: MobEntity[], hp = 1000) {
  const hits: Array<[string, number]> = [];
  const host = {
    hero: { x: 0, y: 0, hopCooldown: 0, cooldowns: { astral_hearthstorm: 60, ember_strike: 4 } as Partial<Record<string, number>> },
    getHp: () => hp,
    ward: vi.fn(),
    getStats: () => ({ power: 100, maxHp: 1000, passives: new Set(wears.passive ? [wears.passive] : []), setPowers: new Set(), spellPowers: new Set(wears.rare ? [wears.rare] : []), runes: new Set(), runePairs: new Set(), runeSongs: new Set(wears.song ? [wears.song] : []) }) as unknown as HeroComputedStats,
    getFoes: () => foes.filter((m) => m.alive),
    hit: (m: MobEntity, n: number) => void hits.push([m.id, n]),
    heal: vi.fn(),
    burn: vi.fn(),
    isUltimate: (id: string) => id === 'astral_hearthstorm',
    isFifthSpell: () => false,
    beam: vi.fn(),
    ring: vi.fn(),
    text: vi.fn(),
    sound: vi.fn(),
  } satisfies GearPowersHost;
  const powers = new GearPowers(host);
  const wait = (sec: number, each?: () => void) => {
    for (let t = 0; t < sec; t += 0.05) {
      each?.();
      powers.step(0.05, ink);
    }
  };
  const cast = (id: SpellId, targetId: string | null, amount = 200, line?: { from: { x: number; y: number }; to: { x: number; y: number }; reach: number }) =>
    powers.onCast(SPELL_MAP[id], { target: { x: foes.find((f) => f.id === targetId)?.x ?? 0, y: 0 }, targetId: targetId ?? undefined, amount, radius: 0, line } as never);
  return { host, hits, powers, wait, cast };
}

describe('the named rares of the Amber Tidecoast', () => {
  it('Last Lamp: bursts around the target two seconds after Hearthbolt', () => {
    const t = setup({ rare: 'warden_last_lamp' }, [foe('a', 100), foe('b', 160), foe('far', 600)]);
    t.cast('hearthbolt', 'a');
    t.wait(1.8);
    expect(t.hits).toEqual([]);
    t.wait(0.4);
    expect(t.hits.map((h) => h[0]).sort()).toEqual(['a', 'b']);
    expect(t.hits[0][1]).toBe(Math.round(200 * SPELL_POWER.warden_last_lamp.share));
  });
  it('Star Chart: every foe on the line shortens the Ultimate, and only that', () => {
    const t = setup({ rare: 'warden_star_chart' }, [foe('a', 100), foe('b', 200), foe('side', 200, { y: 400 })]);
    t.cast('starlight_lance', null, 200, { from: { x: 0, y: -20 }, to: { x: 400, y: -20 }, reach: 40 });
    expect(t.host.hero.cooldowns).toEqual({ astral_hearthstorm: 60 - 2 * SPELL_POWER.warden_star_chart.secPerFoe, ember_strike: 4 });
  });
  it('Far Harbor: nothing up close, the full share from far away', () => {
    const near = setup({ rare: 'pyro_far_harbor' }, [foe('a', 100)]);
    near.cast('hearthbolt', 'a');
    expect(near.hits).toEqual([]);
    const far = setup({ rare: 'pyro_far_harbor' }, [foe('a', 420)]);
    far.cast('hearthbolt', 'a');
    expect(far.hits).toEqual([['a', 140]]);
  });
  it('Hot Coals: burning footprints for four seconds of walking, none for standing', () => {
    const t = setup({ rare: 'pyro_hot_coals' }, []);
    t.cast('kindle_ring', null);
    t.wait(1);
    const standing = t.host.burn.mock.calls.length;
    expect(standing).toBeLessThanOrEqual(1);
    t.wait(6, () => (t.host.hero.x += 10));
    const walked = t.host.burn.mock.calls.length;
    expect(walked).toBeGreaterThan(8);
    expect(walked).toBeLessThan(16);
  });
  it('Ebb and Flow: every third Oak Cleave is a wave that heals', () => {
    const t = setup({ rare: 'knight_ebb_cleaver' }, [foe('a', 80)]);
    t.cast('oak_cleave', 'a');
    t.cast('oak_cleave', 'a');
    expect(t.hits).toEqual([]);
    t.cast('oak_cleave', 'a');
    expect(t.hits).toEqual([['a', 150]]);
    expect(t.host.heal).toHaveBeenCalledTimes(1);
  });
  it('Dropped Anchor: halves one hit and throws it back', () => {
    const t = setup({ rare: 'knight_dropped_anchor' }, [foe('a', 80)]);
    expect(t.powers.takeWardedHit(100)).toBe(1);
    t.cast('shield_bash', 'a');
    expect(t.powers.takeWardedHit(100)).toBe(0.5);
    t.wait(0.6);
    expect(t.hits).toContainEqual(['a', 160]);
    expect(t.powers.takeWardedHit(100)).toBe(1);
  });
});

describe('reworked epics', () => {
  it('Boarhide: one charge after a hop, and small foes stagger', () => {
    const a = foe('a', 80, { isElite: false });
    const t = setup({ passive: 'boarhide_ward' }, [a]);
    t.cast('hearthbolt', 'a');
    expect(t.hits).toEqual([]);
    t.powers.onHop();
    t.cast('hearthbolt', 'a');
    t.cast('hearthbolt', 'a');
    expect(t.hits).toEqual([['a', 120]]);
    expect(a.staggerTimer).toBe(EPIC_POWER.boarCharge.staggerSec);
    expect(t.powers.takeWardedHit(10)).toBeCloseTo(0.9);
  });
  it('Stone skin: saves itself for a real hit, then needs time to grow', () => {
    const t = setup({ passive: 'sunken_ward' }, [foe('a', 80)]);
    expect(t.powers.takeWardedHit(10)).toBe(1);
    expect(t.powers.takeWardedHit(300)).toBeCloseTo(0.4);
    expect(t.hits).toEqual([['a', 140]]);
    expect(t.powers.takeWardedHit(300)).toBe(1);
    t.wait(EPIC_POWER.stoneSkin.everySec + 0.1);
    expect(t.powers.takeWardedHit(300)).toBeCloseTo(0.4);
  });
  it('Lantern-Heart: heals when hurt, throws a spark at another foe when not', () => {
    const a = foe('a', 80);
    const hurt = setup({ passive: 'lantern_siphon' }, [a, foe('b', 200)], 500);
    hurt.powers.onSiphon(a, 100);
    expect(hurt.host.heal).toHaveBeenCalledWith(20);
    const full = setup({ passive: 'lantern_siphon' }, [a, foe('b', 200)]);
    full.powers.onSiphon(a, 100);
    full.wait(1);
    expect(full.host.heal).not.toHaveBeenCalled();
    expect(full.hits).toEqual([['b', 60]]);
  });
});

describe('rune songs', () => {
  it('Lamplighter: a lantern stays where the hero hopped from', () => {
    const t = setup({ song: 'lamplighters_round' }, [foe('a', 40)]);
    t.powers.onHop();
    t.host.hero.x = 900;
    t.wait(SONG_POWER.lamplightersRound.delaySec + 0.2);
    expect(t.hits).toEqual([['a', 150]]);
  });
  it('Hold the Door: a hop through an attack wards', () => {
    const t = setup({ song: 'hold_the_door' }, []);
    t.powers.onDodged();
    expect(t.host.ward).toHaveBeenCalledWith(3);
  });
  it('Long Night: a beaten foe hurries every spell but the Ultimate', () => {
    const t = setup({ song: 'long_night' }, []);
    t.powers.onKill();
    expect(t.host.hero.cooldowns).toEqual({ astral_hearthstorm: 60, ember_strike: 3 });
    expect(t.host.heal).toHaveBeenCalledTimes(1);
  });
  it('High Water: three seconds of walking charge one hit, standing loses it', () => {
    const t = setup({ song: 'high_water' }, [foe('a', 80)]);
    const walk = () => (t.host.hero.x += 2);
    t.wait(3.2, walk);
    t.wait(1);
    t.cast('hearthbolt', 'a');
    t.wait(0.3);
    expect(t.hits).toEqual([]);
    t.wait(3.2, walk);
    t.cast('hearthbolt', 'a');
    t.cast('hearthbolt', 'a');
    t.wait(0.3);
    expect(t.hits).toEqual([['a', 160]]);
  });
});

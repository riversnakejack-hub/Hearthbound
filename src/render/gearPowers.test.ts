import { describe, expect, it, vi } from 'vitest';
import { SPELL_MAP } from '../data/spells';
import { EPIC_POWER, PAIR_POWER } from '../sim/relics';
import type { ChasePassiveId, HeroComputedStats, MobEntity, RuneId, RunePairId } from '../sim/types';
import { GearPowers, type GearPowersHost } from './gearPowers';

const foe = (id: string, x: number): MobEntity => ({ id, x, y: 0, alive: true, aggroTimer: 5, isElite: true }) as MobEntity;

/** Draws nothing: every call gives itself back. */
const ink = new Proxy({}, { get: (_t, _k, self) => () => self }) as never;

function setup(passive: ChasePassiveId | null, foes: MobEntity[], pair?: RunePairId, rune?: RuneId) {
  const hits: Array<[string, number]> = [];
  const host = {
    hero: { x: 0, y: 0, hopCooldown: 0, cooldowns: { astral_hearthstorm: 60, ember_strike: 4 } as Partial<Record<string, number>> },
    getStats: () => ({ power: 100, maxHp: 1000, passives: new Set(passive ? [passive] : []), setPowers: new Set(), spellPowers: new Set(), runes: new Set(rune ? [rune] : []), runePairs: new Set(pair ? [pair] : []), runeSongs: new Set() }) as unknown as HeroComputedStats,
    getHp: () => 1000,
    ward: vi.fn(),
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
  return { host, hits, powers: new GearPowers(host) };
}

const bolt = { target: { x: 50, y: 0 }, targetId: 'a', amount: 200, radius: 0 };

describe('the epics of the Amber Tidecoast', () => {
  it('bursts into sea-glass on every fourth critical hit', () => {
    const near = foe('a', 50);
    const { powers, hits } = setup('tideglass_surge', [near, foe('b', 120), foe('far', 600)]);
    for (let i = 0; i < 3; i++) powers.onCrit(near, 200);
    powers.step(0.1, ink);
    expect(hits).toEqual([]);
    powers.onCrit(near, 200);
    powers.step(0.1, ink);
    expect(hits).toEqual([['a', 120], ['b', 120]]);
  });

  it('speeds up after a hop, and never slows down', () => {
    const { powers } = setup('harborlight_glide', []);
    expect(powers.isSureFooted).toBe(true);
    expect(powers.getMoveSpeed()).toBe(0);
    powers.onHop();
    expect(powers.getMoveSpeed()).toBe(EPIC_POWER.harborlightGlide.speed);
    powers.step(2.6, ink);
    expect(powers.getMoveSpeed()).toBe(0);
  });

  it('cracks a foe open on the third hit with spell 1, and only that foe', () => {
    const [a, b] = [foe('a', 50), foe('b', 60)];
    const { powers } = setup('clackclaw_snare', [a, b]);
    const spell = Object.values(SPELL_MAP).find((s) => s.hotkey === '1')!;
    powers.onCast(spell, bolt);
    powers.onCast(spell, bolt);
    expect(powers.getDamageMult(a)).toBe(1);
    powers.onCast(spell, bolt);
    expect(powers.getDamageMult(a)).toBe(EPIC_POWER.clackclawSnare.mult);
    expect(powers.getDamageMult(b)).toBe(1);
    // Hits while it is open do not count toward the next one
    powers.onCast(spell, bolt);
    powers.step(5.1, ink);
    expect(powers.getDamageMult(a)).toBe(1);
  });

  it('sends a beam back, but not for every scratch', () => {
    const { powers, hits } = setup('lighthouse_prism', [foe('a', 90)]);
    expect(powers.takeWardedHit(100)).toBe(EPIC_POWER.lighthousePrism.takenMult);
    powers.onHurt();
    powers.onHurt();
    expect(hits).toEqual([['a', 150]]);
    powers.step(2.1, ink);
    powers.onHurt();
    expect(hits).toHaveLength(2);
  });

  it('pays a dodge with ink and a nearer ultimate, once per attack', () => {
    const { powers, hits, host } = setup('kraken_undertow', [foe('a', 90)]);
    powers.onDodged();
    powers.onDodged();
    expect(hits).toEqual([['a', 150]]);
    expect(host.hero.cooldowns).toEqual({ astral_hearthstorm: 56, ember_strike: 4 });
  });

  it('lights a beacon that only helps whoever stands in it', () => {
    const a = foe('a', 90);
    const { powers, host } = setup('barnacle_king_crown', [a]);
    powers.onCast(SPELL_MAP.astral_hearthstorm, { ...bolt, targetId: null, amount: 0 });
    expect(powers.getDamageMult(a)).toBe(EPIC_POWER.kingsBeacon.mult);
    powers.step(1, ink);
    expect(host.hero.cooldowns.ember_strike).toBeCloseTo(3.75);
    expect(host.hero.cooldowns.astral_hearthstorm).toBe(60);
    host.hero.x = 400;
    expect(powers.getDamageMult(a)).toBe(1);
    host.hero.x = 0;
    powers.step(13.5, ink);
    expect(powers.getDamageMult(a)).toBe(1);
  });
});

describe('runes that used to be plain numbers', () => {
  it('Sun-Amber hits harder while the foe is unhurt', () => {
    const a = { ...foe('a', 50), hp: 100, maxHp: 100 } as MobEntity;
    const { powers } = setup(null, [a], undefined, 'sun_amber');
    expect(powers.getDamageMult(a)).toBe(1.4);
    a.hp = 99;
    expect(powers.getDamageMult(a)).toBe(1);
  });

  it('Saltglass softens small hits only', () => {
    const { powers } = setup(null, [], undefined, 'saltglass');
    expect(powers.takeWardedHit(40)).toBe(0.67);
    expect(powers.takeWardedHit(90)).toBe(1);
  });
});

describe('rune pairs that used to be plain numbers', () => {
  it('Solar Prism passes a third of a critical hit to one more foe', () => {
    const a = foe('a', 50);
    const { powers, hits } = setup(null, [a, foe('b', 120), foe('c', 200)], 'solar_prism');
    powers.onCrit(a, 300);
    powers.step(0.3, ink);
    expect(hits).toEqual([['b', Math.round(300 * PAIR_POWER.solarPrism.share)]]);
  });

  it('Lucky Chime rings on every fourth critical hit, and leaves the ultimate alone', () => {
    const a = foe('a', 50);
    const { powers, host } = setup(null, [a], 'lucky_chime');
    for (let i = 0; i < 3; i++) powers.onCrit(a, 100);
    expect(host.hero.cooldowns.ember_strike).toBe(4);
    powers.onCrit(a, 100);
    expect(host.hero.cooldowns).toEqual({ astral_hearthstorm: 60, ember_strike: 3 });
  });

  it('Trade Winds fills the sails for three seconds after a hop', () => {
    const { powers, host } = setup(null, [], 'trade_winds');
    powers.step(1, ink);
    expect(host.hero.cooldowns.ember_strike).toBe(4);
    powers.onHop();
    powers.step(1, ink);
    powers.step(1, ink);
    powers.step(1, ink);
    powers.step(1, ink);
    expect(host.hero.cooldowns.ember_strike).toBeCloseTo(4 - 3 * PAIR_POWER.tradeWinds.extraRecharge);
    expect(host.hero.cooldowns.astral_hearthstorm).toBe(60);
  });
});

import { MOST_OF_ONE, PLAIN_SIPS, type PlainSipId } from '../data/kettleSips';
import { GEAR_SETS, NAMED_RARES, RUNE_SONGS } from '../data/relics';
import { createRng } from './rng';
import type { ClassId, HeroComputedStats, RuneSongId, SetId, SpellPowerId } from './types';

/** `strong`, or something lent for the run: `song:…`, `set:…`, `rare:…`. */
export type SipId = PlainSipId | `song:${RuneSongId}` | `set:${SetId}` | `rare:${SpellPowerId}`;
export type Sips = Partial<Record<SipId, number>>;

export interface SipInfo {
  id: SipId;
  icon: string;
  name: string;
  text: string;
  /** Changes how you play, rather than by how much. */
  isWild: boolean;
}

const PLAIN: readonly SipInfo[] = PLAIN_SIPS.map((s) => ({ ...s, isWild: false }));
/** Only ever one class's rares, and everything else for everybody. */
function getWildSips(classId: ClassId): SipInfo[] {
  return [
    ...RUNE_SONGS.map((s): SipInfo => ({ id: `song:${s.id}`, icon: s.icon, name: s.name, text: s.text, isWild: true })),
    ...GEAR_SETS.map((s): SipInfo => ({ id: `set:${s.id}`, icon: s.icon, name: `A Taste of ${s.name}`, text: s.fourText, isWild: true })),
    ...NAMED_RARES.filter((r) => r.classId === classId).map((r): SipInfo => ({ id: `rare:${r.id}`, icon: '✦', name: `A Dream of ${r.name}`, text: r.text, isWild: true })),
  ];
}

export const describeSips = (sips: Sips, classId: ClassId): Array<SipInfo & { count: number }> =>
  [...PLAIN, ...getWildSips(classId)].filter((s) => (sips[s.id] ?? 0) > 0).map((s) => ({ ...s, count: sips[s.id]! }));

/** A swig after every second floor and after every boss. */
export const givesSip = (floor: number): boolean => floor % 2 === 0 || floor % 5 === 0;
/** Whoever starts deeper down gets what the floors above would have given, up to six. */
export const getStartingSips = (floor: number): number => Math.min(6, Array.from({ length: Math.max(0, floor - 1) }, (_, i) => i + 1).filter(givesSip).length);

/** Three to choose from: two plain ones and one that changes how you play, as long as there are any. Nothing is offered that is worn already. */
export function offerSips(sips: Sips, classId: ClassId, worn: Pick<HeroComputedStats, 'runeSongs' | 'setPowers' | 'spellPowers'>, seed: number, taken: number): SipInfo[] {
  const rng = createRng((seed ^ ((taken + 1) * 0x6a09e667)) >>> 0);
  const draw = (from: SipInfo[], count: number): SipInfo[] => {
    const left = [...from];
    return Array.from({ length: Math.min(count, left.length) }, () => left.splice(Math.floor(rng() * left.length), 1)[0]);
  };
  const isWorn = (id: SipId): boolean => {
    const [what, which] = id.split(':');
    return what === 'song' ? worn.runeSongs.has(which as RuneSongId) : what === 'set' ? worn.setPowers.has(which as SetId) : worn.spellPowers.has(which as SpellPowerId);
  };
  const plain = PLAIN.filter((s) => (sips[s.id] ?? 0) < MOST_OF_ONE);
  const wild = draw(getWildSips(classId).filter((s) => !sips[s.id] && !isWorn(s.id)), 1);
  return [...draw(plain, 3 - wild.length), ...wild];
}

export const takeSip = (sips: Sips, id: SipId): Sips => ({ ...sips, [id]: (sips[id] ?? 0) + 1 });
export const countSips = (sips: Sips): number => Object.values(sips).reduce((sum, n) => sum + n, 0);

export function applySips(stats: HeroComputedStats, sips: Sips): HeroComputedStats {
  if (countSips(sips) === 0) return stats;
  const n = (id: PlainSipId) => sips[id] ?? 0;
  const next: HeroComputedStats = {
    ...stats,
    power: Math.round(stats.power * (1 + 0.1 * n('strong'))),
    haste: Math.min(0.65, stats.haste + 0.07 * n('quick')),
    critChance: Math.min(0.9, stats.critChance + 0.06 * n('sharp')),
    damageTakenMult: stats.damageTakenMult * 0.93 ** n('thick'),
    maxHp: Math.round(stats.maxHp * (1 + 0.12 * n('hearty'))),
    mendBonusPct: stats.mendBonusPct + 0.2 * n('kind'),
    moveSpeedBonus: stats.moveSpeedBonus + 0.06 * n('light'),
    hopCooldownMult: stats.hopCooldownMult * 0.9 ** n('light'),
    magicFind: stats.magicFind + 0.2 * n('lucky'),
    runeSongs: new Set(stats.runeSongs),
    setPowers: new Set(stats.setPowers),
    spellPowers: new Set(stats.spellPowers),
  };
  for (const id of Object.keys(sips)) {
    const [what, which] = id.split(':');
    if (what === 'song') next.runeSongs.add(which as RuneSongId);
    else if (what === 'set') next.setPowers.add(which as SetId);
    else if (what === 'rare') next.spellPowers.add(which as SpellPowerId);
  }
  return next;
}

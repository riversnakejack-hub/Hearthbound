import { PER_LANTERN, SHELF_GIFT, VOW_MAP, VOW_SHELF, VOWS, type ShelfId, type VowRanks } from '../data/vows';
import { ACT_IDS, type ActId, type HeroComputedStats, type PersistentRpgState } from './types';

export interface VowState {
  /** What burns in each act right now. */
  lit: Partial<Record<ActId, VowRanks>>;
  /** Most lanterns an act's boss was beaten with. */
  best: Partial<Record<ActId, number>>;
  shelf: ShelfId[];
}

export const createVowState = (): VowState => ({ lit: {}, best: {}, shelf: [] });

/** Only whole ranks of vows there are, and no empty ones. */
export function cleanRanks(raw: unknown): VowRanks {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const ranks: VowRanks = {};
  for (const v of VOWS) {
    const n = src[v.id];
    if (typeof n === 'number' && Number.isFinite(n) && n >= 1) ranks[v.id] = Math.min(v.maxRank, Math.floor(n));
  }
  return ranks;
}

export const countLanterns = (ranks: VowRanks | undefined): number => VOWS.reduce((sum, v) => sum + (ranks?.[v.id] ?? 0) * v.lanterns, 0);
export const getBestEverywhere = (vows: VowState | undefined): number[] => ACT_IDS.map((act) => vows?.best[act] ?? 0);

/** The shrine wakes once the act's story is over. */
export const isShrineAwake = (rpg: Pick<PersistentRpgState, 'act1Completed' | 'act2Completed' | 'act3Completed'>, act: ActId): boolean =>
  Boolean({ 1: rpg.act1Completed, 2: rpg.act2Completed, 3: rpg.act3Completed }[act]);

export function lightVows(vows: VowState, act: ActId, ranks: VowRanks): VowState {
  const clean = cleanRanks(ranks);
  const { [act]: _old, ...others } = vows.lit;
  return { ...vows, lit: countLanterns(clean) > 0 ? { ...others, [act]: clean } : others };
}

export function applyVows(stats: HeroComputedStats, ranks: VowRanks | undefined): HeroComputedStats {
  const lanterns = countLanterns(ranks);
  if (!ranks || lanterns === 0) return stats;
  return {
    ...stats,
    damageTakenMult: stats.damageTakenMult * (1 + 0.15 * (ranks.heavy ?? 0)),
    haste: Math.max(0, stats.haste - 0.1 * (ranks.slow ?? 0)),
    hopCooldownMult: stats.hopCooldownMult * (1 + 0.25 * (ranks.stiff ?? 0)),
    magicFind: stats.magicFind + PER_LANTERN.magicFind * lanterns,
    xpBonusPct: stats.xpBonusPct + PER_LANTERN.xp * lanterns,
    ...(ranks.bare ? { passives: new Set(), runeSongs: new Set(), setPowers: new Set(), spellPowers: new Set() } : {}),
  };
}

export const getVowHpMult = (ranks: VowRanks | undefined): number => 1 + 0.2 * (ranks?.thick ?? 0);
/** At least one sip is always left. */
export const getVowSips = (charges: number, ranks: VowRanks | undefined): number => Math.max(1, charges - (ranks?.dry ?? 0));

const covers = (ranks: VowRanks, want: VowRanks): boolean => Object.entries(want).every(([id, n]) => (ranks[id as keyof VowRanks] ?? 0) >= n);

export interface VowWin {
  vows: VowState;
  lanterns: number;
  isBest: boolean;
  dust: number;
  keepsakes: number;
  /** Challenges on the shelf done with this. */
  shelf: ShelfId[];
}

/** The act's boss fell while the lanterns burned. They keep burning, but pay once a run. */
export function winWithVows(vows: VowState, act: ActId): VowWin | null {
  const ranks = vows.lit[act];
  const lanterns = countLanterns(ranks);
  if (!ranks || lanterns === 0) return null;
  const isBest = lanterns > (vows.best[act] ?? 0);
  const shelf = VOW_SHELF.filter((s) => !vows.shelf.includes(s.id) && covers(ranks, s.vows)).map((s) => s.id);
  return {
    vows: { ...vows, best: isBest ? { ...vows.best, [act]: lanterns } : vows.best, shelf: [...vows.shelf, ...shelf] },
    lanterns,
    isBest,
    dust: PER_LANTERN.dust * lanterns + SHELF_GIFT.dust * shelf.length,
    keepsakes: (isBest ? 1 + Math.floor(lanterns / 5) : 0) + SHELF_GIFT.keepsakes * shelf.length,
    shelf,
  };
}

export const describeVows = (ranks: VowRanks): string => Object.entries(ranks).map(([id, n]) => `${VOW_MAP[id as keyof VowRanks].name}${n > 1 ? ` ×${n}` : ''}`).join(', ');

export function cleanVows(raw: unknown): VowState {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const lit = (src.lit && typeof src.lit === 'object' ? src.lit : {}) as Record<string, unknown>;
  const best = (src.best && typeof src.best === 'object' ? src.best : {}) as Record<string, unknown>;
  let vows = createVowState();
  for (const act of ACT_IDS) {
    vows = lightVows(vows, act, cleanRanks(lit[act]));
    const n = best[act];
    if (typeof n === 'number' && Number.isFinite(n) && n >= 1) vows.best[act] = Math.floor(n);
  }
  return { ...vows, shelf: VOW_SHELF.map((s) => s.id).filter((id) => Array.isArray(src.shelf) && src.shelf.includes(id)) };
}

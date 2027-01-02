import { HARBOR, HARBOR_MAP, KEEP_FISH } from '../data/harbor';
import { FISH } from '../data/camp';
import { createRng } from './rng';
import { ACT_IDS, type ActId, type CampState, type HarborId, type HarborState, type HeroComputedStats, type MaterialId, type Vec2 } from './types';

// ===== The harbor =====

export const createHarborState = (): HarborState => ({ fixed: [], timber: 0, gathered: {} });

const whole = (v: unknown, max = 1e6): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);

export function cleanHarbor(raw: unknown): HarborState {
  const clean = createHarborState();
  if (!raw || typeof raw !== 'object') return clean;
  const from = raw as Partial<Record<keyof HarborState, unknown>>;
  if (Array.isArray(from.fixed)) clean.fixed = HARBOR.filter((h) => (from.fixed as unknown[]).includes(h.id)).map((h) => h.id);
  clean.timber = whole(from.timber);
  const gathered = from.gathered && typeof from.gathered === 'object' ? (from.gathered as Record<string, unknown>) : {};
  for (const act of ACT_IDS) {
    const entry = gathered[act] as { seed?: unknown; taken?: unknown } | undefined;
    if (!entry || typeof entry !== 'object' || typeof entry.seed !== 'number' || !Array.isArray(entry.taken)) continue;
    clean.gathered[act] = { seed: entry.seed, taken: [...new Set(entry.taken.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < PILES_PER_ACT))] };
  }
  return clean;
}

export interface Purse {
  timber: number;
  amber: number;
  dust: number;
}

export const canRepair = (harbor: HarborState, id: HarborId, purse: Purse): boolean => {
  const { cost } = HARBOR_MAP[id];
  return !harbor.fixed.includes(id) && purse.timber >= cost.timber && purse.amber >= cost.amber && purse.dust >= cost.dust;
};

export function repair(harbor: HarborState, id: HarborId, purse: Purse): { harbor: HarborState; purse: Purse } | null {
  if (!canRepair(harbor, id, purse)) return null;
  const { cost } = HARBOR_MAP[id];
  const left = { timber: purse.timber - cost.timber, amber: purse.amber - cost.amber, dust: purse.dust - cost.dust };
  return { harbor: { ...harbor, fixed: [...harbor.fixed, id], timber: left.timber }, purse: left };
}

/** What the rebuilt harbor gives for good. */
export function applyHarbor(stats: HeroComputedStats, harbor: HarborState | undefined): HeroComputedStats {
  if (!harbor || harbor.fixed.length === 0) return stats;
  const has = (id: HarborId) => harbor.fixed.includes(id);
  return {
    ...stats,
    xpBonusPct: stats.xpBonusPct + (has('bakery') ? 0.05 : 0),
    magicFind: stats.magicFind + (has('harbor_bell') ? 0.15 : 0),
  };
}
export const getRoadSpeed = (harbor: HarborState | undefined, isHunted: boolean): number => (!isHunted && harbor?.fixed.includes('pier_lamp') ? 1.12 : 1);
export const getTripPace = (harbor: HarborState | undefined): number => (harbor?.fixed.includes('boathouse') ? 0.78 : 1);

/** What the stall pays for everything above the few worth keeping. */
export function sellSpareFish(camp: CampState): { camp: CampState; dust: number; count: number } {
  const fish = { ...camp.fish };
  let dust = 0;
  let count = 0;
  for (const def of FISH) {
    const spare = (fish[def.id] ?? 0) - KEEP_FISH;
    if (spare <= 0 || def.legend) continue;
    fish[def.id] = KEEP_FISH;
    count += spare;
    dust += spare * (1 + def.act + (def.chance < 0.2 ? 2 : 0));
  }
  return { camp: count > 0 ? { ...camp, fish } : camp, dust, count };
}

// ===== Wood and amber out in the wilds =====

export const PILES_PER_ACT = 6;
/** What lies about in each act. */
const PILE_KINDS: Record<ActId, readonly PileArt[]> = { 1: ['pine_log'], 2: ['pine_log', 'amber_ore_vein'], 3: ['driftwood_pile', 'amber_ore_vein'] };
export type PileArt = 'pine_log' | 'driftwood_pile' | 'amber_ore_vein';

export interface Pile extends Vec2 {
  id: number;
  art: PileArt;
  gives: MaterialId;
  count: number;
}

/** This run's piles, on dice of their own. `isFree` says where a pile can stand. */
export function dealPiles(act: ActId, seed: number, size: Vec2, home: Vec2, isFree: (p: Vec2) => boolean): Pile[] {
  const rng = createRng((seed ^ (act * 0x2545f491) ^ 0x7a31c9) >>> 0);
  const piles: Pile[] = [];
  for (let tries = 0; tries < 3000 && piles.length < PILES_PER_ACT; tries++) {
    const at = { x: Math.round(200 + rng() * (size.x - 400)), y: Math.round(200 + rng() * (size.y - 400)) };
    if (Math.hypot(at.x - home.x, at.y - home.y) < 560 || piles.some((p) => Math.hypot(p.x - at.x, p.y - at.y) < 520) || !isFree(at)) continue;
    const kinds = PILE_KINDS[act];
    const art = kinds[piles.length % kinds.length];
    piles.push({ id: piles.length, art, gives: art === 'amber_ore_vein' ? 'amber' : 'timber', count: 1 + (rng() < 0.5 ? 1 : 0), ...at });
  }
  return piles;
}

export const isTaken = (harbor: HarborState, act: ActId, seed: number, id: number): boolean => {
  const entry = harbor.gathered[act];
  return entry?.seed === seed && entry.taken.includes(id);
};

export function takePile(harbor: HarborState, act: ActId, seed: number, pile: Pile): HarborState {
  if (isTaken(harbor, act, seed, pile.id)) return harbor;
  const entry = harbor.gathered[act];
  const taken = entry?.seed === seed ? [...entry.taken, pile.id] : [pile.id];
  return { ...harbor, timber: harbor.timber + (pile.gives === 'timber' ? pile.count : 0), gathered: { ...harbor.gathered, [act]: { seed, taken } } };
}

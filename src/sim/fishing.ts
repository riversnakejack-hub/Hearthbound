import { FISH, FISH_MAP, type FishDef } from '../data/camp';
import { BAIT, FISHING_RANKS, HAT, LEGEND_PULLS, LEGENDS, MAX_FISHING_SKILL, ROD_MAP, RODS, WATER_LEVEL, WATER_TEACHES_UNTIL } from '../data/fishing';
import { isInShallowWater } from './act2World';
import { ACT3_TIDE_POOLS } from './act3World';
import { GULL_ROCK, isOnMainland, isOnSandbar } from './act3Shore';
import { isInCreekWater } from './collision';
import type { Rng } from './rng';
import type { ActId, AnglerState, FishId, RodId, Vec2 } from './types';

// ===== The angler =====

export const createAngler = (): AnglerState => ({ skill: 1, rod: 'bamboo', rods: ['bamboo'], bait: 0, sinceLegend: {}, notes: 0 });

const whole = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : min);

export function cleanAngler(raw: unknown): AnglerState {
  const clean = createAngler();
  if (typeof raw !== 'object' || raw === null) return clean;
  const from = raw as Partial<Record<keyof AnglerState, unknown>>;
  const rods = Array.isArray(from.rods) ? RODS.filter((r) => r.id === 'bamboo' || (from.rods as unknown[]).includes(r.id)).map((r) => r.id) : clean.rods;
  const since = typeof from.sinceLegend === 'object' && from.sinceLegend !== null ? (from.sinceLegend as Record<string, unknown>) : {};
  return {
    skill: whole(from.skill, 1, MAX_FISHING_SKILL),
    rods,
    rod: rods.find((id) => id === from.rod) ?? 'bamboo',
    bait: whole(from.bait, 0, 999),
    sinceLegend: Object.fromEntries(([1, 2, 3] as const).map((act) => [act, whole(since[act], 0, 9999)]).filter(([, n]) => (n as number) > 0)),
    notes: whole(from.notes, 0, 9999),
  };
}

export const getRank = (skill: number) => FISHING_RANKS.findLast((r) => skill >= r.from) ?? FISHING_RANKS[0];
export const hasHat = (angler: AnglerState): boolean => angler.skill >= HAT.skill;
/** The hero's own skill, and what rod and hat add. */
export const getReach = (angler: AnglerState): number => angler.skill + ROD_MAP[angler.rod].bonus + (hasHat(angler) ? HAT.bonus : 0);

/** How often a hooked fish slips off again. Never more than half, and never once the hero knows these waters. */
export function getEscapeChance(angler: AnglerState, act: ActId, inShoal: boolean): number {
  const short = Math.max(0, WATER_LEVEL[act] - getReach(angler));
  return Math.min(0.5, short * 0.008) * (inShoal ? 0.5 : 1);
}

/** A point nearly every time while the water has something to teach. Something never caught before teaches more. */
export function getSkillGain(angler: AnglerState, act: ActId, got: { isNew: boolean; isLegend: boolean }, rng: Rng): number {
  const room = MAX_FISHING_SKILL - angler.skill;
  const bonus = got.isLegend ? 10 : got.isNew ? 4 : 0;
  const top = WATER_TEACHES_UNTIL[act];
  const share = (top - angler.skill) / top;
  const plain = share <= 0 ? 0 : share > 0.5 ? 2 : rng() < 0.4 + share ? 1 : 0;
  return Math.min(room, plain + bonus);
}

export function buyRod(angler: AnglerState, id: RodId, dust: number): { angler: AnglerState; price: number } | null {
  const rod = ROD_MAP[id];
  if (angler.rods.includes(id) || angler.skill < rod.skill || dust < rod.price) return null;
  return { angler: { ...angler, rods: [...angler.rods, id], rod: id }, price: rod.price };
}

export const holdRod = (angler: AnglerState, id: RodId): AnglerState => (angler.rods.includes(id) ? { ...angler, rod: id } : angler);

// ===== Water =====

export interface WaterNow {
  openedGates: ReadonlySet<string>;
  sandbarDry: boolean;
}

export function isWaterAt(act: ActId, p: Vec2, now: WaterNow): boolean {
  if (act === 1) return isInCreekWater(p.x, p.y);
  if (act === 2) return isInShallowWater(p, now.openedGates);
  if (ACT3_TIDE_POOLS.some((t) => ((p.x - t.x) / t.rx) ** 2 + ((p.y - t.y) / t.ry) ** 2 <= 0.8)) return true;
  if (isOnMainland(p) || (now.sandbarDry && isOnSandbar(p))) return false;
  return ((p.x - GULL_ROCK.x) / GULL_ROCK.rx) ** 2 + ((p.y - GULL_ROCK.y) / GULL_ROCK.ry) ** 2 > 1.05;
}

export const CAST = { near: 78, far: 178 } as const;

/** Where the float lands: open water in reach, as close as can be to where the hero wants it. Null on dry land. */
export function findFloatSpot(act: ActId, hero: Vec2, aim: Vec2, now: WaterNow): Vec2 | null {
  const wanted = Math.atan2(aim.y - hero.y, aim.x - hero.x);
  const isOpen = (x: number, y: number) => [[0, 0], [16, 0], [-16, 0], [0, 12], [0, -12]].every(([dx, dy]) => isWaterAt(act, { x: x + dx, y: y + dy }, now));
  let best: Vec2 | null = null;
  let bestScore = Infinity;
  for (let i = 0; i < 24; i++) {
    const angle = wanted + (i * Math.PI) / 12;
    const turn = Math.min(i, 24 - i);
    for (let far: number = CAST.near; far <= CAST.far; far += 12) {
      const score = turn * 20 + Math.abs(far - 120) * 0.4;
      if (score >= bestScore) continue;
      const x = hero.x + Math.cos(angle) * far;
      const y = hero.y + Math.sin(angle) * far;
      if (isOpen(x, y)) [best, bestScore] = [{ x, y }, score];
    }
  }
  return best;
}

// ===== The line =====

/** How long the float stays under. Generous, because nobody fishes to be rushed. */
export const BITE_SEC = 1.3;
/** A fish with a name pulls back, and quicker each time. */
const LEGEND_BITE_SEC = 1.05;

export interface Line {
  sec: number;
  /** Little dips that mean nothing. */
  nibbles: number[];
  biteAt: number;
  biteSec: number;
  /** What is on the hook. Decided at the cast, so nothing depends on how fast the hero was. */
  fish: Catch;
  pullsLeft: number;
}

export function castLine(fish: Catch, waitMult: number, rng: Rng): Line {
  const biteAt = (2.2 + rng() * 4.2) * waitMult;
  const nibbles = biteAt > 3 ? [1 + rng() * 0.6, biteAt - 0.9] : biteAt > 1.9 ? [biteAt - 0.9] : [];
  const isLegend = fish.kind === 'fish' && FISH_MAP[fish.id].legend === true;
  return { sec: 0, nibbles, biteAt, biteSec: BITE_SEC, fish, pullsLeft: isLegend ? LEGEND_PULLS : 1 };
}

export const isBiting = (line: Line): boolean => line.sec >= line.biteAt && line.sec < line.biteAt + line.biteSec;
export const isBiteOver = (line: Line): boolean => line.sec >= line.biteAt + line.biteSec;

/** A good pull. True once the fish is out of the water. */
export function pullLine(line: Line, rng: Rng): boolean {
  line.pullsLeft -= 1;
  if (line.pullsLeft <= 0) return true;
  line.sec = 0;
  line.nibbles = [];
  line.biteAt = 0.8 + rng() * 1.3;
  line.biteSec = LEGEND_BITE_SEC;
  return false;
}

// ===== What bites =====

export type Catch =
  | { kind: 'fish'; id: FishId; cm: number }
  | { kind: 'boot' }
  | { kind: 'purse'; dust: number }
  | { kind: 'bottle' }
  | { kind: 'key' }
  | { kind: 'chest' };

export interface FishingHour {
  act: ActId;
  isNight: boolean;
  isLowTide: boolean;
  inShoal: boolean;
}

const isAbout = (fish: FishDef, hour: FishingHour): boolean =>
  fish.act === hour.act && !fish.legend && (fish.when === undefined || (fish.when === 'night' ? hour.isNight : fish.when === 'low tide' ? hour.isLowTide : !hour.isLowTide));

/** Which fish are in the water right now, and how likely each is. Adds up to 1. */
export function getBiteTable(angler: AnglerState, hour: FishingHour): Array<{ fish: FishDef; chance: number }> {
  const rare = (1 + getReach(angler) / 200) * (hour.inShoal ? 1.7 : 1) * (angler.bait > 0 ? BAIT.rareMult : 1);
  const list = FISH.filter((f) => isAbout(f, hour)).map((fish) => ({ fish, chance: fish.chance * (fish.chance < 0.2 ? rare : 1) }));
  const sum = list.reduce((n, f) => n + f.chance, 0);
  return list.map((f) => ({ ...f, chance: f.chance / sum }));
}

/** After this many catches without it, the fish with a name is next. Nobody waits forever. */
export const LEGEND_SURE_AFTER = 60;

export function getLegendChance(angler: AnglerState, hour: FishingHour): number {
  if (angler.skill < LEGENDS[hour.act].skill) return 0;
  const since = angler.sinceLegend[hour.act] ?? 0;
  return since >= LEGEND_SURE_AFTER ? 1 : (hour.inShoal ? 0.04 : 0.012) * (1 + since / 30);
}

const measure = (fish: FishDef, skill: number, rng: Rng): number => {
  const [min, max] = fish.cm;
  // Mostly middling, now and then a whopper. A good hand finds the larger ones
  const luck = (rng() + rng() + rng()) / 3;
  return Math.round(min + (max - min) * Math.min(1, luck + (skill / MAX_FISHING_SKILL) * 0.12));
};

export function rollCatch(angler: AnglerState, hour: FishingHour, rng: Rng): Catch {
  const skill = getReach(angler);
  if (rng() < getLegendChance(angler, hour)) {
    const legend = FISH_MAP[LEGENDS[hour.act].id];
    return { kind: 'fish', id: legend.id, cm: measure(legend, skill, rng) };
  }
  const roll = rng();
  if (roll < 0.04) return { kind: 'boot' };
  if (roll < 0.09) return { kind: 'purse', dust: 6 + hour.act * 4 };
  if (roll < 0.115) return { kind: 'bottle' };
  if (roll < (hour.inShoal ? 0.14 : 0.122)) return { kind: 'key' };
  if (roll < (hour.inShoal ? 0.17 : 0.13)) return { kind: 'chest' };
  const table = getBiteTable(angler, hour);
  let pick = rng();
  const fish = (table.find((f) => (pick -= f.chance) < 0) ?? table[0]).fish;
  return { kind: 'fish', id: fish.id, cm: measure(fish, skill, rng) };
}

/** Counts toward the fish with a name, and starts over when it is caught. */
export function noteBite(angler: AnglerState, act: ActId, got: Catch): AnglerState {
  const caught = got.kind === 'fish' && got.id === LEGENDS[act].id;
  return {
    ...angler,
    bait: Math.max(0, angler.bait - 1),
    notes: angler.notes + (got.kind === 'bottle' ? 1 : 0),
    sinceLegend: { ...angler.sinceLegend, [act]: caught ? 0 : (angler.sinceLegend[act] ?? 0) + 1 },
  };
}

// ===== The shoal that wanders =====

export interface Shoal extends Vec2 {
  /** Fish left before it moves on. */
  left: number;
  sec: number;
}

export const SHOAL = { fish: 4, sec: 260, radius: 92 } as const;

/** Somewhere at the water's edge, in reach of dry ground. */
export function findShoalSpot(act: ActId, size: Vec2, now: WaterNow, isGround: (p: Vec2) => boolean, rng: Rng, away?: Vec2): Vec2 | null {
  for (let i = 0; i < 400; i++) {
    const p = { x: 180 + rng() * (size.x - 360), y: 180 + rng() * (size.y - 360) };
    if (away && Math.hypot(p.x - away.x, p.y - away.y) < 600) continue;
    if (![[0, 0], [34, 0], [-34, 0], [0, 26], [0, -26]].every(([dx, dy]) => isWaterAt(act, { x: p.x + dx, y: p.y + dy }, now))) continue;
    const isReached = Array.from({ length: 12 }, (_, k) => ({ x: p.x + Math.cos((k * Math.PI) / 6) * 120, y: p.y + Math.sin((k * Math.PI) / 6) * 120 })).some((q) => !isWaterAt(act, q, now) && isGround(q));
    if (isReached) return p;
  }
  return null;
}

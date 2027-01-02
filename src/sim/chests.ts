import type { Rng } from './rng';
import { createRng } from './rng';
import type { ActId, ChestKey, ChestKind, ChestNode, MobEntity, MobTier, PersistentRpgState } from './types';

export interface ChestSpec {
  name: string;
  key: ChestKey | null;
  /** How long the lid rattles before it opens. The better the chest, the longer the wait. */
  rattleSec: number;
  /** One entry for each thing that may hop out: the odds it rolls at, and how likely it is to be there. */
  loot: ReadonlyArray<{ tier: MobTier; chance: number }>;
  dust: Record<ActId, number>;
  brass: number;
  runeChance: number;
  keyChance: number;
  mapChance: number;
  dyeChance: number;
}

/**
 * Wooden chests hold less than they used to, and brass and royal ones hold the rest, so a full clear
 * brings home as much as before. Cursed chests are their own thing and never need a key.
 */
export const CHESTS: Record<ChestKind, ChestSpec> = {
  wooden: { name: 'Wooden Chest', key: null, rattleSec: 0.7, loot: [{ tier: 'normal', chance: 0.55 }], dust: { 1: 8, 2: 12, 3: 16 }, brass: 3, runeChance: 0.3, keyChance: 0.06, mapChance: 0.03, dyeChance: 0.28 },
  brass: { name: 'Brass Chest', key: 'brass', rattleSec: 1.1, loot: [{ tier: 'miniboss', chance: 1 }, { tier: 'normal', chance: 0.35 }], dust: { 1: 12, 2: 16, 3: 21 }, brass: 5, runeChance: 0.55, keyChance: 0, mapChance: 0.1, dyeChance: 0.55 },
  royal: { name: 'Royal Chest', key: 'royal', rattleSec: 1.7, loot: [{ tier: 'actboss', chance: 1 }, { tier: 'miniboss', chance: 1 }, { tier: 'normal', chance: 0.6 }], dust: { 1: 25, 2: 35, 3: 45 }, brass: 10, runeChance: 1, keyChance: 0, mapChance: 0, dyeChance: 0.95 },
  treasure: { name: 'Buried Treasure', key: null, rattleSec: 1.2, loot: [{ tier: 'miniboss', chance: 1 }, { tier: 'normal', chance: 0.3 }], dust: { 1: 18, 2: 24, 3: 31 }, brass: 8, runeChance: 0.6, keyChance: 0.3, mapChance: 0, dyeChance: 0.65 },
};

export const getChestKind = (chest: Pick<ChestNode, 'kind'>): ChestKind => chest.kind ?? 'wooden';

export interface ChestPlan {
  loot: MobTier[];
  dust: number;
  brass: number;
  rune: boolean;
  key: boolean;
  map: boolean;
  dye: boolean;
}

/** Decides everything a chest holds the moment it is touched, before the lid has even moved. */
export function planChest(kind: ChestKind, act: ActId, rng: Rng): ChestPlan {
  const spec = CHESTS[kind];
  return {
    loot: spec.loot.filter((l) => rng() < l.chance).map((l) => l.tier),
    dust: spec.dust[act],
    brass: act !== 1 ? spec.brass : 0,
    rune: act !== 1 && rng() < spec.runeChance,
    key: rng() < spec.keyChance,
    map: rng() < spec.mapChance,
    dye: rng() < spec.dyeChance,
  };
}

// ===== Keys =====

export const MAX_KEYS = 9;

/** What a beaten foe had on its keyring. Named elites carry most of the brass, bosses the royal ones. */
export function rollKeyDrop(mob: Pick<MobEntity, 'tier' | 'wildRank' | 'eventId' | 'isDummy'>, rng: Rng): ChestKey | null {
  if (mob.isDummy) return null;
  if (mob.tier === 'actboss') return 'royal';
  if (mob.wildRank === 'named') return rng() < 0.2 ? 'brass' : null;
  if (mob.wildRank === 'champion') return rng() < 0.03 ? 'brass' : null;
  if (mob.wildRank === 'helper' || mob.tier !== 'miniboss') return null;
  const roll = rng();
  return roll < 0.05 ? 'royal' : roll < 0.25 ? 'brass' : null;
}

export function addKey(keys: Record<ChestKey, number>, key: ChestKey): Record<ChestKey, number> {
  return { ...keys, [key]: Math.min(MAX_KEYS, keys[key] + 1) };
}

/** Saves from before keys existed start with a few, one for each quest already done. */
export function getWelcomeKeys(hero: Pick<PersistentRpgState, 'act1Completed' | 'act2Completed'>, questsDone: number): Record<ChestKey, number> {
  return { brass: Math.min(3, questsDone), royal: hero.act1Completed || hero.act2Completed ? 1 : 0 };
}

export function sanitizeKeys(raw: unknown, fallback: Record<ChestKey, number>): Record<ChestKey, number> {
  if (typeof raw !== 'object' || raw === null) return fallback;
  const clean = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(MAX_KEYS, Math.floor(v)) : 0);
  const keys = raw as Partial<Record<ChestKey, unknown>>;
  return { brass: clean(keys.brass), royal: clean(keys.royal) };
}

// ===== Mimics =====

const MIMIC_CHANCE = 0.14;
/** Nobody should learn what a chest is from one that bites. */
export const MIMIC_MIN_HERO_LEVEL = 5;

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Only wooden chests bite: nobody loses a key to one. Comes from the run's seed, so reloading changes nothing. */
export function isMimic(chest: Pick<ChestNode, 'id' | 'kind' | 'cursed'>, runSeed: number, runHeroLevel: number): boolean {
  if (chest.cursed || getChestKind(chest) !== 'wooden' || runHeroLevel < MIMIC_MIN_HERO_LEVEL) return false;
  return createRng((runSeed ^ hashId(chest.id)) >>> 0)() < MIMIC_CHANCE;
}

// ===== The show =====

/** Seconds between one piece of loot and the next. */
export const HOP_GAP_SEC = 0.34;
export const HOP_SEC = 0.42;
export const HOP_HEIGHT = 74;

/** Where loot lands: a fan in front of the chest, wide enough to read every name. */
export function getLandingSpot(chest: { x: number; y: number }, index: number, count: number): { x: number; y: number } {
  const offset = index - (count - 1) / 2;
  return { x: chest.x + offset * 84, y: chest.y + 56 + (index % 2) * 38 };
}

/** The best comes last, so the show builds up. */
export const RARITY_RANK = { common: 0, uncommon: 1, rare: 2, epic: 3 } as const;

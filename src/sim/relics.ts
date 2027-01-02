import { RARITY_META } from '../data/items';
import { GEAR_SETS, NAMED_LOOK, NAMED_RARES, RUNE_PAIRS, RUNE_SONGS, SET_LOOK, type GearSetDef, type NamedRareDef, type RunePairDef, type RuneSongDef } from '../data/relics';
import type { Rng } from './rng';
import type { ActId, ClassId, EquipmentMap, GearItem, GearSlot, MobTier, RuneId, SetId, SpellPowerId } from './types';

export const SET_MAP = Object.fromEntries(GEAR_SETS.map((s) => [s.id, s])) as Partial<Record<string, GearSetDef>>;
export const NAMED_RARE_MAP = Object.fromEntries(NAMED_RARES.map((n) => [n.id, n])) as Partial<Record<string, NamedRareDef>>;

/** How a rare turns out to be something better. More kinds of drop, never more drops. */
export const SPECIAL_CHANCE: Record<MobTier, { set: number; named: number }> = {
  normal: { set: 0.14, named: 0.09 },
  miniboss: { set: 0.22, named: 0.14 },
  actboss: { set: 0.26, named: 0.18 },
};

/** The first few finds stay plain, so a new player learns what ordinary gear looks like. */
export const SPECIAL_MIN_LEVEL = 3;
/** A piece counts as owned until something this much better turns up. */
const OUTGROWN_LEVELS = 3;

export type SpecialRoll = Pick<GearItem, 'name' | 'slot' | 'setId' | 'spellPower'>;

function pick<T>(list: readonly T[], rng: Rng): T | undefined {
  return list[Math.floor(rng() * list.length)];
}

/**
 * Turns a rare into a set piece or a named rare, or returns null to keep it plain.
 * Pieces the hero still lacks come first, which makes the last piece of a set findable.
 */
export function rollSpecial(params: {
  tier: MobTier;
  act: ActId;
  classId: ClassId;
  itemLevel: number;
  forcedSlot?: GearSlot;
  owned: readonly GearItem[];
  rng: Rng;
}): SpecialRoll | null {
  const { tier, act, classId, itemLevel, forcedSlot, owned, rng } = params;
  const roll = rng();
  if (itemLevel < SPECIAL_MIN_LEVEL) return null;
  const chance = SPECIAL_CHANCE[tier];
  const isOwned = (name: string) => owned.some((o) => o.name === name && o.itemLevel > itemLevel - OUTGROWN_LEVELS);
  const fits = (slot: GearSlot) => !forcedSlot || slot === forcedSlot;

  if (roll < chance.named) {
    const pool = NAMED_RARES.filter((n) => n.act === act && n.classId === classId && fits(n.slot) && !isOwned(n.name));
    const found = pick(pool, rng);
    return found ? { name: found.name, slot: found.slot, spellPower: found.id } : null;
  }
  if (roll < chance.named + chance.set) {
    const pieces = GEAR_SETS.filter((s) => s.act === act).flatMap((s) =>
      (Object.entries(s.pieces) as Array<[GearSlot, string]>).filter(([slot]) => fits(slot)).map(([slot, name]) => ({ name, slot, setId: s.id })),
    );
    return pick(pieces.filter((p) => !isOwned(p.name)), rng) ?? null;
  }
  return null;
}

/** Set pieces and named rares keep their own colour everywhere they are shown. */
export function getItemLook(item: Pick<GearItem, 'rarity' | 'setId' | 'spellPower'>): { label: string; color: string; hex: number } {
  if (item.setId && SET_MAP[item.setId]) return SET_LOOK;
  if (item.spellPower && NAMED_RARE_MAP[item.spellPower]) return NAMED_LOOK;
  return RARITY_META[item.rarity];
}

/** Extra class for frames and borders, or nothing for ordinary gear. */
export const getLookClass = (item: Pick<GearItem, 'setId' | 'spellPower'>) => (item.setId ? 'is-set' : item.spellPower ? 'is-named' : '');

/** Worth collecting, so the salvage-all buttons leave it alone. */
export const isCollectible = (item: GearItem) => item.setId !== undefined || item.spellPower !== undefined;

export interface SetProgress {
  set: GearSetDef;
  worn: GearSlot[];
  two: boolean;
  four: boolean;
}

export function getSetProgress(equipped: EquipmentMap): SetProgress[] {
  return GEAR_SETS.flatMap((set) => {
    const worn = (Object.keys(set.pieces) as GearSlot[]).filter((slot) => equipped[slot]?.setId === set.id);
    return worn.length > 0 ? [{ set, worn, two: worn.length >= 2, four: worn.length >= 4 }] : [];
  });
}

export const getActiveSetPowers = (equipped: EquipmentMap): SetId[] => getSetProgress(equipped).filter((p) => p.four).map((p) => p.set.id);

/** A named rare only works for the class whose spell it changes. */
export function getSpellPower(item: GearItem, classId: ClassId): SpellPowerId | null {
  const def = item.spellPower ? NAMED_RARE_MAP[item.spellPower] : undefined;
  return def?.classId === classId ? def.id : null;
}

export const getRunePairs = (runes: ReadonlySet<RuneId>): RunePairDef[] => RUNE_PAIRS.filter((p) => p.runes.every((r) => runes.has(r)));

/** The song three runes sing in weapon, chest and trinket, if they sit in the right order. */
export function getRuneSong(equipped: EquipmentMap): RuneSongDef | null {
  return RUNE_SONGS.find((s) => s.runes[0] === equipped.weapon?.runeId && s.runes[1] === equipped.chest?.runeId && s.runes[2] === equipped.trinket?.runeId) ?? null;
}

// ===== What the powers do, in numbers =====

export const SET_POWER = {
  nightWatch: { everyCasts: 3, sparks: 2, range: 380, mult: 0.7 },
  honeyThief: { radius: 175, stuckSec: 1.6, healPctPerSec: 0.03, healSec: 5 },
  sundayBest: { sec: 4, extraRecharge: 0.5 },
  drownedChoir: { everyCrits: 6, radius: 190, mult: 1.3, healPct: 0.05 },
  harborWatch: { sec: 4, takenMult: 0.5, radius: 165, mult: 1.1 },
  amberTidecaller: { everyCasts: 5, radius: 205, mult: 1.25, healPct: 0.06 },
};

export const SPELL_POWER = {
  warden_twice_told: { targets: 2, range: 150, share: 0.5 },
  warden_thorn_garden: { sec: 4, radius: 120, mult: 0.34 },
  warden_slow_kettle: { sec: 5, healPctPerSec: 0.025 },
  warden_long_goodbye: { delaySec: 0.55, share: 0.45 },
  pyro_matches: { targets: 2, range: 260, share: 0.4 },
  pyro_singed_nightcap: { sec: 4, radius: 115, mult: 0.34 },
  pyro_egg_cosy: { bursts: 3, spread: 92, radius: 74, share: 0.26 },
  pyro_sensible_retreat: { radius: 165, mult: 0.9 },
  knight_skillet: { targets: 2, range: 190, share: 0.55 },
  knight_spinning_top: { spins: 2, everySec: 0.55, share: 0.3 },
  knight_welcome_mat: { delaySec: 0.6, share: 0.45, extraRadius: 70 },
  knight_breadbasket: { range: 210, perFoePct: 0.035, maxFoes: 5 },
  warden_last_lamp: { delaySec: 2, radius: 115, share: 0.7 },
  warden_star_chart: { secPerFoe: 2, maxSec: 8 },
  pyro_far_harbor: { near: 140, far: 350, share: 0.7 },
  pyro_hot_coals: { sec: 4, everyPx: 46, radius: 44, burnSec: 2.5, mult: 0.22 },
  knight_ebb_cleaver: { everyCasts: 3, radius: 170, share: 0.75, healPct: 0.025 },
  knight_dropped_anchor: { sec: 2.5, takenMult: 0.5, mult: 1.6 },
} as const satisfies Record<SpellPowerId, Record<string, number>>;

/** Epics of any act whose power needs numbers. */
export const EPIC_POWER = {
  lanternSiphon: { healPct: 0.02, share: 0.6, range: 300 },
  boarCharge: { takenMult: 0.9, windowSec: 2.5, share: 0.6, staggerSec: 0.8 },
  stoneSkin: { everySec: 9, takenMult: 0.4, smallHit: 0.05, radius: 150, mult: 1.4 },
  tideglassSurge: { everyCrits: 4, share: 0.6, radius: 140 },
  harborlightGlide: { sec: 2.5, speed: 0.2 },
  clackclawSnare: { hits: 3, mult: 1.25, sec: 5 },
  lighthousePrism: { takenMult: 0.9, mult: 1.5, everySec: 2 },
  krakenUndertow: { radius: 155, mult: 1.5, ultimateSec: 4, everySec: 1 },
  kingsBeacon: { sec: 14, radius: 190, mult: 1.2, extraRecharge: 0.25 },
} as const;

export const SONG_POWER = {
  lamplightersRound: { delaySec: 1.3, radius: 130, mult: 1.5 },
  holdTheDoor: { sec: 3 },
  longNight: { shaveSec: 1, healPct: 0.012 },
  highWater: { moveSec: 3, share: 0.8, radius: 110 },
};

/** What single runes do beyond their numbers. */
export const RUNE_POWER = {
  cinderheart: { radius: 115, sec: 3, mult: 0.3 },
  sunAmberFirstHit: 1.4,
  saltglass: { smallHit: 0.06, takenMult: 0.67 },
} as const;

export const PAIR_POWER = {
  tidalChime: { radius: 130, mult: 0.9 },
  stillWaterHealMult: 1.5,
  hotStones: { mult: 0.9, everySec: 0.8 },
  kindlingSecMult: 2,
  huntersEyeMult: 1.08,
  luckyChime: { everyCrits: 4, shaveSec: 1 },
  solarPrism: { range: 260, share: 0.33 },
  tradeWinds: { sec: 3, extraRecharge: 0.33 },
};

/** Points on the item card, next to the 6 to 12 that chase epics are worth. */
export const SPELL_POWER_SCORE: Record<ActId, number> = { 1: 6, 2: 10, 3: 14 };
export const SET_FOUR_SCORE: Record<ActId, number> = { 1: 12, 2: 20, 3: 28 };

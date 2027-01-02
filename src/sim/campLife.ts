import { FISH, FISHING_SPOTS, HUNT, MEAL_MAP, RESIDENT_MAP, RESIDENTS, type FishingSpot } from '../data/camp';
import { NAMED_ELITES } from '../data/wilds';
import { generateSmartLootItem } from './loot';
import { getPostersPerRun } from './standing';
import { cleanAngler, createAngler, type Catch } from './fishing';
import { createRng } from './rng';
import { describeTraits } from './wilds';
import { ACT_IDS } from './types';
import type { ActId, CampState, ClassId, CodexState, EliteTrait, FishId, GearItem, HeroComputedStats, MealId, MobEntity, ResidentId } from './types';

// ===== Who lives here =====

/** Read from what the hero has already beaten, so a hero from before the camp grew finds everybody home. */
export function getResidents(codex: CodexState): ResidentId[] {
  return RESIDENTS.filter((r) => (r.freedBy ? (codex.killsByKind[r.freedBy] ?? 0) > 0 : (codex.namedElites?.length ?? 0) > 0)).map((r) => r.id);
}

// ===== The camp's own memory =====

import { HEART_IDS, MOST_HEARTS } from '../data/hearts';
export const createCampState = (): CampState => ({ hearts: {}, treated: [], met: [], fish: {}, bestCm: {}, angler: createAngler(), meal: null, fished: {}, hunts: {}, standing: 0, hunted: 0, bought: [] });

const count = (v: unknown, max: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);

export function sanitizeCamp(raw: unknown): CampState {
  const clean = createCampState();
  if (typeof raw !== 'object' || raw === null) return clean;
  const camp = raw as Partial<Record<keyof CampState, unknown>>;
  const record = (v: unknown) => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {});
  for (const { id } of FISH) {
    const held = count(record(camp.fish)[id], 999);
    const best = count(record(camp.bestCm)[id], 999);
    if (held > 0) clean.fish[id] = held;
    if (best > 0) clean.bestCm[id] = best;
  }
  clean.angler = cleanAngler(camp.angler);
  for (const { id } of FISHING_SPOTS) {
    const used = count(record(camp.fished)[id], MOST_BITES);
    if (used > 0) clean.fished[id] = used;
  }
  if (Array.isArray(camp.met)) clean.met = camp.met.filter((id): id is ResidentId => typeof id === 'string' && id in RESIDENT_MAP);
  if (typeof camp.meal === 'string' && camp.meal in MEAL_MAP) clean.meal = camp.meal as MealId;
  for (const act of ACT_IDS) {
    const hunt = record(record(camp.hunts)[act]);
    if (typeof hunt.mobId === 'string') clean.hunts[act] = { mobId: hunt.mobId, done: hunt.done === true, count: Math.max(1, count(hunt.count, 9)) };
  }
  clean.standing = count(camp.standing, 99999);
  clean.hunted = count(camp.hunted, 99999);
  const collected = count(camp.collected, 10);
  if (collected > 0) clean.collected = collected;
  for (const id of HEART_IDS) {
    const hearts = count(record(camp.hearts)[id], MOST_HEARTS);
    if (hearts > 0) clean.hearts[id] = hearts;
  }
  if (Array.isArray(camp.treated)) clean.treated = HEART_IDS.filter((id) => (camp.treated as unknown[]).includes(id));
  if (Array.isArray(camp.bought)) clean.bought = camp.bought.filter((id): id is string => typeof id === 'string').slice(0, 16);
  return clean;
}

/** A New Run clears the table and the board, and the fish come back. What was caught stays. */
export function startCampRun(camp: CampState, acts: readonly ActId[]): CampState {
  const fished = { ...camp.fished };
  for (const spot of FISHING_SPOTS) if (acts.includes(spot.act)) delete fished[spot.id];
  const hunts = { ...camp.hunts };
  for (const act of acts) delete hunts[act];
  return { ...camp, treated: [], meal: null, fished, hunts, bought: camp.bought.filter((id) => !acts.some((act) => id.startsWith(`stall-${act}-`))) };
}

// ===== Meals =====

export function canCook(mealId: MealId, camp: CampState): boolean {
  return camp.meal !== mealId && (Object.entries(MEAL_MAP[mealId].recipe) as Array<[FishId, number]>).every(([fish, n]) => (camp.fish[fish] ?? 0) >= n);
}

/** Uses the fish up and puts the meal on the table, in place of the one before. */
export function cookMeal(mealId: MealId, camp: CampState): CampState {
  if (!canCook(mealId, camp)) return camp;
  const fish = { ...camp.fish };
  for (const [id, n] of Object.entries(MEAL_MAP[mealId].recipe) as Array<[FishId, number]>) fish[id] = (fish[id] ?? 0) - n;
  return { ...camp, fish, meal: mealId };
}

export function applyMeal(stats: HeroComputedStats, meal: MealId | null): HeroComputedStats {
  if (meal === 'minnow_soup') return { ...stats, moveSpeedBonus: stats.moveSpeedBonus + 0.08 };
  if (meal === 'trout_supper') return { ...stats, maxHp: Math.round(stats.maxHp * 1.08) };
  if (meal === 'moonback_pie') return { ...stats, xpBonusPct: stats.xpBonusPct + 0.1, magicFind: stats.magicFind + 0.2 };
  if (meal === 'perch_skewers') return { ...stats, critChance: stats.critChance + 0.05 };
  if (meal === 'bream_stew') return { ...stats, damageTakenMult: stats.damageTakenMult * 0.94 };
  if (meal === 'sardine_toast') return { ...stats, haste: stats.haste + 0.05 };
  if (meal === 'snapper_grill') return { ...stats, power: Math.round(stats.power * 1.05) };
  if (meal === 'ray_chowder') return { ...stats, maxHp: Math.round(stats.maxHp * 1.1), moveSpeedBonus: stats.moveSpeedBonus + 0.04 };
  return stats;
}

export const getMealFlaskMult = (meal: MealId | null): number => (meal === 'eel_noodles' ? 1.25 : 1);

// ===== Fishing =====

export const BITES_PER_SPOT = 3;
/** With the best tackle box. */
const MOST_BITES = BITES_PER_SPOT + 3;
/** `extra` comes from the tackle box. */
export const getBitesLeft = (spot: Pick<FishingSpot, 'id'>, camp: CampState, extra = 0): number => Math.max(0, BITES_PER_SPOT + extra - (camp.fished[spot.id] ?? 0));

/** Writes a catch into the camp's book. `spotId` when it came out of one of the good spots, which hold only so many. */
export function landCatch(camp: CampState, spotId: string | null, got: Catch): { camp: CampState; isRecord: boolean } {
  const fished = spotId ? { ...camp.fished, [spotId]: (camp.fished[spotId] ?? 0) + 1 } : camp.fished;
  if (got.kind !== 'fish') return { camp: { ...camp, fished }, isRecord: false };
  const before = camp.bestCm[got.id];
  return {
    camp: {
      ...camp,
      fished,
      fish: { ...camp.fish, [got.id]: (camp.fish[got.id] ?? 0) + 1 },
      bestCm: { ...camp.bestCm, [got.id]: Math.max(before ?? 0, got.cm) },
    },
    isRecord: before !== undefined && got.cm > before,
  };
}

/** A pleasant little bit, never a way to level. */
export const getCatchXp = (level: number): number => 6 + Math.round(level * 1.4);

// ===== The hunt board =====

const EXTRA_TRAITS: readonly EliteTrait[] = ['swift', 'stoneskin', 'ember_ringed', 'moonstep'];

export const getHuntEliteId = (mob: Pick<MobEntity, 'id'>): string => mob.id.replace(/^wild-\d-/, '');

/** The named elites of this act's run that could still be hunted. */
export function getHuntOffers(mobs: readonly MobEntity[], act: ActId): MobEntity[] {
  return mobs.filter((m) => m.alive && m.wildRank === 'named' && !m.eventId && NAMED_ELITES.some((e) => e.act === act && e.id === getHuntEliteId(m)));
}

/** Makes the chosen elite the wanted one: tougher, harder hitting, one more trick. Safe to call again after a reload. */
export function markWanted(mobs: readonly MobEntity[], mobId: string): MobEntity | null {
  const mob = mobs.find((m) => m.id === mobId);
  if (!mob || !mob.alive || mob.wanted) return null;
  mob.wanted = true;
  mob.maxHp = Math.round(mob.maxHp * HUNT.hp);
  mob.hp = mob.maxHp;
  // Two ways to be tough at once only make a fight long
  const isSturdy = mob.traits?.some((t) => t === 'lanternfed' || t === 'warded');
  const fresh = EXTRA_TRAITS.filter((t) => !mob.traits?.includes(t) && !(t === 'stoneskin' && isSturdy));
  const extra = fresh[mob.id.length % fresh.length];
  if (extra) mob.traits = [...(mob.traits ?? []), extra];
  mob.affix = describeTraits(mob.traits ?? []);
  return mob;
}

/** Whether another poster may be taken down on this run. */
export const canTakeHunt = (camp: CampState, act: ActId): boolean => {
  const hunt = camp.hunts[act];
  return !hunt || (hunt.done && (hunt.count ?? 1) < getPostersPerRun(camp.hunted));
};

export const takeHunt = (camp: CampState, act: ActId, mobId: string): CampState => ({
  ...camp,
  hunts: { ...camp.hunts, [act]: { mobId, done: false, count: (camp.hunts[act]?.count ?? 0) + 1 } },
});

export const finishHunt = (camp: CampState, act: ActId): CampState => {
  const hunt = camp.hunts[act];
  return hunt ? { ...camp, hunted: camp.hunted + 1, hunts: { ...camp.hunts, [act]: { ...hunt, done: true } } } : camp;
};

// ===== Pemberton's stall =====

export const STALL_KEY_PRICE = 60;
export const getStallPrice = (level: number): number => 100 + level * 6;

/** Three rare pieces for three different slots, plus the second shelf's, the same ones until the act's next New Run. */
export function dealStall(act: ActId, heroLevel: number, classId: ClassId, seed: number, extra = 0): GearItem[] {
  const rng = createRng((seed ^ (act * 0x3c6ef372)) >>> 0);
  const slots = (['weapon', 'helm', 'chest', 'boots', 'trinket'] as const).map((slot) => ({ slot, at: rng() })).sort((a, b) => a.at - b.at);
  return slots.slice(0, 3 + extra).map(({ slot }, i) => ({
    ...generateSmartLootItem({
      itemLevel: heroLevel,
      classId,
      tier: 'normal',
      actNumber: act,
      magicFind: 0,
      rng,
      idSeed: `stall-${act}-${seed}-${i}`,
      forcedRarity: 'rare',
      forcedSlot: slot,
      plain: true,
      sourceLabel: 'Pemberton’s stall',
    }),
    id: `stall-${act}-${seed}-${i}-${classId}`,
  }));
}

export const getStallKeyId = (act: ActId): string => `stall-${act}-key`;
/** One sale per place on the table, whichever class did the buying. */
export const getStallSaleId = (act: ActId, index: number): string => `stall-${act}-${index}`;

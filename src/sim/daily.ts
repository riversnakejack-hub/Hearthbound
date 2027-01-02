import { MOST_PARCELS, PARCEL_NOTES, PARCELS, REST, type ParcelKind } from '../data/daily';
import { createRng } from './rng';
import type { DailyState } from './types';

/** Days since 1970 on the player's own clock. */
export const getDay = (at: Date): number => Math.floor((at.getTime() - at.getTimezoneOffset() * 60_000) / 86_400_000);

/** A hero from before this starts with one parcel waiting. */
export const createDailyState = (): DailyState => ({ day: 0, parcels: 0, opened: 0, rest: 0, seenMs: 0 });

const num = (v: unknown, max: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : 0);

export function cleanDaily(raw: unknown): DailyState {
  const from = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    day: Math.floor(num(from.day, 1e6)),
    parcels: Math.floor(num(from.parcels, MOST_PARCELS)),
    opened: Math.floor(num(from.opened, 1e9)),
    rest: num(from.rest, REST.most),
    seenMs: Math.floor(num(from.seenMs, 1e15)),
  };
}

/** One parcel for each new day, up to three waiting. A clock that was set back brings nothing and breaks nothing. */
export function countDays(daily: DailyState, today: number): DailyState {
  if (today === daily.day) return daily;
  const days = daily.day === 0 ? 1 : Math.max(0, today - daily.day);
  return { ...daily, day: today, parcels: Math.min(MOST_PARCELS, daily.parcels + days) };
}

/** Looked at on loading a hero: the hours since somebody last played are rest. */
export function restUp(daily: DailyState, nowMs: number): DailyState {
  const hours = daily.seenMs > 0 ? Math.max(0, nowMs - daily.seenMs) / 3_600_000 : 0;
  // A short break is not a night's sleep
  const gained = hours >= 1 ? hours * REST.perHour : 0;
  return { ...daily, seenMs: nowMs, rest: Math.min(REST.most, daily.rest + gained) };
}

/** Half again as much for a foe while there is rest left. `rest` counts in levels. */
export function spendRest(daily: DailyState, xp: number, xpForLevel: number): { daily: DailyState; bonus: number } {
  if (daily.rest <= 0 || xpForLevel <= 0 || xp <= 0) return { daily, bonus: 0 };
  const bonus = Math.min(Math.round(xp * REST.bonus), Math.ceil(daily.rest * xpForLevel));
  const rest = daily.rest - bonus / xpForLevel;
  return { daily: { ...daily, rest: rest < 0.001 ? 0 : rest }, bonus };
}

export interface Parcel {
  kind: ParcelKind;
  note: string;
}

/** What is inside follows from how many were opened, so a reload changes nothing. */
export function openParcel(daily: DailyState, seed: number): { daily: DailyState; parcel: Parcel } | null {
  if (daily.parcels <= 0) return null;
  const rng = createRng((seed ^ (daily.opened * 0x9e3779b1) ^ 0x1f83d9ab) >>> 0);
  let pick = rng() * PARCELS.reduce((sum, p) => sum + p.weight, 0);
  const { kind } = PARCELS.find((p) => (pick -= p.weight) < 0) ?? PARCELS[0];
  return { daily: { ...daily, parcels: daily.parcels - 1, opened: daily.opened + 1 }, parcel: { kind, note: PARCEL_NOTES[daily.opened % PARCEL_NOTES.length] } };
}

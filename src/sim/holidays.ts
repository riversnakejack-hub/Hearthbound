import { GIFT_CHANCE, GIFT_DUST, HOLIDAY_MAP } from '../data/holidays';
import { FURNITURE_CATALOG } from '../data/housing';
import type { Rng } from './rng';
import type { FurnitureId, HolidayId, HousingState, MobEntity } from './types';

const DAY_MS = 86_400_000;

/** Easter Sunday in the Gregorian calendar, by the anonymous church formula. */
export function getEasterSunday(year: number): { month: number; day: number } {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - (c % 4)) % 7;
  const f = d + e - 7 * Math.floor((a + 11 * d + 22 * e) / 451) + 114;
  return { month: Math.floor(f / 31), day: (f % 31) + 1 };
}

export interface HolidayNow {
  id: HolidayId;
  /** This year's one. Christmas belongs to the year it began in. */
  key: string;
}

/** The holiday on this day of the player's own calendar, if there is one. */
export function getHoliday(now: Date): HolidayNow | null {
  const year = now.getFullYear();
  const day = (now.getMonth() + 1) * 100 + now.getDate();
  if (day >= 1201) return { id: 'christmas', key: `christmas-${year}` };
  if (day <= 106) return { id: 'christmas', key: `christmas-${year - 1}` };
  if (day >= 1015 && day <= 1102) return { id: 'halloween', key: `halloween-${year}` };
  const easter = getEasterSunday(year);
  const since = Math.round((Date.UTC(year, now.getMonth(), now.getDate()) - Date.UTC(year, easter.month - 1, easter.day)) / DAY_MS);
  return since >= -14 && since <= 7 ? { id: 'easter', key: `easter-${year}` } : null;
}

export const getHolidayPieces = (id: HolidayId): FurnitureId[] => FURNITURE_CATALOG.filter((f) => f.holiday === id).map((f) => f.id);

export interface HolidayGift {
  /** A new piece, or null when the set is complete and there is dust in it. */
  piece: FurnitureId | null;
  dust: number;
  /** The first gift of this year's holiday also adds a charm to the keepsake string. */
  charm: boolean;
}

export function rollHolidayGift(
  housing: HousingState,
  mob: Pick<MobEntity, 'tier' | 'isDummy'>,
  holiday: HolidayNow | null,
  rng: Rng,
): { housing: HousingState; gift: HolidayGift | null } {
  if (!holiday || mob.isDummy || rng() >= GIFT_CHANCE[mob.tier]) return { housing, gift: null };
  const missing = getHolidayPieces(holiday.id).filter((id) => !housing.ownedFurniture.includes(id));
  const piece = missing.length > 0 ? missing[Math.floor(rng() * missing.length)] : null;
  const keepsakes = housing.keepsakes ?? [];
  const charm = !keepsakes.includes(holiday.key);
  const owned = new Set(housing.ownedFurniture);
  if (piece) owned.add(piece);
  // With every gift, so somebody who threw it away gets it back
  owned.add('keepsake_string');
  return {
    housing: { ...housing, ownedFurniture: [...owned], ...(charm ? { keepsakes: [...keepsakes, holiday.key] } : {}) },
    gift: { piece, dust: piece ? 0 : GIFT_DUST, charm },
  };
}

/** `christmas-2026` and the like, each once, and nothing else. */
export function cleanKeepsakes(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((k): k is string => typeof k === 'string' && /^[a-z]+-\d{4}$/.test(k) && Object.hasOwn(HOLIDAY_MAP, k.split('-')[0])))].slice(-60);
}

export function getCharmColors(keepsakes: readonly string[]): number[] {
  return keepsakes.map((k) => HOLIDAY_MAP[k.split('-')[0] as HolidayId].charm);
}

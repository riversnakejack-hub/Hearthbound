import { describe, expect, it } from 'vitest';
import { HOLIDAYS } from '../data/holidays';
import { getCharmColors, cleanKeepsakes, getEasterSunday, getHoliday, getHolidayPieces, rollHolidayGift } from './holidays';
import { createDefaultHousingState, sanitizeHousingState } from './housing';
import { createRng } from './rng';

const on = (y: number, m: number, d: number) => getHoliday(new Date(y, m - 1, d, 23, 30))?.key ?? null;

describe('Holidays', () => {
  it('finds Easter Sunday in any year', () => {
    const known: Array<[number, number, number]> = [[2024, 3, 31], [2025, 4, 20], [2026, 4, 5], [2027, 3, 28], [2028, 4, 16], [2038, 4, 25], [2285, 3, 22]];
    for (const [year, month, day] of known) expect(getEasterSunday(year), String(year)).toEqual({ month, day });
  });

  it('opens and closes on the right days, and keeps one Christmas in one piece over New Year', () => {
    expect([on(2026, 11, 30), on(2026, 12, 1), on(2026, 12, 31), on(2027, 1, 1), on(2027, 1, 6), on(2027, 1, 7)]).toEqual([null, 'christmas-2026', 'christmas-2026', 'christmas-2026', 'christmas-2026', null]);
    expect([on(2027, 3, 13), on(2027, 3, 14), on(2027, 3, 28), on(2027, 4, 4), on(2027, 4, 5)]).toEqual([null, 'easter-2027', 'easter-2027', 'easter-2027', null]);
    expect([on(2027, 10, 14), on(2027, 10, 15), on(2027, 11, 2), on(2027, 11, 3)]).toEqual([null, 'halloween-2027', 'halloween-2027', null]);
  });

  it('gives the whole set without doubles, then dust, and one charm a year', () => {
    const rng = createRng(5);
    const boss = { tier: 'actboss' as const, isDummy: false };
    for (const { id } of HOLIDAYS) {
      const set = getHolidayPieces(id);
      expect(set.length).toBeGreaterThan(3);
      let housing = createDefaultHousingState();
      for (let i = 0; i < set.length; i++) {
        const res = rollHolidayGift(housing, boss, { id, key: `${id}-2027` }, rng);
        expect(res.gift?.piece).toBeTruthy();
        expect(res.gift?.charm).toBe(i === 0);
        housing = res.housing;
      }
      expect(set.every((p) => housing.ownedFurniture.includes(p))).toBe(true);
      expect(new Set(housing.ownedFurniture).size).toBe(housing.ownedFurniture.length);
      const full = rollHolidayGift(housing, boss, { id, key: `${id}-2028` }, rng);
      expect(full.gift).toMatchObject({ piece: null, charm: true });
      expect(full.gift!.dust).toBeGreaterThan(0);
      expect(full.housing.keepsakes).toEqual([`${id}-2027`, `${id}-2028`]);
      expect(getCharmColors(full.housing.keepsakes!)).toHaveLength(2);
      // and it all comes back out of a save
      expect(sanitizeHousingState(JSON.parse(JSON.stringify(full.housing)))).toMatchObject({ keepsakes: full.housing.keepsakes, ownedFurniture: expect.arrayContaining(set) });
    }
  });

  it('gives nothing out of season or for a training dummy, and something within an evening in season', () => {
    const housing = createDefaultHousingState();
    const rng = createRng(9);
    expect(rollHolidayGift(housing, { tier: 'actboss' }, null, rng).housing).toBe(housing);
    expect(rollHolidayGift(housing, { tier: 'actboss', isDummy: true }, { id: 'easter', key: 'easter-2027' }, rng).gift).toBeNull();
    let gifts = 0;
    for (let i = 0; i < 1000; i++) if (rollHolidayGift(housing, { tier: 'normal' }, { id: 'easter', key: 'easter-2027' }, rng).gift) gifts++;
    expect(gifts).toBeGreaterThan(20);
    expect(gifts).toBeLessThan(65);
  });

  it('throws out keepsakes that make no sense', () => {
    expect(cleanKeepsakes(['easter-2027', 'easter-2027', 'toString-2027', 'easter-x', 7, null])).toEqual(['easter-2027']);
    expect(cleanKeepsakes('no')).toEqual([]);
  });
});

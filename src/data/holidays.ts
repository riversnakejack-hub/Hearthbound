import type { HolidayId, MobTier } from '../sim/types';

export interface HolidayDef {
  id: HolidayId;
  name: string;
  icon: string;
  /** What the foes are carrying. */
  gift: string;
  giftIcon: string;
  /** When it is, in words. */
  when: string;
  greeting: string;
  /** Its charm on the keepsake string. */
  charm: number;
}

export const HOLIDAYS: readonly HolidayDef[] = [
  { id: 'christmas', name: 'Christmas', icon: '🎄', gift: 'present', giftIcon: '🎁', when: '1 December to 6 January', greeting: 'Foes sometimes drop presents. Nobody asks where they got them.', charm: 0xc9483c },
  { id: 'easter', name: 'Easter', icon: '🐣', gift: 'hidden egg', giftIcon: '🥚', when: 'two weeks before Easter to one week after', greeting: 'Somebody hid eggs everywhere, and the foes keep finding them first.', charm: 0xf0c65a },
  { id: 'halloween', name: 'Halloween', icon: '🎃', gift: 'treat bag', giftIcon: '🍬', when: '15 October to 2 November', greeting: 'The foes went trick-or-treating. Take their treats.', charm: 0xe0813a },
];

export const HOLIDAY_MAP = Object.fromEntries(HOLIDAYS.map((h) => [h.id, h])) as Record<HolidayId, HolidayDef>;

/** How often a beaten foe has a gift on it. It always comes on top of the ordinary loot. */
export const GIFT_CHANCE: Record<MobTier, number> = { normal: 0.04, miniboss: 0.5, actboss: 1 };
/** What is in a gift once the whole set is home. */
export const GIFT_DUST = 6;

import type { HarborId, MaterialId, Vec2 } from '../sim/types';

/** What the storm left of Lanternkeep Harbor, and what it gives back once it stands again. */
export interface HarborDef {
  id: HarborId;
  name: string;
  icon: string;
  at: Vec2;
  size: number;
  cost: { timber: number; amber: number; dust: number };
  /** Lasting, in every act. */
  perk: string;
  before: string;
  after: string;
}

export const HARBOR: readonly HarborDef[] = [
  { id: 'fish_stall', name: 'The Fish Stall', icon: '🐟', at: { x: 235, y: 2160 }, size: 190, cost: { timber: 5, amber: 2, dust: 60 }, perk: 'Barnaby buys the fish you have too many of', before: 'The roof is in the sea. The sign says “FRE”.', after: '“FRESH! …It was always supposed to say fresh.”' },
  { id: 'bakery', name: 'The Gale Bakery', icon: '🥐', at: { x: 480, y: 2075 }, size: 215, cost: { timber: 8, amber: 4, dust: 110 }, perk: '+5% XP, because nobody learns on an empty stomach', before: 'The oven is fine. The rest of the bakery went to look for the roof.', after: 'The whole harbor smells of cinnamon. The gulls have formed a line.' },
  { id: 'boathouse', name: 'The Boathouse', icon: '⛵', at: { x: 255, y: 1130 }, size: 225, cost: { timber: 12, amber: 5, dust: 150 }, perk: 'Trips from the story board are over a fifth sooner', before: 'One boat, upside down, with somebody’s laundry on it.', after: 'They named the boat after you. They spelled it almost right.' },
  { id: 'pier_lamp', name: 'The Pier Lamp', icon: '🏮', at: { x: 440, y: 1285 }, size: 170, cost: { timber: 6, amber: 9, dust: 150 }, perk: 'You walk 12% faster while nothing is chasing you', before: 'It leans. It says it is resting.', after: 'Everybody finds the way home a little quicker now.' },
  { id: 'harbor_bell', name: 'The Harbor Bell', icon: '🔔', at: { x: 915, y: 1525 }, size: 190, cost: { timber: 10, amber: 14, dust: 220 }, perk: '+15% Magic Find', before: 'No rope, no clapper, one very proud pigeon.', after: 'It rings twice when something good washes up. It rings twice a lot.' },
];
export const HARBOR_MAP = Object.fromEntries(HARBOR.map((h) => [h.id, h])) as Record<HarborId, HarborDef>;

export const MATERIALS: Record<MaterialId, { name: string; icon: string }> = {
  timber: { name: 'Timber', icon: '🪵' },
  amber: { name: 'Sun-Amber', icon: '🔶' },
};

/** Spare fish above this many of a kind can be sold at the stall. */
export const KEEP_FISH = 4;

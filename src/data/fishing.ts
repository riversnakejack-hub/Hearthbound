import type { ActId, FishId, RodId } from '../sim/types';

export const MAX_FISHING_SKILL = 300;

/** What the water of an act asks for. Below it, fish get away now and then. */
export const WATER_LEVEL: Record<ActId, number> = { 1: 1, 2: 75, 3: 150 };
/** From here on an act has nothing more to teach. */
export const WATER_TEACHES_UNTIL: Record<ActId, number> = { 1: 120, 2: 210, 3: MAX_FISHING_SKILL };

export const FISHING_RANKS: ReadonlyArray<{ from: number; name: string; line: string }> = [
  { from: 1, name: 'Puddle Poker', line: 'The fish are not worried.' },
  { from: 50, name: 'Bank Sitter', line: 'You own a hat now, in spirit.' },
  { from: 100, name: 'River Reader', line: 'You can tell a trout from a stick. Mostly.' },
  { from: 150, name: 'Tide Listener', line: 'The sea says hello. You say hello back.' },
  { from: 225, name: 'Deep Whisperer', line: 'They have started telling their children about you.' },
  { from: 300, name: 'Old Friend of the Water', line: 'Barnaby asks YOU where they bite.' },
];

export interface RodDef {
  id: RodId;
  name: string;
  art: string;
  skill: number;
  price: number;
  /** Counts on top of the hero's own skill. */
  bonus: number;
  /** Shortens the wait for a bite. */
  waitMult: number;
  line: string;
  color: number;
}

export const RODS: readonly RodDef[] = [
  { id: 'bamboo', name: 'Bamboo Rod', art: 'bamboo_rod', skill: 1, price: 0, bonus: 0, waitMult: 1, line: 'Barnaby’s spare. It has seen things.', color: 0xa87442 },
  { id: 'brass', name: 'Brass-Reel Rod', art: 'brass_rod', skill: 60, price: 180, bonus: 20, waitMult: 0.85, line: 'The reel clicks when it is happy.', color: 0x8c3c2e },
  { id: 'amber', name: 'Amber Rod', art: 'amber_rod', skill: 150, price: 480, bonus: 45, waitMult: 0.7, line: 'The hook is a little lantern. Fish are curious.', color: 0x3c8c86 },
];
export const ROD_MAP = Object.fromEntries(RODS.map((r) => [r.id, r])) as Record<RodId, RodDef>;

export const BAIT = { name: 'Hattie’s crumbs', price: 15, casts: 12, waitMult: 0.65, rareMult: 1.5 } as const;

/** Barnaby hands over the hat he never lends, at this skill. */
export const HAT = { skill: 100, bonus: 10 } as const;

/** The one fish of an act that has a name of its own. It has to be pulled three times. */
export const LEGENDS: Record<ActId, { id: FishId; skill: number }> = {
  1: { id: 'old_whiskers', skill: 60 },
  2: { id: 'the_drowned_bell', skill: 130 },
  3: { id: 'captains_regret', skill: 220 },
};
export const LEGEND_PULLS = 3;

/** From here on Barnaby trusts the hero with a tank for the house. */
export const AQUARIUM_SKILL = 75;

/** Notes in bottles. Each is found once, then they begin again. */
export const BOTTLE_NOTES: readonly string[] = [
  '“If you are reading this, please return the bottle. It was not empty when I lost it.”',
  '“Dear whoever: the fish here are rude. Yours, a fish.”',
  '“Help! I am stuck on an island with one tree and eleven crabs. Actually it’s quite nice. Never mind.”',
  '“To do: 1. Write note. 2. Find bottle. 3. Stop throwing things in the creek.”',
  '“Barnaby, if it’s you again: I am NOT your pen friend.”',
  '“Recipe for happiness: one kettle, two cups. That’s all of it.”',
  '“My lighthouse keeper says the sea always writes back. So?”',
  '“I counted every wave today. There was one more than yesterday.”',
];

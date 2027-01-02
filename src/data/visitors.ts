import type { VisitorId } from '../sim/types';

export interface VisitorDef {
  id: VisitorId;
  name: string;
  icon: string;
  hello: string;
  thanks: string;
  /** Lives in the ruins, so only comes once the hero has been there. */
  act2?: true;
}

export const VISITORS: readonly VisitorDef[] = [
  { id: 'hattie', name: 'Hattie Crumb', icon: '👩‍🍳', hello: '“I was just passing. With an empty basket. By accident.”', thanks: '“Oh, that is going straight in a pie. Here, for your trouble.”' },
  { id: 'barnaby', name: 'Barnaby Reed', icon: '🎣', hello: '“The fish are asleep, so I came here.”', thanks: '“Better than a trout. Do not tell the trout.”' },
  { id: 'pemberton', name: 'Pemberton', icon: '🎩', hello: '“A charming home. I have already guessed its price.”', thanks: '“Delightful. I shall pay, just this once.”' },
  { id: 'rowan', name: 'Kettle-Keeper Rowan', icon: '🫖', hello: '“I brought the gossip. You bring the rest.”', thanks: '“You have made an old kettle-keeper very happy.”' },
  { id: 'orin', act2: true, name: 'Tinker-Smith Orin', icon: '🔨', hello: '“Your door squeaked. I fixed it. Now it hums.”', thanks: '“Well made! I only want to take it apart a little.”' },
  { id: 'wren', act2: true, name: 'Wren', icon: '🧭', hello: '“I got lost on purpose, and here I am.”', thanks: '“This goes on my map, with a heart next to it.”' },
];

export const VISITOR_MAP = Object.fromEntries(VISITORS.map((v) => [v.id, v])) as Record<VisitorId, VisitorDef>;

/** So many foes beaten, and somebody will be waiting at home. */
export const KILLS_PER_VISIT = 40;
export const VISITOR_POS = { x: 820, y: 330 } as const;
export const WISH_REWARD = { dust: 30, seeds: 3 } as const;
/** The guest book comes with this many granted wishes. */
export const GUEST_BOOK_VISITS = 3;

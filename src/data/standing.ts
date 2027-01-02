import type { FurnitureId } from '../sim/types';

/** What the camp thinks of you. Goes up with everything done for somebody else, and never down. */
export const STANDING_FOR = { job: 2, hardJob: 5, hunt: 4, order: 2, favor: 1, trip: 1, gift: 1 } as const;
export type Kindness = keyof typeof STANDING_FOR;

export interface StandingGift {
  dust?: number;
  keepsakes?: number;
  key?: 'brass' | 'royal';
  furniture?: FurnitureId;
}

export interface StandingStep {
  need: number;
  name: string;
  /** What changes for good, or what somebody presses into your hands. */
  text: string;
  gift?: StandingGift;
}

export const STANDING_STEPS: readonly StandingStep[] = [
  { need: 6, name: 'Familiar Face', text: '★ Hard jobs start to show up on the board' },
  { need: 16, name: 'Good Neighbor', text: '120 Dust, 2 🎗️ Keepsakes and a brass key', gift: { dust: 120, keepsakes: 2, key: 'brass' } },
  { need: 32, name: 'Trusted Hand', text: 'A fourth job on the board' },
  { need: 54, name: 'Friend of the Fire', text: 'Every job pays 20% more Dust' },
  { need: 82, name: 'Always Welcome', text: '3 🎗️ Keepsakes and a royal key', gift: { keepsakes: 3, key: 'royal' } },
  { need: 116, name: 'One of Us', text: 'The Camp Banner, for your house', gift: { furniture: 'camp_banner' } },
  { need: 156, name: 'Pillar of the Camp', text: 'Every job pays 40% more Dust' },
  { need: 200, name: 'Talk of Three Acts', text: '5 🎗️ Keepsakes, 400 Dust and a title', gift: { keepsakes: 5, dust: 400 } },
];

/** A better hunter gets more for it, and at last a second poster on every run. */
export const HUNTER = { perRank: 3, ranks: 5, dustPerRank: 0.15, secondPosterAt: 3 } as const;

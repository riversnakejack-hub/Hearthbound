import type { TeaId, WorldTier } from './types';

export interface ShownParts {
  /** The four cups of the campfire kettle. */
  kettle: boolean;
  tiers: boolean;
  nightfall: boolean;
}

/** A new hero sees only what matters yet. The rest joins a few levels later, and what is in use never hides. */
export const getShownParts = (now: { level: number; worldTier: WorldTier; tea: TeaId; isNight: boolean; act1Completed: boolean }): ShownParts => ({
  kettle: now.level >= 3 || now.act1Completed || now.tea !== 'pine_classic',
  tiers: now.level >= 3 || now.act1Completed || now.worldTier !== 'cozy',
  nightfall: now.level >= 5 || now.act1Completed || now.isNight,
});

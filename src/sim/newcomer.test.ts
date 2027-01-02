import { expect, it } from 'vitest';
import { getShownParts } from './newcomer';
import { createDefaultSaveState } from './save';

const NEW = { level: 1, worldTier: 'cozy' as const, tea: createDefaultSaveState().activeTea, isNight: false, act1Completed: false };

it('keeps a new hero\'s screen calm and brings the rest in by level', () => {
  expect(getShownParts(NEW)).toEqual({ kettle: false, tiers: false, nightfall: false });
  expect(getShownParts({ ...NEW, level: 3 })).toEqual({ kettle: true, tiers: true, nightfall: false });
  expect(getShownParts({ ...NEW, level: 5 }).nightfall).toBe(true);
});

it('never hides what is in use, or anything from a hero who starts over after Act 1', () => {
  expect(getShownParts({ ...NEW, worldTier: 'heroic' }).tiers).toBe(true);
  expect(getShownParts({ ...NEW, isNight: true }).nightfall).toBe(true);
  expect(getShownParts({ ...NEW, act1Completed: true })).toEqual({ kettle: true, tiers: true, nightfall: true });
});

import type { FinaleBeatId } from '../sim/types';

/** Rowan's fireside lines, shown one at a time and advanced by the player. */
export const FINALE_ROWAN_LINES: Partial<Record<FinaleBeatId, string>> = {
  rowan_thanks: '“Hear that? …No, nor do I. First quiet night this wood has had in years. Sit down, traveler. The kettle’s on.”',
  rowan_worry: '“Every lantern on the road just lit itself, though. They only do that when something calls to them.”',
  rowan_bell: '“That’s the Bellkeeper’s bell. It sank with the old ruins before I was born… so who’s down there ringing it?”',
};

/** Unspoken narration over the scene. */
export const FINALE_CAPTIONS: Partial<Record<FinaleBeatId, string>> = {
  lanterns: 'One by one, the road lanterns wake.',
  bell: 'Far to the east, beneath the water, a bell tolls.',
};

export const FINALE_CARD = {
  crest: 'Act 1 Complete',
  title: 'Misty Pinewood is quiet again',
  nextLabel: 'The bell is calling',
  nextTitle: 'Act 2: Sunken Lantern Ruins',
  continueButton: 'Continue to Act 2',
  farmButton: 'Keep farming Act 1',
  /** Act 2's first foes are level 11; below this a hero does better with another Act 1 run. */
  act2ReadyLevel: 10,
  notReadyHint: 'Foes in Act 2 start at level 11. Another run or two of Act 1 first will make it a fairer fight.',
  farmHint: 'Farming starts a fresh run with new foes and loot. You can sail to Act 2 anytime from Acts (M).',
} as const;

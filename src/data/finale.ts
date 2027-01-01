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
  nextLabel: 'Coming next',
  nextTitle: 'Act 2: Sunken Lantern Ruins',
  button: 'Stay by the fire',
} as const;

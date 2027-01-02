export type AskId = 'quick' | 'fair' | 'dear';

/** How much to ask. Patience pays, and playing pays more. */
export const ASKS: ReadonlyArray<{ id: AskId; icon: string; name: string; minutes: number; mult: number }> = [
  { id: 'quick', icon: '🏷️', name: 'A bargain', minutes: 10, mult: 1.5 },
  { id: 'fair', icon: '⚖️', name: 'A fair price', minutes: 60, mult: 2.2 },
  { id: 'dear', icon: '💰', name: 'A cheeky price', minutes: 360, mult: 3.2 },
];
export const ASK_MAP = Object.fromEntries(ASKS.map((a) => [a.id, a])) as Record<AskId, (typeof ASKS)[number]>;
export const STALL_SLOTS = 4;
/** Word gets around: every foe beaten brings a buyer this much closer. */
export const KILL_SPEEDS_SEC = 30;
/** Somebody who came looking for exactly this pays more than anybody. */
export const WISH_MULT = 4.5;

export const BUYERS: ReadonlyArray<{ name: string; said: string }> = [
  { name: 'A badger in a waistcoat', said: '“For a friend. The friend is me.”' },
  { name: 'Two geese', said: 'They argued about the size and then paid in exact change.' },
  { name: 'The ferryman’s aunt', said: '“My nephew never writes. I shall hit him with this.”' },
  { name: 'A very small knight', said: 'He wore it out of the camp, on his head, whatever it was.' },
  { name: 'A traveling clock', said: 'It ticked twice, which seemed to mean yes.' },
  { name: 'Somebody’s grandmother', said: '“They don’t make them like this anymore.” You found it an hour ago.' },
  { name: 'A moth collector', said: '“No, I am a moth. I collect.”' },
  { name: 'A shy hermit crab', said: 'It left the money and a pearl button and ran.' },
  { name: 'The lamplighter', said: '“This will look well above the stove.”' },
  { name: 'A bear on holiday', said: 'He asked for a bag. He has paws.' },
];
/** People with something particular in mind. */
export const WISHERS: ReadonlyArray<{ name: string; asks: string }> = [
  { name: 'Aunt Posy', asks: 'My niece starts adventuring on Monday.' },
  { name: 'The mill mice', asks: 'We are putting on a play. It needs a hero.' },
  { name: 'A retired pirate', asks: 'I miss the clanking.' },
  { name: 'The Gale baker', asks: 'Something to scare the gulls with.' },
  { name: 'A young owl', asks: 'I would like to look dangerous, please.' },
  { name: 'Madame Thistle', asks: 'For the window. It must catch the light.' },
];

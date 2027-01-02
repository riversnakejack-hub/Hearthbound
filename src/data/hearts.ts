import type { HeartId, SeedId } from '../sim/types';

/** What the camp folk love from the garden, and what they tell once they know you better. */
export const HEARTS: Record<HeartId, { likes: SeedId; stories: readonly [string, string, string, string, string] }> = {
  cook: {
    likes: 'golden_truffle',
    stories: [
      '“For me? Nobody cooks for the cook. …It’s raw. I’ll allow it.”',
      '“My grandmother had a pot so big that we lived in it one winter. Cozy. Smelled of onions.”',
      '“The slime, you know? It wasn’t so bad. It hummed.”',
      '“I left the big city kitchens because nobody there ever said thank you. You say it with your mouth full. Even better.”',
      '“I wrote down your favorite. Page one. Nobody ever got page one.”',
    ],
  },
  fisher: {
    likes: 'moon_mint',
    stories: [
      '“Mint. Keeps the hands from smelling of fish. …It doesn’t. But thank you.”',
      '“I had a brother who talked. I fished to get some quiet. Now I mostly fish to tell him about it.”',
      '“Old Whiskers and I have met four times. He always looks disappointed.”',
      '“When the thorns had me, I whistled, so I wouldn’t shout. You came because of the whistling, didn’t you?”',
      '“There are two stools at the water. I only ever needed one. Think about that.”',
    ],
  },
  peddler: {
    likes: 'sunpetal',
    stories: [
      '“A gift? What’s the catch? …There is no catch. I need to sit down.”',
      '“I once sold the same hat nine times. It kept coming back. I think it liked me.”',
      '“My first stall was a wheelbarrow. My second was also a wheelbarrow, but painted.”',
      '“The mice write to me. The spelling is dreadful and the prices are fair.”',
      '“I’d give you a discount, but you would worry. So I’ll tell you this instead: you’re the only one I don’t count the change for.”',
    ],
  },
};
export const HEART_IDS = Object.keys(HEARTS) as HeartId[];
export const MOST_HEARTS = 5;
export const HEART_DUST = 12;

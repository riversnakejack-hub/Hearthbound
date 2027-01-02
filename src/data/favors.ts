import type { ActId, FavorId, Vec2 } from '../sim/types';

/** Somebody on the road with one small problem. Every one of them plays differently. */
export interface FavorDef {
  id: FavorId;
  who: string;
  icon: string;
  title: string;
  /** What they say when the hero walks up. */
  ask: string;
  /** The rules, in one line. */
  how: string;
  thanks: string;
  /** Kind words after a miss. The hero may try again at once. */
  missed: string;
  /** When they have met before. */
  again: string;
  /** What they say by the campfire, once they are a friend. */
  visit: string;
}

export const FAVORS: readonly FavorDef[] = [
  {
    id: 'kite', who: 'Burr', icon: '🪁', title: 'A Kite with Opinions',
    ask: '“My kite’s not lost. It’s right there. It just won’t come DOWN.”',
    how: 'Stand where the string is about to dip. Three good grabs bring it in.',
    thanks: '“You did it! I’m going to tie it to something heavier. Like you.”',
    missed: '“It does that. It thinks it’s funny.”',
    again: '“Hello! …It did it again.”',
    visit: '“I brought the kite. It promised to behave.”',
  },
  {
    id: 'egg', who: 'Mrs. Plume', icon: '🥚', title: 'Handle with Feathers',
    ask: '“One egg, one nest, and me with a bad foot. You look careful. Are you careful?”',
    how: 'Carry the egg to the nest. Hits crack it, and so does too much hopping.',
    thanks: '“Not a yolk out of place! Well. Hardly a yolk.”',
    missed: '“That’s breakfast, then. I have another. I always have another.”',
    again: '“You again! Good hands. I told the others about your hands.”',
    visit: '“They hatched! All of them are named after you. It’s very confusing.”',
  },
  {
    id: 'riddle', who: 'Old Nettle', icon: '🫖', title: 'Two Pots Are Lying',
    ask: '“I hid your present under one of my pots. The pots talk. I never taught them manners.”',
    how: 'Only ONE pot tells the truth. Read all three, then press E at the right pot.',
    thanks: '“Ha! Most people just kick all three.”',
    missed: '“Soot! Never mind, I’ll hide it again.”',
    again: '“Ah, the clever one. I’ve been talking to the pots.”',
    visit: '“I left the pots at home. They argue.”',
  },
  {
    id: 'fireflies', who: 'Wick', icon: '🫙', title: 'Be a Tree',
    ask: '“They won’t come to me. I’m too excited! You have to be a tree. Can you be a tree?”',
    how: 'Walk near the fireflies, then stand quite still. Five have to come to you.',
    thanks: '“You are the BEST tree.”',
    missed: '“Trees don’t run!”',
    again: '“It’s the tree! Everybody, it’s the tree!”',
    visit: '“I let them all go again. They followed me here anyway.”',
  },
  {
    id: 'bird', who: 'Button', icon: '🐦', title: 'Follow That Robin',
    ask: 'A robin with a brass button in its beak looks at you, hops twice, and looks again.',
    how: 'Follow the robin. It waits for you, and it knows something.',
    thanks: 'The robin taps the ground, very pleased with itself. Something is buried here!',
    missed: 'The robin gives you a long look and starts again.',
    again: 'The robin knows you. It is already hopping.',
    visit: 'The robin sits by the kettle as if it paid rent.',
  },
  {
    id: 'pinecones', who: 'Tumble', icon: '🌰', title: 'Practice, Practice',
    ask: '“I’m learning to juggle! Would you stand there? No, THERE. It’s going very badly.”',
    how: 'Dodge the pinecones. They only bonk, but he is counting.',
    thanks: '“You’re so good at not being hit! I’m so good at missing!”',
    missed: '“Sorry! Sorry. Sorry! Again?”',
    again: '“I got better! It’s worse now!”',
    visit: '“Watch this! …Don’t watch that. Watch THIS!”',
  },
  {
    id: 'quarrel', who: 'Two Toads', icon: '🐸', title: 'Whose Is It?',
    ask: '“It’s MINE.” “It’s MINE.” They both look at you, which is never good.',
    how: 'Look at the thing and listen to both. Press E at the toad it belongs to.',
    thanks: '“Ha! …I mean: thank you.” The other toad finds something interesting to look at, far away.',
    missed: '“Yes! It’s… mine. Obviously.” He hurries off. The other toad sighs: “He needed it more, I suppose.”',
    again: '“Oh good, it’s the fair one.” “It’s MINE again.”',
    visit: '“We share it now.” “On Tuesdays.”',
  },
];

export const FAVOR_MAP = Object.fromEntries(FAVORS.map((f) => [f.id, f])) as Record<FavorId, FavorDef>;

export interface QuarrelCase {
  thing: string;
  /** What anybody can see on it. */
  clue: string;
  /** What each of them says. The first is the owner; the game shuffles who stands where. */
  owner: string;
  other: string;
}

export const QUARRELS: readonly QuarrelCase[] = [
  { thing: 'an umbrella', clue: 'The handle has small tooth marks.', owner: '“I chew when I’m nervous. I’m nervous a lot.”', other: '“It’s as good as new! I take care of my things.”' },
  { thing: 'a left boot', clue: 'There is sand in it, and a shell.', owner: '“I lost it at the seaside. I was crying. I cry at the sea.”', other: '“I lost it in the woods. This morning. In the woods.”' },
  { thing: 'a fiddle', clue: 'One string is a shoelace.', owner: '“It only plays one song right. The sad one.”', other: '“Perfect pitch! All four strings straight from the shop.”' },
  { thing: 'a cook book', clue: 'Only the page about pancakes is dirty.', owner: '“I make one thing. I make it very well.”', other: '“I have cooked every soup in there. Twice.”' },
  { thing: 'a pair of spectacles', clue: 'They are very, very thick.', owner: '“Is somebody there? Are you a bush?”', other: '“I read the small sign on that far hill with them.”' },
  { thing: 'a tiny coat', clue: 'The pockets are full of crumbs.', owner: '“It’s for my mouse. He’s a messy eater.”', other: '“It’s mine. It shrank. I never eat.”' },
];

/** Open ground beside the roads, clear of packs, rocks, quests and the wilds' own spots. The first two are near home. */
export const FAVOR_SPOTS: Record<ActId, readonly Vec2[]> = {
  1: [
    { x: 660, y: 1530 }, { x: 510, y: 630 }, { x: 1920, y: 1410 }, { x: 1950, y: 2730 }, { x: 2010, y: 720 },
    { x: 1470, y: 1440 }, { x: 1440, y: 2130 }, { x: 720, y: 2430 }, { x: 2100, y: 1950 }, { x: 2610, y: 1920 },
  ],
  2: [
    { x: 900, y: 1230 }, { x: 960, y: 1740 }, { x: 3150, y: 2220 }, { x: 2640, y: 2040 }, { x: 1830, y: 3750 },
    { x: 2700, y: 2730 }, { x: 2340, y: 1680 }, { x: 1560, y: 1800 }, { x: 1800, y: 510 }, { x: 2040, y: 1110 },
  ],
  3: [
    { x: 930, y: 2040 }, { x: 690, y: 1230 }, { x: 2610, y: 2160 }, { x: 2100, y: 810 }, { x: 1500, y: 2700 },
    { x: 3120, y: 2460 }, { x: 1830, y: 2190 }, { x: 1140, y: 690 }, { x: 1290, y: 1800 }, { x: 810, y: 2460 },
  ],
};

export const FAVORS_PER_RUN = 3;
/** Helped this often, they come by the camp. */
export const FRIEND_AT = 3;
/** A favor done counts as this many foes toward opening the act's gate. */
export const FAVOR_GATE_FOES = 5;

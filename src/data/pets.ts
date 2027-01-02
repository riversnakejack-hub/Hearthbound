import type { ActId, FishId, MobKind, PetId, SeedId, Vec2 } from '../sim/types';

/** A small foe that would much rather be a friend. */
export interface PetDef {
  id: PetId;
  name: string;
  /** What kind it is, for the page before it has a name. */
  kind: string;
  icon: string;
  act: ActId;
  /** It gets curious about the hero after this many of its bigger relatives. */
  after: { kinds: readonly MobKind[]; count: number; who: string };
  /** What it cannot say no to. Three of them, and it stays. */
  treat: { fish: FishId } | { crop: SeedId };
  /** Floats instead of hopping along. */
  floats?: true;
  shy: string;
  friend: string;
}

export const TREATS_NEEDED = 3;
/** Foes beaten together between two little finds. */
export const PET_FIND_EVERY = 35;

export const PETS: readonly PetDef[] = [
  { id: 'slimeling', name: 'Blup', kind: 'A very small slime', icon: '🟢', act: 1, after: { kinds: ['moss_slime'], count: 25, who: 'Moss Slimes' }, treat: { crop: 'sunpetal' }, shy: 'It hides behind a leaf. The leaf is on its head.', friend: 'Blup has decided you are also a slime, just a tall one.' },
  { id: 'lantern_wisp', name: 'Glim', kind: 'A small light', icon: '🔥', act: 1, after: { kinds: ['lantern_wisp'], count: 20, who: 'Lantern Wisps' }, treat: { crop: 'moon_mint' }, floats: true, shy: 'It goes out when you look at it, and comes back when you do not.', friend: 'Glim lights the way, mostly the way to snacks.' },
  { id: 'badger_kit', name: 'Biscuit', kind: 'A badger, small size', icon: '🦡', act: 1, after: { kinds: ['honey_badger'], count: 2, who: 'the Honey Badger' }, treat: { fish: 'speckled_trout' }, shy: 'It growls. It sounds like a teapot.', friend: 'Her mother knows. Her mother is watching.' },
  { id: 'hatchling', name: 'Maraca', kind: 'Somebody’s rattle', icon: '🐍', act: 1, after: { kinds: ['rattling_hatchling', 'pine_viper'], count: 20, who: 'Vipers and Hatchlings' }, treat: { fish: 'puddle_minnow' }, shy: 'It rattles to sound dangerous. It is off the beat.', friend: 'Maraca has one song. You will get to know it.' },
  { id: 'mill_mouse', name: 'Crouton', kind: 'A mouse without a job', icon: '🐭', act: 1, after: { kinds: ['mill_mouse'], count: 20, who: 'Flour Mice' }, treat: { crop: 'ember_pepper' }, shy: 'It was told not to talk to you. It is waving, though.', friend: 'Crouton has left the cheese business for good.' },
  { id: 'tidepool_jelly', name: 'Wobble', kind: 'A wobbling bubble', icon: '🪼', act: 3, after: { kinds: ['tidepool_jelly'], count: 15, who: 'Tidepool Jellies' }, treat: { fish: 'sunny_sardine' }, floats: true, shy: 'It floats closer. Then it remembers you have a sword.', friend: 'Wobble hugs everybody. Say thank you, and put something on it.' },
  { id: 'hermit_crab', name: 'Lodger', kind: 'A shell with eyes', icon: '🦀', act: 3, after: { kinds: ['coral_hermit_crab'], count: 15, who: 'Hull-Shell Crabs' }, treat: { crop: 'iron_root' }, shy: 'The shell walks one step nearer and pretends it did not.', friend: 'Lodger is looking for something bigger. He likes your helmet.' },
  { id: 'saltglass_gull', name: 'Chips', kind: 'A gull with plans', icon: '🐦', act: 3, after: { kinds: ['saltglass_gull'], count: 15, who: 'Saltglass Gulls' }, treat: { fish: 'harbor_mackerel' }, floats: true, shy: 'It is not looking at your lunch. It is looking NEAR your lunch.', friend: 'Chips brings you things. Some of them were yours.' },
];
export const PET_MAP = Object.fromEntries(PETS.map((p) => [p.id, p])) as Record<PetId, PetDef>;

/** Where the next shy one sits, a little away from the fire. */
export const PET_SPOTS: Record<ActId, Vec2> = { 1: { x: 395, y: 1222 }, 2: { x: 545, y: 1605 }, 3: { x: 345, y: 1790 } };

/** Promises made at the old shrine. Each makes the road harder, and the road pays for it. */
export type VowId = 'heavy' | 'thick' | 'slow' | 'dry' | 'stiff' | 'cold' | 'bare' | 'last';
export type VowRanks = Partial<Record<VowId, number>>;
export type ShelfId = 'first_light' | 'bark_and_bone' | 'long_walk' | 'empty_pantry' | 'plain_clothes' | 'every_lantern';

export interface VowDef {
  id: VowId;
  icon: string;
  name: string;
  /** What each rank adds. */
  text: string;
  maxRank: number;
  /** Lanterns per rank. */
  lanterns: number;
}

export const VOWS: readonly VowDef[] = [
  { id: 'heavy', icon: '🌑', name: 'Heavy Shadows', text: 'Foes hit 15% harder', maxRank: 3, lanterns: 1 },
  { id: 'thick', icon: '🪵', name: 'Thick Hides', text: 'Foes have 20% more health', maxRank: 3, lanterns: 1 },
  { id: 'slow', icon: '🕯️', name: 'Slow Embers', text: '10% less Haste', maxRank: 2, lanterns: 1 },
  { id: 'dry', icon: '🧪', name: 'Dry Flask', text: 'One sip less in your flask', maxRank: 2, lanterns: 1 },
  { id: 'stiff', icon: '🥾', name: 'Stiff Boots', text: 'Your hop takes 25% longer to come back', maxRank: 2, lanterns: 1 },
  { id: 'cold', icon: '🍲', name: 'Cold Kitchen', text: 'Dishes, teas and broths do nothing', maxRank: 1, lanterns: 1 },
  { id: 'bare', icon: '🧥', name: 'Plain Clothes', text: 'Powers of epics, sets, runes and named rares sleep', maxRank: 1, lanterns: 2 },
  { id: 'last', icon: '🏮', name: 'The Last Lantern', text: 'Fall once, and the vows go out', maxRank: 1, lanterns: 2 },
];
export const VOW_MAP = Object.fromEntries(VOWS.map((v) => [v.id, v])) as Record<VowId, VowDef>;
export const MOST_LANTERNS = VOWS.reduce((sum, v) => sum + v.maxRank * v.lanterns, 0);

/** What every lantern is worth while it burns. */
export const PER_LANTERN = { magicFind: 0.06, xp: 0.03, dust: 10 };

/** Ready-made challenges. They stay on the shelf until somebody does them, in any act. */
export const VOW_SHELF: ReadonlyArray<{ id: ShelfId; name: string; text: string; vows: VowRanks }> = [
  { id: 'first_light', name: 'First Light', text: 'For a first evening at the shrine.', vows: { heavy: 1, stiff: 1 } },
  { id: 'bark_and_bone', name: 'Bark and Bone', text: 'Everything takes its time, you included.', vows: { thick: 2, slow: 1 } },
  { id: 'empty_pantry', name: 'Empty Pantry', text: 'Nobody cooked. Somebody is annoyed about it.', vows: { cold: 1, dry: 1, heavy: 1 } },
  { id: 'plain_clothes', name: 'Just a Cloak', text: 'No tricks but your own.', vows: { bare: 1, cold: 1, slow: 1 } },
  { id: 'long_walk', name: 'A Long Walk Home', text: 'Two sips short, and no second try.', vows: { dry: 2, last: 1, heavy: 2 } },
  { id: 'every_lantern', name: 'Every Lantern', text: 'Rowan says nobody has ever done it.', vows: { heavy: 3, thick: 3, slow: 2, dry: 2, stiff: 2, cold: 1, bare: 1, last: 1 } },
];
export const SHELF_GIFT = { keepsakes: 2, dust: 40 };

import type { ActId } from '../sim/types';

export interface TreasureSpot {
  id: string;
  x: number;
  y: number;
  hint: string;
}

/** Quiet corners between the zones, so a map is a reason to go where nothing else sends you. */
export const TREASURE_SPOTS: Record<ActId, readonly TreasureSpot[]> = {
  1: [
    { id: 't1-corner', x: 190, y: 215, hint: 'Up in the north-west corner, where the map-maker ran out of paper.' },
    { id: 't1-lamps', x: 554, y: 273, hint: 'North-west of the Lantern Outskirts, past the last lamp anyone bothered to light.' },
    { id: 't1-halfway', x: 641, y: 1961, hint: 'South of the campfire, halfway to Moonmoss Hollow. Count your steps, then ignore them.' },
    { id: 't1-causeway', x: 1914, y: 795, hint: 'North-west of the Serpent’s Causeway, well out of hissing range.' },
    { id: 't1-between', x: 1729, y: 2422, hint: 'Between the mushrooms and the mill. Closer to the mill, if you trust the handwriting.' },
    { id: 't1-moonmoss', x: 1115, y: 3040, hint: 'South-east of Moonmoss Hollow, at the very bottom of the wood.' },
    { id: 't1-fence', x: 3188, y: 2715, hint: 'East of the Old Mill, beyond the field nobody ploughs.' },
    { id: 't1-ridge', x: 3172, y: 330, hint: 'The far north-east, behind the serpent’s back.' },
  ],
  2: [
    { id: 't2-pier', x: 325, y: 2139, hint: 'South of the Dry Pier, along the shore. Smells of fish, looks like a good hiding place.' },
    { id: 't2-causeway', x: 1002, y: 425, hint: 'North-west of the Drowned Causeway, above the tide line.' },
    { id: 't2-cloister', x: 2910, y: 170, hint: 'North-east of the Moss-Choked Cloister, as far up as the ground goes.' },
    { id: 't2-middle', x: 2252, y: 1362, hint: 'South of the cloister, on the way down to the mire.' },
    { id: 't2-market', x: 1388, y: 2993, hint: 'North of the Lily Market, where the traders counted their takings.' },
    { id: 't2-gardens', x: 1952, y: 3335, hint: 'Halfway between the Lily Market and the Glass Gardens.' },
    { id: 't2-wall', x: 3730, y: 2890, hint: 'East of the Glass Gardens, on the wrong side of the garden wall.' },
    { id: 't2-belfry', x: 4139, y: 2476, hint: 'South of the Belfry, where the bell is only just too loud.' },
  ],
  3: [
    { id: 't3-jetty', x: 440, y: 2240, hint: 'Straight south of Lanternkeep Harbor, under dried coils of kelp.' },
    { id: 't3-shallows', x: 1880, y: 190, hint: 'On Gull Rock, out in the sea north of the piers. You can walk there, but not at high tide.' },
    { id: 't3-cliffs', x: 2960, y: 560, hint: 'On the north shore past the Old Signal Tower, where the gulls go to argue.' },
    { id: 't3-cove', x: 2150, y: 2560, hint: 'On Shipwreck Reef, a few steps below a rib of the old hull.' },
    { id: 't3-promenade', x: 3560, y: 2380, hint: 'Far south of the Lighthouse Causeway, out on the empty dunes.' },
    { id: 't3-headland', x: 3460, y: 740, hint: 'On the north-east headland, with the great sea-wall on your right.' },
  ],
};

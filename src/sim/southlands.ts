import type { ChestNode, HerbNode, MobEntity, RoadLantern, Vec2 } from './types';
import { mobBase } from './world';

/** The southern half of Misty Pinewood: Moonmoss Hollow, the Old Mill, and the road that loops back to the Causeway. */

export const MILL_POS: Vec2 = { x: 2240, y: 2560 };
/** Hangs over the creek on the mill's west side. */
export const MILL_WHEEL_POS: Vec2 = { x: 2098, y: 2575 };
export const SCARECROW_POS: Vec2 = { x: 2735, y: 2810 };

export function createSouthlandMobs(): MobEntity[] {
  return [
    // === ZONE 1D: MOONMOSS HOLLOW (Lv 4–5) ===
    // North edge, where the trail comes down from Bramblewood
    mobBase('moon-puff-1', 'spore_puffcap', 'normal', 'Moonmoss Puffcap', 4, 1000, 2370, 150, 0.42),
    mobBase('moon-puff-2', 'spore_puffcap', 'normal', 'Moonmoss Puffcap', 4, 1085, 2425, 150, 0.42),
    mobBase('moon-owl-1', 'dusk_owl', 'normal', 'Dusk Owl', 4, 1110, 2345, 138, 0.42),
    // Under the tall caps in the west
    mobBase('moon-puff-3', 'spore_puffcap', 'normal', 'Glowing Puffcap', 4, 510, 2690, 155, 0.43),
    mobBase('moon-puff-4', 'spore_puffcap', 'normal', 'Glowing Puffcap', 5, 585, 2760, 165, 0.44),
    mobBase('moon-hedge-1', 'thistle_hedgehog', 'normal', 'Thistle Hedgehog', 4, 490, 2790, 160, 0.41),
    // The fairy ring in the south
    mobBase('moon-hedge-2', 'thistle_hedgehog', 'normal', 'Thistle Hedgehog', 5, 840, 2920, 170, 0.42),
    mobBase('moon-hedge-3', 'thistle_hedgehog', 'normal', 'Thistle Hedgehog', 5, 925, 2975, 170, 0.42),
    mobBase('moon-owl-2', 'dusk_owl', 'normal', 'Dusk Owl', 5, 915, 2875, 150, 0.42),
    // Roosting in the east
    mobBase('moon-owl-3', 'dusk_owl', 'normal', 'Moonlit Owl', 5, 1120, 2650, 152, 0.43),
    mobBase('moon-owl-4', 'dusk_owl', 'normal', 'Moonlit Owl', 5, 1195, 2710, 152, 0.43),
    mobBase('moon-puff-5', 'spore_puffcap', 'normal', 'Glowing Puffcap', 5, 1120, 2760, 165, 0.44),
    // On the road to the mill bridge
    mobBase('road-boar-1', 'bramble_boar', 'normal', 'Road Boar', 5, 1560, 2790, 175, 0.45),
    mobBase('road-hedge-1', 'thistle_hedgehog', 'normal', 'Roadside Hedgehog', 5, 1640, 2850, 172, 0.42),
    mobBase('road-wisp-1', 'lantern_wisp', 'normal', 'Roadside Wisp', 5, 1650, 2765, 158, 0.42),

    // === ZONE 1E: THE OLD MILL (Lv 5–6) ===
    // The mill yard
    mobBase('mill-hedge-1', 'thistle_hedgehog', 'normal', 'Millyard Hedgehog', 5, 2370, 2850, 176, 0.43),
    mobBase('mill-hedge-2', 'thistle_hedgehog', 'normal', 'Millyard Hedgehog', 6, 2450, 2895, 186, 0.43),
    mobBase('mill-owl-1', 'dusk_owl', 'normal', 'Barn Owl', 5, 2445, 2815, 162, 0.43),
    // Helping themselves to the wheat
    mobBase('mill-mouse-1', 'mill_mouse', 'normal', 'Flour Mouse', 5, 2670, 2640, 120, 0.37),
    mobBase('mill-mouse-2', 'mill_mouse', 'normal', 'Flour Mouse', 5, 2735, 2690, 120, 0.37),
    mobBase('mill-mouse-3', 'mill_mouse', 'normal', 'Flour Mouse', 5, 2655, 2715, 120, 0.37),
    mobBase('mill-mouse-4', 'mill_mouse', 'normal', 'Fat Flour Mouse', 6, 2740, 2620, 150, 0.42),
    // Damp corner behind the field
    mobBase('mill-puff-1', 'spore_puffcap', 'normal', 'Damp Puffcap', 6, 2560, 3010, 182, 0.44),
    mobBase('mill-puff-2', 'spore_puffcap', 'normal', 'Damp Puffcap', 6, 2640, 3045, 182, 0.44),
    mobBase('mill-hedge-3', 'thistle_hedgehog', 'normal', 'Millyard Hedgehog', 6, 2650, 2970, 186, 0.43),

    // === THE NORTH ROAD, back up to Serpent's Causeway (Lv 6) ===
    mobBase('north-owl-1', 'dusk_owl', 'normal', 'Elder Dusk Owl', 6, 2330, 2130, 172, 0.44),
    mobBase('north-owl-2', 'dusk_owl', 'normal', 'Elder Dusk Owl', 6, 2420, 2175, 172, 0.44),
    mobBase('north-viper-1', 'pine_viper', 'normal', 'Roadside Viper', 6, 2325, 2215, 178, 0.44),
    mobBase('north-hedge-1', 'thistle_hedgehog', 'normal', 'Old Thistleback', 6, 2270, 1690, 190, 0.44),
    mobBase('north-boar-1', 'bramble_boar', 'normal', 'Causeway Boar', 6, 2360, 1725, 190, 0.46),
    mobBase('north-hedge-2', 'thistle_hedgehog', 'normal', 'Old Thistleback', 6, 2340, 1630, 190, 0.44),
  ];
}

export function createSouthlandHerbs(): HerbNode[] {
  return [
    { id: 'herb-8', x: 620, y: 2880, available: true, respawnTimer: 0 },
    { id: 'herb-9', x: 905, y: 2600, available: true, respawnTimer: 0 },
    { id: 'herb-10', x: 1400, y: 2800, available: true, respawnTimer: 0 },
    { id: 'herb-11', x: 2590, y: 2850, available: true, respawnTimer: 0 },
    { id: 'herb-12', x: 2240, y: 1950, available: true, respawnTimer: 0 },
  ];
}

export function createSouthlandChests(): ChestNode[] {
  return [
    { id: 'chest-moonmoss', x: 410, y: 2880, opened: false, respawnTimer: 0 },
    { id: 'chest-mill', x: 2815, y: 2800, opened: false, respawnTimer: 0, cursed: true },
    // Off the map's beaten path, for whoever walks into the corner to look
    { id: 'chest-forgotten', x: 1480, y: 3090, opened: false, respawnTimer: 0, kind: 'brass' },
  ];
}

export function createSouthlandLanterns(): RoadLantern[] {
  return [
    { id: 'lan-13', x: 1330, y: 1990, lit: false },
    { id: 'lan-14', x: 1180, y: 2230, lit: false },
    { id: 'lan-15', x: 890, y: 2470, lit: false },
    { id: 'lan-16', x: 1080, y: 2870, lit: false },
    { id: 'lan-17', x: 1480, y: 2885, lit: false },
    { id: 'lan-18', x: 1930, y: 2745, lit: false },
    { id: 'lan-19', x: 2180, y: 2850, lit: false },
    { id: 'lan-20', x: 2480, y: 2370, lit: false },
    { id: 'lan-21', x: 2270, y: 2020, lit: false },
    { id: 'lan-22', x: 2420, y: 1520, lit: false },
  ];
}

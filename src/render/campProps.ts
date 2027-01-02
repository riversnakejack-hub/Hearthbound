import { Graphics } from 'pixi.js';
import type { ActId, CampUpgradeId, CampUpgradeRanks, ResidentId, Vec2 } from '../sim/types';

const INK = 0x22150e;
const WOOD = 0x8a5f39;
const BRASS = 0xc9a25a;

/** Where each camp upgrade stands once bought. The owl flies with the hero instead. */
export const PROP_SPOTS: Record<Exclude<CampUpgradeId, 'lantern_owl'>, Record<ActId, Vec2>> = {
  wider_kettle: { 1: { x: 495, y: 1095 }, 2: { x: 525, y: 1495 }, 3: { x: 535, y: 1600 } },
  reforged_anvil: { 1: { x: 675, y: 1075 }, 2: { x: 285, y: 1395 }, 3: { x: 250, y: 1430 } },
  swift_trailboots: { 1: { x: 725, y: 1010 }, 2: { x: 775, y: 1570 }, 3: { x: 850, y: 1690 } },
  flask_rack: { 1: { x: 425, y: 955 }, 2: { x: 460, y: 1350 }, 3: { x: 455, y: 1440 } },
  long_candles: { 1: { x: 345, y: 1095 }, 2: { x: 390, y: 1500 }, 3: { x: 375, y: 1610 } },
  glow_jar: { 1: { x: 365, y: 1315 }, 2: { x: 560, y: 1695 }, 3: { x: 500, y: 1770 } },
  tackle_box: { 1: { x: 525, y: 1325 }, 2: { x: 220, y: 1640 }, 3: { x: 200, y: 1770 } },
  second_shelf: { 1: { x: 245, y: 905 }, 2: { x: 770, y: 1455 }, 3: { x: 775, y: 1420 } },
};
/** Nothing to put these next to until their owner has moved in. */
const OWNERS: Partial<Record<CampUpgradeId, ResidentId>> = { tackle_box: 'fisher', second_shelf: 'peddler' };

/** Everything the hero bought for the camp, standing around the fire. A higher rank adds a little more to each. */
export function drawCampProps(act: ActId, ranks: CampUpgradeRanks, residents: readonly ResidentId[]): Array<{ at: Vec2; art: Graphics }> {
  return (Object.keys(PROP_SPOTS) as Array<keyof typeof PROP_SPOTS>).flatMap((id) => {
    const rank = ranks[id] ?? 0;
    const owner = OWNERS[id];
    if (rank <= 0 || (owner && !residents.includes(owner))) return [];
    const art = new Graphics().ellipse(0, 2, id === 'second_shelf' ? 24 : 19, 7).fill({ color: 0x0b120e, alpha: 0.4 });
    DRAW[id](art, rank);
    return [{ at: PROP_SPOTS[id][act], art }];
  });
}

const DRAW: Record<keyof typeof PROP_SPOTS, (g: Graphics, rank: number) => void> = {
  wider_kettle(g, rank) {
    for (const x of [-13, 13]) g.moveTo(x, 1).lineTo(x * 0.2, -38).stroke({ color: INK, width: 5, cap: 'round' }).moveTo(x, 1).lineTo(x * 0.2, -38).stroke({ color: WOOD, width: 2.5, cap: 'round' });
    g.moveTo(0, -37).lineTo(0, -26).stroke({ color: INK, width: 2 });
    g.moveTo(10, -14).quadraticCurveTo(19, -15, 20, -23).stroke({ color: INK, width: 6, cap: 'round' }).moveTo(10, -14).quadraticCurveTo(19, -15, 20, -23).stroke({ color: 0xc9744a, width: 3, cap: 'round' });
    g.ellipse(0, -15, 13, 10).fill({ color: 0xc9744a }).stroke({ color: INK, width: 3 });
    g.ellipse(-4, -18, 4, 2.5).fill({ color: 0xf2b58c, alpha: 0.9 });
    g.circle(0, -26, 2.5).fill({ color: BRASS }).stroke({ color: INK, width: 1.5 });
    cups(g, rank);
  },
  reforged_anvil(g, rank) {
    g.roundRect(-13, -13, 26, 15, 3).fill({ color: WOOD }).stroke({ color: INK, width: 3 });
    g.poly([-7, -13, -5, -19, -13, -21, -23, -28, 17, -28, 17, -21, 6, -19, 8, -13]).fill({ color: 0x6f7682 }).stroke({ color: INK, width: 3, join: 'round' });
    g.moveTo(-15, -26).lineTo(14, -26).stroke({ color: 0xb9c1cc, width: 2, cap: 'round' });
    if (rank > 1) {
      g.moveTo(4, -31).lineTo(18, -41).stroke({ color: INK, width: 5, cap: 'round' }).moveTo(4, -31).lineTo(18, -41).stroke({ color: 0xa87442, width: 2.5, cap: 'round' });
      g.roundRect(-3, -37, 11, 9, 2).fill({ color: 0x8d95a3 }).stroke({ color: INK, width: 2.5 });
    }
    if (rank > 2) for (const [x, y] of [[-12, -36], [-19, -33], [-7, -42]] as const) g.circle(x, y, 1.8).fill({ color: 0xffc857 });
  },
  swift_trailboots(g, rank) {
    g.roundRect(-3.5, -58, 7, 61, 2).fill({ color: WOOD }).stroke({ color: INK, width: 3 });
    const boards = [[-52, 1, 0xb98a55], [-38, -1, 0xa87a4a], [-25, 1, 0xb98a55]] as const;
    for (const [y, side, color] of boards.slice(0, rank)) {
      g.poly([-16 * side, y, 15 * side, y, 23 * side, y + 5.5, 15 * side, y + 11, -16 * side, y + 11]).fill({ color }).stroke({ color: INK, width: 2.5, join: 'round' });
      g.moveTo(-9 * side, y + 5.5).lineTo(10 * side, y + 5.5).stroke({ color: 0x6b4a2c, width: 1.8, cap: 'round' });
    }
  },
  flask_rack(g, rank) {
    g.roundRect(-19, -30, 38, 32, 3).fill({ color: 0x5d4027 }).stroke({ color: INK, width: 3 });
    g.moveTo(-17, -14).lineTo(17, -14).stroke({ color: 0xa87a4a, width: 3 });
    const colors = [0x6ef096, 0xff9d6b, 0x7fd4f2];
    for (let i = 0; i < rank * 2; i++) {
      const x = -11 + (i % 3) * 11;
      const y = i < 3 ? -15 : 0;
      g.rect(x - 1.5, y - 12, 3, 5).fill({ color: 0xe9dcc0 }).stroke({ color: INK, width: 1.2 });
      g.circle(x, y - 5, 4.2).fill({ color: colors[i % 3] }).stroke({ color: INK, width: 1.8 });
    }
  },
  long_candles(g, rank) {
    g.ellipse(0, -2, 17, 6).fill({ color: 0x7a5a48 }).stroke({ color: INK, width: 2.5 });
    for (const [x, h] of ([[0, 20], [-9, 13], [9, 15]] as const).slice(0, rank)) {
      g.roundRect(x - 3.5, -4 - h, 7, h + 2, 2).fill({ color: 0xf6e3a8 }).stroke({ color: INK, width: 2 });
      g.circle(x, -9 - h, 9).fill({ color: 0xffc857, alpha: 0.2 });
      g.ellipse(x, -9 - h, 2.4, 4.4).fill({ color: 0xffb13d });
    }
  },
  glow_jar(g, rank) {
    g.circle(0, -14, 24).fill({ color: 0xffdd7a, alpha: 0.1 + rank * 0.04 });
    g.roundRect(-11, -25, 22, 27, 6).fill({ color: 0xbfe0d8, alpha: 0.45 }).stroke({ color: INK, width: 3 });
    g.roundRect(-9, -31, 18, 7, 2).fill({ color: BRASS }).stroke({ color: INK, width: 2.5 });
    for (const [x, y] of ([[-3, -8], [4, -15], [-5, -18], [3, -5], [0, -12], [6, -9]] as const).slice(0, rank * 2)) g.circle(x, y, 2.2).fill({ color: 0xffe27a });
  },
  tackle_box(g, rank) {
    g.roundRect(-16, -15, 32, 17, 3).fill({ color: 0x4a7a6a }).stroke({ color: INK, width: 3 });
    g.moveTo(-15, -8).lineTo(15, -8).stroke({ color: INK, width: 2 });
    g.rect(-3, -11, 6, 6).fill({ color: BRASS }).stroke({ color: INK, width: 1.5 });
    g.moveTo(-7, -15).quadraticCurveTo(0, -24, 7, -15).stroke({ color: INK, width: 3 });
    for (const x of [-22, 22, 29].slice(0, rank)) g.circle(x, -2, 4).fill({ color: 0xe25b46 }).stroke({ color: INK, width: 1.8 });
  },
  second_shelf(g, rank) {
    g.roundRect(-20, -46, 40, 48, 3).fill({ color: 0x5d4027 }).stroke({ color: INK, width: 3 });
    for (const y of [-30, -14]) g.moveTo(-18, y).lineTo(18, y).stroke({ color: 0xa87a4a, width: 3 });
    g.circle(-9, -36, 5).fill({ color: 0x6fa8c9 }).stroke({ color: INK, width: 2 });
    g.poly([3, -32, 8, -43, 13, -32]).fill({ color: 0xd8dde6 }).stroke({ color: INK, width: 2, join: 'round' });
    if (rank > 1) {
      g.roundRect(-14, -25, 12, 9, 2).fill({ color: 0xd9694a }).stroke({ color: INK, width: 2 });
      g.circle(8, -20, 4.5).fill({ color: 0xffb454 }).stroke({ color: INK, width: 2 });
    }
  },
};

function cups(g: Graphics, rank: number): void {
  for (let i = 0; i < rank; i++) g.roundRect(-20 + i * 8, -2, 6, 6, 1.5).fill({ color: 0xf3e6c4 }).stroke({ color: INK, width: 1.5 });
}

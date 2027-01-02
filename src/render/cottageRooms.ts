import { Graphics } from 'pixi.js';
import { COTTAGE_HEIGHT, COTTAGE_VIEW_ABOVE, COTTAGE_WIDTH, HOME_ROOMS, type RoomBounds } from '../data/housing';
import type { BuiltRoomId, FurnishedRoomId, HomeRoomId } from '../sim/types';
import { drawGardenGround } from './gardenGround';

const INK = 0x20150e;

interface RoomLook {
  outside: number;
  wall: number;
  panel: number;
  panelLine: number;
  floor: number;
  floorLine: number;
}

const WOOD = { panel: 0x5b3d27, panelLine: 0x452c1b, floorLine: 0x523722 };
const LOOKS: Record<FurnishedRoomId, RoomLook> = {
  main: { ...WOOD, outside: 0x263f2d, wall: 0x7d6f57, floor: 0x6b4b32 },
  loft: { ...WOOD, outside: 0x17110c, wall: 0x7c6a58, floor: 0x75543a },
  sunroom: { outside: 0x2f4d34, wall: 0x9a9272, panel: 0x6f7f5c, panelLine: 0x56654a, floor: 0xa0694a, floorLine: 0x7c4d36 },
  cellar: { outside: 0x120f0d, wall: 0x5f5b55, panel: 0x4c4843, panelLine: 0x37332f, floor: 0x57514a, floorLine: 0x3b3631 },
  hall: { outside: 0x1d2c22, wall: 0x6f4a3d, panel: 0x4a2f20, panelLine: 0x35200f, floor: 0x5c3f2a, floorLine: 0x432b1b },
  balcony: { outside: 0x1c4a5e, wall: 0xd9a86c, panel: 0xb88652, panelLine: 0x8f6438, floor: 0xc9a374, floorLine: 0xa17c50 },
};

const width = (b: RoomBounds) => b.xMax - b.xMin;

function drawPlanks(g: Graphics, b: RoomBounds, color: number): void {
  for (let y = b.yMin + 26; y < b.yMax; y += 26) g.moveTo(b.xMin + 4, y).lineTo(b.xMax - 4, y);
  g.stroke({ color, width: 1.5, alpha: 0.7 });
}

/** Square tiles, every other row moved half a tile if they are laid like stones. */
function drawTiles(g: Graphics, b: RoomBounds, color: number, size: number, isStaggered: boolean): void {
  for (let y = b.yMin, row = 0; y < b.yMax; y += size, row++) {
    g.moveTo(b.xMin, y).lineTo(b.xMax, y);
    for (let x = b.xMin + (isStaggered && row % 2 ? size / 2 : size); x < b.xMax; x += size) g.moveTo(x, y).lineTo(x, Math.min(b.yMax, y + size));
  }
  g.stroke({ color, width: 2, alpha: 0.6 });
}

/** What makes each room its own place. All of it is flat or behind the wall pieces, so nothing is in the way of decorating. */
const DRESSING: Record<FurnishedRoomId, (g: Graphics, b: RoomBounds) => void> = {
  main: (g, b) => drawPlanks(g, b, LOOKS.main.floorLine),
  loft: (g, b) => {
    drawPlanks(g, b, LOOKS.loft.floorLine);
    // Sloping beams to both sides, so it feels like being under a roof
    for (const s of [-1, 1]) {
      const x = s < 0 ? b.wall.xMin - 4 : b.wall.xMax + 4;
      g.poly([x, 78, x - s * 92, 78, x, 168]).fill({ color: 0x5b3d27 }).stroke({ color: INK, width: 2.4, join: 'round' });
    }
  },
  sunroom: (g, b) => {
    drawTiles(g, b, LOOKS.sunroom.floorLine, 40, false);
    const paneWidth = 138;
    for (let x = b.wall.xMin + 18; x + paneWidth <= b.wall.xMax; x += paneWidth + 20) {
      g.rect(x, 90, paneWidth, 88).fill({ color: 0xa9d2c4 }).ellipse(x + 40, 178, 46, 22).ellipse(x + 104, 178, 38, 30).fill({ color: 0x6f9f6c, alpha: 0.75 });
      g.rect(x, 178, paneWidth, b.yMin - 178).fill({ color: LOOKS.sunroom.panel });
      g.moveTo(x + paneWidth / 2, 90).lineTo(x + paneWidth / 2, 178).moveTo(x, 130).lineTo(x + paneWidth, 130).stroke({ color: 0xe6d9b4, width: 4 });
      g.rect(x, 90, paneWidth, 88).stroke({ color: 0xe6d9b4, width: 6 }).rect(x - 4, 86, paneWidth + 8, 96).stroke({ color: INK, width: 1.8 });
      // The light falls across the floor
      g.poly([x + 8, b.yMin, x + paneWidth - 8, b.yMin, x + paneWidth + 74, b.yMin + 236, x + 90, b.yMin + 236]).fill({ color: 0xffe9a8, alpha: 0.1 });
    }
    // Ivy along the top
    for (let x = b.xMin + 8; x < b.xMax - 6; x += 15) g.circle(x, 84 + Math.sin(x * 0.09) * 5, 6.5).fill({ color: Math.round(x / 15) % 3 ? 0x5f8f54 : 0x7cab63 });
  },
  cellar: (g, b) => {
    drawTiles(g, b, LOOKS.cellar.floorLine, 62, true);
    g.rect(b.xMin, 83, width(b), b.yMin - 83).fill({ color: LOOKS.cellar.panelLine });
    for (let y = 88, row = 0; y < b.yMin - 8; y += 24, row++) {
      for (let x = b.xMin + (row % 2 ? -28 : 0); x < b.xMax; x += 56) {
        const from = Math.max(x + 2, b.xMin + 2);
        g.roundRect(from, y, Math.min(x + 54, b.xMax - 2) - from, 21, 5).fill({ color: (row + Math.round(x / 56)) % 3 ? 0x6b665f : 0x757068 });
      }
    }
    // Lantern light from above, and damp in the corners
    for (const x of [b.xMin + width(b) * 0.28, b.xMin + width(b) * 0.66]) {
      for (let r = 50; r <= 180; r += 26) g.circle(x, b.yMin + 120, r).fill({ color: 0xffc66b, alpha: 0.03 });
    }
    for (const x of [b.xMin, b.xMax - 26]) g.rect(x, b.yMin, 26, b.yMax - b.yMin).fill({ color: 0x000000, alpha: 0.12 });
  },
  hall: (g, b) => {
    drawPlanks(g, b, LOOKS.hall.floorLine);
    // A border laid into the floor
    for (const [inset, line] of [[30, 7], [44, 2]] as const) g.rect(b.xMin + inset, b.yMin + inset, width(b) - inset * 2, b.yMax - b.yMin - inset * 2).stroke({ color: 0xb98a4a, width: line, alpha: 0.55 });
    for (let x = b.wall.xMin; x <= b.wall.xMax; x += (b.wall.xMax - b.wall.xMin) / 6) {
      g.rect(x - 9, 83, 18, b.yMin - 83).fill({ color: 0x8a5f3c }).stroke({ color: INK, width: 2 });
      for (const y of [83, b.yMin - 12]) g.rect(x - 14, y, 28, 12).fill({ color: 0xb98a4a }).stroke({ color: INK, width: 2 });
    }
  },
  balcony: (g, b) => {
    // Sandstone sun-deck tiles & panoramic golden-hour Amber Tidecoast ocean overlook!
    drawTiles(g, b, LOOKS.balcony.floorLine, 48, true);
    const viewW = b.wall.xMax - b.wall.xMin - 24;
    const vx = b.wall.xMin + 12;
    // Golden sunset sky & shimmering coastal sea behind the stone balustrade
    g.rect(vx, 86, viewW, 64).fill({ color: 0xf4b562 });
    g.rect(vx, 128, viewW, 54).fill({ color: 0x2c7a8c });
    g.circle(vx + viewW * 0.72, 126, 22).fill({ color: 0xffe9a6, alpha: 0.92 });
    for (let sx = vx + 30; sx < vx + viewW - 30; sx += 76) {
      g.moveTo(sx, 148).lineTo(sx + 34, 148).stroke({ color: 0xffdf99, width: 2.5, alpha: 0.55, cap: 'round' });
    }
    // Warm sunlit beams falling onto the balcony deck
    for (const bx of [vx + viewW * 0.25, vx + viewW * 0.65]) {
      g.poly([bx - 40, b.yMin, bx + 40, b.yMin, bx + 110, b.yMin + 240, bx + 10, b.yMin + 240]).fill({ color: 0xffe6a1, alpha: 0.11 });
    }
    // Carved balustrade pillars across the overlook
    g.rect(vx, 174, viewW, 8).fill({ color: 0xd9be96 }).stroke({ color: INK, width: 1.8 });
    for (let px = vx + 22; px < vx + viewW - 14; px += 44) {
      g.roundRect(px, 182, 12, 34, 3).fill({ color: 0xc9ab80 }).stroke({ color: INK, width: 1.4 });
    }
  },
};

/** Floor, back wall and frame of a room, with the dark or the glade around it. */
export function drawRoom(room: HomeRoomId): Graphics {
  if (room === 'garden') return drawGardenGround();
  const b = HOME_ROOMS[room];
  const { xMin, xMax, yMin, yMax } = b;
  const look = LOOKS[room];
  const w = width(b);
  const g = new Graphics();
  g.rect(-900, -COTTAGE_VIEW_ABOVE - 540, COTTAGE_WIDTH + 1800, COTTAGE_HEIGHT + COTTAGE_VIEW_ABOVE + 1240).fill({ color: look.outside });
  if (room === 'loft') g.poly([xMin - 46, 66, (xMin + xMax) / 2, -90, xMax + 46, 66]).fill({ color: 0x6b3527 }).stroke({ color: INK, width: 3, join: 'round' });
  if (room === 'main') g.rect(-900, 385, 900 + xMin, 70).fill({ color: 0x5c5346, alpha: 0.72 });

  // Timber frame, then the back wall with its panelling
  g.roundRect(xMin - 24, 62, w + 48, yMax - 62 + 26, 14).fill({ color: 0x453122 }).stroke({ color: INK, width: 3 });
  g.rect(xMin, 78, w, yMin - 78).fill({ color: look.wall });
  for (let x = xMin + 28; x + 14 <= xMax; x += 42) g.rect(x, 84, 14, 98).fill({ color: 0xffffff, alpha: 0.035 });
  g.rect(xMin, 184, w, yMin - 184).fill({ color: look.panel });
  for (let x = xMin + 30; x < xMax; x += 30) g.moveTo(x, 188).lineTo(x, yMin);
  g.stroke({ color: look.panelLine, width: 1.6 });
  g.rect(xMin, 181, w, 5).fill({ color: 0x8a5f3c });
  g.rect(xMin, yMin, w, yMax - yMin).fill({ color: look.floor }).stroke({ color: 0x3b2718, width: 3 });
  DRESSING[room](g, b);
  g.rect(xMin, 74, w, 9).fill({ color: 0x8a5f3c }).stroke({ color: INK, width: 1.6 });
  g.rect(xMin, yMin, w, 9).fill({ color: 0x000000, alpha: 0.16 });
  return g;
}

function drawBoards(g: Graphics, halfWidth: number, boards: ReadonlyArray<readonly [y: number, tilt: number]>, height: number): void {
  for (const [y, tilt] of boards) {
    g.poly([-halfWidth, y - tilt, halfWidth, y + tilt, halfWidth, y + tilt + height, -halfWidth, y - tilt + height]).fill({ color: 0xb98a55 }).stroke({ color: INK, width: 2.4, join: 'round' });
  }
}

/** The stairs up, each step a bit further back. */
function drawStairsUp(g: Graphics, isBuilt: boolean): void {
  g.rect(-46, -184, 92, 150).fill({ color: isBuilt ? 0x2a1c12 : 0x4c3524 });
  for (let i = 0; i < 9; i++) g.rect(-44 + i * 2.5, -30 - i * 18, 88 - i * 5, 17).fill({ color: i % 2 ? 0x9a683c : 0xa8733f }).stroke({ color: INK, width: 2 });
  for (const s of [-1, 1]) g.poly([s * 50, -12, s * 42, -12, s * 22, -184, s * 30, -184]).fill({ color: 0x8a5a35 }).stroke({ color: INK, width: 2.2, join: 'round' });
  if (!isBuilt) drawBoards(g, 50, [[-150, 9], [-108, -7], [-66, 6]], 16);
}

/** The hatch the stairs come out of. */
function drawHatch(g: Graphics): void {
  g.roundRect(-46, -30, 92, 60, 6).fill({ color: 0x1a110b }).stroke({ color: INK, width: 3 });
  for (let i = 0; i < 4; i++) g.rect(-38 + i * 5, -22 + i * 13, 76 - i * 10, 10).fill({ color: 0xa8733f, alpha: 1 - i * 0.22 });
  for (const x of [-50, 42]) g.roundRect(x, -44, 8, 74, 3).fill({ color: 0x8a5a35 }).stroke({ color: INK, width: 2 });
  g.roundRect(-54, -46, 108, 7, 3).fill({ color: 0xa8733f }).stroke({ color: INK, width: 2 });
}

/** A door in the front wall, seen from inside: the gap in the wall, and a mat in front of it. */
function drawFrontDoor(g: Graphics, room: BuiltRoomId, isBuilt: boolean): void {
  const half = room === 'hall' ? 62 : 44;
  g.rect(-half, 11, half * 2, 25).fill({ color: isBuilt ? LOOKS[room].floor : 0x2a1c12 });
  if (isBuilt) {
    g.roundRect(-half + 8, -18, half * 2 - 16, 24, 5).fill({ color: LOOKS[room].wall }).stroke({ color: INK, width: 2 });
    g.roundRect(-half + 14, -13, half * 2 - 28, 14, 3).stroke({ color: 0xe6d2a0, width: 1.6, alpha: 0.7 });
  } else drawBoards(g, half + 4, [[14, 4], [24, -3]], 8);
  for (const s of [-1, 1]) g.roundRect(s * (half + 5) - 5, 6, 10, 33, 3).fill({ color: 0x8a5f3c }).stroke({ color: INK, width: 2 });
}

/** Steps up through the right-hand wall, into the evening sun. */
function drawSideDoor(g: Graphics, isBuilt: boolean): void {
  g.rect(-4, -40, 32, 80).fill({ color: isBuilt ? 0xf4b562 : 0x2a1c12 });
  if (isBuilt) {
    g.rect(14, -40, 14, 80).fill({ color: 0x2c7a8c }).circle(18, -14, 8).fill({ color: 0xffe9a6 });
    g.poly([-4, -40, -4, 40, -96, 62, -96, -18]).fill({ color: 0xffd27a, alpha: 0.13 });
    for (let i = 0; i < 3; i++) g.roundRect(-30 + i * 9, -34, 10, 68, 2).fill({ color: i % 2 ? 0xc9a374 : 0xd9be96 }).stroke({ color: INK, width: 1.8 });
  } else for (const [x, tilt] of [[2, 4], [13, -3]] as const) g.poly([x - tilt, -44, x - tilt + 8, -44, x + tilt + 8, 44, x + tilt, 44]).fill({ color: 0xb98a55 }).stroke({ color: INK, width: 2.2, join: 'round' });
  for (const y of [-50, 40]) g.roundRect(-8, y, 40, 10, 3).fill({ color: 0x8a5f3c }).stroke({ color: INK, width: 2 });
}

/** The way back to the main room, in the corner of the back wall. Warm light falls through it. */
function drawWayBack(g: Graphics): void {
  g.rect(-38, -140, 76, 98).fill({ color: 0x7a4f2c }).rect(-38, -66, 76, 24).fill({ color: 0x6b4b32 });
  for (let inset = 0; inset < 30; inset += 7) g.rect(-38 + inset, -136 + inset, 76 - inset * 2, 94 - inset).fill({ color: 0xffc66b, alpha: 0.13 });
  g.poly([-38, -42, 38, -42, 56, 12, -56, 12]).fill({ color: 0xffd27a, alpha: 0.14 });
  for (const s of [-1, 1]) g.rect(s * 42 - 5, -142, 10, 102).fill({ color: 0x8a5f3c }).stroke({ color: INK, width: 2.2 });
  g.roundRect(-52, -148, 104, 12, 3).fill({ color: 0xa8733f }).stroke({ color: INK, width: 2.2 });
}

export function drawDoor(g: Graphics, to: BuiltRoomId, isInside: boolean, isBuilt: boolean): void {
  g.clear();
  if (isInside) {
    if (to === 'loft') drawHatch(g);
    else drawWayBack(g);
  } else if (to === 'loft') drawStairsUp(g, isBuilt);
  else if (to === 'balcony') drawSideDoor(g, isBuilt);
  else drawFrontDoor(g, to, isBuilt);
}

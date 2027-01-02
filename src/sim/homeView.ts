import { HOME_ROOMS } from '../data/housing';
import type { HomeRoomId, Vec2 } from './types';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** What the corners of the screen are needed for at home: the hero's frame, the menu, and the action bar below. */
const UI = { frameW: 316, menuW: 512, topH: 140, bottomH: 116, gap: 12 } as const;
const ZOOM = { min: 0.75, max: 2.4 } as const;

/** A room with its walls, and with the doors that stick out of the front one. */
export function getRoomBox(room: HomeRoomId): Box {
  const { xMin, xMax, yMax } = HOME_ROOMS[room];
  return { x: xMin - 26, y: 60, w: xMax - xMin + 52, h: yMax + 42 - 60 };
}

/** The two places where a room can go without hiding behind anything: between the corners, or below them. */
export function getFreeBoxes(screen: { width: number; height: number }, panelW: number): Box[] {
  const h = screen.height - UI.bottomH;
  const between = { x: UI.frameW, y: UI.gap, w: screen.width - UI.frameW - Math.max(panelW, UI.menuW), h: h - UI.gap };
  const below = { x: UI.gap, y: UI.topH, w: screen.width - UI.gap - Math.max(panelW, UI.gap), h: h - UI.topH };
  return [between, below].filter((b) => b.w > 0 && b.h > 0);
}

/** How big to draw the room, and which place in it belongs in the middle of the screen. Small screens slide along with the hero. */
export function getHomeView(screen: { width: number; height: number }, room: HomeRoomId, hero: Vec2, panelW = 0): { zoom: number; x: number; y: number } {
  const box = getRoomBox(room);
  const fit = (b: Box) => Math.min(b.w / box.w, b.h / box.h);
  const free = getFreeBoxes(screen, panelW).sort((a, b) => fit(b) - fit(a))[0] ?? { x: 0, y: 0, w: screen.width, h: screen.height };
  const zoom = Math.max(ZOOM.min, Math.min(ZOOM.max, fit(free)));
  const along = (from: number, size: number, freeAt: number, freeSize: number, full: number, at: number) => {
    const shown = freeSize / zoom;
    const middle = size <= shown ? from + size / 2 : Math.max(from + shown / 2, Math.min(from + size - shown / 2, at));
    // The free place is rarely in the middle of the screen
    return middle - (freeAt + freeSize / 2 - full / 2) / zoom;
  };
  return { zoom, x: along(box.x, box.w, free.x, free.w, screen.width, hero.x), y: along(box.y, box.h, free.y, free.h, screen.height, hero.y) };
}

/** The window the fights were made for. */
const FIELD = { w: 1536, h: 864, minZoom: 0.8 } as const;

/** Steps back a little on a small screen, so a laptop sees as much of the woods as a big monitor and bosses stay clear of the frames. */
export const getFieldZoom = (screen: { width: number; height: number }): number => Math.max(FIELD.minZoom, Math.min(1, screen.width / FIELD.w, screen.height / FIELD.h));

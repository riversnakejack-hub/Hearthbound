import { describe, expect, it } from 'vitest';
import { HOME_ROOMS } from '../data/housing';
import { getFieldZoom, getFreeBoxes, getHomeView, getRoomBox } from './homeView';
import type { HomeRoomId } from './types';

const ROOMS = Object.keys(HOME_ROOMS) as HomeRoomId[];
const HERO = { x: 600, y: 420 };
const onScreen = (screen: { width: number; height: number }, room: HomeRoomId, panelW = 0, hero = HERO) => {
  const { zoom, x, y } = getHomeView(screen, room, hero, panelW);
  const b = getRoomBox(room);
  const left = (b.x - x) * zoom + screen.width / 2;
  const top = (b.y - y) * zoom + screen.height / 2;
  return { zoom, left, top, right: left + b.w * zoom, bottom: top + b.h * zoom };
};

describe('The view at home', () => {
  it('shows every room whole, clear of the panels, on ordinary screens', () => {
    for (const screen of [{ width: 1920, height: 1080 }, { width: 1920, height: 950 }, { width: 2560, height: 1440 }, { width: 1500, height: 950 }]) {
      for (const room of ROOMS) {
        const r = onScreen(screen, room);
        const fits = getFreeBoxes(screen, 0).some((f) => r.left >= f.x - 1 && r.top >= f.y - 1 && r.right <= f.x + f.w + 1 && r.bottom <= f.y + f.h + 1);
        expect(fits, `${room} at ${screen.width}x${screen.height} ${JSON.stringify(r)}`).toBe(true);
      }
    }
  });
  it('fills most of a full screen', () => {
    for (const room of ['main', 'garden'] as const) {
      const r = onScreen({ width: 1920, height: 1080 }, room);
      expect(r.zoom).toBeGreaterThan(1.2);
      expect((r.bottom - r.top) / 1080).toBeGreaterThan(0.75);
    }
  });
  it('makes room for the open window', () => {
    const r = onScreen({ width: 1920, height: 1080 }, 'main', 498);
    expect(r.right).toBeLessThanOrEqual(1920 - 498 + 1);
  });
  it('follows the hero when the screen is too small, to both ends of the room', () => {
    const small = { width: 900, height: 600 };
    const right = onScreen(small, 'hall', 0, { x: 1430, y: 700 });
    const left = onScreen(small, 'hall', 0, { x: 210, y: 240 });
    expect(right.right).toBeLessThanOrEqual(900);
    expect(left.left).toBeGreaterThanOrEqual(0);
    expect(right.left).toBeLessThan(left.left);
  });
});

it('steps back on a small screen, never closer on a big one', () => {
  expect(getFieldZoom({ width: 1920, height: 1080 })).toBe(1);
  expect(getFieldZoom({ width: 1366, height: 768 })).toBeCloseTo(0.889, 2);
  expect(getFieldZoom({ width: 800, height: 500 })).toBe(0.8);
});

import { describe, expect, it } from 'vitest';
import { FURNITURE_CATALOG, FURNITURE_MAP } from '../data/housing';
import { describeUse, getRoomLight, getUsable, pickShakeLine, toggleLamp } from './furnitureUse';
import { createDefaultHousingState, dyeFurniture, flipFurniture, placeFurniture, sanitizeHousingState } from './housing';
import { createRng } from './rng';
import type { FurnitureId, HousingState, PlacedFurniture } from './types';

const HERO = { x: 500, y: 450 };
const piece = (furnitureId: FurnitureId, x: number, y: number, extra: Partial<PlacedFurniture> = {}): PlacedFurniture => ({ uid: `${furnitureId}-${x}`, furnitureId, x, y, ...extra });
const home = (...placed: PlacedFurniture[]): HousingState => ({ ...createDefaultHousingState(), ownedFurniture: FURNITURE_CATALOG.map((f) => f.id), rooms: ['loft'], placed });

describe('Using furniture', () => {
  it('offers the nearest piece that does something', () => {
    const placed = [piece('oak_table', 500, 440), piece('armchair', 550, 450), piece('xmas_presents', 470, 450)];
    expect(getUsable(placed, 'main', HERO)?.piece.furnitureId).toBe('xmas_presents');
    expect(getUsable(placed.slice(0, 2), 'main', HERO)?.piece.furnitureId).toBe('armchair');
    expect(getUsable(placed.slice(0, 1), 'main', HERO)).toBeNull();
    expect(getUsable([piece('armchair', 580, 450)], 'main', HERO)).toBeNull();
    expect(getUsable([piece('armchair', 500, 450, { room: 'loft' })], 'main', HERO)).toBeNull();
  });

  it('reaches a lamp on the wall from the floor below it, and nothing from the garden', () => {
    const lamp = piece('wall_lantern', 500, 120);
    expect(getUsable([lamp], 'main', { x: 510, y: 250 })?.piece).toBe(lamp);
    expect(getUsable([lamp], 'main', HERO)).toBeNull();
    expect(getUsable([piece('armchair', 1000, 420)], 'main', { x: 1060, y: 420 })).toBeNull();
  });

  it('gives every piece with a use something to say', () => {
    const usable = FURNITURE_CATALOG.filter((f) => f.use);
    expect(new Set(usable.map((f) => f.use?.kind))).toEqual(new Set(['sit', 'lamp', 'shake', 'trips']));
    for (const f of usable) expect(describeUse(piece(f.id, 0, 0))).toMatchObject({ title: expect.stringMatching(/\w/), subtitle: f.use?.kind === 'trips' ? expect.stringMatching(/\w/) : f.name });
    const rng = createRng(3);
    const use = FURNITURE_MAP.xmas_presents.use;
    if (use?.kind !== 'shake') throw new Error('presents are for shaking');
    let last: string | null = null;
    for (let i = 0; i < 60; i++) {
      const line = pickShakeLine(use.lines, last, rng);
      expect(use.lines).toContain(line);
      expect(line).not.toBe(last);
      last = line;
    }
  });
});

describe('Lamps', () => {
  const two = home(piece('lantern_stand', 300, 400), piece('morel_lamp', 700, 400), piece('armchair', 500, 500));

  it('dims a room by the share of its lamps that are out', () => {
    expect(getRoomLight(two.placed, 'main', HERO).dimness).toBe(0);
    const half = toggleLamp(two, two.placed[0].uid);
    expect(getRoomLight(half.placed, 'main', HERO).dimness).toBe(0.5);
    const dark = toggleLamp(half, two.placed[1].uid);
    expect(getRoomLight(dark.placed, 'main', HERO).dimness).toBe(1);
    // The fire and the hero's own lantern never go out
    expect([two, half, dark].map((h) => getRoomLight(h.placed, 'main', HERO).lights.length)).toEqual([4, 3, 2]);
    expect(toggleLamp(toggleLamp(two, two.placed[0].uid), two.placed[0].uid)).toEqual(two);
    expect(toggleLamp(two, two.placed[2].uid)).toEqual(two);
  });

  it('keeps every other room, the garden and a room without lamps bright', () => {
    const dark = toggleLamp(home(piece('lantern_stand', 300, 400)), 'lantern_stand-300');
    expect(getRoomLight(dark.placed, 'loft', HERO).dimness).toBe(0);
    expect(getRoomLight(dark.placed, 'main', { x: 1200, y: 420 }).dimness).toBe(0);
    expect(getRoomLight([], 'main', HERO).dimness).toBe(0);
  });

  it('stays out through a dye, a flip, a move and a save, and only a lamp can be out', () => {
    const uid = 'lantern_stand-300';
    let h = toggleLamp(home(piece('lantern_stand', 300, 400)), uid);
    h = flipFurniture(dyeFurniture(h, uid, 'hearth_amber', ['hearth_amber']), uid);
    expect(h.placed[0].off).toBe(true);
    const moved = placeFurniture({ ...h, placed: [] }, 'lantern_stand', { x: 600, y: 500 }, h.placed[0]);
    expect(moved.placed?.off).toBe(true);
    expect(sanitizeHousingState(JSON.parse(JSON.stringify(h))).placed[0].off).toBe(true);
    const odd = home(piece('armchair', 300, 400, { off: true }), { ...piece('lantern_stand', 500, 400), off: 'yes' as unknown as true });
    expect(sanitizeHousingState(JSON.parse(JSON.stringify(odd))).placed.map((p) => p.off)).toEqual([undefined, undefined]);
  });
});

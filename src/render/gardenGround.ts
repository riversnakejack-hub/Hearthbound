import { Container, Graphics, Sprite } from 'pixi.js';
import { ORDERS_BOARD_POS } from '../data/garden';
import { GARDEN_HOUSE, GARDEN_PLOT_SPOTS, HOME_ROOMS } from '../data/housing';
import { createRng } from '../sim/rng';
import { setPicture } from './gardenVisuals';

/** A drawing from `public/assets/garden`, standing at x, y. */
function put(layer: Container, name: string, x: number, y: number, size: number, zIndex = y): Sprite {
  const s = new Sprite();
  s.position.set(x, y);
  s.zIndex = zIndex;
  s.eventMode = 'none';
  setPicture(s, name, size);
  layer.addChild(s);
  return s;
}

/** Trees to both sides of the cottage, leaving the path to camp free. */
export function addWoods(layer: Container, left: number, right: number, yMax: number): void {
  const rng = createRng(1207);
  for (let y = 90; y < yMax + 190; y += 104) {
    for (let i = 0; i < 6; i++) {
      const dx = i * 116 + rng() * 44;
      const at = y + rng() * 34;
      const size = 150 + rng() * 44;
      const name = rng() < 0.68 ? 'tree_pine' : 'tree_oak';
      if (at < 360 || at > 560) put(layer, name, left - dx, at, size);
      put(layer, rng() < 0.68 ? 'tree_pine' : 'tree_oak', right + dx, at, size);
    }
  }
}

/** The lawn, and the forest floor around it. */
export function drawGardenGround(): Graphics {
  const { xMin, xMax, yMin, yMax } = HOME_ROOMS.garden;
  const g = new Graphics();
  // The same garden every time
  const rng = createRng(4711);
  const between = (a: number, b: number) => a + rng() * (b - a);
  g.rect(-900, -700, 3600, yMax + 1700).fill({ color: 0x24402c });
  for (let i = 0; i < 70; i++) g.ellipse(between(-700, 2000), between(-400, 1300), between(40, 110), between(16, 40)).fill({ color: 0x2c4b33, alpha: 0.7 });
  g.roundRect(xMin - 20, yMin - 6, xMax - xMin + 40, yMax - yMin + 24, 22).fill({ color: 0x557d48 }).stroke({ color: 0x33552f, width: 4 });
  for (let i = 0; i < 30; i++) g.ellipse(between(xMin + 60, xMax - 60), between(yMin + 30, yMax - 20), between(34, 78), between(12, 26)).fill({ color: rng() < 0.5 ? 0x628b50 : 0x4b7241, alpha: 0.55 });
  for (let i = 0; i < 150; i++) {
    const x = between(xMin + 16, xMax - 12);
    const y = between(yMin + 24, yMax - 8);
    g.moveTo(x - 4, y - 6).lineTo(x, y).lineTo(x + 1, y - 8).moveTo(x, y).lineTo(x + 5, y - 5);
  }
  g.stroke({ color: 0x3f6637, width: 1.8, cap: 'round' });
  return g;
}

/** Everything that stands in and around the garden. What the hero can walk behind goes in `standing`. */
export function addGardenScenery(ground: Container, standing: Container): void {
  const { xMin, xMax, yMin, yMax } = HOME_ROOMS.garden;
  const rng = createRng(88);
  const back = new Container({ sortableChildren: true });
  ground.addChild(back);
  const tree = () => (rng() < 0.6 ? 'tree_pine' : 'tree_oak');
  for (let x = xMin - 560; x < xMax + 640; x += 104) put(back, tree(), x + rng() * 40, yMin - 30 + rng() * 26, 190 + rng() * 40);
  for (let y = yMin + 90; y < yMax + 190; y += 112) {
    for (let i = 0; i < 4; i++) {
      put(back, tree(), xMin - 124 - i * 122 - rng() * 30, y + rng() * 40, 176 + rng() * 34);
      put(back, tree(), xMax + 124 + i * 122 + rng() * 30, y + rng() * 40, 176 + rng() * 34);
    }
  }

  // Fence and gate behind, a hedge to both sides, and a fence in front that the hero stands behind
  const tile = (xMax - xMin + 16) / 8;
  for (let i = 0; i < 8; i++) {
    const x = xMin - 8 + tile * (i + 0.5);
    put(back, i === 5 ? 'garden_gate' : 'fence_piece', x, yMin + 22, i === 5 ? tile * 1.02 : tile * 1.01);
    put(standing, 'fence_piece', x, yMax + 22, tile * 1.01);
  }
  for (let y = yMin + 84; y < yMax + 10; y += 56) {
    put(standing, 'bush', xMax + 14, y, 84);
    if (y > GARDEN_HOUSE.y + 40) put(standing, 'bush', xMin - 14, y, 84);
  }

  // The way from the front door, around the beds and to the orders board
  const stones: [number, number][] = [[GARDEN_HOUSE.doorX, GARDEN_HOUSE.y + 40], [GARDEN_HOUSE.doorX + 30, GARDEN_HOUSE.y + 92], [404, 440], [404, 548], [770, 440], [770, 548], [ORDERS_BOARD_POS.x - 50, 440], [404, 640], [770, 640]];
  for (const [x, y] of stones) put(ground, 'stepping_stones', x, y + 22, 70);

  const isFree = (x: number, y: number) => GARDEN_PLOT_SPOTS.every((s) => Math.abs(s.x - x) > 100 || Math.abs(s.y - y) > 62);
  for (const [x, y] of [[458, 206], [700, 208], [820, 220], [985, 250], [980, 470], [840, 520], [986, 668], [262, 560], [330, 660], [240, 680], [830, 690], [580, 486]] as const) {
    if (isFree(x, y)) put(ground, 'flower_patch', x, y, 62 + rng() * 18);
  }

  const house = put(standing, 'cottage_wall_door', GARDEN_HOUSE.x, GARDEN_HOUSE.y + 6, GARDEN_HOUSE.size, GARDEN_HOUSE.y);
  house.label = 'cottage_wall_door';
}

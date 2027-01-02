import { Graphics } from 'pixi.js';

const INK = 0x1b120a;

/** A brass harbor buoy on a chain, with its lamp lit. */
export function createHarborBuoyGraphic(): Graphics {
  const g = new Graphics();
  g.ellipse(0, 8, 32, 12).fill({ color: 0x0b1416, alpha: 0.5 });
  g.circle(0, -38, 46).fill({ color: 0x6fd8ff, alpha: 0.14 });
  g.ellipse(0, 0, 30, 13).fill({ color: 0x2f6f86 }).stroke({ color: INK, width: 3.5 });
  g.poly([-24, -4, -11, -56, 11, -56, 24, -4]).fill({ color: 0xc94f3a }).stroke({ color: INK, width: 3.5, join: 'round' });
  g.poly([-19, -22, -15, -40, 15, -40, 19, -22]).fill({ color: 0xf3e3bf }).stroke({ color: INK, width: 2.5, join: 'round' });
  g.roundRect(-14, -62, 28, 9, 3).fill({ color: 0xd9a84e }).stroke({ color: INK, width: 3 });
  g.roundRect(-8, -80, 16, 19, 4).fill({ color: 0xbff3ff }).stroke({ color: INK, width: 3 });
  g.poly([-12, -79, 0, -92, 12, -79]).fill({ color: 0xd9a84e }).stroke({ color: INK, width: 3, join: 'round' });
  for (const [x, y, r] of [[-15, -8, 4], [14, -12, 5], [6, -4, 3]]) g.circle(x, y, r).fill({ color: 0xe9dcc0 }).stroke({ color: INK, width: 1.8 });
  return g;
}

/** One arm of the kraken, up through a hole in the boards. */
export function createKrakenArmGraphic(): Graphics {
  const g = new Graphics();
  g.ellipse(0, 6, 40, 16).fill({ color: 0x0d1620 }).stroke({ color: INK, width: 4 });
  for (const a of [-2.7, -2, -1.1, -0.4, 0.5, 2.5]) g.poly([Math.cos(a) * 34, 6 + Math.sin(a) * 13, Math.cos(a + 0.2) * 52, 6 + Math.sin(a + 0.2) * 20, Math.cos(a + 0.42) * 36, 6 + Math.sin(a + 0.42) * 14]).fill({ color: 0x7a5a3a }).stroke({ color: INK, width: 2.5, join: 'round' });
  const arm = (width: number, color: number) =>
    g.moveTo(-4, 6).bezierCurveTo(-34, -40, 30, -62, 8, -104).bezierCurveTo(0, -122, -22, -116, -18, -100).stroke({ color, width, cap: 'round', join: 'round' });
  arm(33, INK);
  arm(26, 0x3f5f9a);
  g.moveTo(-9, 2).bezierCurveTo(-38, -40, 22, -62, 2, -102).stroke({ color: 0x6f92d6, width: 7, cap: 'round', alpha: 0.8 });
  for (const [x, y, r] of [[-3, -14, 5.5], [-4, -32, 5.5], [5, -50, 5], [15, -68, 4.5], [18, -86, 4]]) g.circle(x, y, r).fill({ color: 0xc9b6f0 }).stroke({ color: INK, width: 2 });
  return g;
}

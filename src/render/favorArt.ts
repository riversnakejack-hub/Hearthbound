import { Container, Graphics } from 'pixi.js';
import type { FavorId } from '../sim/types';

const INK = 0x2a1a10;
const line = (width = 2.5) => ({ color: INK, width, join: 'round', cap: 'round' }) as const;
const shadow = (g: Graphics, w: number) => g.ellipse(0, 3, w, w * 0.34).fill({ color: 0x0b120e, alpha: 0.42 });
const eyes = (g: Graphics, x: number, y: number, apart = 9, r = 2.3) => g.circle(x - apart / 2, y, r).circle(x + apart / 2, y, r).fill({ color: INK });
const blush = (g: Graphics, x: number, y: number, apart = 18) => g.ellipse(x - apart / 2, y, 3.4, 2.2).ellipse(x + apart / 2, y, 3.4, 2.2).fill({ color: 0xff8f7a, alpha: 0.55 });
const smile = (g: Graphics, x: number, y: number) => g.moveTo(x - 4, y).quadraticCurveTo(x, y + 4, x + 4, y).stroke(line(1.8));

function hedgehog(g: Graphics): void {
  shadow(g, 24);
  const spikes: number[] = [];
  for (let i = 0; i <= 18; i++) {
    const a = Math.PI * (1.08 - (i / 18) * 1.16) + Math.PI;
    const r = i % 2 === 0 ? 33 : 25;
    spikes.push(Math.cos(a) * r, -23 + Math.sin(a) * r);
  }
  g.poly([...spikes, 20, -2, -20, -2]).fill({ color: 0x6e4a33 }).stroke(line(3));
  g.ellipse(0, -18, 19, 18).fill({ color: 0xe9c79b }).stroke(line());
  g.circle(-15, -33, 5).circle(15, -33, 5).fill({ color: 0xd9a878 }).stroke(line(2));
  eyes(g, 0, -22, 13);
  blush(g, 0, -15, 24);
  g.ellipse(0, -17, 4, 3).fill({ color: INK });
  smile(g, 0, -13);
  g.poly([-14, -6, 14, -6, 10, 2, -10, 2]).fill({ color: 0xd9574a }).stroke(line(2));
}

function hen(g: Graphics): void {
  shadow(g, 25);
  g.moveTo(-6, -4).lineTo(-6, 3).moveTo(6, -4).lineTo(6, 3).stroke({ color: 0xe0922e, width: 4, cap: 'round' });
  g.moveTo(-28, -40).bezierCurveTo(-34, -12, -18, -2, 2, -3).bezierCurveTo(22, -4, 26, -26, 18, -42).bezierCurveTo(16, -62, -2, -62, -4, -46).bezierCurveTo(-10, -36, -20, -32, -28, -40).fill({ color: 0xfdf3de }).stroke(line(3));
  g.moveTo(-14, -26).quadraticCurveTo(-4, -12, 8, -24).stroke(line(2));
  g.circle(4, -62, 4.5).circle(10, -63, 4.5).fill({ color: 0xd9473c }).stroke(line(1.8));
  g.poly([19, -50, 30, -46, 19, -43]).fill({ color: 0xf0a53a }).stroke(line(2));
  g.circle(11, -50, 2.4).fill({ color: INK });
  g.moveTo(-8, -60).quadraticCurveTo(6, -74, 20, -58).lineTo(18, -54).quadraticCurveTo(6, -64, -6, -55).closePath().fill({ color: 0x6f8fb5 }).stroke(line(2));
  g.moveTo(16, -40).lineTo(12, -32).lineTo(20, -33).closePath().fill({ color: 0x6f8fb5 }).stroke(line(1.8));
}

function tortoise(g: Graphics): void {
  shadow(g, 32);
  for (const x of [-18, 14]) g.roundRect(x - 6, -10, 13, 13, 4).fill({ color: 0x9db36b }).stroke(line());
  g.moveTo(22, -14).bezierCurveTo(32, -16, 28, -42, 36, -48).bezierCurveTo(52, -50, 50, -28, 38, -26).bezierCurveTo(38, -12, 30, -6, 20, -6).fill({ color: 0xa9c077 }).stroke(line());
  g.moveTo(-32, -10).bezierCurveTo(-34, -50, 28, -52, 28, -10).closePath().fill({ color: 0x8a6a3c }).stroke(line(3));
  for (const [x, y, r] of [[-14, -24, 8], [4, -30, 9], [18, -18, 6], [-24, -14, 5]] as const) g.circle(x, y, r).fill({ color: 0xb08d52 }).stroke(line(1.8));
  g.circle(38, -40, 5).circle(47, -40, 4.4).fill({ color: 0xf4fbff, alpha: 0.9 }).stroke(line(1.8));
  g.circle(39, -39.5, 1.6).circle(47, -39.5, 1.6).fill({ color: INK });
  g.moveTo(40, -31).quadraticCurveTo(44, -28, 47, -31).stroke(line(1.8));
  g.poly([-16, -45, 8, -49, 2, -60, -12, -57]).fill({ color: 0x6b4f8f }).stroke(line(2));
}

function mouse(g: Graphics): void {
  shadow(g, 20);
  g.moveTo(-14, -6).bezierCurveTo(-34, -2, -32, -24, -24, -28).stroke({ color: INK, width: 5.5, cap: 'round' }).moveTo(-14, -6).bezierCurveTo(-34, -2, -32, -24, -24, -28).stroke({ color: 0xd99f92, width: 2.6, cap: 'round' });
  g.ellipse(0, -14, 15, 16).fill({ color: 0xb7a79b }).stroke(line());
  g.poly([-14, -14, 14, -14, 11, 1, -11, 1]).fill({ color: 0x4f86a0 }).stroke(line(2));
  g.circle(-14, -48, 11).circle(14, -48, 11).fill({ color: 0xb7a79b }).stroke(line()).circle(-14, -48, 6).circle(14, -48, 6).fill({ color: 0xe8b4a8 });
  g.ellipse(0, -36, 16, 14).fill({ color: 0xc6b7ab }).stroke(line());
  eyes(g, 0, -38, 13, 2.8);
  blush(g, 0, -31, 22);
  g.circle(0, -32, 2.4).fill({ color: 0xd9574a });
  g.roundRect(12, -22, 16, 20, 4).fill({ color: 0xd6f3ff, alpha: 0.7 }).stroke(line(2)).roundRect(13, -26, 14, 5, 2).fill({ color: 0xb98a55 }).stroke(line(1.6));
}

function robin(g: Graphics): void {
  g.ellipse(0, 2, 13, 5).fill({ color: 0x0b120e, alpha: 0.4 });
  g.moveTo(-3, -3).lineTo(-4, 2).moveTo(4, -3).lineTo(5, 2).stroke({ color: 0x7a5230, width: 2, cap: 'round' });
  g.poly([-12, -14, -28, -9, -25, -3, -10, -6]).fill({ color: 0x6b5236 }).stroke(line(2));
  g.ellipse(0, -13, 14, 12).fill({ color: 0x8a6b49 }).stroke(line());
  g.ellipse(5, -11, 8.5, 8.5).fill({ color: 0xe5683a });
  g.circle(8, -24, 9).fill({ color: 0x8a6b49 }).stroke(line()).ellipse(11, -21, 5.5, 5).fill({ color: 0xe5683a });
  g.circle(11, -26, 1.9).fill({ color: INK });
  g.poly([16, -25, 24, -23, 16, -20]).fill({ color: 0xe0b35a }).stroke(line(1.6));
  g.circle(25, -21, 4).fill({ color: 0xe0b35a }).stroke(line(1.6)).circle(24, -21, 0.8).circle(26, -21, 0.8).fill({ color: INK });
  g.ellipse(-3, -13, 7, 5).fill({ color: 0x6b5236 }).stroke(line(1.8));
}

function squirrel(g: Graphics): void {
  shadow(g, 23);
  g.moveTo(-8, -4).bezierCurveTo(-42, 0, -40, -44, -26, -60).bezierCurveTo(-14, -72, -2, -58, -14, -50).bezierCurveTo(-22, -40, -14, -20, -4, -14).closePath().fill({ color: 0xb5622f }).stroke(line(3));
  g.ellipse(4, -15, 14, 16).fill({ color: 0xc9743a }).stroke(line()).ellipse(7, -12, 8, 10).fill({ color: 0xf6ddb8 });
  g.poly([-3, -48, -5, -61, 4, -52]).poly([11, -51, 18, -61, 18, -47]).fill({ color: 0xc9743a }).stroke(line(2));
  g.ellipse(7, -40, 15, 13).fill({ color: 0xc9743a }).stroke(line()).ellipse(9, -35, 9, 7).fill({ color: 0xf6ddb8 });
  eyes(g, 8, -42, 12, 2.7);
  g.circle(10, -37, 2).fill({ color: INK });
  smile(g, 10, -33);
  g.roundRect(-7, -31, 24, 6, 3).fill({ color: 0x5f9a6b }).stroke(line(2));
}

export function drawToad(color: number, hat: number): Graphics {
  const g = new Graphics();
  shadow(g, 24);
  g.ellipse(-17, -4, 10, 6).ellipse(17, -4, 10, 6).fill({ color }).stroke(line());
  g.ellipse(0, -18, 22, 20).fill({ color }).stroke(line(3)).ellipse(0, -12, 14, 12).fill({ color: 0xf3e7c0 });
  g.circle(-11, -39, 8).circle(11, -39, 8).fill({ color }).stroke(line()).circle(-11, -39, 4.6).circle(11, -39, 4.6).fill({ color: 0xfff3c4 }).circle(-10, -39, 2.1).circle(10, -39, 2.1).fill({ color: INK });
  g.moveTo(-11, -24).quadraticCurveTo(0, -18, 11, -24).stroke(line(2));
  g.ellipse(0, -47, 15, 4.5).fill({ color: hat }).stroke(line(2)).roundRect(-9, -62, 18, 15, 3).fill({ color: hat }).stroke(line(2));
  return g;
}

/** The traveler, standing on their own feet at 0,0. The two toads stand apart, so they are drawn by their game. */
export function drawTraveler(id: FavorId): Container {
  const c = new Container();
  if (id === 'quarrel') {
    const [a, b] = [drawToad(0x7da84f, 0x8c3c5a), drawToad(0xb0843f, 0x3c5a8c)];
    a.position.set(-62, 0);
    b.position.set(62, 0);
    c.addChild(a, b);
    return c;
  }
  const g = new Graphics();
  ({ kite: hedgehog, egg: hen, riddle: tortoise, fireflies: mouse, bird: robin, pinecones: squirrel })[id](g);
  c.addChild(g);
  return c;
}

export function drawPot(): Graphics {
  const g = new Graphics();
  shadow(g, 22);
  g.moveTo(-15, -34).bezierCurveTo(-30, -20, -22, 0, -12, 1).lineTo(12, 1).bezierCurveTo(22, 0, 30, -20, 15, -34).closePath().fill({ color: 0xc4703f }).stroke(line(3));
  g.ellipse(0, -35, 17, 5).fill({ color: 0x7a3f22 }).stroke(line());
  eyes(g, 0, -20, 14, 2.4);
  g.moveTo(-5, -11).quadraticCurveTo(0, -14, 5, -11).stroke(line(2));
  return g;
}

export function drawNest(g: Graphics, x: number, y: number): void {
  g.ellipse(x, y + 3, 34, 12).fill({ color: 0x0b120e, alpha: 0.4 });
  g.ellipse(x, y - 6, 32, 14).fill({ color: 0x9a7440 }).stroke(line(3));
  for (let i = 0; i < 9; i++) g.moveTo(x - 30 + i * 7, y - 2).lineTo(x - 22 + i * 6, y - 13 + (i % 3) * 3).stroke({ color: 0xd8b066, width: 2.4, cap: 'round' });
  g.ellipse(x, y - 9, 20, 6.5).fill({ color: 0x5f4526 });
}

export function drawEgg(g: Graphics, x: number, y: number, cracks: number, lean: number): void {
  const a = lean * 0.6;
  const pts: number[] = [];
  for (let i = 0; i < 24; i++) {
    const t = (i / 24) * Math.PI * 2;
    const px = Math.cos(t) * 11;
    const py = Math.sin(t) * (Math.sin(t) < 0 ? 16 : 12);
    pts.push(x + px * Math.cos(a) - py * Math.sin(a), y + px * Math.sin(a) + py * Math.cos(a));
  }
  g.poly(pts).fill({ color: 0xfff4dc }).stroke(line());
  g.circle(x - 3, y + 3, 1.8).circle(x + 4, y - 3, 1.5).fill({ color: 0xd9a878 });
  if (cracks > 0) g.moveTo(x - 9, y - 3).lineTo(x - 4, y + 1).lineTo(x - 1, y - 5).lineTo(x + 3, y - 1).stroke(line(1.8));
  if (cracks > 1) g.moveTo(x + 9, y + 2).lineTo(x + 3, y + 5).lineTo(x + 1, y + 9).stroke(line(1.8));
}

export function drawKite(g: Graphics, x: number, y: number, hand: { x: number; y: number }): void {
  g.moveTo(x, y + 20).quadraticCurveTo((x + hand.x) / 2 + 26, (y + hand.y) / 2 + 30, hand.x, hand.y).stroke({ color: 0xfff6e0, width: 2, alpha: 0.85 });
  g.poly([x, y - 30, x + 20, y - 6, x, y + 22, x - 20, y - 6]).fill({ color: 0xe5683a }).stroke(line(3));
  g.poly([x, y - 30, x + 20, y - 6, x, y - 6]).fill({ color: 0xffc857 }).poly([x - 20, y - 6, x, y - 6, x, y + 22]).fill({ color: 0x5fa8a0 });
  eyes(g, x, y - 9, 11, 2.2);
  g.moveTo(x - 5, y - 1).quadraticCurveTo(x, y + 4, x + 6, y - 2).stroke(line(1.8));
}

export function drawPinecone(g: Graphics, x: number, y: number): void {
  g.ellipse(x, y, 8, 10.5).fill({ color: 0x8a5a33 }).stroke(line(2));
  for (const dy of [-5, 0, 5]) g.moveTo(x - 6, y + dy).quadraticCurveTo(x, y + dy + 5, x + 6, y + dy).stroke({ color: 0x5c3a1f, width: 1.8 });
}

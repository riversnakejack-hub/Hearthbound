import { Container, Graphics } from 'pixi.js';
import { SIGHTS } from '../data/sights';
import type { ActId } from '../sim/types';
import { mix, shade } from './floorDressing';

/** The places behind the postcards. Each stands on its own feet, so the hero walks in front of it and behind it. */

const INK = 0x2a1c12;
const SHADOW = { color: 0x1b120a, alpha: 0.36 };

const stumpHouse = (g: Graphics) => {
  g.ellipse(0, 10, 92, 26).fill(SHADOW);
  for (const s of [-1, 1]) g.moveTo(s * 50, 0).quadraticCurveTo(s * 72, 2, s * 88, 14).lineTo(s * 46, 14).closePath().fill({ color: 0x6b4a32 }).stroke({ color: INK, width: 3.5, join: 'round' });
  g.poly([-60, 12, -50, -84, -38, -96, 40, -94, 52, -82, 60, 12]).fill({ color: 0x7d583a }).stroke({ color: INK, width: 4.5, join: 'round' });
  for (const x of [-34, 30, 44]) g.moveTo(x, -76).quadraticCurveTo(x + 5, -36, x - 2, 2).stroke({ color: 0x5b3f29, width: 3 });
  g.ellipse(0, -92, 46, 13).fill({ color: 0xc79a66 }).stroke({ color: INK, width: 3.5 });
  for (const r of [30, 17]) g.ellipse(0, -92, r, r * 0.28).stroke({ color: 0x8c6440, width: 2 });
  g.moveTo(-18, 12).lineTo(-18, -24).quadraticCurveTo(0, -48, 18, -24).lineTo(18, 12).closePath().fill({ color: 0xb5533c }).stroke({ color: INK, width: 3.5, join: 'round' });
  g.circle(10, -8, 3).fill({ color: 0xffd57a });
  for (const [x, y] of [[-36, -56], [32, -60]]) {
    g.circle(x, y, 16).fill({ color: 0xffc85a, alpha: 0.28 });
    g.circle(x, y, 10).fill({ color: 0xffdf8c }).stroke({ color: INK, width: 3 }).moveTo(x - 10, y).lineTo(x + 10, y).moveTo(x, y - 10).lineTo(x, y + 10).stroke({ color: INK, width: 2 });
  }
  g.roundRect(18, -126, 14, 34, 3).fill({ color: 0x77706a }).stroke({ color: INK, width: 3 });
  for (const [x, y, r] of [[28, -140, 7], [37, -156, 10], [30, -176, 13]]) g.circle(x, y, r).fill({ color: 0xd9dfd6, alpha: 0.42 });
  for (const [x, c] of [[-78, 0xd9674f], [78, 0xf0c45a]]) g.roundRect(x - 4, -8, 8, 18, 3).fill({ color: 0xeadcc0 }).stroke({ color: INK, width: 2 }).ellipse(x, -10, 15, 10).fill({ color: c }).stroke({ color: INK, width: 2.5 });
};
const footprintPond = (g: Graphics) => {
  const print = (out: number, color: number, alpha = 1) => {
    g.ellipse(0, -18, 104 + out, 44 + out * 0.7).fill({ color, alpha });
    for (const [x, y, r] of [[-92, -72, 19], [-52, -86, 20], [-8, -92, 21], [38, -88, 22], [86, -74, 30]]) g.ellipse(x, y, r + out * 0.7, (r + out * 0.7) * 0.62).fill({ color, alpha });
  };
  print(13, 0x3a2f20, 0.9);
  print(0, 0x2f7f86);
  g.ellipse(-24, -30, 52, 12).fill({ color: 0x8fe0d8, alpha: 0.42 });
  for (const [x, y] of [[62, -6], [-66, 2]]) g.ellipse(x, y, 17, 8).fill({ color: 0x5f9a54 }).stroke({ color: INK, width: 2 });
  const duck = (x: number, y: number, s: number, flip: number, body: number) => {
    g.ellipse(x, y, 17 * s, 10 * s).fill({ color: body }).stroke({ color: INK, width: 2.5 });
    g.circle(x + flip * 13 * s, y - 12 * s, 7.5 * s).fill({ color: body === 0xf2d06a ? body : 0x3f7f5a }).stroke({ color: INK, width: 2.5 });
    g.poly([x + flip * 19 * s, y - 14 * s, x + flip * 29 * s, y - 11 * s, x + flip * 19 * s, y - 8 * s]).fill({ color: 0xe8943c });
  };
  duck(14, -22, 1.1, 1, 0xefe6d2);
  for (let i = 0; i < 3; i += 1) duck(-22 - i * 22, -18 + i * 3, 0.5, 1, 0xf2d06a);
};
const oakSwing = (g: Graphics) => {
  g.ellipse(0, 12, 120, 32).fill(SHADOW);
  g.poly([-34, 14, -18, -24, -20, -112, 16, -112, 18, -24, 40, 14]).fill({ color: 0x5f4430 }).stroke({ color: INK, width: 4.5, join: 'round' });
  g.moveTo(8, -102).quadraticCurveTo(56, -126, 104, -118).stroke({ color: INK, width: 19, cap: 'round' }).moveTo(8, -102).quadraticCurveTo(56, -126, 104, -118).stroke({ color: 0x5f4430, width: 12, cap: 'round' });
  for (const [x, y, rx, ry, c] of [[-62, -128, 58, 40, 0x2c5f3c], [64, -150, 62, 40, 0x2c5f3c], [0, -172, 84, 50, 0x3b7648], [-20, -192, 46, 24, 0x5a9657]]) {
    g.ellipse(x, y, rx, ry).fill({ color: c });
    if (c !== 0x5a9657) g.stroke({ color: INK, width: 3.5, alpha: 0.85 });
  }
  for (const x of [66, 98]) g.moveTo(x, -118).lineTo(x + 3, -28).stroke({ color: 0xd9c08c, width: 3.5 });
  g.roundRect(58, -32, 54, 10, 4).fill({ color: 0xb98a4e }).stroke({ color: INK, width: 3 });
  g.circle(-2, -66, 7).fill({ color: 0x3c2a1c }).stroke({ color: INK, width: 2 });
  g.moveTo(-10, -44).lineTo(8, -34).moveTo(8, -44).lineTo(-10, -34).stroke({ color: 0xd9b27a, width: 2.5 });
};
const lanternLady = (g: Graphics) => {
  g.ellipse(0, 12, 88, 26).fill(SHADOW);
  g.poly([-58, 12, -50, -18, 50, -18, 58, 12]).fill({ color: 0x53666b }).stroke({ color: INK, width: 4, join: 'round' });
  g.moveTo(-30, -18).quadraticCurveTo(-20, -84, -15, -108).lineTo(15, -108).quadraticCurveTo(22, -80, 34, -18).closePath().fill({ color: 0x82979a }).stroke({ color: INK, width: 4, join: 'round' });
  for (const x of [-12, 2, 16]) g.moveTo(x * 0.5, -92).quadraticCurveTo(x, -56, x * 1.4, -22).stroke({ color: 0x5f7478, width: 3 });
  g.circle(0, -124, 17).fill({ color: 0x93a7a9 }).stroke({ color: INK, width: 3.5 });
  g.moveTo(-18, -122).quadraticCurveTo(0, -160, 18, -122).quadraticCurveTo(24, -98, 14, -98).quadraticCurveTo(16, -126, 0, -138).quadraticCurveTo(-16, -126, -14, -98).quadraticCurveTo(-24, -98, -18, -122).fill({ color: 0x6b8084 }).stroke({ color: INK, width: 3, join: 'round' });
  for (const [w, c] of [[14, INK], [8, 0x82979a]] as const) g.moveTo(12, -96).quadraticCurveTo(40, -112, 44, -150).stroke({ color: c, width: w, cap: 'round' });
  g.circle(46, -172, 44).fill({ color: 0xffc85a, alpha: 0.13 });
  g.circle(46, -172, 25).fill({ color: 0xffd98a, alpha: 0.24 });
  g.roundRect(34, -188, 24, 30, 6).fill({ color: 0xffe09a }).stroke({ color: INK, width: 3.5 }).moveTo(46, -188).lineTo(46, -158).stroke({ color: INK, width: 2 }).poly([32, -188, 46, -202, 60, -188]).fill({ color: 0xb98a3c }).stroke({ color: INK, width: 3, join: 'round' });
  g.ellipse(-34, -14, 24, 7).fill({ color: 0x3f8265 });
  g.ellipse(-8, -62, 9, 14).fill({ color: 0x3f8265, alpha: 0.7 });
};
const strandedFerry = (g: Graphics) => {
  g.ellipse(0, 14, 168, 32).fill(SHADOW);
  g.poly([-150, -38, -112, 12, 116, 12, 158, -50, 100, -36, -96, -30]).fill({ color: 0x5e4334 }).stroke({ color: INK, width: 4.5, join: 'round' });
  g.moveTo(-132, -14).quadraticCurveTo(0, -4, 138, -22).stroke({ color: 0xd9a84e, width: 5 });
  g.poly([-74, -32, -70, -92, 62, -96, 68, -36]).fill({ color: 0xd8c8a2 }).stroke({ color: INK, width: 4, join: 'round' });
  g.poly([-88, -90, -66, -116, 60, -120, 80, -94]).fill({ color: 0x3f7f7a }).stroke({ color: INK, width: 4, join: 'round' });
  for (const x of [-48, -12, 24]) g.roundRect(x, -78, 24, 22, 5).fill({ color: 0xffd98a }).stroke({ color: INK, width: 3 });
  g.poly([34, -118, 38, -164, 62, -166, 64, -120]).fill({ color: 0xb5533c }).stroke({ color: INK, width: 3.5, join: 'round' });
  g.moveTo(-96, -34).lineTo(-98, -140).stroke({ color: INK, width: 6, cap: 'round' });
  g.moveTo(-98, -138).quadraticCurveTo(-20, -116, 48, -164).stroke({ color: INK, width: 2 });
  for (const [x, y, c] of [[-72, -133, 0xf2a7c1], [-42, -130, 0x6ff5dd], [-10, -134, 0xffe27a], [20, -144, 0x85d7ff]]) g.circle(x, y + 8, 7).fill({ color: c }).stroke({ color: INK, width: 2 });
  for (const [x, y] of [[-120, 4], [92, 6], [20, 9]]) g.ellipse(x, y, 30, 9).fill({ color: 0x3f8265 });
};
const sunkenClock = (g: Graphics) => {
  g.ellipse(0, 12, 150, 30).fill({ color: 0x2f6f78, alpha: 0.75 }).stroke({ color: INK, width: 2, alpha: 0.4 });
  g.moveTo(-118, 8).arc(0, 8, 118, Math.PI, 0).closePath().fill({ color: 0xb98a3c }).stroke({ color: INK, width: 5, join: 'round' });
  g.moveTo(-96, 8).arc(0, 8, 96, Math.PI, 0).closePath().fill({ color: 0xefe3c4 }).stroke({ color: INK, width: 3.5, join: 'round' });
  for (let i = 0; i <= 6; i += 1) {
    const a = Math.PI + (i / 6) * Math.PI;
    g.moveTo(Math.cos(a) * 88, 4 + Math.sin(a) * 88).lineTo(Math.cos(a) * 72, 4 + Math.sin(a) * 72).stroke({ color: INK, width: i % 3 === 0 ? 7 : 4, cap: 'round' });
  }
  g.moveTo(0, 2).lineTo(-36, -38).stroke({ color: INK, width: 8, cap: 'round' }).moveTo(0, 2).lineTo(34, -62).stroke({ color: INK, width: 5, cap: 'round' });
  g.circle(0, 0, 9).fill({ color: 0xb98a3c }).stroke({ color: INK, width: 3 });
  g.moveTo(-96, -20).quadraticCurveTo(-80, -72, -50, -84).quadraticCurveTo(-62, -58, -72, -26).closePath().fill({ color: 0x3f8265, alpha: 0.85 });
  for (const x of [-132, 128]) g.ellipse(x, 14, 20, 8).fill({ color: 0x5f9a54 }).stroke({ color: INK, width: 2 });
};
const whaleBones = (g: Graphics) => {
  g.ellipse(0, 8, 210, 40).fill(SHADOW);
  for (const [w, c] of [[17, INK], [11, 0xefe3c8]] as const) g.moveTo(-150, 4).quadraticCurveTo(10, -16, 205, 2).stroke({ color: c, width: w, cap: 'round' });
  for (let i = 0; i < 7; i += 1) {
    const x = -112 + i * 42, h = 118 - Math.abs(i - 2.6) * 17;
    for (const [w, c] of [[14, INK], [8.5, 0xf4ead2]] as const) g.moveTo(x, 2).bezierCurveTo(x - 34, -h * 0.5, x - 16, -h, x + 22, -h * 1.05).stroke({ color: c, width: w, cap: 'round' });
  }
  g.moveTo(-150, 10).bezierCurveTo(-250, 16, -262, -44, -206, -62).bezierCurveTo(-172, -74, -140, -46, -138, -4).closePath().fill({ color: 0xf0e5cc }).stroke({ color: INK, width: 4 });
  g.circle(-198, -30, 10).fill({ color: 0x59452f });
  g.moveTo(-236, -4).quadraticCurveTo(-200, 2, -168, -6).stroke({ color: INK, width: 3, cap: 'round' });
};
const sandCastle = (g: Graphics) => {
  g.ellipse(0, 10, 128, 30).fill(SHADOW);
  const tower = (x: number, y: number, w: number, h: number, flag?: number) => {
    g.poly([x - w * 0.6, y, x - w * 0.46, y - h, x + w * 0.46, y - h, x + w * 0.6, y]).fill({ color: 0xe4bf80 }).stroke({ color: INK, width: 3.5, join: 'round' });
    for (const s of [-0.36, 0, 0.36]) g.rect(x + s * w - w * 0.1, y - h - 9, w * 0.2, 10).fill({ color: 0xeecb8e }).stroke({ color: INK, width: 2.5 });
    g.roundRect(x - 5, y - h * 0.62, 10, 15, 5).fill({ color: 0x6b4a2b });
    if (flag) g.moveTo(x, y - h - 8).lineTo(x, y - h - 40).stroke({ color: INK, width: 3 }).poly([x, y - h - 40, x + 24, y - h - 32, x, y - h - 23]).fill({ color: flag }).stroke({ color: INK, width: 2 });
  };
  tower(-62, -12, 46, 66, 0xd9674f);
  tower(64, -12, 46, 58, 0x4f9fb0);
  g.poly([-70, 6, -64, -40, 66, -40, 72, 6]).fill({ color: 0xdcb473 }).stroke({ color: INK, width: 3.5, join: 'round' });
  tower(0, -14, 58, 92, 0xf0b94a);
  g.roundRect(-13, -28, 26, 34, 13).fill({ color: 0x6b4a2b }).stroke({ color: INK, width: 3 });
  // Somebody left in a hurry
  g.poly([104, 4, 112, -24, 138, -24, 132, 6]).fill({ color: 0xd9674f }).stroke({ color: INK, width: 3, join: 'round' });
  g.moveTo(-112, 6).lineTo(-126, -38).stroke({ color: INK, width: 9, cap: 'round' }).moveTo(-112, 6).lineTo(-126, -38).stroke({ color: 0xc08a50, width: 5, cap: 'round' });
};
const beachHuts = (g: Graphics) => {
  [0xd9674f, 0xf0c45a, 0x4f9fb0].forEach((color, i) => {
    const x = (i - 1) * 112, y = i === 1 ? 6 : 0;
    g.ellipse(x, y + 8, 60, 16).fill(SHADOW);
    g.rect(x - 42, y - 82, 84, 84).fill({ color: 0xf2e6cb }).stroke({ color: INK, width: 4 });
    for (let s = 0; s < 4; s += 1) g.rect(x - 40 + s * 22, y - 80, 11, 80).fill({ color });
    g.poly([x - 54, y - 78, x, y - 126, x + 54, y - 78]).fill({ color: shade(color, 0.82) }).stroke({ color: INK, width: 4, join: 'round' });
    g.roundRect(x - 15, y - 50, 30, 52, 4).fill({ color: 0x8a5f3c }).stroke({ color: INK, width: 3 });
    g.circle(x + 7, y - 24, 2.8).fill({ color: 0xf0c45a });
    g.circle(x, y - 94, 8).fill({ color: 0xfbe9b8 }).stroke({ color: INK, width: 2.5 });
  });
};
const shipInABottle = (g: Graphics) => {
  g.ellipse(0, 12, 176, 34).fill(SHADOW);
  g.poly([-52, -46, 96, -46, 74, -8, -32, -8]).fill({ color: 0x8a5f3c }).stroke({ color: INK, width: 3, join: 'round' });
  for (const [x, h] of [[-12, 72], [46, 84]]) {
    g.moveTo(x, -46).lineTo(x, -46 - h).stroke({ color: INK, width: 4 });
    g.moveTo(x + 2, -42 - h).quadraticCurveTo(x + 50, -40 - h * 0.55, x + 2, -54).closePath().fill({ color: 0xf5ead2 }).stroke({ color: INK, width: 2.5 });
  }
  g.roundRect(-118, -142, 248, 150, 66).fill({ color: 0x9fe3d4, alpha: 0.28 }).stroke({ color: INK, width: 4.5 });
  g.moveTo(-90, -118).quadraticCurveTo(0, -140, 84, -122).stroke({ color: 0xffffff, width: 7, alpha: 0.5, cap: 'round' });
  g.roundRect(-176, -90, 64, 44, 10).fill({ color: 0x9fe3d4, alpha: 0.5 }).stroke({ color: INK, width: 4 });
  g.roundRect(-196, -84, 26, 32, 6).fill({ color: 0xc08a50 }).stroke({ color: INK, width: 3.5 });
  g.ellipse(6, 10, 132, 17).fill({ color: 0xdcb377 });
};
const picnic = (g: Graphics) => {
  g.ellipse(4, 2, 104, 36).fill({ color: 0xf5ead2 }).stroke({ color: INK, width: 3.5 });
  for (const s of [-60, -20, 20, 60]) g.ellipse(4 + s, 2, 8, 31).fill({ color: 0xd9674f, alpha: 0.8 });
  g.moveTo(40, -2).lineTo(20, -148).stroke({ color: INK, width: 8, cap: 'round' }).moveTo(40, -2).lineTo(20, -148).stroke({ color: 0xe9d6b0, width: 4, cap: 'round' });
  g.moveTo(-82, -106).quadraticCurveTo(10, -214, 116, -130).quadraticCurveTo(16, -126, -82, -106).fill({ color: 0x4f9fb0 }).stroke({ color: INK, width: 4, join: 'round' });
  g.moveTo(-42, -112).quadraticCurveTo(-4, -168, 18, -172).quadraticCurveTo(30, -150, 20, -122).closePath().fill({ color: 0xf5ead2 });
  g.roundRect(-74, -30, 42, 28, 6).fill({ color: 0xb98a4e }).stroke({ color: INK, width: 3 }).moveTo(-70, -30).quadraticCurveTo(-53, -58, -36, -30).stroke({ color: INK, width: 3.5 });
  g.ellipse(-4, -9, 15, 12).fill({ color: 0xefe3c8 }).stroke({ color: INK, width: 3 }).moveTo(10, -12).lineTo(20, -20).stroke({ color: INK, width: 4, cap: 'round' });
};
const beachedBoat = (g: Graphics) => {
  g.ellipse(0, 10, 132, 26).fill(SHADOW);
  g.moveTo(-118, 2).bezierCurveTo(-92, -86, 86, -92, 124, -4).quadraticCurveTo(0, 20, -118, 2).fill({ color: 0x4f8f98 }).stroke({ color: INK, width: 4.5, join: 'round' });
  for (const t of [0.34, 0.66]) g.moveTo(-114 + t * 14, -2 - t * 32).bezierCurveTo(-60, -16 - t * 62, 60, -18 - t * 64, 118 - t * 14, -6 - t * 30).stroke({ color: 0x2f646c, width: 3, alpha: 0.8 });
  g.moveTo(-112, -6).quadraticCurveTo(4, -106, 120, -8).stroke({ color: 0xf2e6cb, width: 5 });
  for (const s of [-1, 1]) g.moveTo(s * 50 - 60, 20).lineTo(s * 34 + 66, 2).stroke({ color: INK, width: 8, cap: 'round' }).moveTo(s * 50 - 60, 20).lineTo(s * 34 + 66, 2).stroke({ color: 0xc79a5e, width: 4.5, cap: 'round' });
  g.ellipse(-4, -74, 19, 11).fill({ color: 0xf7f2e6 }).stroke({ color: INK, width: 3 }).circle(14, -85, 8).fill({ color: 0xf7f2e6 }).stroke({ color: INK, width: 3 }).poly([21, -86, 32, -83, 21, -80]).fill({ color: 0xf0b94a });
};
const giantShell = (g: Graphics) => {
  g.ellipse(4, 10, 112, 25).fill(SHADOW);
  g.moveTo(-96, 6).bezierCurveTo(-116, -120, 64, -172, 98, -62).bezierCurveTo(108, -14, 72, 10, 20, 8).closePath().fill({ color: 0xefcfae }).stroke({ color: INK, width: 4.5, join: 'round' });
  for (let i = 0; i < 6; i += 1) {
    const a = -2.9 + i * 0.44;
    g.moveTo(22, -52).quadraticCurveTo(22 + Math.cos(a) * 50, -62 + Math.sin(a) * 52, 14 + Math.cos(a) * 92, -42 + Math.sin(a) * 78).stroke({ color: 0xc98366, width: 7, alpha: 0.8, cap: 'round' });
  }
  for (const r of [38, 24, 11]) g.circle(24, -50, r).fill({ color: r === 24 ? 0xf7e3ca : 0xe0a888 }).stroke({ color: INK, width: 2.5 });
  g.moveTo(-92, 2).quadraticCurveTo(-62, -36, -18, 8).closePath().fill({ color: 0x6b4434 }).stroke({ color: INK, width: 3 });
  for (const x of [-64, -50]) g.circle(x, -8, 3).fill({ color: 0xffe9a8 });
};
const kite = (g: Graphics) => {
  g.ellipse(0, 6, 22, 7).fill(SHADOW);
  g.moveTo(0, 4).lineTo(-4, -46).stroke({ color: INK, width: 11, cap: 'round' }).moveTo(0, 4).lineTo(-4, -46).stroke({ color: 0x8a5f3c, width: 6.5, cap: 'round' });
  g.moveTo(-4, -44).quadraticCurveTo(70, -60, 110, -172).stroke({ color: 0xf5ead2, width: 2 });
  g.poly([110, -236, 148, -192, 110, -144, 78, -190]).fill({ color: 0xd9674f }).stroke({ color: INK, width: 4, join: 'round' });
  g.poly([110, -236, 148, -192, 110, -190]).fill({ color: 0xf0c45a });
  g.poly([110, -144, 78, -190, 110, -190]).fill({ color: 0x4f9fb0 });
  g.moveTo(110, -144).bezierCurveTo(90, -120, 124, -108, 104, -82).stroke({ color: INK, width: 2.5 });
  for (const [x, y] of [[101, -124], [113, -104]]) g.poly([x - 9, y - 6, x, y, x - 9, y + 6, x + 9, y - 6, x, y, x + 9, y + 6]).fill({ color: 0xf0c45a });
};
const standingStones = (g: Graphics) => {
  g.ellipse(0, 12, 140, 34).fill(SHADOW);
  for (const [x, y, w, h] of [[-84, -8, 34, 96], [-30, -20, 32, 124], [34, -20, 34, 108], [88, -6, 32, 84]]) {
    g.poly([x - w * 0.55, y + 12, x - w * 0.46, y - h, x + w * 0.14, y - h - 12, x + w * 0.5, y - h + 8, x + w * 0.58, y + 12]).fill({ color: mix(0x8f8b78, 0x5f7378, (x + 90) / 260) }).stroke({ color: INK, width: 4, join: 'round' });
    g.circle(x, y - h * 0.55, 8).stroke({ color: 0x8ff0dd, width: 3, alpha: 0.75 }).moveTo(x, y - h * 0.55 + 8).lineTo(x, y - h * 0.3).stroke({ color: 0x8ff0dd, width: 3, alpha: 0.75 });
    g.ellipse(x - 2, y + 8, w * 0.62, 7).fill({ color: 0x7c8c45 });
  }
};

const DRAW: Record<string, (g: Graphics) => void> = {
  stump_house: stumpHouse, giant_footprint: footprintPond, oak_swing: oakSwing,
  lantern_lady: lanternLady, stranded_ferry: strandedFerry, sunken_clock: sunkenClock,
  whale_bones: whaleBones, sand_castle: sandCastle, beach_huts: beachHuts, ship_in_a_bottle: shipInABottle, picnic, beached_boat: beachedBoat, giant_shell: giantShell, kite, standing_stones: standingStones,
};
export const hasDrawing = (id: string): boolean => Object.hasOwn(DRAW, id);

/** `floor` takes the ones that lie flat, which nobody can stand behind. */
export function buildSights(act: ActId, floor: Container, entities: Container): void {
  for (const sight of SIGHTS) {
    if (sight.act !== act || sight.half === 0) continue;
    const g = new Graphics();
    DRAW[sight.id](g);
    g.position.set(sight.at.x, sight.at.y);
    g.zIndex = sight.at.y;
    (sight.id === 'giant_footprint' ? floor : entities).addChild(g);
  }
}

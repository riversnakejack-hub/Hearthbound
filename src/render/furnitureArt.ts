import { Assets, Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { DYE_MAP } from '../data/dyes';
import { FURNITURE_MAP } from '../data/housing';
import { getFacing, getTilt } from '../sim/cottageRoom';
import type { DyeId, FishId, FurnitureId } from '../sim/types';

const INK = 0x22150e;
const OAK = 0x8a5a35;
const OAK_LIGHT = 0xa8733f;
const OAK_DARK = 0x5f3b22;
const GOLD = 0xe2b04f;
const CREAM = 0xf6e9cf;
const OUTLINE = { color: INK, width: 2.6, join: 'round', cap: 'round' } as const;
const THIN = { color: INK, width: 1.6, join: 'round', cap: 'round' } as const;

export function mixColor(from: number, to: number, share: number): number {
  const channel = (shift: number) => Math.round(((from >> shift) & 0xff) * (1 - share) + ((to >> shift) & 0xff) * share);
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

/** What a drawing gets to work with: the part that takes a dye comes in three shades. */
interface Brush {
  g: Graphics;
  /** Another layer on top, for the parts that move. */
  layer: (x?: number, y?: number) => Graphics;
  main: number;
  light: number;
  dark: number;
  /** A painted picture. Floor pieces stand on its lower edge, wall pieces hang by its middle. */
  picture: (file: string, height: number, standsAt?: number) => void;
  /** A storybook drawing of that name, `size` pixels for the whole sheet. */
  sheet: (id: FurnitureId, size: number, middle?: number) => void;
  /** The painted fish of that name, by its middle. */
  swim: (id: FishId, size: number, y: number) => void;
  /** One color for each holiday on the keepsake string. */
  charms: readonly number[];
  /** One color for every kind of fish the hero has caught. */
  catches: readonly number[];
  /** False for a lamp somebody has put out. */
  lit: boolean;
}

/** Laid over a lamp that is out. */
const UNLIT = 0x9c95ad;

type Animate = (t: number) => void;
/** The middle of the piece on the floor is (0, 0). */
type Draw = (b: Brush) => Animate | void;

const shadow = (g: Graphics, w: number, y = 10) => g.ellipse(0, y, w, w * 0.28).fill({ color: 0x0b0806, alpha: 0.34 });
const glow = (g: Graphics, x: number, y: number, r: number, color: number) => {
  for (const share of [1, 0.68, 0.4]) g.circle(x, y, r * share).fill({ color, alpha: 0.1 });
};

const loaded = new Map<string, Promise<Texture | null>>();
/** Painted pieces are only fetched once somebody puts one up. */
function loadPicture(file: string): Promise<Texture | null> {
  const url = `/assets/sprites/house_${file}.png`;
  const wait = loaded.get(url) ?? Assets.load<Texture>(url).catch(() => null);
  loaded.set(url, wait);
  return wait;
}

function loadSheet(id: FurnitureId | FishId, folder = 'furniture'): Promise<Texture | null> {
  const url = `/assets/${folder}/${id}.svg`;
  const wait = loaded.get(url) ?? Assets.load<Texture>({ src: url, data: { resolution: 2 } }).catch(() => null);
  loaded.set(url, wait);
  return wait;
}

const sides = new Map<FurnitureId, Promise<string | null>>();
/** Drawings from the side, facing right. Fetched once somebody picks such a piece up. */
function loadSide(id: FurnitureId): Promise<string | null> {
  const wait =
    sides.get(id) ??
    fetch(`/assets/furniture/${id}_side.svg`)
      .then((res) => res.text())
      .then((text) => (text.startsWith('<svg') ? text : null))
      .catch(() => null);
  sides.set(id, wait);
  return wait;
}

/** The three shades in those files that stand for the part that takes a dye. */
const SIDE_SHADES = { main: /#C0504D/gi, light: /#DDA09B/gi, dark: /#7A302E/gi };
/** The middle of the floor line in those files, and where that is on the floor of the room. */
const SIDE_FEET = { x: 100, y: 180, floor: 16 };
/** These fill their whole sheet, so they are drawn as small as their front. */
const SIDE_SCALE: Partial<Record<FurnitureId, number>> = { clackclaw_trophy: 0.6, wisp_trophy: 0.6, kraken_trophy: 0.6, aquarium: 0.8 };
const SIDE_GLOW: Partial<Record<FurnitureId, { y: number; r: number; color: number }>> = {
  bellkeeper_chime: { y: -28, r: 48, color: 0x6ff5dd },
  floating_lectern: { y: -52, r: 42, color: 0x8fd6ff },
  barnacle_king_trophy: { y: -44, r: 52, color: 0xf4b542 },
};

function drawSide(id: FurnitureId, { g, layer, main, light, dark }: Brush): Animate | void {
  shadow(g, (FURNITURE_MAP[id].side ?? 30) + 4, SIDE_FEET.floor - 3);
  const halo = SIDE_GLOW[id];
  if (halo) glow(g, 0, halo.y, halo.r, halo.color);
  const art = layer(0, SIDE_FEET.floor);
  art.pivot.set(SIDE_FEET.x, SIDE_FEET.y);
  art.scale.set(SIDE_SCALE[id] ?? 1);
  void loadSide(id).then((text) => {
    if (!text || art.destroyed) return;
    const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;
    art.svg(text.replace(SIDE_SHADES.main, hex(main)).replace(SIDE_SHADES.light, hex(light)).replace(SIDE_SHADES.dark, hex(dark)));
  });
  if (id === 'bear_rocker') return (t) => (art.rotation = Math.sin(t * 1.2) * 0.035);
}

/** Where the bulbs hang in the painted string of lights, from its middle. */
const BULBS: ReadonlyArray<readonly [number, number, number]> = [
  [-90, 2, 0xffc06a], [-71, 10, 0xff6a4a], [-53, 10, 0x6fd08a], [-41, 3, 0x7fc4f0], [-24, 1, 0xffc06a], [-9, 9, 0xff8a4a],
  [12, 9, 0x6fd08a], [26, 2, 0x7fc4f0], [41, 2, 0xffc06a], [57, 9, 0xff6a4a], [77, 10, 0x6fd08a], [91, 2, 0x7fc4f0],
];

/** The shield both act trophies are painted on. */
const drawCrest = (g: Graphics, main: number, dark: number) => {
  g.moveTo(-28, -31).lineTo(28, -31).lineTo(28, 2).quadraticCurveTo(25, 24, 0, 35).quadraticCurveTo(-25, 24, -28, 2).closePath().fill(GOLD).stroke(OUTLINE);
  g.moveTo(-23, -26).lineTo(23, -26).lineTo(23, 1).quadraticCurveTo(20, 19, 0, 29).quadraticCurveTo(-20, 19, -23, 1).closePath().fill(main).stroke({ color: dark, width: 2 });
};

const painted = (file: string, height: number, w: number): Draw => ({ g, picture }) => {
  shadow(g, w, 8);
  picture(file, height, 13);
};

/** Painted on a sheet of 200 by 200, like the side views. Floor pieces stand on its floor line, the others lie or hang by their middle. */
const storybook = (id: FurnitureId, size: number, { w = 30, middle, halo }: { w?: number; middle?: number; halo?: { y: number; r: number; color: number } } = {}): Draw => ({ g, layer, lit, sheet }) => {
  if (middle === undefined) shadow(g, w, SIDE_FEET.floor - 3);
  const light = layer(0, halo?.y ?? 0);
  if (halo && lit) glow(light, 0, 0, halo.r, halo.color);
  sheet(id, size, middle);
  if (halo) return (t) => light.scale.set(1 + Math.sin(t * 2.3) * 0.06);
};

/** A fish with a name, painted on an oak board with a brass sign. */
const plaque = (fish: FishId, water: number): Draw => ({ g, swim }) => {
  g.roundRect(-44, -31, 88, 62, 16).fill(OAK_DARK).stroke(OUTLINE);
  g.roundRect(-38, -26, 76, 44, 11).fill(water).stroke({ color: GOLD, width: 2.5 });
  g.ellipse(-12, -14, 20, 5).fill({ color: 0xffffff, alpha: 0.16 });
  g.roundRect(-17, 19, 34, 9, 3).fill(GOLD).stroke({ color: INK, width: 1.8 });
  swim(fish, 62, -4);
};

/** The color the dyeable part has before anybody dyes it, and how to draw the piece. */
const ART: Record<FurnitureId, { color: number; draw: Draw }> = {
  hearth_rug: {
    color: 0xa63d32,
    draw: ({ g, main, light, dark }) => {
      for (let y = -32; y <= 32; y += 8) g.moveTo(-70, y).lineTo(-62, y).moveTo(62, y).lineTo(70, y);
      g.stroke({ color: 0xe8cf9a, width: 2.4, cap: 'round' });
      g.roundRect(-63, -39, 126, 78, 7).fill(dark).stroke(OUTLINE);
      g.roundRect(-56, -32, 112, 64, 5).fill(main).stroke({ color: GOLD, width: 2 });
      for (const x of [-34, 0, 34]) {
        g.poly([x, -22, x + 17, 0, x, 22, x - 17, 0]).fill(light).stroke({ color: dark, width: 1.6 });
        g.poly([x, -10, x + 8, 0, x, 10, x - 8, 0]).fill(GOLD);
      }
    },
  },
  oak_table: {
    color: 0xc9503f,
    draw: ({ g, main, light, dark }) => {
      shadow(g, 44, 17);
      for (const x of [-34, 26]) g.roundRect(x, -6, 9, 25, 3).fill(OAK_DARK).stroke(OUTLINE);
      g.ellipse(0, -14, 46, 21).fill(OAK).stroke(OUTLINE);
      g.ellipse(0, -18, 46, 20).fill(OAK_LIGHT).stroke(OUTLINE);
      g.poly([-30, -25, 0, -37, 30, -25, 22, -2, 0, 6, -22, -2]).fill(main).stroke(THIN);
      g.poly([-20, -23, 0, -31, 20, -23, 14, -8, 0, -3, -14, -8]).stroke({ color: light, width: 2 });
      g.ellipse(0, -18, 9, 4.5).fill(dark);
      g.roundRect(-6, -30, 12, 12, 4).fill(CREAM).stroke(THIN);
    },
  },
  lantern_stand: {
    color: 0xffd774,
    draw: ({ g, main, light, layer, lit }) => {
      shadow(g, 20);
      g.ellipse(0, 7, 15, 6).fill(OAK_DARK).stroke(OUTLINE);
      g.roundRect(-3.5, -34, 7, 41, 3).fill(OAK).stroke(OUTLINE);
      const halo = layer(0, -44);
      if (lit) glow(halo, 0, 0, 58, main);
      const top = layer();
      top.poly([-12, -34, 12, -34, 16, -56, -16, -56]).fill(main).stroke(OUTLINE);
      top.poly([-5, -36, 5, -36, 7, -54, -7, -54]).fill(mixColor(light, 0xffffff, 0.45));
      top.roundRect(-18, -61, 36, 6, 3).fill(OAK_DARK).stroke(THIN);
      top.roundRect(-14, -36, 28, 5, 2).fill(OAK_DARK).stroke(THIN);
      return (t) => halo.scale.set(1 + Math.sin(t * 2.3) * 0.04 + Math.sin(t * 7.1) * 0.015);
    },
  },
  flower_vase: {
    color: 0x4d88a8,
    draw: ({ g, main, light }) => {
      shadow(g, 17, 9);
      for (const [x, y] of [[-14, -38], [0, -48], [14, -37], [-5, -34], [8, -31]]) g.moveTo(0, -14).lineTo(x, y);
      g.stroke({ color: 0x3f7a4b, width: 3 });
      for (const [x, y, color] of [[-14, -38, 0xffd54f], [14, -37, 0xf08a76], [-5, -32, CREAM], [8, -30, 0xffb45c], [0, -48, 0x8fe0d2]]) {
        for (let i = 0; i < 5; i++) g.circle(x + Math.cos(i * 1.257) * 5, y + Math.sin(i * 1.257) * 5, 4.2).fill(color).stroke({ color: INK, width: 1 });
        g.circle(x, y, 3).fill(0x9c5a28);
      }
      g.moveTo(-7, -19).quadraticCurveTo(-17, -4, -9, 8).lineTo(9, 8).quadraticCurveTo(17, -4, 7, -19).closePath().fill(main).stroke(OUTLINE);
      g.moveTo(-7, -10).quadraticCurveTo(-10, -3, -6, 3).stroke({ color: light, width: 2.6, cap: 'round' });
    },
  },
  armchair: {
    color: 0xa64942,
    draw: ({ g, main, light, dark }) => {
      shadow(g, 42, 16);
      for (const x of [-30, 22]) g.roundRect(x, 8, 8, 10, 2).fill(OAK_DARK).stroke(THIN);
      g.roundRect(-32, -56, 64, 56, 18).fill(dark).stroke(OUTLINE);
      g.roundRect(-25, -49, 50, 42, 13).fill(main);
      for (const [x, y] of [[-10, -36], [10, -36], [0, -26]]) g.circle(x, y, 2).fill(dark);
      g.roundRect(-27, -16, 54, 24, 8).fill(light).stroke(OUTLINE);
      for (const x of [-42, 26]) g.roundRect(x, -28, 16, 40, 8).fill(main).stroke(OUTLINE);
    },
  },
  cat_cushion: {
    color: 0x4f8f6a,
    draw: ({ g, main, light, dark }) => {
      shadow(g, 38, 9);
      g.ellipse(0, 2, 40, 19).fill(dark).stroke(OUTLINE);
      g.ellipse(0, -3, 38, 17).fill(main).stroke(THIN);
      g.ellipse(0, -3, 26, 10.5).fill(light);
      for (const x of [-38, 38]) g.circle(x, 0, 4).fill(GOLD).stroke(THIN);
    },
  },
  potted_pine: {
    color: 0xb5623d,
    draw: ({ g, main, light }) => {
      shadow(g, 21);
      g.roundRect(-3, -24, 6, 16, 2).fill(OAK_DARK);
      for (const [w, y, color] of [[25, -18, 0x2f6b47], [20, -32, 0x397a51], [14, -45, 0x4a9463]]) g.poly([-w, y, 0, y - 20, w, y, w * 0.4, y + 3, -w * 0.4, y + 3]).fill(color).stroke(OUTLINE);
      g.poly([-16, -10, 16, -10, 11, 10, -11, 10]).fill(main).stroke(OUTLINE);
      g.roundRect(-18, -14, 36, 7, 3).fill(light).stroke(OUTLINE);
    },
  },
  tea_kettle_set: {
    color: 0xd48544,
    draw: ({ g, main, light, layer }) => {
      shadow(g, 30, 9);
      g.ellipse(0, 2, 34, 14).fill(OAK).stroke(OUTLINE);
      g.ellipse(0, 0, 28, 10).fill(OAK_LIGHT);
      g.moveTo(-26, -14).quadraticCurveTo(-34, -24, -27, -28).stroke({ color: INK, width: 7, cap: 'round' }).moveTo(-26, -14).quadraticCurveTo(-34, -24, -27, -28).stroke({ color: main, width: 3.5, cap: 'round' });
      g.ellipse(-9, -12, 17, 14).fill(main).stroke(OUTLINE);
      g.ellipse(-14, -16, 5, 6).fill(light);
      g.moveTo(-21, -22).arc(-9, -22, 12, Math.PI, 0).stroke(OUTLINE);
      g.circle(-9, -27, 3).fill(GOLD).stroke(THIN);
      for (const [x, y] of [[16, -2], [22, -12]]) g.roundRect(x - 6, y - 7, 12, 10, 4).fill(CREAM).stroke(THIN);
      const steam = layer(-28, -32);
      return (t) => {
        steam.clear();
        for (let i = 0; i < 3; i++) {
          const k = (t * 0.4 + i / 3) % 1;
          steam.circle(Math.sin(t * 2 + i * 2) * 4, -k * 24, 2.5 + k * 4).fill({ color: 0xffffff, alpha: 0.3 * (1 - k) });
        }
      };
    },
  },
  bookshelf: {
    color: OAK,
    draw: ({ g }) => {
      shadow(g, 42, 12);
      g.roundRect(-38, -54, 76, 66, 4).fill(OAK).stroke(OUTLINE);
      const books = [0xc9503f, 0x4d88a8, 0x56936a, GOLD, 0x6a5a86, 0xd48544];
      for (const [row, y] of [-46, -25, -4].entries()) {
        g.rect(-32, y, 64, 15).fill(0x3b2414);
        for (let i = 0, x = -31; x < 24; i++) {
          const w = 6 + ((i * 5 + row * 3) % 4);
          const h = 10 + ((i * 7 + row) % 5);
          g.rect(x, y + 15 - h, w, h).fill(books[(i + row * 2) % books.length]).stroke({ color: INK, width: 1 });
          x += w + (i % 4 === 3 ? 5 : 0.5);
        }
      }
    },
  },
  alchemy_rack: {
    color: OAK,
    draw: ({ g, layer }) => {
      shadow(g, 36, 12);
      for (const x of [-34, 28]) g.roundRect(x, -50, 6, 62, 2).fill(OAK_DARK).stroke(OUTLINE);
      g.roundRect(-38, -54, 76, 7, 3).fill(OAK).stroke(OUTLINE);
      g.roundRect(-30, 0, 60, 6, 2).fill(OAK).stroke(THIN);
      const bunches = ([[-20, 0xffd54f], [0, 0x7fd6bd], [20, 0xd9694b]] as const).map(([x, color]) => {
        const b = layer(x, -47);
        b.moveTo(0, 0).lineTo(0, 9).stroke({ color: 0xd9c29a, width: 2 });
        for (const dx of [-6, 0, 6]) b.moveTo(0, 9).lineTo(dx, 26);
        b.stroke({ color: 0x4c8a55, width: 3, cap: 'round' });
        for (const dx of [-7, 0, 7]) b.circle(dx, 27, 4.6).fill(color).stroke(THIN);
        return b;
      });
      return (t) => bunches.forEach((b, i) => (b.rotation = Math.sin(t * 1.1 + i) * 0.05));
    },
  },
  grand_banner: {
    color: 0x2f6a62,
    draw: ({ g, main, light, layer }) => {
      shadow(g, 20, 11);
      g.roundRect(-14, 4, 28, 8, 3).fill(OAK_DARK).stroke(OUTLINE);
      g.roundRect(-3, -76, 6, 82, 3).fill(OAK).stroke(OUTLINE);
      const cloth = layer(0, -72);
      cloth.poly([-25, 0, 25, 0, 25, 50, 0, 64, -25, 50]).fill(main).stroke(OUTLINE);
      cloth.poly([-20, 5, 20, 5, 20, 46, 0, 57, -20, 46]).stroke({ color: GOLD, width: 2 });
      cloth.roundRect(-8, 19, 16, 18, 3).fill(0xffe9a8).stroke(THIN);
      cloth.poly([-10, 19, 0, 11, 10, 19]).fill(GOLD).stroke(THIN);
      cloth.circle(0, 28, 4).fill(0xff9640);
      cloth.moveTo(-15, 9).lineTo(-15, 42).stroke({ color: light, width: 1.6, alpha: 0.6 });
      cloth.roundRect(-29, -4, 58, 6, 3).fill(OAK_LIGHT).stroke(OUTLINE);
      return (t) => (cloth.skew.x = Math.sin(t * 0.9) * 0.025);
    },
  },
  weapon_rack: {
    color: OAK,
    draw: ({ g }) => {
      shadow(g, 42, 12);
      g.roundRect(-40, -34, 80, 9, 3).fill(OAK).stroke(OUTLINE);
      g.roundRect(-40, -2, 80, 10, 3).fill(OAK).stroke(OUTLINE);
      for (const x of [-38, 31]) g.roundRect(x, -40, 7, 52, 2).fill(OAK_DARK).stroke(OUTLINE);
      g.poly([-22, -52, -17, -60, -12, -52, -13, -14, -21, -14]).fill(0xc6d8ec).stroke(OUTLINE);
      g.roundRect(-26, -16, 18, 5, 2).fill(GOLD).stroke(THIN);
      g.roundRect(-19, -11, 4, 13, 2).fill(OAK_DARK).stroke(THIN);
      g.roundRect(-1, -48, 5, 52, 2).fill(OAK_LIGHT).stroke(OUTLINE);
      g.circle(1.5, -53, 7.5).fill(0xff9640).stroke(OUTLINE).circle(-0.5, -55, 2.5).fill(0xffe9a8);
      g.circle(21, -18, 14).fill(0x9c5540).stroke(OUTLINE).circle(21, -18, 9).stroke({ color: GOLD, width: 2 }).circle(21, -18, 4).fill(GOLD).stroke(THIN);
    },
  },
  marcus_trophy: {
    color: GOLD,
    draw: ({ g, layer }) => {
      shadow(g, 32, 12);
      glow(g, 0, -26, 46, 0xff9248);
      g.roundRect(-28, -4, 56, 16, 4).fill(OAK_DARK).stroke(OUTLINE);
      g.roundRect(-14, 0, 28, 8, 2).fill(GOLD).stroke(THIN);
      const rattle = layer(0, -5);
      for (const [i, w] of [17, 15, 13, 10.5, 8].entries()) rattle.ellipse(0, -6 - i * 10, w, 8).fill(i % 2 ? 0xf0cf7c : 0xc49547).stroke(OUTLINE);
      // Every few seconds, as if he still had something to say
      return (t) => (rattle.rotation = t % 6 < 0.5 ? Math.sin(t * 60) * 0.06 : 0);
    },
  },
  bellkeeper_chime: {
    color: GOLD,
    draw: ({ g, layer }) => {
      shadow(g, 34, 12);
      glow(g, 0, -28, 48, 0x6ff5dd);
      for (const x of [-32, 25]) g.roundRect(x, -56, 7, 68, 2).fill(OAK_DARK).stroke(OUTLINE);
      g.roundRect(-36, -62, 72, 8, 3).fill(OAK).stroke(OUTLINE);
      const bell = layer(0, -54);
      bell.circle(0, 42, 5).fill(0x9ef7e8).stroke(THIN);
      bell.moveTo(-9, 4).quadraticCurveTo(-13, 26, -22, 38).lineTo(22, 38).quadraticCurveTo(13, 26, 9, 4).closePath().fill(GOLD).stroke(OUTLINE);
      bell.moveTo(-8, 12).quadraticCurveTo(-9, 22, -14, 31).stroke({ color: 0xfff0b8, width: 3, cap: 'round' });
      bell.moveTo(-16, 29).lineTo(16, 29).stroke({ color: 0x3f8f84, width: 3 });
      return (t) => (bell.rotation = Math.sin(t * 1.4) * 0.07);
    },
  },

  // ===== Rare finds =====
  bear_rocker: {
    color: 0xb5493a,
    draw: ({ g, main, light, dark, layer }) => {
      shadow(g, 48, 17);
      const c = layer(0, 16);
      c.moveTo(-44, -10).quadraticCurveTo(0, 12, 44, -10).stroke({ color: INK, width: 9, cap: 'round' }).moveTo(-44, -10).quadraticCurveTo(0, 12, 44, -10).stroke({ color: OAK_LIGHT, width: 4, cap: 'round' });
      for (const x of [-26, 20]) c.roundRect(x, -24, 6, 23, 2).fill(OAK_DARK).stroke(THIN);
      for (const x of [-24, 24]) c.circle(x, -90, 10).fill(OAK).stroke(OUTLINE).circle(x, -90, 5).fill(OAK_DARK);
      c.roundRect(-33, -90, 66, 66, 16).fill(OAK).stroke(OUTLINE);
      for (const x of [-18, -6, 6, 18]) c.moveTo(x, -76).lineTo(x, -40);
      c.stroke({ color: OAK_DARK, width: 4, cap: 'round' });
      c.roundRect(-38, -38, 76, 15, 6).fill(OAK_LIGHT).stroke(OUTLINE);
      c.poly([-24, -90, 12, -92, 10, -30, 15, -14, -22, -14, -26, -32]).fill(main).stroke(OUTLINE);
      for (const y of [-76, -56, -26]) c.moveTo(-22, y).lineTo(9, y - 1);
      c.stroke({ color: light, width: 4 }).moveTo(-8, -88).lineTo(-8, -18).stroke({ color: dark, width: 3 });
      for (const x of [-44, 33]) c.roundRect(x, -54, 11, 25, 5).fill(OAK_LIGHT).stroke(OUTLINE);
      return (t) => (c.rotation = Math.sin(t * 1.2) * 0.035);
    },
  },
  bottled_slimeling: {
    color: 0x7ccf6a,
    draw: ({ g, main, light, layer }) => {
      shadow(g, 25, 9);
      const slime = layer(0, 4);
      slime.moveTo(-18, 0).quadraticCurveTo(-20, -28, 0, -29).quadraticCurveTo(20, -28, 18, 0).closePath().fill(main).stroke(OUTLINE);
      slime.ellipse(-8, -20, 4.5, 3).fill(light);
      for (const x of [-6, 7]) slime.circle(x, -13, 3).fill(INK).circle(x + 1, -14, 1).fill(0xffffff);
      slime.arc(0.5, -9, 4, 0.2, Math.PI - 0.2).stroke(THIN);
      const jar = layer();
      jar.roundRect(-24, -44, 48, 52, 12).fill({ color: 0xbfeaf5, alpha: 0.2 }).stroke(OUTLINE);
      jar.roundRect(-18, -51, 36, 8, 3).fill({ color: 0xbfeaf5, alpha: 0.45 }).stroke(OUTLINE);
      jar.moveTo(-17, -34).lineTo(-17, -12).stroke({ color: 0xffffff, width: 3.5, alpha: 0.7, cap: 'round' });
      jar.ellipse(30, 7, 12, 5).fill(OAK_LIGHT).stroke(OUTLINE);
      return (t) => {
        const squash = Math.sin(t * 2.6) * 0.07;
        slime.scale.set(1 + squash, 1 - squash);
      };
    },
  },
  bristle_rug: {
    color: 0x5d8a4a,
    draw: ({ g, main, light }) => {
      const rim = Array.from({ length: 44 }, (_, i) => {
        const a = (i / 44) * Math.PI * 2;
        const r = i % 2 ? 1 : 0.9;
        return [Math.cos(a) * 68 * r, Math.sin(a) * 42 * r];
      }).flat();
      g.poly(rim).fill(0x6a4630).stroke(OUTLINE);
      g.ellipse(0, 0, 55, 32).fill(main).stroke(THIN);
      g.ellipse(0, 0, 47, 26).fill(0x8a6244);
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4;
        const r = Math.sqrt(i / 26);
        g.moveTo(Math.cos(a) * 42 * r, Math.sin(a) * 22 * r).lineTo(Math.cos(a) * 42 * r + 4, Math.sin(a) * 22 * r - 6);
      }
      g.stroke({ color: 0xb58a62, width: 2, cap: 'round' });
      for (let i = 0; i < 10; i++) g.circle(Math.cos(i * 0.628) * 51, Math.sin(i * 0.628) * 29, 2.4).fill(light);
    },
  },
  cheese_table: {
    color: 0xc4473a,
    draw: ({ g, main, light }) => {
      shadow(g, 44, 16);
      g.ellipse(0, 7, 42, 17).fill(main).stroke(OUTLINE);
      g.rect(-42, -14, 84, 21).fill(main);
      g.moveTo(-42, -14).lineTo(-42, 7).moveTo(42, -14).lineTo(42, 7).stroke(OUTLINE);
      g.moveTo(-34, -2).lineTo(-34, 11).stroke({ color: light, width: 4, cap: 'round' });
      g.ellipse(0, -14, 42, 17).fill(0xf6cf62).stroke(OUTLINE);
      // One slice has gone missing. Nobody saw anything
      g.poly([0, -14, 40, -9, 21, 2]).fill(0xc99534).stroke(THIN);
      for (const [x, y, r] of [[-22, -18, 5], [-6, -24, 4], [14, -22, 5.5], [-12, -7, 4.5], [-30, -10, 3]]) g.ellipse(x, y, r, r * 0.55).fill(0xd6a33c).stroke({ color: 0xa97a25, width: 1.2 });
      g.roundRect(-4, -29, 11, 11, 4).fill(CREAM).stroke(THIN);
    },
  },
  honey_barrel: {
    color: 0xc4473a,
    draw: ({ g, main, layer }) => {
      shadow(g, 32, 13);
      g.moveTo(-22, -38).quadraticCurveTo(-33, -14, -22, 11).lineTo(22, 11).quadraticCurveTo(33, -14, 22, -38).closePath().fill(OAK_LIGHT).stroke(OUTLINE);
      for (const x of [-10, 0, 10]) g.moveTo(x, -36).lineTo(x * 1.25, 9);
      g.stroke({ color: OAK, width: 2 });
      g.rect(-27, -2, 54, 5).fill(0x8d8f96).stroke(THIN);
      g.ellipse(0, -38, 22, 9).fill(0xf5a623).stroke(OUTLINE);
      g.moveTo(-17, -33).quadraticCurveTo(-16, -10, -11, -14).quadraticCurveTo(-7, -18, -6, -30).closePath().fill(0xf5a623).stroke(THIN);
      g.ellipse(-5, -40, 8, 2.6).fill(0xffdf8a);
      g.moveTo(9, -38).lineTo(21, -62).stroke({ color: INK, width: 7, cap: 'round' }).moveTo(9, -38).lineTo(21, -62).stroke({ color: OAK, width: 3.4, cap: 'round' });
      g.rect(-28, -23, 56, 7).fill(main).stroke(THIN);
      g.poly([12, -20, 2, -28, 2, -11]).fill(main).stroke(THIN).poly([12, -20, 23, -28, 23, -11]).fill(main).stroke(THIN).circle(12, -20, 4).fill(main).stroke(THIN);
      const bee = layer();
      bee.ellipse(0, -4, 3, 4).fill({ color: 0xffffff, alpha: 0.8 }).ellipse(0, 0, 5, 3.6).fill(GOLD).stroke(THIN).moveTo(0, -3).lineTo(0, 3).stroke(THIN);
      return (t) => bee.position.set(Math.cos(t * 1.3) * 30, -56 + Math.sin(t * 2.6) * 8);
    },
  },
  morel_lamp: {
    color: 0xffb454,
    draw: ({ g, main, light, layer, lit }) => {
      shadow(g, 24, 10);
      const halo = layer(0, -32);
      if (lit) glow(halo, 0, 0, 56, main);
      const m = layer();
      m.ellipse(0, 7, 21, 8).fill(0x4f7a45).stroke(OUTLINE);
      m.moveTo(-8, -18).quadraticCurveTo(-7, 0, -12, 7).lineTo(12, 7).quadraticCurveTo(7, 0, 8, -18).closePath().fill(CREAM).stroke(OUTLINE);
      m.moveTo(-20, -16).quadraticCurveTo(-21, -52, 0, -56).quadraticCurveTo(21, -52, 20, -16).quadraticCurveTo(0, -7, -20, -16).closePath().fill(0x9a6844).stroke(OUTLINE);
      for (const [x, y, r] of [[-10, -24, 4.5], [1, -19, 4.5], [11, -25, 4.5], [-8, -36, 4], [4, -33, 4.5], [-1, -46, 3.6], [11, -40, 3]]) m.ellipse(x, y, r, r * 1.25).fill(mixColor(main, light, 0.4)).stroke(THIN);
      for (const x of [-4, 4]) m.circle(x, -5, 1.6).fill(INK);
      m.arc(0, -2, 2.4, 0.2, Math.PI - 0.2).stroke({ color: INK, width: 1.3 });
      return (t) => (halo.alpha = 0.8 + Math.sin(t * 1.3) * 0.2);
    },
  },
  mossy_clock: {
    color: 0x6fae54,
    draw: ({ g, main, light, layer }) => {
      shadow(g, 30, 13);
      g.roundRect(-25, 0, 50, 13, 3).fill(OAK_DARK).stroke(OUTLINE);
      g.rect(-19, -50, 38, 52).fill(OAK).stroke(OUTLINE);
      g.roundRect(-12, -44, 24, 40, 4).fill(0x2a1a10).stroke(THIN);
      g.roundRect(-25, -86, 50, 38, 7).fill(OAK_LIGHT).stroke(OUTLINE);
      g.circle(0, -67, 14.5).fill(CREAM).stroke(OUTLINE);
      for (let i = 0; i < 12; i++) g.circle(Math.sin(i * 0.5236) * 11, -67 - Math.cos(i * 0.5236) * 11, i % 3 ? 0.8 : 1.5).fill(INK);
      g.moveTo(0, -67).lineTo(-5, -73).moveTo(0, -67).lineTo(8, -70).stroke({ color: INK, width: 2, cap: 'round' });
      g.moveTo(-28, -84).quadraticCurveTo(-20, -96, -8, -90).quadraticCurveTo(4, -98, 14, -90).quadraticCurveTo(28, -94, 28, -82).quadraticCurveTo(20, -77, 12, -83).quadraticCurveTo(0, -78, -10, -83).quadraticCurveTo(-20, -74, -28, -84).closePath().fill(main).stroke(OUTLINE);
      g.ellipse(-12, 4, 11, 5).fill(main).stroke(THIN);
      for (const [x, y] of [[-16, -88], [0, -89], [17, -88], [-13, 3]]) g.circle(x, y, 2.3).fill(light);
      const pendulum = layer(0, -42);
      pendulum.moveTo(0, 0).lineTo(0, 27).stroke({ color: GOLD, width: 2 }).circle(0, 28, 5.5).fill(GOLD).stroke(THIN);
      return (t) => (pendulum.rotation = Math.sin(t * Math.PI) * 0.2);
    },
  },
  frog_tub: {
    color: 0xf29a86,
    draw: ({ g, main, light, layer }) => {
      shadow(g, 45, 17);
      g.moveTo(-43, -12).quadraticCurveTo(-41, 14, -30, 17).lineTo(30, 17).quadraticCurveTo(41, 14, 43, -12).closePath().fill(OAK).stroke(OUTLINE);
      for (const x of [-26, -9, 9, 26]) g.moveTo(x * 1.2, -2).lineTo(x, 15);
      g.stroke({ color: OAK_DARK, width: 2 });
      g.moveTo(-40, 4).quadraticCurveTo(0, 20, 40, 4).stroke({ color: 0x8d8f96, width: 4 });
      g.ellipse(0, -13, 43, 17).fill(OAK_LIGHT).stroke(OUTLINE);
      g.ellipse(0, -12, 36, 12.5).fill(0x3f8f92).stroke(THIN);
      const ripple = layer(0, -12);
      const top = layer();
      for (const [x, y, r] of [[-17, -10, 12], [12, -7, 10], [20, -16, 8]]) top.ellipse(x, y, r, r * 0.45).fill(0x5fa557).stroke(THIN);
      for (const [x, y] of [[13, -10], [22, -19]]) {
        for (const dx of [-5, 5, 0]) top.ellipse(x + dx, y - (dx ? 1 : 3), 3.6, 5.5).fill(dx ? main : light).stroke({ color: INK, width: 1.2 });
      }
      const frog = layer(-17, -11);
      frog.ellipse(0, -5, 9.5, 7).fill(0x86c95a).stroke(OUTLINE);
      for (const x of [-5, 5]) frog.circle(x, -12, 3.6).fill(0x86c95a).stroke(THIN).circle(x, -12, 1.6).fill(INK);
      frog.arc(0, -7, 4, 0.3, Math.PI - 0.3).stroke(THIN);
      return (t) => {
        frog.scale.y = 1 + Math.sin(t * 3) * 0.05;
        const k = (t * 0.3) % 1;
        ripple.clear().ellipse(0, 0, 8 + k * 26, 3 + k * 9).stroke({ color: 0xd8fbf2, width: 1.6, alpha: 0.6 * (1 - k) });
      };
    },
  },
  floating_lectern: {
    color: 0x3f6f9c,
    draw: ({ g, main, light, layer }) => {
      shadow(g, 26, 11);
      g.ellipse(0, 7, 21, 8).fill(OAK_DARK).stroke(OUTLINE);
      g.roundRect(-5, -24, 10, 31, 3).fill(OAK).stroke(OUTLINE);
      g.poly([-22, -24, 22, -24, 16, -32, -16, -32]).fill(OAK_LIGHT).stroke(OUTLINE);
      const halo = layer(0, -54);
      glow(halo, 0, 0, 42, 0x8fd6ff);
      const book = layer(0, -54);
      book.poly([-33, -13, 0, -5, 33, -13, 33, 11, 0, 19, -33, 11]).fill(main).stroke(OUTLINE);
      for (const s of [-1, 1]) {
        book.moveTo(0, -4).quadraticCurveTo(14 * s, -17, 29 * s, -12).lineTo(29 * s, 7).quadraticCurveTo(14 * s, 3, 0, 14).closePath().fill(CREAM).stroke(THIN);
        for (const y of [-7, -2, 3]) book.moveTo(7 * s, y - 1).lineTo(23 * s, y - 4);
      }
      book.stroke({ color: 0xa58c6a, width: 1.5 }).circle(0, 17, 3).fill(light);
      const page = layer(0, -54);
      return (t) => {
        book.y = halo.y = page.y = -54 + Math.sin(t * 1.6) * 4;
        const k = (t % 5) / 0.9;
        page.clear();
        if (k < 1) page.poly([0, -4, Math.cos(k * Math.PI) * 27, -14 - Math.sin(k * Math.PI) * 14, Math.cos(k * Math.PI) * 27, 5 - Math.sin(k * Math.PI) * 14, 0, 14]).fill(0xfffaf0).stroke(THIN);
      };
    },
  },
  pearl_shell: {
    color: 0xe79a8a,
    draw: ({ g, main, light, dark, layer }) => {
      shadow(g, 46, 14);
      const ribs = [-44, -30, -16, 0, 16, 30, 44];
      g.moveTo(-26, -4).lineTo(-46, -34);
      for (let i = 0; i < ribs.length - 1; i++) g.quadraticCurveTo((ribs[i] + ribs[i + 1]) / 2, -66 + Math.abs(ribs[i] + ribs[i + 1]) * 0.28, ribs[i + 1], -52 + Math.abs(ribs[i + 1]) * 0.38);
      g.lineTo(26, -4).closePath().fill(0xe9dcc6).stroke(OUTLINE);
      for (const x of ribs.slice(1, -1)) g.moveTo(x * 0.4, -6).lineTo(x * 0.92, -46 + Math.abs(x) * 0.3);
      g.stroke({ color: 0xbfa88a, width: 2.4, cap: 'round' });
      g.ellipse(0, 0, 45, 16).fill(0xd9c7a8).stroke(OUTLINE);
      g.ellipse(0, -4, 38, 12).fill(dark).stroke(THIN);
      g.ellipse(0, -5, 34, 9.5).fill(main);
      g.ellipse(-6, -7, 20, 4.5).fill(light);
      g.circle(29, -9, 7).fill(0xfdf8ee).stroke(THIN);
      const shine = layer(27, -12);
      shine.poly([0, -6, 1.5, -1.5, 6, 0, 1.5, 1.5, 0, 6, -1.5, 1.5, -6, 0, -1.5, -1.5]).fill(0xffffff);
      return (t) => shine.scale.set(Math.max(0, Math.sin(t * 1.4)));
    },
  },
  pumpkin_pouffe: {
    color: 0xe0813a,
    draw: ({ g, main, light, dark }) => {
      shadow(g, 42, 14);
      for (const [x, w] of [[-26, 16], [26, 16], [-13, 17], [13, 17], [0, 16]]) g.ellipse(x, -8, w, 21 - Math.abs(x) * 0.12).fill(x === 0 ? light : main).stroke(OUTLINE);
      g.ellipse(0, -25, 27, 8).fill(0x8c5a3a).stroke(OUTLINE);
      g.ellipse(0, -27, 23, 5.5).fill(0xa8714b);
      g.moveTo(-30, 2).quadraticCurveTo(-34, -8, -28, -16).stroke({ color: dark, width: 2, alpha: 0.5 });
      g.moveTo(28, -22).quadraticCurveTo(44, -30, 43, -17).quadraticCurveTo(40, -10, 46, -7).stroke({ color: 0x4c8a45, width: 3.4, cap: 'round' });
      g.ellipse(41, -26, 8, 5).fill(0x5fa557).stroke(THIN);
      g.poly([-12, 2, -5, 13, 0, 8, 5, 13, 12, 2]).fill(0x4d78b5).stroke(THIN).circle(0, -1, 7.5).fill(GOLD).stroke(THIN).circle(0, -1, 3.5).fill(CREAM);
    },
  },
  ship_bottle: {
    color: CREAM,
    draw: ({ g, main, dark, layer }) => {
      shadow(g, 42, 12);
      for (const x of [-25, 17]) g.poly([x, 11, x + 9, 11, x + 7, -2, x + 2, -2]).fill(OAK_DARK).stroke(OUTLINE);
      g.roundRect(-34, 4, 68, 6, 3).fill(OAK).stroke(OUTLINE);
      const ship = layer(-6, -8);
      ship.ellipse(4, 1, 29, 6).fill(0x4d9cb0);
      ship.moveTo(0, -5).lineTo(0, -33).stroke({ color: OAK_DARK, width: 3 });
      ship.poly([2, -32, 20, -11, 2, -11]).fill(main).stroke(THIN).poly([-2, -29, -15, -11, -2, -11]).fill(mixColor(main, dark, 0.35)).stroke(THIN);
      ship.poly([-19, -8, 23, -8, 16, 2, -13, 2]).fill(0x9c5540).stroke(THIN);
      const glass = layer();
      glass.roundRect(-41, -47, 72, 47, 21).fill({ color: 0xbfeaf5, alpha: 0.18 }).stroke(OUTLINE);
      glass.roundRect(30, -31, 13, 15, 3).fill({ color: 0xbfeaf5, alpha: 0.4 }).stroke(OUTLINE).roundRect(42, -29, 9, 11, 2).fill(0xc9985e).stroke(OUTLINE);
      glass.moveTo(-29, -38).quadraticCurveTo(-14, -43, 6, -42).stroke({ color: 0xffffff, width: 3.5, alpha: 0.75, cap: 'round' });
      return (t) => (ship.rotation = Math.sin(t * 1.3) * 0.06);
    },
  },
  helmet_aquarium: {
    color: 0xf08a3c,
    draw: ({ g, main, dark, layer }) => {
      const BRASS = 0xc9943f;
      shadow(g, 34, 13);
      g.ellipse(0, 6, 33, 10).fill(0x9a6c2c).stroke(OUTLINE);
      for (const x of [-22, -7, 8, 22]) g.circle(x, 8 - Math.abs(x) * 0.08, 2).fill(0xf0cf7c);
      g.circle(0, -27, 31).fill(BRASS).stroke(OUTLINE);
      for (const x of [-32, 32]) g.ellipse(x, -27, 5, 10).fill(0x9a6c2c).stroke(OUTLINE);
      g.roundRect(-8, -64, 16, 8, 3).fill(0x9a6c2c).stroke(OUTLINE);
      g.circle(0, -25, 22).fill(0x3d93a6).stroke(OUTLINE);
      g.ellipse(0, -8, 15, 4).fill(0xe5cf9a);
      const weed = layer(-10, -7);
      weed.moveTo(0, 0).quadraticCurveTo(-5, -10, 0, -20).moveTo(5, 0).quadraticCurveTo(9, -7, 5, -14).stroke({ color: 0x5fb56a, width: 3, cap: 'round' });
      const fish = layer(0, -27);
      fish.poly([-6, 0, -13, -5, -13, 5]).fill(dark).stroke(THIN).ellipse(0, 0, 8, 5).fill(main).stroke(THIN).circle(4, -1, 1.3).fill(INK);
      const front = layer();
      front.moveTo(-13, -37).quadraticCurveTo(-7, -43, 2, -43).stroke({ color: 0xffffff, width: 3, alpha: 0.7, cap: 'round' });
      front.circle(0, -25, 22).stroke({ color: 0xe8bd66, width: 3 });
      return (t) => {
        fish.position.set(Math.sin(t * 0.8) * 9, -27 + Math.sin(t * 1.9) * 3);
        fish.scale.x = Math.cos(t * 0.8) >= 0 ? 1 : -1;
        weed.skew.x = Math.sin(t * 1.2) * 0.12;
      };
    },
  },
  punch_clock_box: {
    color: 0x9c4a3c,
    draw: ({ g, main, light, layer }) => {
      shadow(g, 33, 12);
      g.roundRect(-30, -22, 60, 33, 5).fill(main).stroke(OUTLINE);
      g.roundRect(-24, -16, 48, 21, 3).stroke({ color: light, width: 2 });
      for (const x of [-30, 22]) g.rect(x, -22, 8, 8).fill(GOLD).stroke(THIN).rect(x, 3, 8, 8).fill(GOLD).stroke(THIN);
      g.poly([-30, -23, 30, -23, 26, -52, -26, -52]).fill(0x3b2414).stroke(OUTLINE).poly([-23, -27, 23, -27, 20, -47, -20, -47]).fill(0xe9d9a8);
      const wheel = (x: number, y: number, r: number) => {
        const w = layer(x, y);
        w.star(0, 0, 9, r, r * 0.76).fill(GOLD).stroke(THIN).circle(0, 0, r * 0.32).fill(OAK_DARK);
        return w;
      };
      const big = wheel(-8, -25, 12);
      const small = wheel(10, -26, 8);
      const key = layer(32, -6);
      key.roundRect(0, -2, 9, 4, 1).fill(GOLD).stroke(THIN).ellipse(13, 0, 5, 8).fill(GOLD).stroke(OUTLINE);
      const notes = layer(0, -56);
      return (t) => {
        big.rotation = t * 0.7;
        small.rotation = -t * 1.05;
        key.scale.y = Math.cos(t * 2);
        notes.clear();
        for (let i = 0; i < 2; i++) {
          const k = (t * 0.35 + i / 2) % 1;
          const x = (i ? 12 : -12) + Math.sin(t * 2 + i) * 4;
          notes.ellipse(x, -k * 26, 4, 3).fill({ color: 0xffe9a8, alpha: 1 - k }).moveTo(x + 3.5, -k * 26).lineTo(x + 3.5, -k * 26 - 12).stroke({ color: 0xffe9a8, width: 2, alpha: 1 - k });
        }
      };
    },
  },

  // ===== Upstairs, and from the visitors =====
  patchwork_bed: {
    color: 0x4f7fa8,
    draw: ({ g, main, light, dark }) => {
      shadow(g, 62, 18);
      g.roundRect(-58, -64, 12, 84, 4).fill(OAK_DARK).stroke(OUTLINE);
      g.roundRect(-52, -58, 14, 60, 4).fill(OAK).stroke(OUTLINE);
      g.roundRect(48, -26, 11, 44, 4).fill(OAK_DARK).stroke(OUTLINE);
      g.roundRect(-46, -6, 98, 20, 4).fill(OAK).stroke(OUTLINE);
      g.roundRect(-45, -32, 94, 32, 9).fill(CREAM).stroke(OUTLINE);
      g.roundRect(-43, -42, 31, 21, 8).fill(0xfffaf0).stroke(OUTLINE);
      g.roundRect(-16, -35, 67, 41, 7).fill(main).stroke(OUTLINE);
      const patches = [light, GOLD, main, dark, CREAM, light, 0xc9503f, main];
      for (let i = 0; i < 8; i++) g.roundRect(-12 + (i % 4) * 15, -31 + Math.floor(i / 4) * 16, 13, 14, 2).fill(patches[i]).stroke({ color: dark, width: 1, alpha: 0.7 });
    },
  },
  guest_book: {
    color: 0x8a3f52,
    draw: ({ g, main, light }) => {
      shadow(g, 24, 11);
      g.ellipse(0, 7, 18, 7).fill(OAK_DARK).stroke(OUTLINE);
      g.roundRect(-4, -26, 8, 33, 3).fill(OAK).stroke(OUTLINE);
      g.poly([-27, -24, 27, -24, 22, -42, -22, -42]).fill(OAK_LIGHT).stroke(OUTLINE);
      g.poly([-22, -27, 22, -27, 18, -43, -18, -43]).fill(main).stroke(THIN);
      g.poly([-19, -29, -1, -28, -1, -45, -16, -45]).fill(CREAM).stroke(THIN).poly([19, -29, 1, -28, 1, -45, 16, -45]).fill(CREAM).stroke(THIN);
      for (const y of [-41, -37, -33]) g.moveTo(-14, y).quadraticCurveTo(-10, y - 2, -5, y).moveTo(5, y).quadraticCurveTo(10, y + 2, 14, y);
      g.stroke({ color: 0x4d6a9a, width: 1.4, cap: 'round' });
      g.moveTo(16, -32).quadraticCurveTo(27, -47, 23, -60).quadraticCurveTo(13, -52, 14, -34).closePath().fill(light).stroke(THIN);
    },
  },

  // ===== On the wall: the middle is (0, 0) =====
  wall_painting: { color: OAK, draw: ({ picture }) => picture('wall_painting', 76) },
  wall_antlers: {
    color: 0xc9503f,
    draw: ({ g, main, light }) => {
      const side = (s: number) => {
        g.moveTo(6 * s, 4).quadraticCurveTo(20 * s, 2, 26 * s, -12).quadraticCurveTo(29 * s, -22, 24 * s, -30);
        g.moveTo(17 * s, -1).lineTo(15 * s, -17).moveTo(25 * s, -11).lineTo(36 * s, -19);
      };
      for (const [color, width] of [[INK, 8.5], [0xe7d3ac, 4.2]] as const) {
        side(-1);
        side(1);
        g.stroke({ color, width, cap: 'round', join: 'round' });
      }
      g.moveTo(-15, -4).lineTo(15, -4).lineTo(12, 16).quadraticCurveTo(0, 28, -12, 16).closePath().fill(OAK).stroke(OUTLINE);
      g.moveTo(-9, 1).lineTo(9, 1).lineTo(7, 13).quadraticCurveTo(0, 20, -7, 13).closePath().fill(OAK_LIGHT);
      // Somebody already hung a scarf on it
      g.moveTo(21, -6).quadraticCurveTo(29, 0, 25, 6).lineTo(28, 30).lineTo(19, 31).lineTo(18, 4).closePath().fill(main).stroke(OUTLINE);
      g.moveTo(20, 21).lineTo(26, 20).stroke({ color: light, width: 3 });
    },
  },
  wall_shelf: {
    color: 0x4d88a8,
    draw: ({ g, main, light }) => {
      for (const x of [-26, 20]) g.poly([x, 12, x + 7, 12, x + 7, 26]).fill(OAK_DARK).stroke(THIN);
      g.roundRect(-38, 6, 76, 8, 3).fill(OAK_LIGHT).stroke(OUTLINE);
      g.roundRect(-32, -13, 17, 19, 5).fill(main).stroke(OUTLINE).roundRect(-30, -18, 13, 6, 2).fill(OAK).stroke(THIN);
      g.roundRect(-10, -7, 14, 13, 5).fill(mixColor(main, GOLD, 0.6)).stroke(OUTLINE).roundRect(-8, -11, 10, 5, 2).fill(OAK).stroke(THIN);
      g.moveTo(-28, -8).lineTo(-28, 0).stroke({ color: light, width: 2.4, cap: 'round' });
      g.poly([13, -5, 29, -5, 26, 6, 16, 6]).fill(0xb5623d).stroke(OUTLINE);
      for (const [x, y] of [[11, -15], [21, -22], [31, -14]]) g.moveTo(21, -5).quadraticCurveTo(x, -7, x, y).stroke({ color: INK, width: 6, cap: 'round' }).moveTo(21, -5).quadraticCurveTo(x, -7, x, y).stroke({ color: 0x5fa557, width: 3.4, cap: 'round' });
    },
  },
  wall_lantern: {
    color: 0xffcf6a,
    draw: ({ g, main, light, layer, lit }) => {
      const halo = layer(3, 6);
      if (lit) glow(halo, 0, 0, 50, main);
      g.roundRect(-18, -28, 9, 30, 3).fill(OAK_DARK).stroke(OUTLINE);
      const top = layer();
      top.moveTo(-10, -22).quadraticCurveTo(4, -27, 4, -12).stroke({ color: INK, width: 6, cap: 'round' }).moveTo(-10, -22).quadraticCurveTo(4, -27, 4, -12).stroke({ color: 0x8d8f96, width: 2.6, cap: 'round' });
      top.roundRect(-7, -8, 22, 28, 4).fill(main).stroke(OUTLINE);
      top.ellipse(4, 9, 4.5, 8).fill(mixColor(light, 0xffffff, 0.6));
      top.poly([-10, -7, 18, -7, 11, -15, -3, -15]).fill(OAK_DARK).stroke(OUTLINE).roundRect(-9, 18, 26, 6, 2).fill(OAK_DARK).stroke(OUTLINE);
      return (t) => halo.scale.set(1 + Math.sin(t * 2.1) * 0.05 + Math.sin(t * 6.7) * 0.02);
    },
  },
  wall_clock: {
    color: 0x9c4632,
    draw: ({ main, layer }) => {
      const weight = layer(0, 16);
      weight.moveTo(0, 0).lineTo(0, 18).stroke({ color: GOLD, width: 1.8 }).circle(0, 19, 4).fill(GOLD).stroke(THIN);
      const h = layer();
      h.rect(-19, -20, 38, 38).fill(OAK).stroke(OUTLINE);
      h.poly([-27, -17, 0, -39, 27, -17, 22, -12, 0, -29, -22, -12]).fill(main).stroke(OUTLINE);
      h.circle(0, 4, 12).fill(CREAM).stroke(OUTLINE);
      for (let i = 0; i < 12; i += 3) h.circle(Math.sin(i * 0.5236) * 8.5, 4 - Math.cos(i * 0.5236) * 8.5, 1.2).fill(INK);
      h.moveTo(0, 4).lineTo(5, 0).moveTo(0, 4).lineTo(-2, -4).stroke({ color: INK, width: 1.8, cap: 'round' });
      h.roundRect(-5, -20, 10, 10, 2).fill(0x2a1a10).stroke(THIN);
      const bird = layer(0, -15);
      bird.circle(0, 0, 4.5).fill(0x6fb6c9).stroke(THIN).poly([3, -1, 9, 1, 3, 3]).fill(GOLD).stroke({ color: INK, width: 1 }).circle(1, -1.5, 0.9).fill(INK);
      return (t) => {
        weight.rotation = Math.sin(t * Math.PI) * 0.22;
        const k = t % 20;
        bird.visible = k < 2.4;
        bird.x = k < 2.4 ? 4 + Math.abs(Math.sin(k * 4)) * 5 : 0;
      };
    },
  },
  wall_window: {
    color: 0xb5493a,
    draw: ({ g, main, dark, layer }) => {
      g.circle(0, 0, 31).fill(OAK).stroke(OUTLINE).circle(0, 0, 25).fill(0x8fc6dc).stroke(THIN);
      const cloud = layer();
      const mask = layer();
      mask.circle(0, 0, 24).fill(0xffffff);
      cloud.ellipse(0, 0, 9, 4).fill({ color: 0xffffff, alpha: 0.85 }).ellipse(7, -3, 6, 4).fill({ color: 0xffffff, alpha: 0.85 });
      cloud.mask = mask;
      const over = layer();
      over.moveTo(-24, 8).quadraticCurveTo(-10, -2, 2, 9).quadraticCurveTo(13, 2, 24, 7).quadraticCurveTo(18, 24, 0, 24).quadraticCurveTo(-18, 24, -24, 8).closePath().fill(0x4f8a5a);
      over.poly([8, 12, 14, -2, 20, 12]).fill(0x2f6b47).poly([-18, 14, -12, 0, -6, 14]).fill(0x397a51);
      over.moveTo(-25, 0).lineTo(25, 0).moveTo(0, -25).lineTo(0, 25).stroke({ color: INK, width: 5.5 }).moveTo(-25, 0).lineTo(25, 0).moveTo(0, -25).lineTo(0, 25).stroke({ color: OAK_LIGHT, width: 2.6 });
      for (const s of [-1, 1]) {
        over.moveTo(3 * s, -33).quadraticCurveTo(20 * s, -24, 24 * s, 2).quadraticCurveTo(26 * s, 20, 32 * s, 34).lineTo(41 * s, 30).quadraticCurveTo(38 * s, 0, 38 * s, -33).closePath().fill(main).stroke(OUTLINE);
        over.moveTo(33 * s, -30).quadraticCurveTo(32 * s, 2, 36 * s, 28).stroke({ color: dark, width: 2 });
      }
      over.roundRect(-42, -37, 84, 6, 3).fill(OAK_DARK).stroke(OUTLINE);
      return (t) => cloud.position.set(((t * 2.4) % 74) - 37, -11);
    },
  },
  serpent_crest: {
    color: 0x3f7a52,
    draw: ({ g, main, light, dark }) => {
      drawCrest(g, main, dark);
      for (const [color, width] of [[INK, 9], [0xe2b04f, 5]] as const) g.moveTo(-9, 17).quadraticCurveTo(14, 15, 7, 4).quadraticCurveTo(-13, -1, -6, -10).quadraticCurveTo(0, -17, 8, -13).stroke({ color, width, cap: 'round', join: 'round' });
      g.ellipse(9, -13, 6.5, 5).fill(0xe2b04f).stroke(THIN).circle(10.5, -14.5, 1.3).fill(INK);
      g.moveTo(15, -12).lineTo(20, -10).stroke({ color: 0xc9503f, width: 2, cap: 'round' });
      g.moveTo(-20, -21).lineTo(-20, 3).stroke({ color: light, width: 2.4, alpha: 0.6, cap: 'round' });
    },
  },
  bell_crest: {
    color: 0x35678a,
    draw: ({ g, main, light, dark }) => {
      drawCrest(g, main, dark);
      g.circle(0, 13, 4).fill(0x9ef7e8).stroke(THIN);
      g.moveTo(-5, -15).quadraticCurveTo(-7, 2, -15, 10).lineTo(15, 10).quadraticCurveTo(7, 2, 5, -15).closePath().fill(GOLD).stroke(OUTLINE);
      g.moveTo(-10, 4).lineTo(10, 4).stroke({ color: 0x3f8f84, width: 2.4 });
      for (const y of [19, 24]) g.moveTo(-12, y).quadraticCurveTo(-6, y - 4, 0, y).quadraticCurveTo(6, y + 4, 12, y).stroke({ color: 0x9ef7e8, width: 1.8, cap: 'round' });
      g.moveTo(-20, -21).lineTo(-20, 3).stroke({ color: light, width: 2.4, alpha: 0.6, cap: 'round' });
    },
  },
  camp_banner: {
    color: 0xb5483c,
    draw: ({ g, layer, main, light, dark }) => {
      g.roundRect(-31, -47, 62, 6, 3).fill(OAK_DARK).stroke(OUTLINE);
      for (const x of [-32, 32]) g.circle(x, -44, 4.5).fill(GOLD).stroke(THIN);
      const cloth = layer(0, -41);
      cloth.moveTo(-25, 0).lineTo(25, 0).lineTo(25, 76).lineTo(0, 62).lineTo(-25, 76).closePath().fill(main).stroke(OUTLINE);
      cloth.moveTo(-20, 4).lineTo(-20, 66).moveTo(20, 4).lineTo(20, 66).stroke({ color: light, width: 2, alpha: 0.7 });
      // The fire everybody sits around
      cloth.moveTo(-13, 46).lineTo(13, 40).moveTo(-13, 40).lineTo(13, 46).stroke({ color: dark, width: 5, cap: 'round' });
      cloth.moveTo(0, 12).quadraticCurveTo(14, 26, 8, 37).quadraticCurveTo(0, 43, -8, 37).quadraticCurveTo(-14, 26, 0, 12).closePath().fill(0xffb347).stroke(THIN);
      cloth.moveTo(0, 23).quadraticCurveTo(6, 30, 3, 37).quadraticCurveTo(0, 40, -3, 37).quadraticCurveTo(-6, 30, 0, 23).closePath().fill(0xfff0b8);
      return (t) => cloth.skew.set(Math.sin(t * 1.1) * 0.025, 0);
    },
  },
  keepsake_string: {
    color: GOLD,
    draw: ({ g, layer, charms }) => {
      const at = (k: number) => ({ x: -80 + k * 160, y: -17 + Math.sin(k * Math.PI) * 14 });
      g.moveTo(-80, -17).quadraticCurveTo(0, 11, 80, -17).stroke({ color: INK, width: 4, cap: 'round' }).moveTo(-80, -17).quadraticCurveTo(0, 11, 80, -17).stroke({ color: 0xd9c29a, width: 2, cap: 'round' });
      for (const x of [-80, 80]) g.circle(x, -17, 4).fill(GOLD).stroke(THIN);
      const shown = charms.slice(-10);
      const hung = shown.map((color, i) => {
        const p = at((i + 1) / (shown.length + 1));
        const c = layer(p.x, p.y);
        c.moveTo(0, 0).lineTo(0, 5).stroke({ color: INK, width: 1.6 });
        c.circle(0, 12, 7.5).fill(color).stroke(OUTLINE).circle(-2.5, 9.5, 2).fill({ color: 0xffffff, alpha: 0.7 });
        c.roundRect(-3, 3, 6, 4, 1).fill(GOLD).stroke({ color: INK, width: 1.2 });
        return c;
      });
      return (t) => hung.forEach((c, i) => (c.rotation = Math.sin(t * 1.3 + i * 0.8) * 0.12));
    },
  },

  // ===== Christmas =====
  xmas_tree: {
    color: GOLD,
    draw: ({ g, picture, layer, lit }) => {
      const halo = layer(0, -142);
      if (lit) glow(halo, 0, 0, 46, 0xffd774);
      shadow(g, 40, 8);
      picture('xmas_tree', 172, 14);
      const lights = layer();
      if (!lit) return;
      return (t) => {
        halo.alpha = 0.8 + Math.sin(t * 1.7) * 0.2;
        lights.clear();
        for (let i = 0; i < 9; i++) {
          const y = -122 + i * 12;
          const on = Math.max(0, Math.sin(t * 1.5 + i * 2.1));
          lights.circle(Math.sin(i * 2.7) * (6 + i * 3.1), y, 5).fill({ color: 0xffe9a8, alpha: on * 0.45 });
        }
      };
    },
  },
  xmas_presents: { color: GOLD, draw: painted('xmas_presents', 72, 38) },
  xmas_snowglobe: {
    color: GOLD,
    draw: ({ g, picture, layer }) => {
      shadow(g, 26, 8);
      picture('xmas_snowglobe', 70, 13);
      const snow = layer(0, -34);
      return (t) => {
        snow.clear();
        for (let i = 0; i < 9; i++) {
          const k = (t * 0.16 + i / 9) % 1;
          const y = -19 + k * 34;
          const half = Math.sqrt(Math.max(0, 21 * 21 - (y + 1) ** 2)) * 0.85;
          snow.circle(Math.sin(i * 2.4 + t * 0.5) * half, y, 1.3).fill({ color: 0xffffff, alpha: 0.95 });
        }
      };
    },
  },
  xmas_stocking: { color: GOLD, draw: ({ picture }) => picture('xmas_stocking', 70) },
  xmas_lights: {
    color: GOLD,
    draw: ({ picture, layer, lit }) => {
      const halo = layer();
      picture('xmas_lights', 38);
      if (!lit) return;
      return (t) => {
        halo.clear();
        BULBS.forEach(([x, y, color], i) => {
          const on = 0.55 + Math.sin(t * 2 + (i % 4) * 1.57) * 0.45;
          halo.circle(x, y, 13).fill({ color, alpha: 0.16 * on }).circle(x, y, 8).fill({ color, alpha: 0.3 * on });
        });
      };
    },
  },
  xmas_garland: { color: GOLD, draw: ({ picture }) => picture('xmas_garland', 55) },
  xmas_wreath: { color: GOLD, draw: ({ picture }) => picture('xmas_wreath', 74) },

  // ===== Easter =====
  easter_basket: { color: GOLD, draw: painted('easter_basket', 76, 32) },
  easter_bunny: {
    color: 0xf0c65a,
    draw: ({ g, main, light, layer }) => {
      const FUR = 0xe9d8bd;
      shadow(g, 24, 10);
      g.circle(19, 0, 7).fill(0xfffaf0).stroke(OUTLINE);
      g.ellipse(0, -8, 20, 20).fill(FUR).stroke(OUTLINE).ellipse(0, -4, 11, 13).fill(0xfffaf0);
      for (const x of [-11, 11]) g.ellipse(x, 9, 9, 5).fill(FUR).stroke(OUTLINE);
      const head = layer(0, -32);
      const ears = [-1, 1].map((s) => {
        const ear = layer(7 * s, -42);
        ear.ellipse(0, -15, 6, 18).fill(FUR).stroke(OUTLINE).ellipse(0, -14, 2.8, 12).fill(0xf0a898);
        ear.rotation = 0.14 * s;
        return ear;
      });
      head.ellipse(0, 0, 17, 14).fill(FUR).stroke(OUTLINE);
      const face = layer(0, -32);
      face.poly([-2.5, 2, 2.5, 2, 0, 5]).fill(0xe2806f).moveTo(0, 5).lineTo(0, 8).stroke(THIN);
      for (const x of [-10, 10]) face.circle(x, 4, 3).fill({ color: 0xf0a898, alpha: 0.6 });
      const eyes = layer(0, -33);
      for (const x of [-6, 6]) eyes.circle(x, 0, 2.3).fill(INK).circle(x + 0.8, -0.8, 0.8).fill(0xffffff);
      const bow = layer(0, -18);
      bow.poly([0, 0, -12, -6, -12, 7]).fill(main).stroke(THIN).poly([0, 0, 12, -6, 12, 7]).fill(main).stroke(THIN).circle(0, 0, 4).fill(light).stroke(THIN);
      return (t) => {
        eyes.scale.y = t % 4.2 < 0.13 ? 0.1 : 1;
        ears[1].rotation = 0.14 + (t % 7 < 0.5 ? Math.sin(t * 25) * 0.12 : 0);
      };
    },
  },
  easter_egg_1: { color: GOLD, draw: painted('easter_egg_1', 40, 15) },
  easter_egg_2: { color: GOLD, draw: painted('easter_egg_2', 40, 15) },
  easter_egg_3: { color: GOLD, draw: painted('easter_egg_3', 40, 15) },
  easter_egg_4: { color: GOLD, draw: painted('easter_egg_4', 40, 15) },
  easter_egg_5: { color: GOLD, draw: painted('easter_egg_5', 40, 15) },
  easter_egg_6: { color: GOLD, draw: painted('easter_egg_6', 40, 15) },

  // ===== Halloween =====
  halloween_pumpkin: {
    color: GOLD,
    draw: ({ g, picture, layer, lit }) => {
      const halo = layer(0, -18);
      if (lit) glow(halo, 0, 0, 54, 0xffb454);
      shadow(g, 32, 9);
      picture('halloween_pumpkin', 66, 14);
      return (t) => (halo.alpha = 0.75 + Math.sin(t * 3.1) * 0.15 + Math.sin(t * 8.3) * 0.1);
    },
  },
  halloween_ghost: {
    color: 0xf6e9cf,
    draw: ({ g, main, layer, lit }) => {
      shadow(g, 17, 9);
      const c = layer(0, -8);
      if (lit) glow(c, 17, -22, 24, 0xffc86a);
      c.moveTo(-18, 2).quadraticCurveTo(-21, -46, 0, -47).quadraticCurveTo(21, -46, 18, 2).quadraticCurveTo(12, -5, 7, 2).quadraticCurveTo(0, -5, -6, 2).quadraticCurveTo(-12, -5, -18, 2).closePath().fill(0xf7f4ee).stroke(OUTLINE);
      for (const x of [-6, 5]) c.ellipse(x, -30, 2.6, 3.6).fill(INK).circle(x + 0.8, -31.5, 0.9).fill(0xffffff);
      for (const x of [-11, 10]) c.ellipse(x, -24, 3, 1.8).fill({ color: 0xf0a898, alpha: 0.7 });
      c.ellipse(-0.5, -22, 2, 2.6).fill(0x5f4a4a);
      c.roundRect(13, -18, 7, 15, 2).fill(main).stroke(OUTLINE);
      const flame = layer(16.5, -28);
      flame.moveTo(0, 2).quadraticCurveTo(-5, -3, 0, -11).quadraticCurveTo(5, -3, 0, 2).closePath().fill(0xffb13d).stroke(THIN);
      flame.visible = lit;
      return (t) => {
        c.y = -10 + Math.sin(t * 1.8) * 3;
        flame.y = c.y - 20;
        flame.scale.set(1 + Math.sin(t * 9) * 0.08, 1 + Math.sin(t * 11) * 0.12);
      };
    },
  },
  halloween_cauldron: {
    color: 0xc06ad0,
    draw: ({ g, main, light, layer }) => {
      shadow(g, 36, 12);
      for (const x of [-20, 20]) g.ellipse(x, 10, 5, 6).fill(0x2e2a33).stroke(OUTLINE);
      g.ellipse(0, -10, 34, 23).fill(0x3d3844).stroke(OUTLINE);
      g.moveTo(-25, -12).quadraticCurveTo(-25, 2, -14, 7).stroke({ color: 0x6a6376, width: 3, cap: 'round' });
      const pile = layer(0, -28);
      for (const [x, y, color] of [[-17, 0, main], [-5, -6, GOLD], [8, -7, light], [18, -1, 0xe0813a], [0, 1, 0x6fc07a]] as const) {
        pile.poly([x - 8, y - 4, x - 13, y - 8, x - 12, y + 3, x - 8, y]).fill(color).stroke(THIN).poly([x + 8, y - 4, x + 13, y - 8, x + 12, y + 3, x + 8, y]).fill(color).stroke(THIN);
        pile.ellipse(x, y - 2, 8, 6.5).fill(color).stroke(THIN).ellipse(x - 2.5, y - 4, 2.4, 1.6).fill({ color: 0xffffff, alpha: 0.65 });
      }
      pile.moveTo(16, -5).lineTo(23, -24).stroke({ color: CREAM, width: 3, cap: 'round' }).circle(24, -28, 8.5).fill(main).stroke(OUTLINE).arc(24, -28, 4.5, 0, 4.6).stroke({ color: CREAM, width: 2, cap: 'round' });
      const rim = layer();
      rim.moveTo(-31, -25).quadraticCurveTo(0, -11, 31, -25).stroke({ color: INK, width: 10, cap: 'round' }).moveTo(-31, -25).quadraticCurveTo(0, -11, 31, -25).stroke({ color: 0x57505f, width: 5, cap: 'round' });
    },
  },
  halloween_bats: {
    color: 0x3d3350,
    draw: ({ g, main, light, layer }) => {
      g.moveTo(-82, -18).quadraticCurveTo(0, 8, 82, -18).stroke({ color: INK, width: 3.4, cap: 'round' }).moveTo(-82, -18).quadraticCurveTo(0, 8, 82, -18).stroke({ color: 0xd9a05a, width: 1.6, cap: 'round' });
      const bats = [-58, -20, 20, 58].map((x) => {
        const b = layer(x, -5 - (x / 82) ** 2 * 13);
        b.moveTo(0, 5).quadraticCurveTo(-6, -4, -17, 2).quadraticCurveTo(-13, 7, -13, 13).quadraticCurveTo(-7, 8, -4, 14).lineTo(0, 19).lineTo(4, 14).quadraticCurveTo(7, 8, 13, 13).quadraticCurveTo(13, 7, 17, 2).quadraticCurveTo(6, -4, 0, 5).closePath().fill(main).stroke({ color: light, width: 1.6, join: 'round' });
        b.poly([-4, 6, -5, 0, -1, 4, 1, 4, 5, 0, 4, 6]).fill(main);
        for (const ex of [-2.2, 2.2]) b.circle(ex, 8, 1.3).fill(0xffd774);
        return b;
      });
      return (t) => bats.forEach((b, i) => (b.scale.x = 0.9 + Math.sin(t * 2.4 + i * 1.3) * 0.12));
    },
  },
  sovereign_kettle_trophy: {
    color: 0xc04a45,
    draw: ({ g, layer, main, light, dark }) => {
      shadow(g, 28, 12);
      // Stepped oak plinth with gold plaque
      g.roundRect(-24, 2, 48, 12, 3).fill(OAK_DARK).stroke(OUTLINE);
      g.roundRect(-20, -6, 40, 10, 3).fill(OAK).stroke(OUTLINE);
      g.roundRect(-10, 5, 20, 5, 1.5).fill(GOLD).stroke(THIN);
      // Golden kettle body + handles + spout
      g.arc(-18, -22, 9, Math.PI * 0.5, Math.PI * 1.5).stroke({ color: INK, width: 6, cap: 'round' });
      g.arc(-18, -22, 9, Math.PI * 0.5, Math.PI * 1.5).stroke({ color: GOLD, width: 3, cap: 'round' });
      g.moveTo(16, -20).quadraticCurveTo(26, -24, 26, -34).stroke({ color: INK, width: 7, cap: 'round' });
      g.moveTo(16, -20).quadraticCurveTo(26, -24, 26, -34).stroke({ color: GOLD, width: 4, cap: 'round' });
      g.ellipse(0, -20, 20, 15).fill(GOLD).stroke(OUTLINE);
      g.ellipse(-6, -24, 7, 4).fill(0xffe79a);
      // Dyeable quilted tea-cosy crown + pom-pom
      g.ellipse(0, -37, 16, 11).fill(main).stroke(OUTLINE);
      g.ellipse(-4, -40, 6, 4).fill(light);
      g.roundRect(-16, -31, 32, 5, 2).fill(dark).stroke(THIN);
      g.circle(0, -49, 4.5).fill(GOLD).stroke(OUTLINE);
      // Gentle rising steam wisp
      const steam = layer(26, -40);
      return (t) => {
        steam.clear();
        const p = (t * 0.7) % 1;
        steam.circle(Math.sin(t * 3) * 2.5, -p * 16, 3.2 * (1 - p * 0.4)).fill({ color: 0xffffff, alpha: (1 - p) * 0.7 });
      };
    },
  },
  barnacle_king_trophy: {
    color: 0x3b8a85,
    draw: ({ g, layer, main, light, dark }) => {
      shadow(g, 36, 13);
      glow(g, 0, -44, 52, 0xf4b542);
      // Driftwood plinth + dyeable cloth runner
      g.roundRect(-30, -4, 60, 18, 4).fill(OAK_DARK).stroke(OUTLINE);
      g.roundRect(-24, -14, 48, 12, 3).fill(OAK).stroke(OUTLINE);
      g.poly([-14, -14, 14, -14, 18, 13, 0, 18, -18, 13]).fill(main).stroke(THIN);
      g.moveTo(-10, -10).lineTo(-12, 9).stroke({ color: light, width: 2 });
      g.roundRect(-10, 0, 20, 6, 2).fill(dark).stroke(THIN);
      // Golden barnacle crown with amber beacon gem
      g.poly([-22, -14, -24, -36, -11, -26, 0, -46, 11, -26, 24, -36, 22, -14]).fill(GOLD).stroke(OUTLINE);
      g.circle(-16, -24, 4.5).fill(0x5ae6cc).stroke(THIN);
      g.circle(16, -24, 4.5).fill(0x5ae6cc).stroke(THIN);
      const beam = layer(0, -44);
      beam.circle(0, 0, 6.5).fill(0xfff4c2).stroke(OUTLINE);
      return (t) => {
        beam.scale.set(1 + Math.sin(t * 3.2) * 0.14);
      };
    },
  },
  lighthouse_lantern: {
    color: 0xf4b542,
    draw: ({ g, layer, main, light, dark, lit }) => {
      shadow(g, 24, 11);
      g.ellipse(0, 8, 18, 7).fill(OAK_DARK).stroke(OUTLINE);
      g.poly([-12, 6, -8, -32, 8, -32, 12, 6]).fill(CREAM).stroke(OUTLINE);
      g.rect(-9.5, -18, 19, 7).fill(0xc9503f).stroke(THIN);
      const halo = layer(0, -48);
      if (lit) glow(halo, 0, 0, 64, main);
      const top = layer();
      top.roundRect(-13, -58, 26, 26, 4).fill(main).stroke(OUTLINE);
      top.rect(-6, -54, 12, 18).fill(mixColor(light, 0xffffff, 0.55));
      top.poly([-16, -58, 0, -72, 16, -58]).fill(dark).stroke(OUTLINE);
      top.circle(0, -74, 3.2).fill(GOLD).stroke(THIN);
      return (t) => {
        halo.scale.set(1 + Math.sin(t * 2.5) * 0.06);
      };
    },
  },
  coral_armchair: {
    color: 0xe86b56,
    draw: ({ g, main, light, dark }) => {
      shadow(g, 44, 16);
      for (const x of [-30, 22]) g.roundRect(x, 8, 8, 10, 2).fill(0xc2a888).stroke(THIN);
      // Scalloped coral backrest
      g.circle(-20, -40, 18).fill(dark).stroke(OUTLINE);
      g.circle(20, -40, 18).fill(dark).stroke(OUTLINE);
      g.circle(0, -48, 22).fill(dark).stroke(OUTLINE);
      g.roundRect(-28, -46, 56, 46, 16).fill(main);
      g.roundRect(-28, -16, 56, 24, 9).fill(light).stroke(OUTLINE);
      for (const x of [-42, 26]) g.roundRect(x, -26, 16, 38, 8).fill(0xd4be9c).stroke(OUTLINE);
    },
  },
  clackclaw_trophy: { color: GOLD, draw: storybook('clackclaw_trophy', 120, { w: 32 }) },
  wisp_trophy: { color: GOLD, draw: storybook('wisp_trophy', 120, { w: 28, halo: { y: -44, r: 56, color: 0x6ff5dd } }) },
  kraken_trophy: { color: GOLD, draw: storybook('kraken_trophy', 120, { w: 32 }) },
  seashell_rug: { color: GOLD, draw: storybook('seashell_rug', 168, { middle: 145 }) },
  driftwood_bench: { color: GOLD, draw: storybook('driftwood_bench', 130, { w: 44 }) },
  porthole_window: { color: GOLD, draw: storybook('porthole_window', 86, { middle: 100 }) },
  story_board: { color: GOLD, draw: storybook('story_board', 150, { w: 44 }) },
  aquarium: {
    color: GOLD,
    draw: ({ g, sheet, layer, catches }) => {
      shadow(g, 52, SIDE_FEET.floor - 3);
      sheet('aquarium', 160);
      const swimmers = catches.map((color, i) => {
        const fish = layer();
        fish.poly([7, 0, 14, -5, 13, 5]).fill(color).stroke({ color: INK, width: 1.6, join: 'round' });
        fish.ellipse(0, 0, 9, 5.5).fill(color).stroke({ color: INK, width: 1.8 }).ellipse(-1, -2, 5, 1.6).fill({ color: 0xffffff, alpha: 0.4 }).circle(-5, -1, 1.3).fill(INK);
        return { fish, i };
      });
      // Every one on a round of its own, so they never move as a block
      return (t) => {
        for (const { fish, i } of swimmers) {
          const at = t * (0.22 + (i % 5) * 0.045) + i * 2.4;
          fish.position.set(Math.cos(at) * 31, -79 + ((i * 7) % 29) + Math.sin(t * 1.3 + i) * 2);
          fish.scale.set(Math.sin(at) > 0 ? 0.72 : -0.72, 0.72);
        }
      };
    },
  },
  whiskers_plaque: { color: GOLD, draw: plaque('old_whiskers', 0xb9cf95) },
  bell_fish_plaque: { color: GOLD, draw: plaque('the_drowned_bell', 0x8fd0cf) },
  regret_plaque: { color: GOLD, draw: plaque('captains_regret', 0xa9c8e0) },
  little_lighthouse: { color: GOLD, draw: storybook('little_lighthouse', 124, { w: 26, halo: { y: -72, r: 66, color: 0xffd98a } }) },
};

export interface FurnitureArt {
  container: Container;
  animate: Animate;
}

/** Draws a piece of furniture, in its own color or a dye. */
export function createFurnitureArt(id: FurnitureId, { dye, flip, turn = 0, off, charms = [], catches = [] }: { dye?: DyeId; flip?: boolean; turn?: number; off?: boolean; charms?: readonly number[]; catches?: readonly number[] } = {}): FurnitureArt {
  const container = new Container();
  const layer = (x = 0, y = 0) => {
    const g = new Graphics();
    g.position.set(x, y);
    container.addChild(g);
    return g;
  };
  const picture = (file: string, height: number, standsAt?: number) => {
    const sprite = new Sprite();
    sprite.anchor.set(0.5, standsAt === undefined ? 0.5 : 1);
    sprite.y = standsAt ?? 0;
    container.addChild(sprite);
    void loadPicture(file).then((texture) => {
      if (!texture || sprite.destroyed) return;
      sprite.texture = texture;
      sprite.scale.set(height / texture.height);
    });
  };
  const sheet = (file: FurnitureId, size: number, middle?: number) => {
    const sprite = new Sprite();
    sprite.anchor.set(0.5, (middle ?? SIDE_FEET.y) / 200);
    sprite.y = middle === undefined ? SIDE_FEET.floor : 0;
    container.addChild(sprite);
    void loadSheet(file).then((texture) => {
      if (!texture || sprite.destroyed) return;
      sprite.texture = texture;
      sprite.setSize(size);
    });
  };
  const swim = (fish: FishId, size: number, y: number) => {
    const sprite = new Sprite();
    sprite.anchor.set(0.5);
    sprite.y = y;
    container.addChild(sprite);
    void loadSheet(fish, 'fishing').then((texture) => {
      if (!texture || sprite.destroyed) return;
      sprite.texture = texture;
      sprite.setSize(size);
    });
  };
  const { color, draw } = ART[id];
  const main = dye ? DYE_MAP[dye].color : color;
  const brush: Brush = { g: layer(), layer, picture, sheet, swim, charms, catches, lit: !off, main, light: mixColor(main, 0xfff4dc, 0.34), dark: mixColor(main, INK, 0.34) };
  const facing = getFacing(id, turn);
  const animate = facing === 'front' ? draw(brush) : drawSide(id, brush);
  // So it is there by the time the wheel asks for it
  if (FURNITURE_MAP[id].side) void loadSide(id);
  if ((facing === 'left') !== (flip === true)) container.scale.x = -1;
  container.rotation = getTilt(id, turn);
  if (off) container.tint = UNLIT;
  return { container, animate: animate ?? (() => undefined) };
}

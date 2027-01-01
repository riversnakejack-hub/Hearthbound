import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { CHESTS, getChestKind } from '../sim/chests';
import type { ChestKind, ChestNode } from '../sim/types';

interface ChestLook {
  body: number;
  plank: number;
  lid: number;
  band: number;
  lock: number;
  label: string;
  half: number;
}

const LOOKS: Record<ChestKind | 'cursed', ChestLook> = {
  wooden: { body: 0x7c4a26, plank: 0x6a3d1f, lid: 0x995e31, band: 0x59636b, lock: 0xb9c3cb, label: '#ffe285', half: 20 },
  brass: { body: 0x7a3b25, plank: 0x652f1d, lid: 0x94492c, band: 0xe0a63f, lock: 0xffdc7a, label: '#ffd069', half: 23 },
  royal: { body: 0x3d3577, plank: 0x322b64, lid: 0x5347a0, band: 0xf7d36a, lock: 0x7ef0ea, label: '#ffe9a0', half: 28 },
  treasure: { body: 0x6b5230, plank: 0x58421f, lid: 0x84673a, band: 0xc98f36, lock: 0xffd35c, label: '#ffd980', half: 24 },
  cursed: { body: 0x4b295e, plank: 0x3d204d, lid: 0x6b3a87, band: 0x8b62a8, lock: 0xd99eff, label: '#e2b5ff', half: 20 },
};
const INK = 0x26170e;

export interface ChestVisual {
  container: Container;
  /** 0 shut, 1 thrown wide open. */
  setLid: (open: number) => void;
  /** Light from inside, in the colour of the best thing in there. */
  setLight: (color: number, strength: number) => void;
  /** Shakes the whole chest around its place. */
  shake: (amount: number, phase: number) => void;
  /** Opened, emptied and done with. */
  settle: () => void;
}

export function createChestVisual(chest: ChestNode, onClick: () => void): ChestVisual {
  const kind = getChestKind(chest);
  const look = LOOKS[chest.cursed ? 'cursed' : kind];
  const w = look.half;
  const h = Math.round(w * 1.12);
  const container = new Container();
  container.position.set(chest.x, chest.y);

  const ground = new Graphics();
  if (chest.cursed) ground.circle(0, 0, 34).fill({ color: 0xb05cff, alpha: 0.24 });
  if (kind === 'royal') ground.ellipse(0, 10, 46, 20).fill({ color: 0x7f6cf0, alpha: 0.2 });
  ground.ellipse(0, 12, w + 5, 10).fill({ color: 0x0b120e, alpha: 0.48 });
  if (kind === 'treasure') {
    ground.ellipse(0, 13, w + 16, 14).fill({ color: 0x3b2a1a }).stroke({ color: INK, width: 2 });
    ground.ellipse(-w - 8, 12, 11, 7).fill({ color: 0x59402a }).stroke({ color: INK, width: 2 });
    ground.ellipse(w + 9, 10, 9, 6).fill({ color: 0x59402a }).stroke({ color: INK, width: 2 });
  }

  const box = new Container();
  const light = new Graphics();
  const inside = new Graphics();
  inside.roundRect(-w + 1, -h * 0.84, w * 2 - 2, h * 0.5, 3).fill({ color: 0x1a0f0a }).stroke({ color: INK, width: 2 });
  const body = new Graphics();
  body.roundRect(-w, -h * 0.5, w * 2, h + 2, 4).fill({ color: look.body });
  for (const y of [-h * 0.14, h * 0.2]) body.moveTo(-w + 3, y).lineTo(w - 3, y).stroke({ color: look.plank, width: 2 });
  for (const x of [-w * 0.72, w * 0.72]) body.rect(x - 3, -h * 0.5, 6, h + 2).fill({ color: look.band });
  body.roundRect(-w, -h * 0.5, w * 2, h + 2, 4).stroke({ color: INK, width: 2.6 });

  // Hinged at the back edge, so squashing it flat and lifting it reads as opening
  const lid = new Container();
  lid.y = -h * 0.5;
  const lidG = new Graphics();
  lidG.moveTo(-w - 1, 2).lineTo(-w - 1, -h * 0.28).quadraticCurveTo(0, -h * 0.72, w + 1, -h * 0.28).lineTo(w + 1, 2).closePath().fill({ color: look.lid });
  for (const x of [-w * 0.72, w * 0.72]) lidG.rect(x - 3, -h * 0.4, 6, h * 0.4 + 2).fill({ color: look.band });
  lidG.moveTo(-w - 1, 2).lineTo(-w - 1, -h * 0.28).quadraticCurveTo(0, -h * 0.72, w + 1, -h * 0.28).lineTo(w + 1, 2).closePath().stroke({ color: INK, width: 2.6 });
  lidG.moveTo(-w + 6, -h * 0.34).quadraticCurveTo(-w * 0.3, -h * 0.56, w * 0.1, -h * 0.55).stroke({ color: 0xffffff, width: 2.5, alpha: 0.28, cap: 'round' });
  if (kind === 'royal') {
    lidG.poly([-11, -h * 0.5, -13, -h * 0.5 - 13, -6, -h * 0.5 - 6, 0, -h * 0.5 - 16, 6, -h * 0.5 - 6, 13, -h * 0.5 - 13, 11, -h * 0.5]).fill({ color: look.band }).stroke({ color: INK, width: 2.2, join: 'round' });
  }
  const lock = new Graphics();
  lock.roundRect(-6, -5, 12, 13, 3).fill({ color: look.lock }).stroke({ color: INK, width: 2 });
  lock.circle(0, 0, 2).fill({ color: INK }).rect(-1, 0, 2, 5).fill({ color: INK });
  lid.addChild(lidG, lock);
  box.addChild(inside, body, lid, light);

  const key = CHESTS[kind].key;
  const label = new Text({
    text: chest.cursed ? '☠ Cursed Chest' : `${key ? '🔑 ' : ''}${CHESTS[kind].name}`,
    style: new TextStyle({
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: 10,
      fontWeight: 'bold',
      fill: look.label,
      dropShadow: { alpha: 0.85, blur: 2, distance: 1, color: '#000' },
    }),
  });
  label.anchor.set(0.5, 1);
  label.y = -h - (kind === 'royal' ? 18 : 6);
  container.addChild(ground, box, label);
  container.eventMode = 'static';
  container.cursor = 'pointer';
  container.on('pointerdown', (ev) => {
    if (ev.button === 0) onClick();
  });

  const setLid = (open: number) => {
    lid.y = -h * 0.5 - open * h * 0.3;
    lid.scale.y = 1 - open * 0.38;
    lock.alpha = 1 - open;
  };
  const setLight = (color: number, strength: number) => {
    light.clear();
    if (strength <= 0) return;
    const top = -h * 0.5;
    const reach = 26 + strength * 84;
    // Thin slices, each a little fainter and wider than the one below, so the light melts away upward
    const slices = 14;
    for (const [width, tint, alpha] of [[1, color, 0.3], [0.62, color, 0.26], [0.3, 0xffffff, 0.34]] as const) {
      for (let i = 0; i < slices; i++) {
        const [a, b] = [i / slices, (i + 1) / slices];
        const at = (t: number) => w * width * (0.9 + t * 0.55);
        light
          .poly([-at(a), top - reach * a, at(a), top - reach * a, at(b), top - reach * b, -at(b), top - reach * b])
          .fill({ color: tint, alpha: alpha * strength * (1 - a) ** 1.7 });
      }
    }
    light.ellipse(0, top, w * 1.15, 9).fill({ color, alpha: 0.4 * strength });
    light.ellipse(0, top, w * 0.8, 5).fill({ color: 0xfffbe6, alpha: 0.55 * strength });
  };
  const settle = () => {
    label.visible = false;
    container.eventMode = 'none';
    setLid(1);
    setLight(0, 0);
    box.position.set(0, 0);
    box.rotation = 0;
    container.alpha = 0.72;
  };
  if (chest.opened) settle();
  return {
    container,
    setLid,
    setLight,
    shake: (amount, phase) => {
      box.rotation = Math.sin(phase * 46) * 0.085 * amount;
      box.x = Math.sin(phase * 61) * 2.6 * amount;
      box.y = -Math.abs(Math.sin(phase * 23)) * 6 * amount;
    },
    settle,
  };
}

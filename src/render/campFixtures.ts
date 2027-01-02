import { Assets, Container, Graphics, Sprite, type Texture } from 'pixi.js';
import type { Vec2 } from '../sim/types';
import { makeLabel } from './labels';

const LANTERN = [0xffc857, 0xffa94d, 0xff8a5c, 0xe3a2ff];

function place(at: Vec2, art: 'vow_shrine' | 'market_stall', size: number, label: string, onClick: () => void): Container {
  const c = new Container();
  c.position.set(at.x, at.y);
  c.zIndex = at.y;
  c.eventMode = 'static';
  c.cursor = 'pointer';
  c.on('pointerdown', (ev) => ev.button === 0 && onClick());
  c.addChild(makeLabel(label, 0, -size * 0.86, '#ffe49e'));
  void Assets.load<Texture>({ src: `/assets/camp/${art}.svg`, data: { resolution: 2 } })
    .then((tex) => {
      if (c.destroyed) return;
      const s = new Sprite(tex);
      // Both drawings stand on the line at 180 of 200
      s.anchor.set(0.5, 0.9);
      s.setSize(size);
      c.addChildAt(s, 0);
    })
    .catch(() => undefined);
  return c;
}

/** The old shrine at camp, with a little light going round it for every vow that burns. */
export function drawVowShrine(at: Vec2, getLanterns: () => number, isAwake: () => boolean, onClick: () => void): Container {
  const c = place(at, 'vow_shrine', 128, '🏮 Vow Shrine [E]', onClick);
  const lights = new Container();
  for (let i = 0; i < 16; i += 1) {
    lights.addChild(new Graphics().circle(0, 0, 9).fill({ color: LANTERN[i % 4], alpha: 0.22 }).circle(0, 0, 3.4).fill({ color: LANTERN[i % 4] }));
  }
  c.addChild(lights);
  c.onRender = () => {
    const t = performance.now() / 1000;
    const lit = getLanterns();
    c.alpha = isAwake() ? 1 : 0.72;
    lights.children.forEach((l, i) => {
      l.visible = i < lit;
      if (!l.visible) return;
      const a = t * 0.6 + (i / Math.max(1, Math.min(16, lit))) * Math.PI * 2;
      l.position.set(Math.cos(a) * 46, -48 + Math.sin(a) * 15 + Math.sin(t * 2 + i) * 3);
    });
  };
  return c;
}

/** The hero's own stall. A coin turns above it when somebody has paid. */
export function drawMarketStall(at: Vec2, hasSales: () => boolean, onClick: () => void): Container {
  const c = place(at, 'market_stall', 146, '🪙 Your Stall [E]', onClick);
  const coin = new Graphics().circle(0, 0, 11).fill({ color: 0xffd257 }).stroke({ color: 0x2a1a10, width: 2.5 }).circle(0, 0, 6).stroke({ color: 0xc98f2c, width: 2 });
  coin.y = -152;
  c.addChild(coin);
  let next = 0;
  c.onRender = () => {
    const t = performance.now() / 1000;
    if (t > next) {
      next = t + 0.5;
      coin.visible = hasSales();
    }
    coin.scale.x = Math.cos(t * 3);
    coin.y = -152 + Math.sin(t * 2.4) * 4;
  };
  return c;
}

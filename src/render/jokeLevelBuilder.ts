import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { JOKE_EXIT_POS, JOKE_HEIGHT, JOKE_WIDTH } from '../data/jokeLevel';
import { getJokeLevelMedal, STEEPED_PASTURE_SPEC } from '../sim/jokeLevel';
import type { Vec2 } from '../sim/types';

export interface StrangePortalProp {
  container: Container;
  sync: (unlocked: boolean, canUnlock: boolean, t: number, bestClearSec?: number | null) => void;
}

/** Suspicious Kettle Stone -> swirling Strange Portal at Campfire Sanctuary. */
export function createStrangePortalProp(
  pos: Vec2,
  unlocked: boolean,
  canUnlock: boolean,
  onClick: () => void,
): StrangePortalProp {
  const container = new Container();
  container.x = pos.x;
  container.y = pos.y;
  container.zIndex = pos.y;
  container.eventMode = 'static';
  container.cursor = 'pointer';
  container.on('pointerdown', (ev) => {
    if (ev.button === 0) onClick();
  });

  const ring = new Graphics();
  const base = new Graphics();
  const cup = new Graphics();
  const label = new Text({
    text: '',
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#ffe49e',
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
    }),
  });
  label.anchor.set(0.5, 1);
  label.y = -44;

  // Mossy stone teapot plinth
  base.ellipse(0, 12, 30, 12).fill({ color: 0x0a0e0c, alpha: 0.5 });
  base.roundRect(-22, -10, 44, 22, 6).fill({ color: 0x5c5a52 }).stroke({ color: 0x22150e, width: 2.5 });
  base.ellipse(0, -14, 16, 11).fill({ color: 0x777368 }).stroke({ color: 0x22150e, width: 2.2 });
  base.circle(0, -26, 4.5).fill({ color: 0xe2b04f }).stroke({ color: 0x22150e, width: 1.8 });

  container.addChild(ring, base, cup, label);

  const sync = (isUnlocked: boolean, readyToUnlock: boolean, t: number, bestClearSec: number | null = null) => {
    ring.clear();
    cup.clear();
    if (isUnlocked) {
      const pulse = 0.85 + Math.sin(t * 4) * 0.15;
      ring.circle(0, -14, 42 * pulse).fill({ color: 0xf7c96d, alpha: 0.18 });
      ring.ellipse(0, -14, 28, 36).fill({ color: 0x421a2d, alpha: 0.85 }).stroke({ color: 0xf7c96d, width: 3.5 });
      ring.ellipse(0, -14, 18 * pulse, 25 * pulse).fill({ color: 0xc04a45, alpha: 0.65 });
      ring.ellipse(0, -14, 9, 13).fill({ color: 0xffe89e, alpha: 0.9 });
      // Two tiny orbiting teacups around the portal!
      for (let i = 0; i < 2; i++) {
        const a = t * 2.2 + i * Math.PI;
        const cx = Math.cos(a) * 34;
        const cy = -14 + Math.sin(a) * 16;
        cup.roundRect(cx - 5, cy - 4, 10, 8, 3).fill({ color: 0xf6e9cf }).stroke({ color: 0x22150e, width: 1.5 });
      }
      const medal = getJokeLevelMedal(bestClearSec);
      label.text = medal
        ? `🌀 Strange Portal [E] · ${medal.icon} ${Math.round(bestClearSec!)}s`
        : '🌀 The Strange Portal [E] · Steeped Pasture';
      label.style.fill = '#ffe285';
    } else {
      if (readyToUnlock) {
        ring.circle(0, -14, 28 + Math.sin(t * 3) * 3).fill({ color: 0xffd56b, alpha: 0.15 });
        label.text = '🫖 Suspicious Kettle Stone [E]';
        label.style.fill = '#ffe49e';
      } else {
        label.text = '🫖 Odd Kettle Stone (Lv 7+ or Act 1)';
        label.style.fill = '#bfb59e';
      }
    }
  };

  sync(unlocked, canUnlock, 0);
  return { container, sync };
}

/** Whimsical picnic-blanket patches, giant porcelain teacup pillars & exit archway inside The Steeped Pasture. */
export function buildJokeLevelProps(
  groundLayer: Container,
  entityLayer: Container,
  onExit: () => void,
): { exitRing: Graphics } {
  const deco = new Graphics();
  // Giant checkered picnic blankets laid across the sunny pasture
  const blankets: ReadonlyArray<{ x: number; y: number; w: number; h: number }> = [
    { x: 350, y: 240, w: 220, h: 150 },
    { x: 960, y: 580, w: 260, h: 160 },
    { x: 640, y: 380, w: 190, h: 130 },
  ];
  for (const b of blankets) {
    deco.roundRect(b.x, b.y, b.w, b.h, 8).fill({ color: 0xf4ebdc, alpha: 0.28 }).stroke({ color: 0xc04a45, width: 3, alpha: 0.45 });
    for (let x = b.x + 12; x < b.x + b.w - 16; x += 36) {
      for (let y = b.y + 12; y < b.y + b.h - 16; y += 36) {
        if (((x + y) / 36) % 2 < 1) {
          deco.rect(x, y, 22, 22).fill({ color: 0xc04a45, alpha: 0.24 });
        }
      }
    }
  }
  // Royal tea-party arena circle around the Sovereign
  deco.circle(1190, 490, 210).stroke({ color: 0xf7d26b, width: 3, alpha: 0.45 });
  deco.circle(1190, 490, 175).fill({ color: 0xf7d26b, alpha: 0.06 });
  // Decorative daisies scattered along pasture border
  for (let i = 0; i < 18; i++) {
    const fx = 120 + ((i * 239) % (JOKE_WIDTH - 240));
    const fy = i % 2 === 0 ? 115 + (i % 3) * 18 : JOKE_HEIGHT - 125 - (i % 3) * 18;
    deco.circle(fx, fy, 6).fill({ color: 0xfff8e1, alpha: 0.85 });
    deco.circle(fx, fy, 2.5).fill({ color: 0xf2c04c });
  }
  groundLayer.addChild(deco);

  // Oversized porcelain teacup covers over the 4 pasture obstacles
  for (const obs of STEEPED_PASTURE_SPEC.obstacles) {
    const cup = new Graphics();
    cup.x = obs.x;
    cup.y = obs.y;
    cup.zIndex = obs.y;
    cup.ellipse(0, 14, obs.radius * 0.95, obs.radius * 0.42).fill({ color: 0x0b100b, alpha: 0.45 });
    cup.ellipse(0, 6, obs.radius * 0.85, obs.radius * 0.36).fill({ color: 0xf4ebdc }).stroke({ color: 0x22150e, width: 3 });
    cup.roundRect(-obs.radius * 0.62, -obs.radius * 0.65, obs.radius * 1.24, obs.radius * 0.72, 14)
      .fill({ color: 0xf6eedf })
      .stroke({ color: 0x22150e, width: 3 });
    cup.ellipse(0, -obs.radius * 0.56, obs.radius * 0.52, obs.radius * 0.18).fill({ color: 0x9b5a2e }).stroke({ color: 0x4a7eb5, width: 2.5 });
    entityLayer.addChild(cup);
  }

  // Exit Tea Portal back to Campfire Sanctuary
  const exitC = new Container();
  exitC.x = JOKE_EXIT_POS.x;
  exitC.y = JOKE_EXIT_POS.y;
  exitC.zIndex = JOKE_EXIT_POS.y;
  exitC.eventMode = 'static';
  exitC.cursor = 'pointer';
  exitC.on('pointerdown', (ev) => {
    if (ev.button === 0) onExit();
  });
  const exitRing = new Graphics();
  exitRing.circle(0, 0, 42).fill({ color: 0xffe484, alpha: 0.18 }).stroke({ color: 0xffe484, width: 3, alpha: 0.85 });
  const exitBase = new Graphics();
  exitBase.ellipse(0, 0, 22, 28).fill({ color: 0x3b2436 }).stroke({ color: 0xf7d26b, width: 3 });
  const exitLbl = new Text({
    text: '🌀 Back to Camp [E]',
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#ffe49e',
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
    }),
  });
  exitLbl.anchor.set(0.5, 1);
  exitLbl.y = -34;
  exitC.addChild(exitRing, exitBase, exitLbl);
  entityLayer.addChild(exitC);

  return { exitRing };
}

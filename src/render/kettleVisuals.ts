import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { KETTLE_DESCEND_POS, KETTLE_EXIT_POS } from '../sim/deepKettle';
import type { Vec2 } from '../sim/types';

/** Glowing brass cellar hatch + Best Floor Trophy Plaque beside the camp fire. */
export function createKettleHatchProp(
  pos: Vec2,
  bestFloor: number,
  onClick: () => void,
): { container: Container; label: Text } {
  const c = new Container();
  c.x = pos.x;
  c.y = pos.y;
  c.zIndex = pos.y;
  c.eventMode = 'static';
  c.cursor = 'pointer';
  c.on('pointerdown', (ev) => {
    if (ev.button === 0) onClick();
  });

  const g = new Graphics();
  g.circle(0, 0, 38).fill({ color: 0xffa63d, alpha: 0.16 });
  g.ellipse(0, 12, 30, 13).fill({ color: 0x090d0c, alpha: 0.55 });
  g.roundRect(-24, -14, 48, 28, 6).fill({ color: 0x3b2a1e }).stroke({ color: 0xd9a84e, width: 3 });
  g.moveTo(-22, -4).lineTo(22, -4).moveTo(-22, 5).lineTo(22, 5).stroke({ color: 0x24170e, width: 2.2 });
  g.circle(0, 0, 6.5).fill({ color: 0xffd56b }).stroke({ color: 0x24170e, width: 2 });
  // Rising ember glow from the cellar seams
  g.ellipse(0, -14, 18, 4).fill({ color: 0xffb648, alpha: 0.45 });

  const label = new Text({
    text: bestFloor > 0 ? `🪜 Deep Kettle [E] · Best F${bestFloor}` : '🪜 The Deep Kettle [E] (Endless)',
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#ffd980',
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
    }),
  });
  label.anchor.set(0.5, 1);
  label.y = -24;

  c.addChild(g, label);
  return { container: c, label };
}

export interface KettleInteriorControls {
  descendRing: Graphics;
  descendLabel: Text;
}

/** The stairs up, on the west side. The Boss Rush arena has them too. */
export function buildExitStairs(entityLayer: Container, onExit: () => void): void {
  const exitC = new Container();
  exitC.x = KETTLE_EXIT_POS.x;
  exitC.y = KETTLE_EXIT_POS.y;
  exitC.zIndex = KETTLE_EXIT_POS.y;
  exitC.eventMode = 'static';
  exitC.cursor = 'pointer';
  exitC.on('pointerdown', (ev) => {
    if (ev.button === 0) onExit();
  });
  const exG = new Graphics();
  exG.circle(0, 0, 36).fill({ color: 0xffe082, alpha: 0.16 });
  exG.roundRect(-24, -18, 48, 36, 7).fill({ color: 0x4b3828 }).stroke({ color: 0xffd56b, width: 3 });
  for (let s = -10; s <= 10; s += 8) exG.moveTo(-20, s).lineTo(20, s).stroke({ color: 0x261a10, width: 2.2 });
  const exLbl = new Text({
    text: '🪜 Back to Camp [E]',
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#ffe49e',
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
    }),
  });
  exLbl.anchor.set(0.5, 1);
  exLbl.y = -26;
  exitC.addChild(exG, exLbl);
  entityLayer.addChild(exitC);
}

/** The stairs up, and the glowing way down to the next floor on the east side of The Deep Kettle. */
export function buildKettleStairs(
  entityLayer: Container,
  floor: number,
  onExit: () => void,
  onDescend: () => void,
): KettleInteriorControls {
  buildExitStairs(entityLayer, onExit);
  const descC = new Container();
  descC.x = KETTLE_DESCEND_POS.x;
  descC.y = KETTLE_DESCEND_POS.y;
  descC.zIndex = KETTLE_DESCEND_POS.y;
  descC.eventMode = 'static';
  descC.cursor = 'pointer';
  descC.on('pointerdown', (ev) => {
    if (ev.button === 0) onDescend();
  });
  const descendRing = new Graphics();
  descendRing.circle(0, 0, 44).fill({ color: 0x6ff5dd, alpha: 0.18 }).stroke({ color: 0x6ff5dd, width: 3, alpha: 0.85 });
  const descBase = new Graphics();
  descBase.roundRect(-24, -18, 48, 36, 8).fill({ color: 0x1a2c30 }).stroke({ color: 0x6ff5dd, width: 3 });
  const descendLabel = new Text({
    text: `🔒 Clear Floor ${floor} to Descend`,
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#9ef7e8',
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
    }),
  });
  descendLabel.anchor.set(0.5, 1);
  descendLabel.y = -32;
  descC.addChild(descendRing, descBase, descendLabel);
  entityLayer.addChild(descC);

  return { descendRing, descendLabel };
}

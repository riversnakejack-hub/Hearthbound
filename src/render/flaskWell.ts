import { Container, Graphics } from 'pixi.js';
import { FLASK_MAP } from '../data/flasks';
import type { FlaskId, Vec2 } from '../sim/types';
import { makeLabel } from './labels';

const INK = 0x2a1a10;
const WATER: Record<FlaskId, number> = { sips: 0x5fe3a1, gulp: 0xff9ec4, amber: 0xffb640 };

/** The well at camp. Its water has the colour of what is in the flask. */
export function drawFlaskWell(at: Vec2, getFlask: () => FlaskId, onClick: () => void): Container {
  const c = new Container();
  c.position.set(at.x, at.y);
  c.zIndex = at.y;
  c.eventMode = 'static';
  c.cursor = 'pointer';
  c.on('pointerdown', (ev) => ev.button === 0 && onClick());

  const g = new Graphics();
  g.ellipse(0, 4, 44, 14).fill({ color: 0x0b120e, alpha: 0.42 });
  // Back posts and roof
  for (const x of [-30, 26]) g.roundRect(x, -74, 6, 56, 2).fill({ color: 0x7a5230 }).stroke({ color: INK, width: 2 });
  g.moveTo(-28, -56).lineTo(28, -56).stroke({ color: INK, width: 7 }).moveTo(-28, -56).lineTo(28, -56).stroke({ color: 0x9a6a3c, width: 3.5 });
  // The ring of stones
  g.ellipse(0, -24, 36, 13).fill({ color: 0x8d8f8c }).stroke({ color: INK, width: 2.5 });
  const water = new Graphics().ellipse(0, -23, 27, 8.5).fill({ color: 0xffffff }).stroke({ color: INK, width: 2 });
  const front = new Graphics();
  front.moveTo(-36, -24).bezierCurveTo(-34, -8, 34, -8, 36, -24).lineTo(34, -2).bezierCurveTo(30, 13, -30, 13, -34, -2).closePath().fill({ color: 0x7c7f7d }).stroke({ color: INK, width: 2.5, join: 'round' });
  for (const [x, y, w] of [[-27, -7, 16], [-8, -3, 18], [13, -6, 16], [-18, 3, 16], [2, 4, 17]] as const) front.roundRect(x, y, w, 7, 3).fill({ color: 0x9b9e9a }).stroke({ color: INK, width: 1.4, alpha: 0.7 });
  front.ellipse(-26, -11, 8, 4).fill({ color: 0x5f8f4c });
  // Rope and bottle
  const bottle = new Container();
  bottle.addChild(new Graphics().moveTo(0, -20).lineTo(0, 0).stroke({ color: 0xd9c08c, width: 2 }));
  bottle.addChild(new Graphics().roundRect(-3, 0, 6, 6, 1.5).fill({ color: 0xa8733f }).stroke({ color: INK, width: 1.5 }).circle(0, 13, 8.5).fill({ color: 0xffffff, alpha: 0.95 }).stroke({ color: INK, width: 2 }));
  const potion = new Graphics().circle(0, 14, 5.8).fill({ color: 0xffffff });
  bottle.addChild(potion);
  bottle.position.set(0, -54);
  const roof = new Graphics().poly([-44, -70, 0, -98, 44, -70]).fill({ color: 0xb5553a }).stroke({ color: INK, width: 2.5, join: 'round' });
  roof.moveTo(-28, -78).lineTo(28, -78).moveTo(-13, -88).lineTo(13, -88).stroke({ color: 0x8c3c28, width: 2 });
  c.addChild(g, water, bottle, front, roof, makeLabel('🧪 Flask Well [E]', 0, -104, '#ffe49e'));

  c.onRender = () => {
    const t = performance.now() / 1000;
    const color = WATER[getFlask()];
    water.tint = color;
    potion.tint = color;
    bottle.rotation = Math.sin(t * 1.4) * 0.09;
    water.alpha = 0.88 + Math.sin(t * 2.2) * 0.1;
  };
  return c;
}

export const getFlaskIcon = (id: FlaskId): string => FLASK_MAP[id].icon;

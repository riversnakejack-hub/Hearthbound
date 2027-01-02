import { Container, Graphics } from 'pixi.js';

const INK = 0x2a1a10;

/**
 * A little speech bubble beside somebody's head: this one talks, with E or a left click. It grows when pointed at.
 * `person` is the clickable container, standing on its own feet at 0,0.
 */
export function addTalkBubble(person: Container, x = 33, y = -86): void {
  const bubble = new Container();
  bubble.position.set(x, y);
  bubble.eventMode = 'none';
  const g = new Graphics();
  g.moveTo(-10, 5).lineTo(-19, 15).lineTo(-2, 9).closePath().fill({ color: 0xfff6e0 }).stroke({ color: INK, width: 2, join: 'round' });
  g.roundRect(-15, -11, 30, 21, 9).fill({ color: 0xfff6e0 }).stroke({ color: INK, width: 2 });
  g.poly([-10, 4, -3, 7, -11, 10]).fill({ color: 0xfff6e0 });
  const dots = [-7, 0, 7].map((dx) => {
    const dot = new Graphics().circle(0, 0, 2.2).fill({ color: 0x8a5a35 });
    dot.x = dx;
    return dot;
  });
  bubble.addChild(g, ...dots);
  let isPointedAt = false;
  person.on('pointerover', () => (isPointedAt = true));
  person.on('pointerout', () => (isPointedAt = false));
  bubble.onRender = () => {
    const t = performance.now() / 1000;
    bubble.y = y + Math.sin(t * 2.1 + x) * 1.6;
    bubble.scale.set(bubble.scale.x + ((isPointedAt ? 1.35 : 1) - bubble.scale.x) * 0.2);
    dots.forEach((dot, i) => (dot.y = -Math.max(0, Math.sin(t * 3.4 - i * 0.7)) * 2.6));
  };
  person.addChild(bubble);
}

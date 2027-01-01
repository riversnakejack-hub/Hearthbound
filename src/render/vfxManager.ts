import { getReadSec, guessLabelWidth, stackAbove } from './labelSpots';
import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { Rng } from '../sim/rng';

interface RingVfx {
  graphic: Graphics;
  x: number;
  y: number;
  age: number;
  duration: number;
  maxRadius: number;
  color: number;
}

interface DustPuffVfx {
  graphic: Graphics;
  age: number;
  duration: number;
  vx: number;
  vy: number;
}

interface FloatingTextVfx {
  width: number;
  text: Text;
  age: number;
  duration: number;
  vy: number;
}

interface BeamVfx {
  graphic: Graphics;
  age: number;
  duration: number;
}

export class VfxManager {
  private readonly rings: RingVfx[] = [];
  private readonly dustPuffs: DustPuffVfx[] = [];
  private readonly floatTexts: FloatingTextVfx[] = [];
  private readonly beams: BeamVfx[] = [];

  constructor(
    private readonly vfxLayer: Container,
    private readonly shadowLayer: Container,
    private readonly rng: Rng,
  ) {}

  spawnFloatingText(x: number, y: number, textValue: string, color: string, isCrit: boolean): void {
    const isNumber = /^[+-]?\d+$/.test(textValue);
    const shown = isCrit && !/[!?.]$/.test(textValue) ? `${textValue}!` : textValue;
    const fontSize = isCrit ? 24 : 18;
    const text = new Text({
      text: shown,
      style: new TextStyle({
        fontFamily: 'Georgia, serif',
        fontSize,
        fontWeight: 'bold',
        fill: color,
        stroke: { color: '#1b120c', width: 4 },
      }),
    });
    text.anchor.set(0.5);
    text.x = x + (this.rng() - 0.5) * 20;
    const width = guessLabelWidth(shown, fontSize);
    const others = this.floatTexts.map((f) => ({ x: f.text.x, y: f.text.y, width: f.width }));
    text.y = stackAbove({ x: text.x, y, width }, others, 22);
    this.vfxLayer.addChild(text);
    // One speed for all, or a fast one would climb through the one above it
    this.floatTexts.push({ text, width, age: 0, duration: isNumber ? 0.95 : getReadSec(shown, 1.1, 2.2), vy: -42 });
  }

  spawnRing(x: number, y: number, maxRadius: number, color: number, duration = 0.42): void {
    const graphic = new Graphics();
    this.vfxLayer.addChild(graphic);
    this.rings.push({ graphic, x, y, age: 0, duration, maxRadius, color });
  }

  spawnDustPuff(x: number, y: number, color: number): void {
    const g = new Graphics();
    g.circle(0, 0, 5 + this.rng() * 3).fill({ color, alpha: 0.35 });
    g.x = x + (this.rng() - 0.5) * 14;
    g.y = y + 2;
    this.shadowLayer.addChild(g);
    this.dustPuffs.push({
      graphic: g,
      age: 0,
      duration: 0.42,
      vx: (this.rng() - 0.5) * 18,
      vy: -14 - this.rng() * 10,
    });
  }

  addBeam(graphic: Graphics, duration = 0.34): void {
    this.vfxLayer.addChild(graphic);
    this.beams.push({ graphic, age: 0, duration });
  }

  clear(): void {
    this.rings.length = 0;
    this.dustPuffs.length = 0;
    this.floatTexts.length = 0;
    this.beams.length = 0;
  }

  update(dt: number): void {
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.age += dt;
      if (b.age >= b.duration) {
        b.graphic.destroy();
        this.beams.splice(i, 1);
      } else {
        b.graphic.alpha = 1 - b.age / b.duration;
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += dt;
      if (r.age >= r.duration) {
        r.graphic.destroy();
        this.rings.splice(i, 1);
        continue;
      }
      const t = r.age / r.duration;
      const radius = 12 + (r.maxRadius - 12) * (1 - Math.pow(1 - t, 3));
      r.graphic.clear();
      r.graphic
        .circle(r.x, r.y, radius)
        .stroke({ color: r.color, width: 4 * (1 - t) + 1, alpha: (1 - t) * 0.9 });
    }

    for (let i = this.dustPuffs.length - 1; i >= 0; i--) {
      const dp = this.dustPuffs[i];
      dp.age += dt;
      if (dp.age >= dp.duration) {
        dp.graphic.destroy();
        this.dustPuffs.splice(i, 1);
        continue;
      }
      const t = dp.age / dp.duration;
      dp.graphic.x += dp.vx * dt;
      dp.graphic.y += dp.vy * dt;
      dp.graphic.scale.set(1 + t * 0.9);
      dp.graphic.alpha = (1 - t) * 0.45;
    }

    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const f = this.floatTexts[i];
      f.age += dt;
      if (f.age >= f.duration) {
        f.text.destroy();
        this.floatTexts.splice(i, 1);
        continue;
      }
      const t = f.age / f.duration;
      f.text.y += f.vy * dt;
      f.text.alpha = t < 0.65 ? 1 : 1 - (t - 0.65) / 0.35;
    }
  }
}

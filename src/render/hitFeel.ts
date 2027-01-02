import { Graphics, GraphicsContext, type Container } from 'pixi.js';
import type { HitLevel } from '../sim/combatFeel';

interface Spark {
  g: Graphics;
  age: number;
  size: number;
}

const SPARK_SEC = 0.17;
const SPARK_SIZE: Record<HitLevel, number> = { 0: 0, 1: 0.55, 2: 0.95, 3: 1.5 };
const MAX_SPARKS = 16;
const EDGE_SEC = 0.5;
const EDGE_ALPHA: Record<HitLevel, number> = { 0: 0, 1: 0, 2: 0.45, 3: 0.95 };

/** A star where a spell lands and a red edge when the hero takes a real blow: big and small are told apart without reading a number. */
export class HitFeel {
  private readonly star = new GraphicsContext().star(0, 0, 7, 30, 13).fill({ color: 0xffffff }).stroke({ color: 0x3a2416, width: 3, join: 'round' });
  private readonly edge = new Graphics();
  private sparks: Spark[] = [];
  private edgeLeft = 0;
  private edgeAlpha = 0;
  private edgeFor = '';

  constructor(private readonly layer: Container) {
    this.edge.visible = false;
    this.edge.eventMode = 'none';
  }

  /** Lies over the world and under the windows. */
  getEdge(): Graphics {
    return this.edge;
  }

  strike(x: number, y: number, level: HitLevel, color: number): void {
    if (!SPARK_SIZE[level] || this.sparks.length >= MAX_SPARKS) return;
    const g = new Graphics(this.star);
    g.position.set(x, y);
    g.rotation = Math.random() * Math.PI;
    g.tint = color;
    g.scale.set(0.2);
    this.layer.addChild(g);
    this.sparks.push({ g, age: 0, size: SPARK_SIZE[level] });
  }

  hurt(level: HitLevel, isCalm: boolean): void {
    const alpha = EDGE_ALPHA[level] * (isCalm ? 0.5 : 1);
    if (alpha === 0 || alpha < this.edgeAlpha * (this.edgeLeft / EDGE_SEC)) return;
    this.edgeAlpha = alpha;
    this.edgeLeft = EDGE_SEC;
  }

  step(dt: number, screen: { width: number; height: number }): void {
    this.sparks = this.sparks.filter((s) => {
      s.age += dt;
      const t = s.age / SPARK_SEC;
      if (t >= 1) {
        if (!s.g.destroyed) s.g.destroy();
        return false;
      }
      // Out fast, then a short fade
      s.g.scale.set(s.size * (0.45 + 0.55 * Math.min(1, t * 3)));
      s.g.alpha = Math.min(1, 2 - t * 2);
      return true;
    });
    this.edgeLeft = Math.max(0, this.edgeLeft - dt);
    this.edge.visible = this.edgeLeft > 0;
    if (!this.edge.visible) return;
    const size = `${screen.width}x${screen.height}`;
    if (size !== this.edgeFor) {
      this.edgeFor = size;
      this.edge.clear();
      for (let i = 0; i < 6; i++) this.edge.rect(i * 13, i * 13, screen.width - i * 26, screen.height - i * 26).stroke({ color: 0xc8281e, width: 13, alpha: 0.5 - i * 0.08, alignment: 1 });
    }
    this.edge.alpha = this.edgeAlpha * (this.edgeLeft / EDGE_SEC);
  }

  clear(): void {
    for (const s of this.sparks) if (!s.g.destroyed) s.g.destroy();
    this.sparks = [];
    this.edgeLeft = 0;
    this.edge.visible = false;
  }
}

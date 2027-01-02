import { Container, Sprite, Texture } from 'pixi.js';
import type { NightLightSource } from '../sim/nightfall';

/**
 * Lightweight cozy twilight-indigo darkness veil with radial golden lantern punch-outs
 * and softly dancing fireflies around lit lamps. Runs at half-res offscreen canvas for 200+ FPS.
 */
export class NightfallOverlay {
  readonly container: Container;
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private sprite: Sprite | null = null;
  private tex: Texture | null = null;
  private width = 0;
  private height = 0;
  private active = false;

  constructor(screenWidth: number, screenHeight: number) {
    this.container = new Container();
    this.container.eventMode = 'none';
    this.container.visible = false;
    this.resize(screenWidth, screenHeight);
  }

  resize(screenWidth: number, screenHeight: number): void {
    if (typeof document === 'undefined') return;
    const w = Math.max(160, Math.round(screenWidth * 0.5));
    const h = Math.max(120, Math.round(screenHeight * 0.5));
    if (w === this.width && h === this.height && this.canvas) {
      if (this.sprite) {
        this.sprite.width = screenWidth;
        this.sprite.height = screenHeight;
      }
      return;
    }
    this.width = w;
    this.height = h;
    if (!this.canvas) {
      this.canvas = document.createElement('canvas');
      this.ctx = this.canvas.getContext('2d');
    }
    this.canvas.width = w;
    this.canvas.height = h;

    if (this.tex) {
      this.tex.destroy(true);
      this.tex = null;
    }
    this.tex = Texture.from(this.canvas);
    if (!this.sprite) {
      this.sprite = new Sprite(this.tex);
      this.container.addChild(this.sprite);
    } else {
      this.sprite.texture = this.tex;
    }
    this.sprite.width = screenWidth;
    this.sprite.height = screenHeight;
  }

  setActive(on: boolean): void {
    this.active = on;
    this.container.visible = on;
  }

  update(
    worldOffsetX: number,
    worldOffsetY: number,
    lights: readonly NightLightSource[],
    timeSec: number,
    screenWidth?: number,
    screenHeight?: number,
    hasFireflies = true,
  ): void {
    if (!this.active) return;
    if (screenWidth && screenHeight) this.resize(screenWidth, screenHeight);
    if (!this.ctx || !this.canvas || !this.tex) return;
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const scale = 0.5;

    ctx.clearRect(0, 0, w, h);

    // 1. Cozy midnight-indigo veil (dark enough for atmosphere, bright enough that combat telegraphs pop!)
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(10, 15, 34, 0.56)';
    ctx.fillRect(0, 0, w, h);

    // 2. Punch out soft radial warm light pools around hero lantern, campfires, waystones & lit road lanterns
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < lights.length; i++) {
      const l = lights[i];
      const sx = (l.x + worldOffsetX) * scale;
      const sy = (l.y + worldOffsetY) * scale;
      const flicker = 1 + Math.sin(timeSec * 3.8 + i * 1.7) * 0.035;
      const r = l.radius * scale * flicker;
      if (sx + r < 0 || sx - r > w || sy + r < 0 || sy - r > h) continue;
      const grad = ctx.createRadialGradient(sx, sy, r * 0.14, sx, sy, r);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.96)');
      grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.62)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Soft warm golden lantern tint + fireflies inside visible pools
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < lights.length; i++) {
      const l = lights[i];
      const sx = (l.x + worldOffsetX) * scale;
      const sy = (l.y + worldOffsetY) * scale;
      const r = l.radius * scale * 0.82;
      if (sx + r < 0 || sx - r > w || sy + r < 0 || sy - r > h) continue;
      const tint = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      tint.addColorStop(0, 'rgba(255, 206, 112, 0.11)');
      tint.addColorStop(1, 'rgba(255, 186, 84, 0)');
      ctx.fillStyle = tint;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();

      // 2 tiny golden fireflies orbiting each lit lantern
      for (let f = 0; f < (hasFireflies ? 2 : 0); f++) {
        const ang = timeSec * (1.1 + f * 0.45) + i * 2.3 + f * 3.1;
        const dist = r * (0.35 + f * 0.22);
        const fx = sx + Math.cos(ang) * dist;
        const fy = sy + Math.sin(ang * 1.3) * dist * 0.7;
        const pulse = 0.45 + 0.55 * Math.sin(timeSec * 5 + i + f * 2);
        ctx.fillStyle = `rgba(255, 232, 138, ${(0.55 * pulse).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    this.tex.source.update();
  }

  destroy(): void {
    this.tex?.destroy(true);
    this.container.destroy({ children: true });
  }
}

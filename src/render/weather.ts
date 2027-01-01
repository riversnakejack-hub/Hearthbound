import { Container, Graphics } from 'pixi.js';
import { createRng } from '../sim/rng';
import type { TeaId } from '../sim/types';
import { CAMPFIRE_TEAS } from '../sim/world';

interface WeatherParticle {
  graphic: Graphics;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
}

/** Screen-space cozy weather particle system driven by the active Campfire Tea mood. */
export class CozyWeatherOverlay {
  public readonly container = new Container();
  private particles: WeatherParticle[] = [];
  private tintOverlay = new Graphics();
  private currentTea: TeaId = 'pine_classic';
  private rng = createRng(9090);
  private width = 1280;
  private height = 720;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.container.addChild(this.tintOverlay);
    this.setTea('pine_classic');
  }

  public resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.redrawTint();
  }

  public setTea(teaId: TeaId): void {
    this.currentTea = teaId;
    for (const p of this.particles) p.graphic.destroy();
    this.particles = [];

    const mood = CAMPFIRE_TEAS[teaId].weather;
    const count = mood === 'rain' ? 75 : mood === 'embers' ? 42 : mood === 'starlight' ? 48 : 26;

    for (let i = 0; i < count; i++) {
      const g = new Graphics();
      let vx = 0;
      let vy = 0;

      if (mood === 'rain') {
        g.moveTo(0, 0).lineTo(-5, 16).stroke({ color: 0xaad8f5, width: 1.4, alpha: 0.48 });
        vx = -120;
        vy = 420 + this.rng() * 140;
      } else if (mood === 'embers') {
        g.circle(0, 0, 2 + this.rng() * 2).fill({ color: 0xffa847, alpha: 0.85 });
        vx = (this.rng() - 0.5) * 32;
        vy = -34 - this.rng() * 44;
      } else if (mood === 'starlight') {
        g.circle(0, 0, 2.2 + this.rng() * 1.8).fill({ color: 0xcba6ff, alpha: 0.88 });
        vx = (this.rng() - 0.5) * 20;
        vy = -12 - this.rng() * 18;
      } else {
        g.circle(0, 0, 2.4).fill({ color: 0xffdf85, alpha: 0.85 });
        vx = (this.rng() - 0.5) * 24;
        vy = (this.rng() - 0.5) * 20;
      }

      const x = this.rng() * this.width;
      const y = this.rng() * this.height;
      g.x = x;
      g.y = y;
      this.container.addChild(g);
      this.particles.push({ graphic: g, x, y, vx, vy, phase: this.rng() * Math.PI * 2 });
    }

    this.redrawTint();
  }

  private redrawTint(): void {
    this.tintOverlay.clear();
    const mood = CAMPFIRE_TEAS[this.currentTea].weather;
    if (mood === 'rain') {
      this.tintOverlay.rect(0, 0, this.width, this.height).fill({ color: 0x1a3147, alpha: 0.16 });
    } else if (mood === 'embers') {
      this.tintOverlay.rect(0, 0, this.width, this.height).fill({ color: 0x4a2410, alpha: 0.12 });
    } else if (mood === 'starlight') {
      this.tintOverlay.rect(0, 0, this.width, this.height).fill({ color: 0x22163b, alpha: 0.18 });
    }
  }

  public update(dt: number, elapsed: number): void {
    const mood = CAMPFIRE_TEAS[this.currentTea].weather;
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (mood === 'fireflies' || mood === 'starlight') {
        p.x += Math.cos(elapsed * 1.4 + p.phase) * 14 * dt;
        p.graphic.alpha = 0.28 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * 2.8 + p.phase));
      } else if (mood === 'embers') {
        p.x += Math.sin(elapsed * 2.1 + p.phase) * 18 * dt;
        p.graphic.alpha = 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(elapsed * 4 + p.phase));
      }

      if (p.x < -20) p.x = this.width + 15;
      if (p.x > this.width + 20) p.x = -15;
      if (p.y < -20) p.y = this.height + 15;
      if (p.y > this.height + 20) p.y = -15;

      p.graphic.x = p.x;
      p.graphic.y = p.y;
    }
  }
}

import { Graphics, type Container } from 'pixi.js';
import type { Rng } from '../sim/rng';
import type { SpellId, SpellRank, Vec2 } from '../sim/types';
import type { CastReport } from './gearPowers';

const INK = 0x22150e;

interface Show {
  g: Graphics;
  age: number;
  sec: number;
  draw: (g: Graphics, t: number) => void;
}

/** How spells land: thorns, flames, cracks, sparks. Only for show, the rules never ask about any of it. */
export class SpellLooks {
  private shows: Show[] = [];

  constructor(
    /** Flat on the ground, under everybody. */
    private readonly ground: Container,
    private readonly air: Container,
    private readonly rng: Rng,
  ) {}

  clear(): void {
    for (const { g } of this.shows) if (!g.destroyed) g.destroy();
    this.shows = [];
  }

  step(dt: number): void {
    this.shows = this.shows.filter((show) => {
      show.age += dt;
      if (show.g.destroyed) return false;
      if (show.age >= show.sec) {
        show.g.destroy();
        return false;
      }
      show.g.clear();
      show.draw(show.g, show.age / show.sec);
      return true;
    });
  }

  onCast(spellId: SpellId, hero: Vec2, { target, radius }: CastReport, isCrack: boolean, rank: SpellRank): void {
    if (rank === 5) this.sunAmber(target ? { x: target.x, y: target.y - 26 } : { x: hero.x, y: hero.y - 26 }, radius);
    if (spellId === 'ember_strike' || spellId === 'oak_cleave' || spellId === 'shield_bash') {
      if (target) this.sparks({ x: target.x, y: target.y - 30 }, SPARK_COLOR[spellId] ?? 0xffc857, 8, 42);
    } else if (spellId === 'briar_nova') this.brambles(hero, radius);
    else if (spellId === 'kindle_ring' && target) this.flames(target, radius);
    else if (spellId === 'bastion_slam' && !isCrack) this.quake(hero, radius);
    else if (spellId === 'warmth_mend' || spellId === 'hearth_rally') this.motes(hero, 0xffe08a);
    else if (spellId === 'soothe_flame') this.motes(hero, 0xffb35c);
  }

  private show(layer: Container, sec: number, draw: Show['draw']): void {
    const g = new Graphics();
    layer.addChild(g);
    this.shows.push({ g, age: 0, sec, draw });
    draw(g, 0);
  }

  /** Spots spread evenly over a circle, a little out of line. */
  private scatter(at: Vec2, radius: number, count: number, from = 0.45): Array<Vec2 & { size: number; lean: number }> {
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + this.rng() * 0.4;
      const r = radius * (from + (1 - from) * this.rng()) * 0.94;
      return { x: at.x + Math.cos(a) * r, y: at.y + Math.sin(a) * r, size: 0.75 + this.rng() * 0.5, lean: (this.rng() - 0.5) * 10 };
    });
  }

  /** Curved thorns shoot up and sink back. */
  brambles(at: Vec2, radius: number): void {
    const spots = this.scatter(at, radius, 16);
    this.show(this.ground, 0.62, (g, t) => {
      const up = t < 0.25 ? t / 0.25 : 1 - ((t - 0.25) / 0.75) ** 2;
      for (const { x, y, size, lean } of spots) {
        const h = 34 * size * up;
        if (h < 2) continue;
        g.ellipse(x, y, 9 * size, 4 * size).fill({ color: 0x0b120e, alpha: 0.35 * up });
        g.moveTo(x - 6 * size, y).quadraticCurveTo(x - 4 * size, y - h * 0.6, x + lean, y - h).quadraticCurveTo(x + 7 * size, y - h * 0.5, x + 6 * size, y).closePath().fill({ color: 0x3f9a5a }).stroke({ color: INK, width: 2.5, join: 'round' });
        g.moveTo(x - 1, y - h * 0.15).quadraticCurveTo(x + 1, y - h * 0.55, x + lean * 0.8, y - h * 0.82).stroke({ color: 0xb6f2a8, width: 1.8, cap: 'round' });
      }
    });
  }

  /** A ring of campfire flames. */
  flames(at: Vec2, radius: number): void {
    const spots = this.scatter(at, radius, 15, 0.7);
    this.show(this.air, 0.6, (g, t) => {
      const up = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
      for (const [i, { x, y, size, lean }] of spots.entries()) {
        const h = (40 + Math.sin(t * 22 + i * 2) * 6) * size * up;
        const w = 10 * size;
        g.moveTo(x - w, y).quadraticCurveTo(x - w * 1.1, y - h * 0.5, x + lean * 0.5, y - h).quadraticCurveTo(x + w * 1.1, y - h * 0.5, x + w, y).closePath().fill({ color: 0xf0642a, alpha: 0.85 });
        g.moveTo(x - w * 0.55, y).quadraticCurveTo(x - w * 0.6, y - h * 0.35, x + lean * 0.3, y - h * 0.62).quadraticCurveTo(x + w * 0.6, y - h * 0.35, x + w * 0.55, y).closePath().fill({ color: 0xffd35c, alpha: 0.95 });
      }
    });
  }

  /** The ground gives way under a hammer. */
  quake(at: Vec2, radius: number): void {
    const cracks = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2 + this.rng() * 0.3;
      const bend = (this.rng() - 0.5) * 0.5;
      return [0.12, 0.42, 0.7, 0.95].map((r, n) => ({ x: at.x + Math.cos(a + bend * (n % 2)) * radius * r, y: at.y + Math.sin(a + bend * (n % 2)) * radius * r }));
    });
    const stones = this.scatter(at, radius, 12, 0.3);
    this.show(this.ground, 0.8, (g, t) => {
      const fade = t < 0.5 ? 1 : 1 - (t - 0.5) / 0.5;
      const reach = Math.min(1, t / 0.15);
      for (const [width, color, alpha] of [[9, INK, 0.75], [3.5, 0xffd35c, 0.95]] as const) {
        for (const crack of cracks) {
          g.moveTo(crack[0].x, crack[0].y);
          for (const p of crack.slice(1)) g.lineTo(at.x + (p.x - at.x) * reach, at.y + (p.y - at.y) * reach);
        }
        g.stroke({ color, width, alpha: alpha * fade, cap: 'round', join: 'round' });
      }
    });
    this.show(this.air, 0.5, (g, t) => {
      for (const { x, y, size } of stones) {
        const lift = Math.sin(t * Math.PI) * 42 * size;
        g.roundRect(x - 5 * size, y - lift - 5 * size, 10 * size, 9 * size, 3).fill({ color: 0x9a8f7c, alpha: 1 - t * 0.5 }).stroke({ color: INK, width: 2, alpha: 1 - t });
      }
    });
  }

  /** Short streaks flying off whatever was just hit. */
  sparks(at: Vec2, color: number, count = 7, reach = 34): void {
    const rays = Array.from({ length: count }, (_, i) => ({ a: (i / count) * Math.PI * 2 + this.rng() * 0.7, r: reach * (0.6 + this.rng() * 0.6) }));
    this.show(this.air, 0.26, (g, t) => {
      for (const { a, r } of rays) {
        const near = 5 + r * (1 - (1 - t) ** 2);
        const far = near + 11 * (1 - t);
        g.moveTo(at.x + Math.cos(a) * near, at.y + Math.sin(a) * near).lineTo(at.x + Math.cos(a) * far, at.y + Math.sin(a) * far);
      }
      g.stroke({ color, width: 3.5 * (1 - t) + 1, alpha: 1 - t * 0.6, cap: 'round' });
      g.circle(at.x, at.y, 12 * (1 - t)).fill({ color: 0xfff6d8, alpha: 0.75 * (1 - t) });
    });
  }

  /** What the hero's boots leave behind. */
  footprint(at: Vec2, kind: 'claws' | 'lily' | 'ember' | 'star', isLeft: boolean, color: number, accent: number): void {
    const x = at.x + (isLeft ? -7 : 7);
    const y = at.y + 2;
    this.show(this.ground, 2.2, (g, t) => {
      const alpha = t < 0.5 ? 1 : 1 - (t - 0.5) / 0.5;
      if (kind === 'lily') {
        const r = 10 * Math.min(1, t * 9);
        g.moveTo(x, y).arc(x, y, r, 0.5, Math.PI * 2 - 0.1).closePath().fill({ color, alpha: 0.85 * alpha }).stroke({ color: INK, width: 1.5, alpha: 0.6 * alpha });
        g.circle(x - 2, y - 1, r * 0.25).fill({ color: accent, alpha });
      } else if (kind === 'ember') {
        const r = 8 * (1 - t * 0.25);
        g.ellipse(x, y, r * 1.15, r * 0.72).fill({ color, alpha: 0.45 * alpha });
        g.ellipse(x, y - t * 5, r * 0.55, r * 0.35).fill({ color: accent, alpha: 0.9 * alpha });
      } else if (kind === 'star') {
        const r = 8.5 * Math.min(1, t * 8);
        g.poly([x, y - r, x + r * 0.3, y - r * 0.3, x + r, y, x + r * 0.3, y + r * 0.3, x, y + r, x - r * 0.3, y + r * 0.3, x - r, y, x - r * 0.3, y - r * 0.3])
          .fill({ color, alpha: 0.85 * alpha })
          .stroke({ color: accent, width: 1.2, alpha: 0.9 * alpha });
      } else {
        g.ellipse(x, y, 6, 4).fill({ color, alpha: 0.7 * alpha });
        for (const side of [-5, 0, 5]) g.moveTo(x + side, y - 4).lineTo(x + side * 1.3, y - 10).stroke({ color: accent, width: 2, alpha: 0.8 * alpha, cap: 'round' });
      }
    });
  }

  /** Rank V: splinters of sun-amber turn in the light and go out. */
  private sunAmber(at: Vec2, radius: number): void {
    const wide = Math.max(30, Math.min(110, radius * 0.6));
    const spots = this.scatter({ x: 0, y: 0 }, wide, radius > 60 ? 9 : 5, 0.3);
    this.show(this.air, 0.6, (g, t) => {
      const light = Math.sin(t * Math.PI);
      for (const { x, y, size, lean } of spots) {
        const spread = 0.55 + t * 0.6;
        g.star(at.x + x * spread, at.y + y * spread * 0.6 - t * 16, 4, 7.5 * size * light, 2.4 * size * light, lean * 0.1 + t * 1.6)
          .fill({ color: 0xffb52e, alpha: light })
          .stroke({ color: INK, width: 1, alpha: light * 0.7 });
      }
    });
  }

  /** Warm motes rising around somebody who feels better. */
  motes(at: Vec2, color: number): void {
    const spots = this.scatter({ x: 0, y: 0 }, 40, 11, 0.3);
    this.show(this.air, 0.85, (g, t) => {
      for (const { x, y, size, lean } of spots) {
        const rise = t * 62 * size;
        g.circle(at.x + x + Math.sin(t * 6 + lean) * 5, at.y + y * 0.4 - 10 - rise, 4.2 * size * (1 - t * 0.5)).fill({ color, alpha: 0.9 * (1 - t) });
      }
    });
  }
}

/** A bolt with a tail. Drawn flying to the right, so it has to be turned the way it goes. */
export function drawBolt(isSmall: boolean, rank: SpellRank = 1): Graphics {
  const s = isSmall ? 0.68 : 1;
  const g = new Graphics();
  if (rank === 5) {
    for (const [x, y, r] of [[-44, -7, 5], [-54, 5, 4], [-32, 11, 4]]) g.star(x * s, y * s, 4, r * s, r * 0.3 * s).fill({ color: 0xffd76a, alpha: 0.9 });
    g.ellipse(-4 * s, 0, 27 * s, 17 * s).fill({ color: 0xffb52e, alpha: 0.28 });
  }
  g.moveTo(-38 * s, 0).quadraticCurveTo(-10 * s, -15 * s, 6 * s, -11 * s).quadraticCurveTo(19 * s, 0, 6 * s, 11 * s).quadraticCurveTo(-10 * s, 15 * s, -38 * s, 0).fill({ color: 0xf0642a, alpha: 0.55 });
  g.moveTo(-24 * s, 0).quadraticCurveTo(-6 * s, -9 * s, 5 * s, -8 * s).quadraticCurveTo(14 * s, 0, 5 * s, 8 * s).quadraticCurveTo(-6 * s, 9 * s, -24 * s, 0).fill({ color: isSmall ? 0xffe07a : 0xffc857 });
  g.circle(4 * s, 0, 5 * s).fill({ color: 0xfff8e0 });
  return g;
}

export const SPARK_COLOR: Partial<Record<SpellId, number>> = { ember_strike: 0xff9b3d, hearthbolt: 0xffc857, cinder_dart: 0xffe07a, oak_cleave: 0xffc857, shield_bash: 0xffe9a8, starlight_lance: 0x7ef5e3 };

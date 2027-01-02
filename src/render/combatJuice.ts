import { Container, Graphics } from 'pixi.js';
import type { HitLevel } from '../sim/combatFeel';
import type { MobKind } from '../sim/types';

interface DeathParticle {
  g: Graphics;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  spin: number;
}

interface GroundFadeMark {
  g: Graphics;
  life: number;
  maxLife: number;
}

const POP_COLORS: Partial<Record<MobKind, readonly [number, number]>> = {
  moss_slime: [0x6ef096, 0xb8ffcf],
  elder_bramble_slime: [0x5ee88c, 0xffd56b],
  bramble_boar: [0xc48b52, 0xffe0b5],
  lantern_wisp: [0xffa63d, 0xfff0a6],
  ruin_sprite: [0x6ff5dd, 0xb8fff0],
  tide_clock_automaton: [0xd9a84e, 0x7ef5e3],
  clockwork_mosskeeper: [0xd9a84e, 0x6ef096],
  archivist_veyra: [0xb79cff, 0xffe48a],
  bellkeeper_sentinel: [0x6ff5dd, 0xffe27a],
  marcus_rattlesnake: [0x7ddc4a, 0xffe066],
};

/**
 * Storybook combat juice: hit squash-and-stretch math, enemy death scatter pops,
 * and brief fading ground marks (scorch/petals/goo) at 200+ FPS.
 */
export class CombatJuiceLayer {
  private particles: DeathParticle[] = [];
  private marks: GroundFadeMark[] = [];

  spawnDeathPop(vfxLayer: Container, groundLayer: Container, x: number, y: number, kind: MobKind, isElite: boolean): void {
    const [primary, accent] = POP_COLORS[kind] ?? [0xf7c96d, 0xfff2d6];
    const count = isElite ? 18 : 9;

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const spd = (isElite ? 130 : 85) + Math.random() * 90;
      const g = new Graphics();
      const size = (isElite ? 5.5 : 3.8) + Math.random() * 3;
      g.circle(0, 0, size).fill({ color: i % 2 === 0 ? primary : accent }).stroke({ color: 0x1e1610, width: 1.5 });
      g.x = x;
      g.y = y - 22;
      vfxLayer.addChild(g);
      this.particles.push({
        g,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.25,
        spin: (Math.random() - 0.5) * 8,
      });
    }

    // Subtle fading storybook ring/scorch mark on the ground
    const mark = new Graphics();
    mark.ellipse(0, 0, isElite ? 34 : 20, isElite ? 15 : 9).fill({ color: primary, alpha: 0.22 });
    mark.x = x;
    mark.y = y;
    groundLayer.addChild(mark);
    this.marks.push({ g: mark, life: 0, maxLife: isElite ? 4.0 : 2.2 });
  }

  spawnPerfectHopGhost(vfxLayer: Container, x: number, y: number): void {
    const g = new Graphics();
    g.circle(0, -28, 22).fill({ color: 0xffe48a, alpha: 0.42 }).stroke({ color: 0x6ff5dd, width: 3, alpha: 0.9 });
    g.x = x;
    g.y = y;
    vfxLayer.addChild(g);
    this.marks.push({ g, life: 0, maxLife: 0.36 });
  }

  step(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.g.destroy();
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 320 * dt;
      p.g.x += p.vx * dt;
      p.g.y += p.vy * dt;
      p.g.rotation += p.spin * dt;
      const t = p.life / p.maxLife;
      p.g.alpha = 1 - t;
      p.g.scale.set(1 - t * 0.45);
    }

    for (let i = this.marks.length - 1; i >= 0; i--) {
      const m = this.marks[i];
      m.life += dt;
      if (m.life >= m.maxLife) {
        m.g.destroy();
        this.marks.splice(i, 1);
        continue;
      }
      m.g.alpha = 1 - m.life / m.maxLife;
    }
  }

  clear(): void {
    for (const p of this.particles) p.g.destroy();
    for (const m of this.marks) m.g.destroy();
    this.particles = [];
    this.marks = [];
  }
}

/** How far a hit squashes its foe, by weight. */
const SQUASH: Record<HitLevel, number> = { 0: 0.05, 1: 0.12, 2: 0.2, 3: 0.32 };
/** How long a foe stays squashed, by weight. */
export const HIT_FLASH_SEC: Record<HitLevel, number> = { 0: 0.1, 1: 0.15, 2: 0.18, 3: 0.24 };

/** Computes crisp squash-and-stretch recoil scale from a mob's hitFlash timer (0..0.24). */
export function computeHitRecoilScale(hitFlash: number, level: HitLevel = 1): { sx: number; sy: number } {
  if (hitFlash <= 0.005) return { sx: 1, sy: 1 };
  const t = Math.min(1, hitFlash / 0.16);
  return { sx: 1 + t * SQUASH[level], sy: 1 - t * SQUASH[level] * 0.8 };
}

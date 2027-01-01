import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { FALLING_STAR_CONFIG, type FallingStarEvent } from '../sim/fallingStars';

const COMET_DURATION_SEC = 0.7;
const BEACON_HEIGHT = 310;
const SPARK_COUNT = 10;

/**
 * PixiJS v8 visual controller for an active overworld Falling Star event.
 * Renders a golden-cyan starlight crater, pulsing sky beacon pillar, orbiting
 * stardust sparks, an opening 0.7s diagonal shooting-star comet streak, and a
 * floating callout label above the crater.
 */
export class FallingStarVisual {
  public readonly container: Container;
  private readonly craterG: Graphics;
  private readonly beaconG: Graphics;
  private readonly sparksG: Graphics;
  private readonly cometG: Graphics;
  private readonly label: Text;
  private destroyed = false;

  constructor(parent?: Container) {
    this.container = new Container();
    this.container.eventMode = 'none';
    this.container.visible = false;

    this.craterG = new Graphics();
    this.beaconG = new Graphics();
    this.sparksG = new Graphics();
    this.cometG = new Graphics();

    this.label = new Text({
      text: '🌠 FALLING STAR — Race to claim!',
      style: new TextStyle({
        fontFamily: 'Georgia, serif',
        fontSize: 13,
        fontWeight: 'bold',
        fill: '#ffe999',
        stroke: { color: '#140e0a', width: 3.5 },
        dropShadow: {
          alpha: 0.92,
          blur: 3,
          distance: 2,
          color: '#000000',
        },
      }),
    });
    this.label.anchor.set(0.5, 1);
    this.label.y = -62;

    this.container.addChild(this.craterG, this.beaconG, this.sparksG, this.cometG, this.label);

    if (parent) {
      parent.addChild(this.container);
    }
  }

  /** Synchronizes visuals to the current FallingStarEvent (or hides when inactive/null). */
  public sync(event: FallingStarEvent | null, timeSec: number): void {
    if (this.destroyed) return;

    if (!event || event.status !== 'active') {
      if (this.container.visible) {
        this.container.visible = false;
        this.craterG.clear();
        this.beaconG.clear();
        this.sparksG.clear();
        this.cometG.clear();
      }
      return;
    }

    this.container.visible = true;
    this.container.x = event.x;
    this.container.y = event.y;

    const remaining = Math.max(0, event.durationSec - event.elapsedSec);
    const fadeOut = remaining < 1.5 ? Math.max(0.15, remaining / 1.5) : 1;
    const impactReveal = Math.min(1, Math.max(0, (event.elapsedSec - 0.18) / 0.32));
    const pulse = 0.86 + 0.14 * Math.sin(timeSec * 4.6);
    const fastPulse = 0.78 + 0.22 * Math.sin(timeSec * 8.2);

    this.drawCrater(timeSec, pulse, impactReveal * fadeOut);
    this.drawBeacon(timeSec, pulse, fastPulse, impactReveal * fadeOut);
    this.drawSparks(timeSec, impactReveal * fadeOut);
    this.drawComet(event.elapsedSec, fadeOut);

    this.label.alpha = impactReveal * fadeOut;
    this.label.y = -62 + Math.sin(timeSec * 3.1) * 3.2;
  }

  private drawCrater(timeSec: number, pulse: number, alphaMult: number): void {
    const g = this.craterG;
    g.clear();
    if (alphaMult <= 0.01) return;

    const claimR = FALLING_STAR_CONFIG.claimRadius;
    const isoY = 0.56;

    // Outer cyan-gold claim perimeter glow
    g.ellipse(0, 2, claimR * (0.98 + 0.04 * pulse), claimR * isoY * (0.98 + 0.04 * pulse))
      .fill({ color: 0x62f2ff, alpha: 0.11 * pulse * alphaMult })
      .stroke({ color: 0x7df7ff, width: 2.2, alpha: 0.58 * pulse * alphaMult });

    // Expanding starlight ripple ring inside claim zone
    const rippleT = (timeSec * 0.75) % 1;
    const rippleR = 16 + rippleT * (claimR - 14);
    g.ellipse(0, 2, rippleR, rippleR * isoY).stroke({
      color: 0xffe07d,
      width: 2.4 * (1 - rippleT * 0.5),
      alpha: (1 - rippleT) * 0.65 * alphaMult,
    });

    // Scorched earth crater rim & dark basin
    g.ellipse(0, 2, 34, 19).fill({ color: 0x16121a, alpha: 0.76 * alphaMult });
    g.ellipse(0, 2, 34, 19).stroke({ color: 0x4fd9f0, width: 2, alpha: 0.55 * pulse * alphaMult });

    // Radiant starlight crack lines radiating from center
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3 + 0.28;
      const len = i % 2 === 0 ? 31 : 24;
      g.moveTo(0, 2)
        .lineTo(Math.cos(ang) * len, 2 + Math.sin(ang) * len * isoY)
        .stroke({
          color: i % 2 === 0 ? 0xffdf78 : 0x74f5ff,
          width: 1.8,
          alpha: 0.7 * pulse * alphaMult,
        });
    }

    // Inner molten golden-cyan starlight pool
    g.ellipse(0, 2, 19 * pulse, 10.5 * pulse).fill({ color: 0x6ff5ff, alpha: 0.34 * alphaMult });
    g.ellipse(0, 2, 11 * pulse, 6.2 * pulse).fill({ color: 0xffdf78, alpha: 0.78 * alphaMult });

    // Central fallen star core (rotating 4-point star glint)
    const rot = timeSec * 1.4;
    const outerR = 11 * pulse;
    const innerR = 3.8 * pulse;
    g.moveTo(Math.cos(rot) * outerR, -1 + Math.sin(rot) * outerR * 0.75);
    for (let i = 1; i < 8; i++) {
      const a = rot + (i * Math.PI) / 4;
      const r = i % 2 === 0 ? outerR : innerR;
      g.lineTo(Math.cos(a) * r, -1 + Math.sin(a) * r * 0.75);
    }
    g.closePath().fill({ color: 0xfff8d6, alpha: 0.96 * alphaMult });
  }

  private drawBeacon(timeSec: number, pulse: number, fastPulse: number, alphaMult: number): void {
    const g = this.beaconG;
    g.clear();
    if (alphaMult <= 0.01) return;

    const outerW = 34 * (0.92 + 0.1 * pulse);
    const midW = 18 * pulse;
    const coreW = 7 * fastPulse;

    // Wide cyan atmospheric halo column
    g.rect(-outerW * 0.5, -BEACON_HEIGHT, outerW, BEACON_HEIGHT).fill({
      color: 0x5be8ff,
      alpha: 0.13 * pulse * alphaMult,
    });

    // Warm golden mid-beam
    g.rect(-midW * 0.5, -BEACON_HEIGHT * 0.94, midW, BEACON_HEIGHT * 0.94).fill({
      color: 0xffd76a,
      alpha: 0.22 * pulse * alphaMult,
    });

    // Crisp star-white inner core
    g.rect(-coreW * 0.5, -BEACON_HEIGHT * 0.86, coreW, BEACON_HEIGHT * 0.86).fill({
      color: 0xfffbe6,
      alpha: 0.48 * fastPulse * alphaMult,
    });

    // Two ascending light rings pulsing up the beacon pillar
    for (let i = 0; i < 2; i++) {
      const t = (timeSec * 0.62 + i * 0.5) % 1;
      const ringY = -t * (BEACON_HEIGHT * 0.78);
      const ringAlpha = Math.sin(t * Math.PI) * 0.65 * alphaMult;
      const rx = 14 + (1 - t) * 10;
      g.ellipse(0, ringY, rx, rx * 0.32).stroke({
        color: i === 0 ? 0xffe48a : 0x7ef7ff,
        width: 2,
        alpha: ringAlpha,
      });
    }
  }

  private drawSparks(timeSec: number, alphaMult: number): void {
    const g = this.sparksG;
    g.clear();
    if (alphaMult <= 0.01) return;

    for (let i = 0; i < SPARK_COUNT; i++) {
      const seed = i * 1.37;
      const orbitSpeed = 1.5 + (i % 3) * 0.45;
      const angle = timeSec * orbitSpeed + seed * 2.1;
      const climbT = (timeSec * (0.28 + (i % 4) * 0.07) + i / SPARK_COUNT) % 1;
      const radius = 16 + (1 - climbT * 0.45) * (24 + (i % 3) * 8);
      const sx = Math.cos(angle) * radius;
      const sy = Math.sin(angle) * radius * 0.46 - climbT * 118 - 4;
      const twinkle = 0.45 + 0.55 * Math.sin(timeSec * 6.5 + seed * 3);
      const sparkAlpha = Math.sin(climbT * Math.PI) * twinkle * alphaMult;
      const isGold = i % 2 === 0;
      const r = isGold ? 2.8 : 2.3;

      g.circle(sx, sy, r * 1.75).fill({
        color: isGold ? 0xffd76a : 0x62f2ff,
        alpha: sparkAlpha * 0.35,
      });
      g.circle(sx, sy, r).fill({
        color: isGold ? 0xfff3b8 : 0xc8fbff,
        alpha: sparkAlpha * 0.95,
      });
    }
  }

  private drawComet(elapsedSec: number, alphaMult: number): void {
    const g = this.cometG;
    g.clear();
    if (elapsedSec < 0 || elapsedSec >= COMET_DURATION_SEC || alphaMult <= 0.01) return;

    const progress = elapsedSec / COMET_DURATION_SEC;

    // Shooting star streaks diagonally from upper-right sky into the crater (0, 0)
    const fallT = Math.min(1, progress / 0.62);
    const easedFall = 1 - Math.pow(1 - fallT, 2.2);
    const startX = 290;
    const startY = -430;
    const headX = startX * (1 - easedFall);
    const headY = startY * (1 - easedFall);

    const streakFade = progress < 0.62 ? 1 : Math.max(0, 1 - (progress - 0.62) / 0.38);
    if (streakFade > 0.01) {
      const tailLen = 0.42;
      const tailT = Math.max(0, easedFall - tailLen);
      const tailX = startX * (1 - tailT);
      const tailY = startY * (1 - tailT);

      // Outer cyan plasma wake
      g.moveTo(tailX, tailY)
        .lineTo(headX, headY)
        .stroke({ color: 0x5be8ff, width: 16 * streakFade, alpha: 0.36 * streakFade * alphaMult, cap: 'round' });

      // Mid golden comet streak
      g.moveTo(tailX * 0.72 + headX * 0.28, tailY * 0.72 + headY * 0.28)
        .lineTo(headX, headY)
        .stroke({ color: 0xffd76a, width: 9 * streakFade, alpha: 0.74 * streakFade * alphaMult, cap: 'round' });

      // White-hot core needle
      g.moveTo(tailX * 0.4 + headX * 0.6, tailY * 0.4 + headY * 0.6)
        .lineTo(headX, headY)
        .stroke({ color: 0xffffff, width: 4 * streakFade, alpha: 0.96 * streakFade * alphaMult, cap: 'round' });

      // Blazing comet head
      g.circle(headX, headY, 15 * streakFade).fill({ color: 0x74f5ff, alpha: 0.42 * streakFade * alphaMult });
      g.circle(headX, headY, 8 * streakFade).fill({ color: 0xfff8d6, alpha: 0.95 * streakFade * alphaMult });
    }

    // Touchdown shockwave flash during the final half of the 0.7s entrance
    if (progress >= 0.42) {
      const burstT = (progress - 0.42) / 0.58;
      const burstFade = 1 - burstT;
      const flashR = 24 + burstT * 72;

      g.ellipse(0, 2, flashR, flashR * 0.56).stroke({
        color: 0xffe48a,
        width: 4.5 * burstFade,
        alpha: 0.85 * burstFade * alphaMult,
      });
      g.ellipse(0, 2, flashR * 0.68, flashR * 0.38).fill({
        color: 0x8af8ff,
        alpha: 0.34 * burstFade * alphaMult,
      });
    }
  }

  /** Removes and destroys the PixiJS container and all child graphics/text. */
  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.container.removeFromParent();
    this.container.destroy({ children: true });
  }
}

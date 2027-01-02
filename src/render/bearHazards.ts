import type { Graphics } from 'pixi.js';
import { BEAR_RUSH, BEAR_SLAM, type Shockwave } from '../sim/bear';
import { BITE } from '../sim/bite';
import type { MobBite, MobCharge, Vec2 } from '../sim/types';

const RUSH_COLOR = 0xff8a4a;
const WAVE_COLOR = 0xe2b06a;

/** Lane the bear is about to thunder down, filling up as he winds himself up. */
export function drawRushLane(g: Graphics, charge: MobCharge): void {
  const dx = charge.to.x - charge.from.x;
  const dy = charge.to.y - charge.from.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * BEAR_RUSH.halfWidth;
  const ny = (dx / len) * BEAR_RUSH.halfWidth;
  const lane = (t: number) => [
    charge.from.x + nx,
    charge.from.y + ny,
    charge.from.x + dx * t + nx,
    charge.from.y + dy * t + ny,
    charge.from.x + dx * t - nx,
    charge.from.y + dy * t - ny,
    charge.from.x - nx,
    charge.from.y - ny,
  ];
  const ready = Math.min(1, charge.elapsedSec / charge.windupSec);
  g.poly(lane(1)).fill({ color: RUSH_COLOR, alpha: 0.14 + ready * 0.14 }).stroke({ color: RUSH_COLOR, width: 3, alpha: 0.9 });
  g.poly(lane(ready)).fill({ color: RUSH_COLOR, alpha: 0.24 });
  if (charge.rush?.crashes) {
    // Gold stars mark a pillar he is going to regret
    for (const offset of [-26, 0, 26]) {
      g.star(charge.to.x + offset, charge.to.y - 62 - (offset === 0 ? 12 : 0), 5, 9, 4).fill({ color: 0xffd75c }).stroke({ color: 0x24150d, width: 2 });
    }
  }
}

/** Rolling ring of kicked-up earth. */
/** How long a waiting ring can be seen before it rolls. */
const RING_GATHER_SEC = 0.75;

export function drawShockwave(g: Graphics, wave: Shockwave): void {
  if (wave.delaySec > 0) {
    // It gathers where it will start, so nobody is surprised by a ring that begins at their feet
    const near = 1 - wave.delaySec / RING_GATHER_SEC;
    if (near <= 0) return;
    g.circle(wave.x, wave.y, wave.radius * (1.35 - 0.35 * near)).stroke({ color: WAVE_COLOR, width: 2 + near * 6, alpha: 0.15 + near * 0.45 });
    return;
  }
  const alpha = Math.max(0.25, 1 - wave.radius / (BEAR_SLAM.waveMaxRadius * 1.15));
  g.circle(wave.x, wave.y, wave.radius).stroke({ color: 0x24150d, width: 17, alpha: alpha * 0.55 });
  g.circle(wave.x, wave.y, wave.radius).stroke({ color: WAVE_COLOR, width: 10, alpha: Math.min(1, alpha + 0.2) });
  g.circle(wave.x, wave.y, wave.radius - 8).stroke({ color: 0xfff0c8, width: 2.5, alpha });
}

/** The arc a boss is about to bite. It fills from the boss outward, and lands when it is full. */
export function drawBite(g: Graphics, mob: Vec2, bite: MobBite): void {
  const arc = (reach: number) => {
    const points = [mob.x, mob.y];
    for (let i = 0; i <= 12; i++) {
      const a = bite.angle - BITE.halfAngle + (i / 12) * BITE.halfAngle * 2;
      points.push(mob.x + Math.cos(a) * reach, mob.y + Math.sin(a) * reach);
    }
    return points;
  };
  const ready = 1 - Math.max(0, bite.sec) / bite.ofSec;
  g.poly(arc(bite.reach)).fill({ color: RUSH_COLOR, alpha: 0.16 }).stroke({ color: RUSH_COLOR, width: 3, alpha: 0.9, join: 'round' });
  g.poly(arc(bite.reach * ready)).fill({ color: RUSH_COLOR, alpha: 0.3 });
}

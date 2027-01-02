export interface LabelBox {
  x: number;
  y: number;
  width: number;
}

/** Near enough for spacing, without measuring the drawn text. */
export function guessLabelWidth(text: string, fontSize: number): number {
  return text.length * fontSize * 0.56;
}

export const collides = (a: LabelBox, b: LabelBox, height: number) =>
  Math.abs(a.x - b.x) < (a.width + b.width) / 2 && Math.abs(a.y - b.y) < height;

/** Lifts a label until it covers none of the others. After `maxSteps` it goes up anyway, rather than off the screen. */
export function stackAbove(box: LabelBox, others: readonly LabelBox[], height: number, maxSteps = 5): number {
  let y = box.y;
  for (let i = 0; i < maxSteps; i++) {
    const hit = others.find((o) => collides({ ...box, y }, o, height));
    if (!hit) break;
    y = hit.y - height;
  }
  return y;
}

/** Nearest free row for a label on the ground, trying below and above in turn. */
export function findFreeRow(box: LabelBox, others: readonly LabelBox[], height: number, maxRows = 3): number {
  for (let row = 0; row <= maxRows; row++) {
    for (const y of [box.y + row * height, box.y - row * height]) {
      if (!others.some((o) => collides({ ...box, y }, o, height))) return y;
    }
  }
  return box.y;
}

/** News of a fall stays this long even for somebody who runs straight back out. */
const FALL_NEWS_SEC = 7.5;

interface BannerTime {
  subtitle: string;
  timestamp: number;
  /** Stays as long as the hero stands here. */
  until?: { x: number; y: number };
}

export function isBannerUp(banner: BannerTime | null, hero: { x: number; y: number }, nowMs: number): boolean {
  if (!banner) return false;
  const { until } = banner;
  if (until && Math.hypot(hero.x - until.x, hero.y - until.y) < 40) return true;
  return nowMs - banner.timestamp < getReadSec(banner.subtitle, until ? FALL_NEWS_SEC : 3.2, until ? 10 : 8) * 1000;
}

/** How long a message stays: short ones clear off, long ones can be read to the end. */
export function getReadSec(text: string, minSec: number, maxSec: number): number {
  return Math.min(maxSec, Math.max(minSec, 1 + text.length * 0.055));
}

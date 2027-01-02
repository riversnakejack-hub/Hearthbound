import { Graphics } from 'pixi.js';
import type { GearItem } from '../sim/types';

const SLICES = 12;

/**
 * Diablo-grade rarity sky beams for ground loot drops:
 * - Epic: tall golden-violet sky pillar with pulsing core & halo
 * - Set / Named Rare: medium teal / amber pillar
 * - Rare: crisp sapphire shimmer column
 */
export function drawLootRarityBeam(g: Graphics, item: GearItem, timeSec: number): void {
  g.clear();
  const isEpic = item.rarity === 'epic';
  const isSet = Boolean(item.setId);
  const isNamed = Boolean(item.spellPower);
  const isRare = item.rarity === 'rare';

  if (!isEpic && !isSet && !isNamed && !isRare) return;

  const pulse = 0.85 + Math.sin(timeSec * 4.5) * 0.15;
  const color = isEpic ? 0xd57bff : isSet ? 0x6ff5dd : isNamed ? 0xffb648 : 0x66b8ff;
  const coreColor = isEpic ? 0xffe48a : 0xffffff;
  const height = isEpic ? 300 : isSet || isNamed ? 135 : 85;
  const width = isEpic ? 24 : isSet || isNamed ? 12 : 8;

  // Light on the ground, so the spot itself can be seen
  g.ellipse(0, 0, width * 1.5, width * 0.62).fill({ color, alpha: 0.3 * pulse });
  g.ellipse(0, 0, width * 0.7, width * 0.3).fill({ color: coreColor, alpha: 0.5 * pulse });
  // The column loses itself in the sky instead of ending at an edge
  const slice = height / SLICES;
  for (let i = 0; i < SLICES; i++) {
    const fade = (1 - i / SLICES) ** 1.3;
    const top = -(i + 1) * slice;
    g.rect(-width * 0.5, top, width, slice).fill({ color, alpha: (isEpic ? 0.34 : 0.24) * pulse * fade });
    g.rect(-width * 0.18, top, width * 0.36, slice).fill({ color: coreColor, alpha: (isEpic ? 0.6 : 0.42) * pulse * fade });
  }

  if (isEpic) {
    // Ground star halo for Chase Epics so you NEVER miss one!
    g.ellipse(0, 2, 34 * pulse, 13 * pulse).stroke({ color: 0xffe48a, width: 2.5, alpha: 0.72 });
    for (let i = 0; i < 3; i++) {
      const up = (timeSec * 0.3 + i / 3) % 1;
      g.circle(Math.sin(timeSec * 5 + i * 2.1) * 8, -up * height * 0.85, 3.2 - up * 1.6).fill({ color: 0xffe48a, alpha: 0.95 * (1 - up) });
    }
  }
}

import { Graphics } from 'pixi.js';
import type { GearItem } from '../sim/types';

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
  const height = isEpic ? 240 : isSet || isNamed ? 135 : 85;
  const width = isEpic ? 20 : isSet || isNamed ? 12 : 8;

  // Outer vertical column
  g.rect(-width * 0.5, -height, width, height).fill({ color, alpha: (isEpic ? 0.24 : 0.15) * pulse });
  // Inner crisp bright core
  g.rect(-width * 0.18, -height * 0.88, width * 0.36, height * 0.88).fill({
    color: coreColor,
    alpha: (isEpic ? 0.42 : 0.26) * pulse,
  });

  if (isEpic) {
    // Ground star halo for Chase Epics so you NEVER miss one!
    g.ellipse(0, 2, 34 * pulse, 13 * pulse).stroke({ color: 0xffe48a, width: 2.5, alpha: 0.72 });
    const sparkY = -((timeSec * 65) % height);
    g.circle(Math.sin(timeSec * 5) * 6, sparkY, 3.2).fill({ color: 0xffe48a, alpha: 0.9 });
  }
}

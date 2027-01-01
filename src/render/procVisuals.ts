import { Graphics } from 'pixi.js';
import { CLASS_PROC_META, type ClassProcState } from '../sim/classProcs';

/**
 * Draws WoW-style curved reactive proc aura brackets around the hero when a class proc is READY,
 * plus subtle orbiting stack pips as charges build.
 */
export function drawClassProcAura(g: Graphics, state: ClassProcState, x: number, y: number, timeSec: number): void {
  g.clear();
  const meta = CLASS_PROC_META[state.classId];

  // Building charge pips below feet when not yet lit
  if (state.readySec <= 0) {
    if (state.stacks <= 0) return;
    const total = state.maxStacks;
    for (let i = 0; i < total; i++) {
      const a = -Math.PI * 0.72 + (total > 1 ? (i / (total - 1)) * Math.PI * 0.44 : 0);
      const px = x + Math.cos(a) * 44;
      const py = y - 28 + Math.sin(a) * 28;
      const lit = i < state.stacks;
      g.circle(px, py, lit ? 4.4 : 3.2)
        .fill({ color: lit ? meta.accent : 0x26201c, alpha: lit ? 0.95 : 0.45 })
        .stroke({ color: meta.color, width: 1.5, alpha: lit ? 0.95 : 0.45 });
    }
    return;
  }

  // Lit proc: pulsing curved brackets hugging left & right of hero
  const pulse = 0.88 + Math.sin(timeSec * 8.5) * 0.12;
  const radius = 50 + Math.sin(timeSec * 6) * 3.5;
  const cy = y - 34;

  // Left curved bracket
  g.arc(x, cy, radius, Math.PI * 0.74, Math.PI * 1.26)
    .stroke({ color: meta.color, width: 9 * pulse, alpha: 0.24, cap: 'round' })
    .arc(x, cy, radius, Math.PI * 0.77, Math.PI * 1.23)
    .stroke({ color: meta.accent, width: 3.6 * pulse, alpha: 0.92, cap: 'round' });

  // Right curved bracket
  g.arc(x, cy, radius, -Math.PI * 0.26, Math.PI * 0.26)
    .stroke({ color: meta.color, width: 9 * pulse, alpha: 0.24, cap: 'round' })
    .arc(x, cy, radius, -Math.PI * 0.23, Math.PI * 0.23)
    .stroke({ color: meta.accent, width: 3.6 * pulse, alpha: 0.92, cap: 'round' });

  // Floating twin sparks at bracket tips
  for (const side of [-1, 1]) {
    const sx = x + side * (radius + 2);
    const sy = cy + Math.sin(timeSec * 7 + side) * 14;
    g.circle(sx, sy, 3.2 * pulse).fill({ color: 0xffffff, alpha: 0.9 });
  }
}

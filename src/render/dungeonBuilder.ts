import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import type { InteriorAreaSpec } from '../sim/dungeons';
import { createRng } from '../sim/rng';
import type { BossSeal, PortalDef } from '../sim/types';

export interface InteriorVisuals {
  portalRings: Graphics[];
  trapGraphics: Map<string, Graphics>;
  torchGlows: Graphics[];
  seal: { container: Container; label: Text } | null;
}

/** Shared glowing stone archway portal visual used in both Overworld & Dungeons. */
export function createPortalArchway(
  portal: PortalDef,
  onClick: () => void,
): { container: Container; ring: Graphics } {
  const container = new Container();
  container.x = portal.x;
  container.y = portal.y;
  container.zIndex = portal.y;
  container.eventMode = 'static';
  container.cursor = 'pointer';
  container.on('pointerdown', (ev) => {
    if (ev.button === 0) onClick();
  });

  const base = new Graphics();
  base.ellipse(0, 14, 42, 16).fill({ color: 0x0b100d, alpha: 0.55 });
  // Carved stone archway pillars
  base.roundRect(-38, -68, 16, 78, 5).fill({ color: 0x54524a }).stroke({ color: 0x211e1a, width: 3 });
  base.roundRect(22, -68, 16, 78, 5).fill({ color: 0x54524a }).stroke({ color: 0x211e1a, width: 3 });
  base.roundRect(-44, -80, 88, 18, 6).fill({ color: 0x66635a }).stroke({ color: 0x211e1a, width: 3 });

  const ring = new Graphics();
  ring.ellipse(0, -32, 24, 34).fill({ color: portal.color, alpha: 0.32 }).stroke({ color: portal.color, width: 3.5, alpha: 0.92 });
  ring.ellipse(0, -32, 13, 21).fill({ color: 0xfff8dc, alpha: 0.55 });

  const lbl = new Text({
    text: `🌀 ${portal.label}`,
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: 12,
      fontWeight: 'bold',
      fill: '#ffe9a8',
      dropShadow: { alpha: 0.95, blur: 3, distance: 1, color: '#000' },
    }),
  });
  lbl.anchor.set(0.5, 1);
  lbl.y = -88;

  container.addChild(base, ring, lbl);
  return { container, ring };
}

/** Wall of woven roots across the chamber, with a glowing knot that carries the kill count. */
function createSealBarrier(spec: InteriorAreaSpec, seal: BossSeal): { container: Container; label: Text } {
  const container = new Container();
  container.x = seal.x;
  container.zIndex = spec.height * 0.5;

  const top = 74;
  const bottom = spec.height - 74;
  const roots = new Graphics();
  for (const [phase, width, color] of [
    [0, 20, 0x211a14],
    [Math.PI, 20, 0x211a14],
    [0, 13, 0x5a4330],
    [Math.PI, 13, 0x4a3a2c],
  ]) {
    roots.moveTo(Math.sin(phase) * 15, top);
    for (let y = top; y <= bottom; y += 12) roots.lineTo(Math.sin(y * 0.03 + phase) * 15, y);
    roots.stroke({ color, width, cap: 'round', join: 'round' });
  }
  for (let y = top + 24; y < bottom; y += 46) {
    const side = Math.round(y / 46) % 2 === 0 ? 1 : -1;
    const x = Math.sin(y * 0.03) * 15;
    roots.poly([x, y - 7, x + side * 24, y - 3, x, y + 7]).fill({ color: 0x6d523a }).stroke({ color: 0x211a14, width: 2 });
  }

  const midY = spec.height * 0.5;
  const knot = new Graphics();
  knot.circle(0, midY, 46).fill({ color: spec.accentColor, alpha: 0.16 });
  knot.circle(0, midY, 25).fill({ color: 0x3a2c20 }).stroke({ color: 0x1c1814, width: 4 });
  knot.circle(0, midY, 13).fill({ color: spec.accentColor, alpha: 0.9 }).stroke({ color: 0xfff1c4, width: 2 });

  const label = new Text({
    text: seal.label,
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: 15,
      fontWeight: 'bold',
      fill: '#ffe9a8',
      dropShadow: { alpha: 0.95, blur: 3, distance: 1, color: '#000' },
    }),
  });
  label.anchor.set(0.5, 1);
  label.y = midY - 54;

  container.addChild(roots, knot, label);
  return { container, label };
}

/** Builds a subterranean Dungeon or Boss Sanctum scene in PixiJS. */
export function buildInteriorArea(
  spec: InteriorAreaSpec,
  groundLayer: Container,
  entityLayer: Container,
  onEnterPortal: (portal: PortalDef) => void,
): InteriorVisuals {
  const rng = createRng(spec.id.length * 7919);

  // Outer cavern wall backdrop
  const walls = new Graphics();
  walls.rect(-400, -400, spec.width + 800, spec.height + 800).fill({ color: spec.wallColor });
  // Carved playable stone chamber
  walls
    .roundRect(64, 64, spec.width - 128, spec.height - 128, 36)
    .fill({ color: spec.floorColor })
    .stroke({ color: 0x4b473e, width: 10, alpha: 0.85 });
  walls
    .roundRect(96, 96, spec.width - 192, spec.height - 192, 28)
    .stroke({ color: spec.accentColor, width: 2, alpha: 0.25 });
  groundLayer.addChild(walls);

  // Floor flagstones / moss patches
  const floorDecor = new Graphics();
  for (let i = 0; i < 65; i++) {
    const fx = 120 + rng() * (spec.width - 240);
    const fy = 120 + rng() * (spec.height - 240);
    floorDecor
      .ellipse(fx, fy, 18 + rng() * 28, 10 + rng() * 14)
      .fill({ color: spec.id === 'mossy_burrow' ? 0x264736 : 0x38322a, alpha: 0.35 });
  }

  // Dramatic Serpent Temple Altar inside Marcus's Sunken Sanctum
  if (spec.id === 'marcus_sanctum') {
    floorDecor
      .circle(940, 490, 235)
      .fill({ color: 0x313426, alpha: 0.85 })
      .stroke({ color: 0xc99444, width: 4, alpha: 0.65 });
    floorDecor.circle(940, 490, 160).stroke({ color: 0xff6b42, width: 2.5, alpha: 0.45 });
  } else if (spec.id === 'sunken_belfry') {
    // Cathedral Bell Floor Resonance Rings
    floorDecor
      .circle(1020, 520, 280)
      .fill({ color: 0x1a3038, alpha: 0.85 })
      .stroke({ color: 0x7ef5e3, width: 4, alpha: 0.65 });
    floorDecor.circle(1020, 520, 185).stroke({ color: 0xffe27a, width: 3, alpha: 0.55 });
    floorDecor.circle(1020, 520, 96).stroke({ color: 0x7ef5e3, width: 2, alpha: 0.45 });
  } else if (spec.id === 'clockwork_cistern') {
    // Giant embedded brass gear rings
    floorDecor.circle(1420, 560, 190).stroke({ color: 0xd9a84e, width: 8, alpha: 0.35 });
    floorDecor.circle(760, 560, 120).stroke({ color: 0xd9a84e, width: 6, alpha: 0.28 });
  } else if (spec.id === 'barnacle_vault') {
    // Sunken treasure mosaic
    floorDecor
      .circle(1140, 510, 220)
      .fill({ color: 0x383424, alpha: 0.78 })
      .stroke({ color: 0xffd56b, width: 4, alpha: 0.6 });
  }
  groundLayer.addChild(floorDecor);

  // Wall Braziers / Torches
  const torchGlows: Graphics[] = [];
  const torchSpots = [
    [240, 130],
    [spec.width * 0.5, 130],
    [spec.width - 240, 130],
    [240, spec.height - 130],
    [spec.width * 0.5, spec.height - 130],
    [spec.width - 240, spec.height - 130],
  ];
  for (const [tx, ty] of torchSpots) {
    const glow = new Graphics();
    glow.circle(0, 0, 95).fill({ color: spec.accentColor, alpha: 0.14 });
    glow.circle(0, 0, 38).fill({ color: 0xffdc7a, alpha: 0.22 });
    glow.x = tx;
    glow.y = ty;
    groundLayer.addChild(glow);
    torchGlows.push(glow);

    const brazier = new Graphics();
    brazier.circle(0, 0, 14).fill({ color: 0x4b443b }).stroke({ color: 0x1c1814, width: 2.5 });
    brazier.circle(0, -4, 7).fill({ color: 0xffa83d });
    brazier.x = tx;
    brazier.y = ty;
    brazier.zIndex = ty;
    entityLayer.addChild(brazier);
  }

  // Interior Stone Pillars / Root Columns matching spec.obstacles
  for (const obs of spec.obstacles) {
    const g = new Graphics();
    g.ellipse(0, 14, obs.radius * 0.95, obs.radius * 0.45).fill({ color: 0x090e0b, alpha: 0.55 });
    g.roundRect(-obs.radius * 0.72, -obs.radius * 1.15, obs.radius * 1.44, obs.radius * 1.38, 14)
      .fill({ color: spec.id === 'mossy_burrow' ? 0x3b4d3f : 0x524b42 })
      .stroke({ color: 0x1c1814, width: 4 });
    g.ellipse(0, -obs.radius * 0.95, obs.radius * 0.6, obs.radius * 0.28).fill({ color: spec.accentColor, alpha: 0.35 });
    g.x = obs.x;
    g.y = obs.y;
    g.zIndex = obs.y;
    entityLayer.addChild(g);
  }

  // Pulsing Spore Trap graphics (e.g. in The Mossy Burrow)
  const trapGraphics = new Map<string, Graphics>();
  for (const trap of spec.sporeTraps) {
    const g = new Graphics();
    groundLayer.addChild(g);
    trapGraphics.set(trap.id, g);
  }

  // Exit / Boss Portals
  const portalRings: Graphics[] = [];
  for (const p of spec.portals) {
    const { container, ring } = createPortalArchway(p, () => onEnterPortal(p));
    entityLayer.addChild(container);
    portalRings.push(ring);
  }

  const seal = spec.seal ? createSealBarrier(spec, spec.seal) : null;
  if (seal) entityLayer.addChild(seal.container);

  return { portalRings, trapGraphics, torchGlows, seal };
}

import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { createPlanter, drawConservatoryDecor } from './act2FrontierBuilder';
import { createBrazier, createPillar, dressRoom } from './floorDressing';
import { ACT3_INTERIOR_SPECS } from '../sim/act3Dungeons';
import type { InteriorAreaSpec } from '../sim/dungeons';
import { createRng } from '../sim/rng';
import type { AreaId, BossSeal, PortalDef } from '../sim/types';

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

const CELLAR_INK = 0x1c1409;

function drawSack(g: Graphics, x: number, y: number, s: number, tint = 0xdccba4): void {
  g.ellipse(x, y - 17 * s, 23 * s, 20 * s).fill({ color: tint }).stroke({ color: CELLAR_INK, width: 3 });
  g.poly([x - 8 * s, y - 35 * s, x + 8 * s, y - 35 * s, x + 13 * s, y - 45 * s, x, y - 42 * s, x - 13 * s, y - 45 * s])
    .fill({ color: 0xc4ae7f })
    .stroke({ color: CELLAR_INK, width: 2.5, join: 'round' });
  g.moveTo(x - 9 * s, y - 34 * s).lineTo(x + 9 * s, y - 34 * s).stroke({ color: 0x8f4634, width: 4 * s });
}

/** Millstone in the middle of the cellar, heaps of grain sacks elsewhere. */
function createCellarPillar(radius: number, isMillstone: boolean): Graphics {
  const g = new Graphics();
  g.ellipse(0, 14, radius * 1.02, radius * 0.46).fill({ color: 0x090704, alpha: 0.55 });
  if (isMillstone) {
    g.roundRect(-radius, -radius * 0.62, radius * 2, radius * 0.94, radius * 0.34).fill({ color: 0x6d675c }).stroke({ color: CELLAR_INK, width: 4 });
    g.ellipse(0, -radius * 0.52, radius, radius * 0.5).fill({ color: 0x948d7f }).stroke({ color: CELLAR_INK, width: 4 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      g.moveTo(Math.cos(a) * radius * 0.3, -radius * 0.52 + Math.sin(a) * radius * 0.15)
        .lineTo(Math.cos(a + 0.24) * radius * 0.86, -radius * 0.52 + Math.sin(a + 0.24) * radius * 0.42)
        .stroke({ color: 0x6d675c, width: 3 });
    }
    g.ellipse(0, -radius * 0.52, radius * 0.22, radius * 0.12).fill({ color: 0x2a2319 }).stroke({ color: CELLAR_INK, width: 2.5 });
    g.ellipse(radius * 0.42, -radius * 0.42, radius * 0.3, radius * 0.1).fill({ color: 0xf6ecd4, alpha: 0.75 });
    return g;
  }
  const s = radius / 50;
  drawSack(g, -25 * s, 4 * s, s, 0xcdb98e);
  drawSack(g, 25 * s, 4 * s, s);
  drawSack(g, 0, 14 * s, s * 1.06, 0xe6d8b5);
  drawSack(g, 0, -26 * s, s * 0.96);
  return g;
}

/** Flour on the floor and the Baron's collection along the back wall. */
function drawCellarDecor(g: Graphics, spec: InteriorAreaSpec, rng: () => number): void {
  for (let i = 0; i < 30; i++) {
    const x = 130 + rng() * (spec.width - 260);
    const y = 150 + rng() * (spec.height - 300);
    g.ellipse(x, y, 16 + rng() * 42, 7 + rng() * 15).fill({ color: 0xf3e7cc, alpha: 0.05 + rng() * 0.08 });
  }
  // The King's rug. The Keeper's own cellar is smaller and has no throne
  if (spec.width > 1740) {
    g.roundRect(1470, 440, 270, 200, 18).fill({ color: 0x5e2233, alpha: 0.72 }).stroke({ color: 0xe0ad4b, width: 5, alpha: 0.7 });
    g.roundRect(1490, 460, 230, 160, 12).stroke({ color: 0xe0ad4b, width: 2, alpha: 0.5 });
  }
  for (const x of [330, 600, 1050, 1420].filter((left) => left + 150 < spec.width - 64)) {
    g.roundRect(x, 88, 150, 9, 3).fill({ color: 0x7a5432 }).stroke({ color: CELLAR_INK, width: 2.5 });
    for (let i = 0; i < 3; i++) {
      const cx = x + 27 + i * 48;
      if ((i + x) % 4 === 2) g.poly([cx - 18, 87, cx + 18, 87, cx + 18, 72]).fill({ color: 0xf6c552 }).stroke({ color: CELLAR_INK, width: 2.5, join: 'round' });
      else {
        g.roundRect(cx - 17, 67, 34, 20, 8).fill({ color: i % 2 === 0 ? 0xb5452f : 0xe3a93f }).stroke({ color: CELLAR_INK, width: 2.5 });
        g.ellipse(cx, 69, 16, 5).fill({ color: 0xf6c552 }).stroke({ color: CELLAR_INK, width: 2 });
      }
    }
  }
}

function drawSackWall(g: Graphics, top: number, bottom: number): void {
  for (let y = top + 22, row = 0; y <= bottom + 8; y += 34, row++) {
    drawSack(g, row % 2 === 0 ? -15 : -5, y, 0.95, 0xcdb98e);
    drawSack(g, row % 2 === 0 ? 13 : 21, y + 6, 0.95, row % 3 === 0 ? 0xe6d8b5 : 0xdccba4);
  }
}

/** Wall of woven roots across the chamber, with a glowing knot that carries the kill count. */
function createSealBarrier(spec: InteriorAreaSpec, seal: BossSeal): { container: Container; label: Text } {
  const container = new Container();
  container.x = seal.x;
  container.zIndex = spec.height * 0.5;

  const top = 74;
  const bottom = spec.height - 74;
  const roots = new Graphics();
  const isCellar = isCellarArea(spec.id);
  // Kelp instead of roots
  const isCoast = spec.id in ACT3_INTERIOR_SPECS;
  if (isCellar) drawSackWall(roots, top, bottom);
  else for (const [phase, width, color] of [
    [0, 20, 0x211a14],
    [Math.PI, 20, 0x211a14],
    [0, 13, isCoast ? 0x3f7a58 : 0x5a4330],
    [Math.PI, 13, isCoast ? 0x2f6350 : 0x4a3a2c],
  ]) {
    roots.moveTo(Math.sin(phase) * 15, top);
    for (let y = top; y <= bottom; y += 12) roots.lineTo(Math.sin(y * 0.03 + phase) * 15, y);
    roots.stroke({ color, width, cap: 'round', join: 'round' });
  }
  for (let y = top + 24; y < bottom && !isCellar; y += 46) {
    const side = Math.round(y / 46) % 2 === 0 ? 1 : -1;
    const x = Math.sin(y * 0.03) * 15;
    roots.poly([x, y - 7, x + side * 24, y - 3, x, y + 7]).fill({ color: isCoast ? 0x6fae62 : 0x6d523a }).stroke({ color: 0x211a14, width: 2 });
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
/** The mill's cellar and the old keeper's share their shelves and pillars. */
const isCellarArea = (id: AreaId) => id === 'mill_cellar' || id === 'keepers_cellar';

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
  const dressed = dressRoom(spec, groundLayer);

  // Plain patches for rooms without a surface of their own
  const floorDecor = new Graphics();
  for (let i = 0; i < (dressed ? 0 : 65); i++) {
    const fx = 120 + rng() * (spec.width - 240);
    const fy = 120 + rng() * (spec.height - 240);
    floorDecor
      .ellipse(fx, fy, 18 + rng() * 28, 10 + rng() * 14)
      .fill({ color: 0x38322a, alpha: 0.35 });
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
  } else if (spec.id === 'tangled_conservatory') {
    drawConservatoryDecor(floorDecor, spec.width, spec.height);
  } else if (isCellarArea(spec.id)) {
    drawCellarDecor(floorDecor, spec, rng);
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
  const keepClear = spec.puzzle ? [spec.puzzle.signAt, ...spec.puzzle.plates] : [];
  for (const [tx, ty] of torchSpots) {
    // Nothing may stand on a puzzle or hide its sign
    if (keepClear.some((p) => Math.hypot(p.x - tx, p.y - ty) < 130)) continue;
    const glow = new Graphics();
    glow.circle(0, 0, 95).fill({ color: spec.accentColor, alpha: 0.14 });
    glow.circle(0, 0, 38).fill({ color: 0xffdc7a, alpha: 0.22 });
    glow.x = tx;
    glow.y = ty;
    groundLayer.addChild(glow);
    torchGlows.push(glow);

    const brazier = createBrazier();
    brazier.x = tx;
    brazier.y = ty;
    brazier.zIndex = ty;
    entityLayer.addChild(brazier);
  }

  // Interior Stone Pillars / Root Columns matching spec.obstacles
  for (const obs of spec.obstacles) {
    if (isCellarArea(spec.id) || spec.id === 'tangled_conservatory') {
      const prop = isCellarArea(spec.id) ? createCellarPillar(obs.radius, obs.radius === 60) : createPlanter(obs.radius);
      prop.position.set(obs.x, obs.y);
      prop.zIndex = obs.y;
      entityLayer.addChild(prop);
      continue;
    }
    const g = createPillar(spec, obs.radius);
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

import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import {
  COTTAGE_EXIT_POS,
  COTTAGE_FLOOR_BOUNDS,
  COTTAGE_HEIGHT,
  COTTAGE_WIDTH,
  COTTAGE_WORKBENCH_POS,
  FURNITURE_MAP,
  GARDEN_PLOT_SPOTS,
  SEED_MAP,
} from '../data/housing';
import { getPlotProgress } from '../sim/housing';
import type { FurnitureId, HousingState, PlacedFurniture, Vec2 } from '../sim/types';

const INK = 0x20150e;

/** Cozy timber garden gate placed in Campfire Sanctuary & The Dry Pier. */
export function createCottageGateProp(
  pos: Vec2,
  readyCount: number,
  onClick: () => void,
): { container: Container; label: Text } {
  const c = new Container();
  c.x = pos.x;
  c.y = pos.y;
  c.zIndex = pos.y;
  c.eventMode = 'static';
  c.cursor = 'pointer';
  c.on('pointerdown', (ev) => {
    if (ev.button === 0) onClick();
  });

  const g = new Graphics();
  // Soft warm glow & stepping stones
  g.circle(0, 0, 42).fill({ color: 0xffd27a, alpha: 0.14 });
  g.ellipse(0, 18, 30, 10).fill({ color: 0x0c110d, alpha: 0.45 });
  g.ellipse(-10, 18, 10, 5).fill({ color: 0x8f8371 }).stroke({ color: INK, width: 1.4 });
  g.ellipse(10, 22, 9, 4.5).fill({ color: 0x9c907d }).stroke({ color: INK, width: 1.4 });
  // Timber archway posts + pitched cozy shingle roof
  g.roundRect(-24, -22, 8, 38, 2).fill({ color: 0x6e472b }).stroke({ color: INK, width: 2 });
  g.roundRect(16, -22, 8, 38, 2).fill({ color: 0x6e472b }).stroke({ color: INK, width: 2 });
  g.poly([-30, -18, 0, -38, 30, -18, 24, -14, 0, -28, -24, -14])
    .fill({ color: 0x9c4632 })
    .stroke({ color: INK, width: 2, join: 'round' });
  // Hanging warm lantern & flower blossoms
  g.circle(0, -12, 6).fill({ color: 0xffd56b, alpha: 0.95 }).stroke({ color: INK, width: 1.6 });
  g.circle(0, -12, 13).fill({ color: 0xffc857, alpha: 0.25 });
  g.circle(-20, -14, 4).fill({ color: 0x5be083 });
  g.circle(20, -14, 4).fill({ color: 0xff8ab8 });

  const label = new Text({
    text: readyCount > 0 ? `🏡 Your Cottage [E] · 🌾 ${readyCount} Ready!` : '🏡 Your Cottage & Garden [E]',
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: readyCount > 0 ? '#a8ffbc' : '#ffe49e',
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
    }),
  });
  label.anchor.set(0.5, 1);
  label.y = -40;

  c.addChild(g, label);
  return { container: c, label };
}

/** Draws one of the 14 cozy furniture pieces centered around (0, 0). */
function drawFurnitureGraphic(g: Graphics, id: FurnitureId, alpha = 1): void {
  g.clear();
  switch (id) {
    case 'hearth_rug':
      g.roundRect(-48, -30, 96, 60, 8).fill({ color: 0x8f332c, alpha }).stroke({ color: 0xd9a84e, width: 2.5, alpha });
      g.roundRect(-38, -21, 76, 42, 5).stroke({ color: 0xf4cf7b, width: 1.6, alpha });
      g.poly([0, -14, 18, 0, 0, 14, -18, 0]).fill({ color: 0xd9a84e, alpha: 0.72 * alpha });
      break;
    case 'oak_table':
      g.ellipse(0, 12, 34, 12).fill({ color: 0x0b0806, alpha: 0.35 * alpha });
      g.roundRect(-30, -16, 60, 28, 6).fill({ color: 0x7c4e2d, alpha }).stroke({ color: INK, width: 2, alpha });
      g.roundRect(-24, -12, 48, 20, 4).fill({ color: 0x93603a, alpha });
      g.rect(-24, 10, 6, 10).fill({ color: 0x57341c, alpha });
      g.rect(18, 10, 6, 10).fill({ color: 0x57341c, alpha });
      break;
    case 'lantern_stand':
      g.circle(0, -18, 36).fill({ color: 0xffc65c, alpha: 0.16 * alpha });
      g.ellipse(0, 12, 14, 6).fill({ color: 0x0b0806, alpha: 0.4 * alpha });
      g.rect(-3, -18, 6, 30).fill({ color: 0x4f3827, alpha }).stroke({ color: INK, width: 1.5, alpha });
      g.roundRect(-10, -30, 20, 18, 5).fill({ color: 0xffe085, alpha }).stroke({ color: 0xd9a84e, width: 2, alpha });
      g.circle(0, -21, 5).fill({ color: 0xffffff, alpha: 0.85 * alpha });
      break;
    case 'flower_vase':
      g.ellipse(0, 10, 12, 5).fill({ color: 0x0b0806, alpha: 0.35 * alpha });
      g.roundRect(-9, -6, 18, 16, 6).fill({ color: 0x4d88a8, alpha }).stroke({ color: INK, width: 1.8, alpha });
      g.circle(-7, -12, 5).fill({ color: 0xffd54f, alpha });
      g.circle(6, -13, 5).fill({ color: 0xff8ab8, alpha });
      g.circle(0, -17, 5.5).fill({ color: 0x9ef7e8, alpha });
      break;
    case 'armchair':
      g.ellipse(0, 14, 24, 9).fill({ color: 0x0b0806, alpha: 0.38 * alpha });
      g.roundRect(-22, -22, 44, 26, 8).fill({ color: 0x873b35, alpha }).stroke({ color: INK, width: 2, alpha });
      g.roundRect(-24, -6, 48, 20, 7).fill({ color: 0xa64942, alpha }).stroke({ color: INK, width: 2, alpha });
      g.roundRect(-14, -4, 28, 12, 5).fill({ color: 0xd9a84e, alpha: 0.55 * alpha });
      break;
    case 'cat_cushion':
      g.ellipse(0, 8, 22, 11).fill({ color: 0x0b0806, alpha: 0.32 * alpha });
      g.ellipse(0, 2, 22, 13).fill({ color: 0x4d6b53, alpha }).stroke({ color: 0xd9a84e, width: 2, alpha });
      g.ellipse(0, 0, 13, 7).fill({ color: 0x6f9476, alpha });
      break;
    case 'potted_pine':
      g.ellipse(0, 12, 15, 6).fill({ color: 0x0b0806, alpha: 0.35 * alpha });
      g.poly([-12, -2, 12, -2, 9, 12, -9, 12]).fill({ color: 0xa65938, alpha }).stroke({ color: INK, width: 1.8, alpha });
      g.poly([-18, -2, 0, -24, 18, -2]).fill({ color: 0x2f6b47, alpha }).stroke({ color: INK, width: 1.8, alpha });
      g.poly([-13, -14, 0, -34, 13, -14]).fill({ color: 0x418a5c, alpha }).stroke({ color: INK, width: 1.8, alpha });
      break;
    case 'tea_kettle_set':
      g.ellipse(0, 8, 18, 8).fill({ color: 0x0b0806, alpha: 0.3 * alpha });
      g.ellipse(0, 4, 18, 10).fill({ color: 0x705136, alpha }).stroke({ color: 0xd9a84e, width: 1.6, alpha });
      g.circle(-4, -2, 8).fill({ color: 0xd48544, alpha }).stroke({ color: INK, width: 1.6, alpha });
      g.circle(9, 2, 4).fill({ color: 0xf5ebd6, alpha }).stroke({ color: INK, width: 1.2, alpha });
      break;
    case 'bookshelf':
      g.ellipse(0, 18, 32, 9).fill({ color: 0x0b0806, alpha: 0.38 * alpha });
      g.roundRect(-28, -32, 56, 48, 4).fill({ color: 0x5c3a22, alpha }).stroke({ color: INK, width: 2.2, alpha });
      for (const rowY of [-20, -4]) {
        g.rect(-23, rowY, 46, 10).fill({ color: 0x3b2414, alpha });
        const colors = [0xd45242, 0x4c8ef5, 0x56b877, 0xf2c057, 0x9b6bff];
        for (let b = 0; b < 5; b++) {
          g.rect(-21 + b * 9, rowY + 1, 7, 9).fill({ color: colors[(b + (rowY === -4 ? 2 : 0)) % colors.length], alpha });
        }
      }
      break;
    case 'alchemy_rack':
      g.ellipse(0, 14, 26, 8).fill({ color: 0x0b0806, alpha: 0.32 * alpha });
      g.rect(-22, -26, 5, 38).fill({ color: 0x6b4528, alpha });
      g.rect(17, -26, 5, 38).fill({ color: 0x6b4528, alpha });
      g.rect(-24, -24, 48, 5).fill({ color: 0x8a5b35, alpha }).stroke({ color: INK, width: 1.5, alpha });
      g.circle(-11, -12, 5).fill({ color: 0x5eead4, alpha });
      g.circle(0, -10, 5.5).fill({ color: 0xffd54f, alpha });
      g.circle(11, -12, 5).fill({ color: 0xff6b52, alpha });
      break;
    case 'grand_banner':
      g.rect(-3, -36, 6, 48).fill({ color: 0x7c5332, alpha });
      g.poly([-18, -32, 18, -32, 18, 2, 0, 14, -18, 2]).fill({ color: 0x2a4f4a, alpha }).stroke({ color: 0xf7c96d, width: 2.2, alpha });
      g.circle(0, -14, 7).fill({ color: 0xffd56b, alpha });
      break;
    case 'weapon_rack':
      g.ellipse(0, 14, 28, 8).fill({ color: 0x0b0806, alpha: 0.35 * alpha });
      g.roundRect(-24, -18, 48, 30, 4).fill({ color: 0x593923, alpha }).stroke({ color: INK, width: 2, alpha });
      g.moveTo(-16, 8).lineTo(-10, -24).stroke({ color: 0xc6d8ec, width: 4, cap: 'round', alpha });
      g.moveTo(0, 8).lineTo(0, -26).stroke({ color: 0xffa84d, width: 4, cap: 'round', alpha });
      g.circle(14, -4, 9).fill({ color: 0x785535, alpha }).stroke({ color: 0xd9a84e, width: 2, alpha });
      break;
    case 'marcus_trophy':
      g.circle(0, -6, 26).fill({ color: 0xff9248, alpha: 0.14 * alpha });
      g.roundRect(-22, -22, 44, 34, 8).fill({ color: 0x452d1d, alpha }).stroke({ color: 0xf7c96d, width: 2.4, alpha });
      for (let i = 0; i < 4; i++) {
        g.ellipse(-10 + i * 7, -5, 5, 8).fill({ color: i % 2 ? 0xf5d47a : 0xc49547, alpha }).stroke({ color: INK, width: 1.5, alpha });
      }
      break;
    case 'bellkeeper_chime':
      g.circle(0, -8, 28).fill({ color: 0x6ff5dd, alpha: 0.16 * alpha });
      g.roundRect(-20, -26, 40, 6, 3).fill({ color: 0x7c5332, alpha }).stroke({ color: INK, width: 1.6, alpha });
      g.poly([-12, -20, 12, -20, 17, 6, -17, 6]).fill({ color: 0xd9a84e, alpha }).stroke({ color: INK, width: 2, alpha });
      g.circle(0, 8, 4.5).fill({ color: 0x9ef7e8, alpha });
      break;
  }
}

export interface HousingSceneCallbacks {
  onExit: () => void;
  onOpenPanel: (tab?: 'decorate' | 'garden' | 'cook') => void;
  onClickFloor: (pos: Vec2) => void;
  onClickPlacedFurniture: (piece: PlacedFurniture) => void;
  onClickGardenPlot: (plotIndex: number) => void;
}

export class HousingSceneController {
  private readonly floorLayer = new Container();
  private readonly furnitureLayer = new Container();
  private readonly gardenLayer = new Container();
  private readonly ghost = new Graphics();
  private readonly plotVisuals = new Map<number, { crop: Graphics; label: Text; sparkle: Graphics }>();
  private readonly furnitureContainers = new Map<string, Container>();
  private lastFurnitureSig = '';
  private time = 0;

  constructor(
    private readonly groundLayer: Container,
    private readonly entityLayer: Container,
    private readonly callbacks: HousingSceneCallbacks,
  ) {
    this.furnitureLayer.sortableChildren = true;
    this.buildStaticArchitecture();
    this.buildGardenBeds();
    this.groundLayer.addChild(this.floorLayer);
    this.entityLayer.addChild(this.furnitureLayer, this.gardenLayer, this.ghost);
    this.ghost.visible = false;
    this.ghost.zIndex = 9999;
  }

  private buildStaticArchitecture(): void {
    const bg = new Graphics();
    // Sunlit grassy glade perimeter
    bg.rect(0, 0, COTTAGE_WIDTH, COTTAGE_HEIGHT).fill({ color: 0x263f2d });
    // Soft stone path from entry gate to cottage & garden
    bg.roundRect(90, 385, 720, 70, 20).fill({ color: 0x5c5346, alpha: 0.72 });

    // Timber Cottage Floor & Warm Walls (left/center)
    const { xMin, xMax, yMin, yMax } = COTTAGE_FLOOR_BOUNDS;
    const w = xMax - xMin;
    const h = yMax - yMin;
    // Outer stone foundation + timber frame
    bg.roundRect(xMin - 24, yMin - 56, w + 48, h + 80, 14).fill({ color: 0x453122 }).stroke({ color: INK, width: 3 });
    // Warm wooden plank interior floor
    bg.roundRect(xMin, yMin, w, h, 8).fill({ color: 0x6b4b32 }).stroke({ color: 0x3b2718, width: 3 });
    for (let py = yMin + 26; py < yMax; py += 26) {
      bg.moveTo(xMin + 4, py).lineTo(xMax - 4, py).stroke({ color: 0x523722, width: 1.5, alpha: 0.7 });
    }
    // North brick hearth fireplace
    bg.roundRect(410, yMin - 46, 100, 44, 6).fill({ color: 0x6e4f43 }).stroke({ color: INK, width: 2.2 });
    bg.roundRect(430, yMin - 30, 60, 26, 5).fill({ color: 0x1e130c });
    bg.circle(460, yMin - 14, 15).fill({ color: 0xff9b3d, alpha: 0.9 });
    bg.circle(460, yMin - 14, 42).fill({ color: 0xffb648, alpha: 0.16 });

    // Garden courtyard border (east side)
    bg.roundRect(775, 165, 360, 505, 14).fill({ color: 0x2f4d34 }).stroke({ color: 0x8f6b47, width: 4 });
    // Picket posts around garden
    for (let gx = 795; gx <= 1115; gx += 40) {
      bg.circle(gx, 165, 4.5).fill({ color: 0xb89066 }).stroke({ color: INK, width: 1.4 });
      bg.circle(gx, 670, 4.5).fill({ color: 0xb89066 }).stroke({ color: INK, width: 1.4 });
    }

    // Clickable floor hit target for free furniture placement
    bg.eventMode = 'static';
    bg.on('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      const local = bg.toLocal(ev.global);
      if (local.x >= xMin && local.x <= xMax && local.y >= yMin && local.y <= yMax) {
        this.callbacks.onClickFloor({ x: local.x, y: local.y });
      }
    });
    this.floorLayer.addChild(bg);

    // Cottage Workbench / Hearth Table (opens Decorate & Cook UI)
    const wb = new Container();
    wb.x = COTTAGE_WORKBENCH_POS.x;
    wb.y = COTTAGE_WORKBENCH_POS.y;
    wb.zIndex = COTTAGE_WORKBENCH_POS.y;
    wb.eventMode = 'static';
    wb.cursor = 'pointer';
    wb.on('pointerdown', (ev) => {
      if (ev.button === 0) this.callbacks.onOpenPanel('decorate');
    });
    const wbG = new Graphics();
    wbG.roundRect(-28, -14, 56, 26, 6).fill({ color: 0x8f5b34 }).stroke({ color: 0xffd56b, width: 2.2 });
    wbG.circle(-12, -2, 6).fill({ color: 0x42d9c8 });
    wbG.circle(10, -2, 6).fill({ color: 0xff9a3d });
    const wbLbl = new Text({
      text: '🪑 Decorate & Cook [E]',
      style: new TextStyle({
        fontFamily: 'Georgia, serif',
        fontSize: 11,
        fontWeight: 'bold',
        fill: '#ffe49e',
        dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
      }),
    });
    wbLbl.anchor.set(0.5, 1);
    wbLbl.y = -20;
    wb.addChild(wbG, wbLbl);
    this.entityLayer.addChild(wb);

    // Exit Gate back to Camp
    const exitC = new Container();
    exitC.x = COTTAGE_EXIT_POS.x;
    exitC.y = COTTAGE_EXIT_POS.y;
    exitC.zIndex = COTTAGE_EXIT_POS.y;
    exitC.eventMode = 'static';
    exitC.cursor = 'pointer';
    exitC.on('pointerdown', (ev) => {
      if (ev.button === 0) this.callbacks.onExit();
    });
    const exG = new Graphics();
    exG.circle(0, 0, 38).fill({ color: 0x9cf5b8, alpha: 0.16 });
    exG.roundRect(-22, -20, 44, 40, 8).fill({ color: 0x5c3d26 }).stroke({ color: 0x9cf5b8, width: 2.6 });
    const exLbl = new Text({
      text: '🌲 Back to Camp [E]',
      style: new TextStyle({
        fontFamily: 'Georgia, serif',
        fontSize: 11,
        fontWeight: 'bold',
        fill: '#b5ffd0',
        dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
      }),
    });
    exLbl.anchor.set(0.5, 1);
    exLbl.y = -26;
    exitC.addChild(exG, exLbl);
    this.entityLayer.addChild(exitC);
  }

  private buildGardenBeds(): void {
    for (const spot of GARDEN_PLOT_SPOTS) {
      const c = new Container();
      c.x = spot.x;
      c.y = spot.y;
      c.zIndex = spot.y;
      c.eventMode = 'static';
      c.cursor = 'pointer';
      c.on('pointerdown', (ev) => {
        if (ev.button === 0) this.callbacks.onClickGardenPlot(spot.index);
      });

      const bed = new Graphics();
      bed.roundRect(-54, -36, 108, 72, 10).fill({ color: 0x5a3e28 }).stroke({ color: 0x8f6b47, width: 3 });
      bed.roundRect(-46, -28, 92, 56, 7).fill({ color: 0x3b2617 });
      for (let ry = -16; ry <= 16; ry += 16) {
        bed.moveTo(-38, ry).lineTo(38, ry).stroke({ color: 0x2a1a0f, width: 2.2 });
      }

      const crop = new Graphics();
      const sparkle = new Graphics();
      const label = new Text({
        text: `Bed ${spot.index + 1} · Empty`,
        style: new TextStyle({
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontSize: 10.5,
          fontWeight: 'bold',
          fill: '#e6dac4',
          dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
        }),
      });
      label.anchor.set(0.5, 1);
      label.y = -40;

      c.addChild(bed, crop, sparkle, label);
      this.gardenLayer.addChild(c);
      this.plotVisuals.set(spot.index, { crop, label, sparkle });
    }
  }

  updateGhost(placingId: FurnitureId | null, worldMouse: Vec2 | null): void {
    if (!placingId || !worldMouse) {
      this.ghost.visible = false;
      return;
    }
    const { xMin, xMax, yMin, yMax } = COTTAGE_FLOOR_BOUNDS;
    if (worldMouse.x < xMin || worldMouse.x > xMax || worldMouse.y < yMin || worldMouse.y > yMax) {
      this.ghost.visible = false;
      return;
    }
    this.ghost.visible = true;
    this.ghost.x = worldMouse.x;
    this.ghost.y = worldMouse.y;
    drawFurnitureGraphic(this.ghost, placingId, 0.58);
    this.ghost.circle(0, 0, FURNITURE_MAP[placingId].radius).stroke({ color: 0x9cf5b8, width: 2, alpha: 0.75 });
  }

  sync(housing: HousingState, dt: number, nowMs = Date.now()): void {
    this.time += dt;

    // Rebuild placed furniture sprites only when layout changes
    const sig = housing.placed.map((p) => `${p.uid}:${p.furnitureId}:${p.x},${p.y}`).join('|');
    if (sig !== this.lastFurnitureSig) {
      this.lastFurnitureSig = sig;
      this.furnitureLayer.removeChildren();
      this.furnitureContainers.clear();
      for (const piece of housing.placed) {
        const c = new Container();
        c.x = piece.x;
        c.y = piece.y;
        // Rugs sit flat beneath tables & chairs
        c.zIndex = piece.furnitureId === 'hearth_rug' ? 10 : piece.y;
        c.eventMode = 'static';
        c.cursor = 'pointer';
        c.on('pointerdown', (ev) => {
          if (ev.button === 0) {
            ev.stopPropagation();
            this.callbacks.onClickPlacedFurniture(piece);
          }
        });
        const g = new Graphics();
        drawFurnitureGraphic(g, piece.furnitureId, 1);
        c.addChild(g);
        this.furnitureLayer.addChild(c);
        this.furnitureContainers.set(piece.uid, c);
      }
    }

    // Animate & update the 6 garden beds
    for (const plot of housing.plots) {
      const vis = this.plotVisuals.get(plot.index);
      if (!vis) continue;
      vis.crop.clear();
      vis.sparkle.clear();
      if (!plot.seedId) {
        vis.label.text = `Bed ${plot.index + 1} · Empty [Click / E]`;
        vis.label.style.fill = '#cbb996';
        continue;
      }
      const seed = SEED_MAP[plot.seedId];
      const prog = getPlotProgress(plot, nowMs);
      const sway = Math.sin(this.time * 3 + plot.index) * 2;
      const positions: ReadonlyArray<readonly [number, number]> = [
        [-22, -10],
        [0, -10],
        [22, -10],
        [-22, 12],
        [0, 12],
        [22, 12],
      ];
      for (const [ox, oy] of positions) {
        if (prog.progress < 0.45) {
          // Young green sprouts
          vis.crop.ellipse(ox - 3, oy - 3, 4, 2.2).fill({ color: 0x62d97c });
          vis.crop.ellipse(ox + 3, oy - 3, 4, 2.2).fill({ color: 0x4db865 });
        } else if (!prog.ready) {
          // Leafy growing bush + tiny bud
          vis.crop.circle(ox, oy - 3, 7).fill({ color: 0x3f9e59 }).stroke({ color: INK, width: 1.2 });
          vis.crop.circle(ox + sway * 0.4, oy - 6, 3.2).fill({ color: seed.color });
        } else {
          // Lush ripe blooming harvest!
          vis.crop.circle(ox, oy - 2, 8.5).fill({ color: 0x3a9454 }).stroke({ color: INK, width: 1.3 });
          vis.crop.circle(ox + sway * 0.5, oy - 6, 5.2).fill({ color: seed.color }).stroke({ color: INK, width: 1.2 });
          vis.crop.circle(ox + sway * 0.5 - 1, oy - 7, 2.1).fill({ color: seed.accent });
        }
      }

      if (prog.ready) {
        const pulse = 0.5 + Math.sin(this.time * 5 + plot.index) * 0.4;
        vis.sparkle.roundRect(-48, -30, 96, 60, 8).stroke({ color: 0xffe484, width: 2.5, alpha: pulse });
        vis.label.text = `✨ ${seed.icon} ${seed.cropName} Ready! [E]`;
        vis.label.style.fill = '#a8ffbc';
      } else {
        vis.label.text = `${seed.icon} ${seed.cropName} · ${Math.ceil(prog.remainingSec)}s${plot.watered ? ' 💧' : ''}`;
        vis.label.style.fill = '#ffe299';
      }
    }
  }
}

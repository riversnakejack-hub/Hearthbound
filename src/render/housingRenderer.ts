import { Container, Graphics, Sprite, Text, TextStyle, type Texture } from 'pixi.js';
import {
  COTTAGE_EXIT_POS,
  COTTAGE_HEIGHT,
  COTTAGE_VIEW_ABOVE,
  COTTAGE_WIDTH,
  COTTAGE_WORKBENCH_POS,
  FURNITURE_MAP,
  GARDEN_DOOR,
  GARDEN_PLOT_SPOTS,
  HOME_ROOMS,
  SEED_MAP,
  STAIRS_POS,
} from '../data/housing';
import { VISITOR_MAP, VISITOR_POS } from '../data/visitors';
import { fitInRoom, getRoomOf, snapToGrid, TURN_STEPS } from '../sim/cottageRoom';
import { getCharmColors } from '../sim/holidays';
import { getPlotProgress } from '../sim/housing';
import type { Rng } from '../sim/rng';
import type { DyeId, FurnitureId, HomeCompanionId, HomeRoomId, HousingState, PlacedFurniture, Vec2, VisitorId } from '../sim/types';
import { createFurnitureArt, type FurnitureArt } from './furnitureArt';
import { HomeCompanions } from './homeCompanions';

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

export interface HousingSceneCallbacks {
  onExit: () => void;
  onOpenPanel: (tab?: 'decorate' | 'garden' | 'cook') => void;
  onClickFloor: (pos: Vec2) => void;
  onClickPlacedFurniture: (piece: PlacedFurniture) => void;
  onClickGardenPlot: (plotIndex: number) => void;
  onPet: (id: HomeCompanionId) => void;
  onStairs: () => void;
  onTalkToVisitor: () => void;
}

/** What the hero is about to put down. */
export interface HeldFurniture {
  id: FurnitureId;
  dye?: DyeId;
  flip?: boolean;
  turn?: number;
  /** Lines up with a grid. */
  snap?: boolean;
}

const LABEL_STYLE = {
  fontFamily: 'Georgia, serif',
  fontSize: 11,
  fontWeight: 'bold',
  fill: '#ffe49e',
  dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
} as const;

function makeLabel(text: string, x: number, y: number, fill: string = LABEL_STYLE.fill): Text {
  const label = new Text({ text, style: new TextStyle({ ...LABEL_STYLE, fill }) });
  label.anchor.set(0.5, 1);
  label.position.set(x, y);
  return label;
}

export class HousingSceneController {
  private readonly floorLayer = new Container();
  /** What hangs on the back wall. */
  private readonly wallLayer = new Container();
  /** Rugs, under everybody's feet. */
  private readonly rugLayer = new Container();
  private readonly gardenLayer = new Container();
  private readonly ghost = new Container();
  private readonly mark = new Graphics();
  private ghostSig = '';
  private held: HeldFurniture | null = null;
  private markedUid: string | null = null;
  private readonly companions: HomeCompanions;
  private readonly plotVisuals = new Map<number, { crop: Graphics; label: Text; sparkle: Graphics }>();
  private readonly pieces = new Map<string, { sig: string; art: FurnitureArt }>();
  private readonly stairs = new Graphics();
  private stairsLabel: Text | null = null;
  private readonly visitor: { c: Container; body: Container; label: Text };
  private visitorWho: VisitorId | null = null;
  private charms: readonly number[] = [];
  private charmSig = '';
  private time = 0;

  constructor(
    private readonly groundLayer: Container,
    private readonly entityLayer: Container,
    private readonly callbacks: HousingSceneCallbacks,
    companionTex: { pip: Texture | null; pipAsleep: Texture | null },
    private readonly visitorTex: Record<VisitorId, Texture | null>,
    rng: Rng,
    private readonly room: HomeRoomId,
  ) {
    this.buildRoom();
    if (room === 'main') this.buildMainFloor();
    this.buildStairs();
    this.visitor = this.buildVisitor();
    this.rugLayer.sortableChildren = true;
    this.groundLayer.addChild(this.floorLayer, this.wallLayer, this.rugLayer, this.mark);
    this.entityLayer.addChild(this.gardenLayer, this.ghost);
    this.companions = new HomeCompanions(entityLayer, companionTex, rng, callbacks.onPet, room);
    this.ghost.eventMode = 'none';
    this.ghost.visible = false;
    this.ghost.zIndex = 9999;
  }

  /** Floor, back wall and side walls. All of it is a place to put things. */
  private buildRoom(): void {
    const isLoft = this.room === 'loft';
    const { xMin, xMax, yMin, yMax, wall } = HOME_ROOMS[this.room];
    const w = xMax - xMin;
    const bg = new Graphics();
    // The glade around the house, or the dark under the roof
    bg.rect(-400, -COTTAGE_VIEW_ABOVE - 40, COTTAGE_WIDTH + 800, COTTAGE_HEIGHT + COTTAGE_VIEW_ABOVE + 240).fill({ color: isLoft ? 0x17110c : 0x263f2d });
    if (isLoft) bg.poly([xMin - 46, 66, (xMin + xMax) / 2, -90, xMax + 46, 66]).fill({ color: 0x6b3527 }).stroke({ color: INK, width: 3, join: 'round' });
    else bg.roundRect(90, 385, 1120, 70, 20).fill({ color: 0x5c5346, alpha: 0.72 });

    // Timber frame, then the back wall with its panelling
    bg.roundRect(xMin - 24, 62, w + 48, yMax - 62 + 26, 14).fill({ color: 0x453122 }).stroke({ color: INK, width: 3 });
    bg.rect(xMin, 78, w, yMin - 78).fill({ color: isLoft ? 0x7c6a58 : 0x7d6f57 });
    for (let x = xMin + 28; x < xMax; x += 42) bg.rect(x, 84, 14, 98).fill({ color: 0xffffff, alpha: 0.035 });
    bg.rect(xMin, 184, w, yMin - 184).fill({ color: 0x5b3d27 });
    for (let x = xMin + 30; x < xMax; x += 30) bg.moveTo(x, 188).lineTo(x, yMin);
    bg.stroke({ color: 0x452c1b, width: 1.6 });
    bg.rect(xMin, 181, w, 5).fill({ color: 0x8a5f3c }).rect(xMin, 74, w, 9).fill({ color: 0x8a5f3c });
    bg.rect(xMin, 74, w, 9).stroke({ color: INK, width: 1.6 });
    // Plank floor
    bg.rect(xMin, yMin, w, yMax - yMin).fill({ color: isLoft ? 0x75543a : 0x6b4b32 }).stroke({ color: 0x3b2718, width: 3 });
    for (let py = yMin + 26; py < yMax; py += 26) bg.moveTo(xMin + 4, py).lineTo(xMax - 4, py);
    bg.stroke({ color: 0x523722, width: 1.5, alpha: 0.7 });
    bg.rect(xMin, yMin, w, 9).fill({ color: 0x000000, alpha: 0.16 });

    bg.eventMode = 'static';
    bg.on('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      const at = bg.toLocal(ev.global);
      if (this.isInRoom(at)) this.callbacks.onClickFloor(this.land(at));
    });
    this.floorLayer.addChild(bg);
    if (!isLoft) return;
    // Sloping beams to both sides, so it feels like being under a roof
    const beams = new Graphics();
    for (const s of [-1, 1]) {
      const x = s < 0 ? wall.xMin - 4 : wall.xMax + 4;
      beams.poly([x, 78, x - s * 92, 78, x, 168]).fill({ color: 0x5b3d27 }).stroke({ color: INK, width: 2.4, join: 'round' });
    }
    this.floorLayer.addChild(beams);
  }

  private isInRoom({ x, y }: Vec2): boolean {
    const { xMin, xMax, yMax, wall } = HOME_ROOMS[this.room];
    return x >= xMin && x <= xMax && y >= wall.yMin && y <= yMax;
  }

  /** Where the piece in hand ends up when it is dropped here. */
  private land(at: Vec2): Vec2 {
    return this.held ? fitInRoom(this.held.snap ? snapToGrid(at) : at, this.held.id, this.room, this.held.turn) : at;
  }

  private buildMainFloor(): void {
    const { yMin } = HOME_ROOMS.main;
    const { x: fx } = COTTAGE_WORKBENCH_POS;
    const g = new Graphics();
    // Chimney breast and hearth
    g.rect(fx - 62, 78, 124, yMin - 78).fill({ color: 0x6e4f43 }).stroke({ color: INK, width: 2.4 });
    for (let y = 92, row = 0; y < 160; y += 14, row++) {
      g.moveTo(fx - 60, y).lineTo(fx + 60, y);
      for (let x = fx - 46 + (row % 2) * 16; x < fx + 60; x += 32) g.moveTo(x, y).lineTo(x, y + 14);
    }
    g.stroke({ color: 0x54392f, width: 1.5 });
    g.roundRect(fx - 32, yMin - 32, 64, 30, 6).fill({ color: 0x1e130c }).stroke({ color: INK, width: 2 });
    g.circle(fx, yMin - 12, 14).fill({ color: 0xff9b3d, alpha: 0.9 }).circle(fx, yMin - 10, 8).fill({ color: 0xffe08a });
    g.circle(fx, yMin - 14, 46).fill({ color: 0xffb648, alpha: 0.14 });
    // The two doors: back to camp on the left, out to the garden on the right
    const { yMin: dTop, yMax: dBottom } = GARDEN_DOOR;
    for (const x of [176, GARDEN_DOOR.x - 12]) {
      g.rect(x, dTop, 24, dBottom - dTop).fill({ color: 0x6f6350 });
      for (const y of [dTop - 9, dBottom]) g.roundRect(x - 4, y, 32, 9, 3).fill({ color: 0x8a5f3c }).stroke({ color: INK, width: 2 });
    }
    // Garden courtyard
    g.roundRect(1105, 165, 360, 505, 14).fill({ color: 0x2f4d34 }).stroke({ color: 0x8f6b47, width: 4 });
    for (let gx = 1125; gx <= 1445; gx += 40) for (const gy of [165, 670]) g.circle(gx, gy, 4.5).fill({ color: 0xb89066 }).stroke({ color: INK, width: 1.4 });
    this.floorLayer.addChild(g);

    // A signpost by the garden door, for finding it again
    const sign = new Container();
    sign.position.set(GARDEN_DOOR.x, dTop - 24);
    sign.zIndex = dTop;
    const sg = new Graphics();
    sg.poly([-44, -15, 32, -15, 48, 0, 32, 15, -44, 15]).fill({ color: 0xa8733f }).stroke({ color: INK, width: 2.6, join: 'round' });
    const words = makeLabel('🌱 Garden', -4, 8, '#fff1d0');
    sign.addChild(sg, words);
    this.entityLayer.addChild(sign);

    const wb = new Container();
    wb.position.copyFrom(COTTAGE_WORKBENCH_POS);
    wb.zIndex = COTTAGE_WORKBENCH_POS.y;
    wb.eventMode = 'static';
    wb.cursor = 'pointer';
    wb.on('pointerdown', (ev) => {
      if (ev.button === 0) this.callbacks.onOpenPanel('decorate');
    });
    const shelf = new Graphics();
    shelf.roundRect(-72, -2, 144, 13, 4).fill({ color: 0x8f5b34 }).stroke({ color: 0xffd56b, width: 2.2 });
    shelf.circle(-20, -9, 6).fill({ color: 0x42d9c8 }).stroke({ color: INK, width: 1.6 }).circle(2, -9, 6).fill({ color: 0xff9a3d }).stroke({ color: INK, width: 1.6 });
    wb.addChild(shelf, makeLabel('🪑 Decorate & Cook [E]', 0, 28));
    this.entityLayer.addChild(wb);

    const exit = new Container();
    exit.position.copyFrom(COTTAGE_EXIT_POS);
    exit.zIndex = COTTAGE_EXIT_POS.y;
    exit.eventMode = 'static';
    exit.cursor = 'pointer';
    exit.on('pointerdown', (ev) => {
      if (ev.button === 0) this.callbacks.onExit();
    });
    const exG = new Graphics();
    exG.circle(0, 0, 38).fill({ color: 0x9cf5b8, alpha: 0.16 });
    exG.roundRect(-22, -20, 44, 40, 8).fill({ color: 0x5c3d26 }).stroke({ color: 0x9cf5b8, width: 2.6 });
    exit.addChild(exG, makeLabel('🌲 Back to Camp [E]', 0, -26, '#b5ffd0'));
    this.entityLayer.addChild(exit);
    this.buildGardenBeds();
  }

  private buildStairs(): void {
    const at = STAIRS_POS[this.room];
    const c = new Container();
    c.position.copyFrom(at);
    c.zIndex = at.y - 30;
    c.eventMode = 'static';
    c.cursor = 'pointer';
    c.on('pointerdown', (ev) => {
      if (ev.button === 0) this.callbacks.onStairs();
    });
    this.stairsLabel = makeLabel('', 0, this.room === 'main' ? 4 : -52);
    c.addChild(this.stairs, this.stairsLabel);
    this.entityLayer.addChild(c);
  }

  private drawStairs(isBuilt: boolean): void {
    const g = this.stairs.clear();
    if (this.room === 'loft') {
      g.roundRect(-46, -30, 92, 60, 6).fill({ color: 0x1a110b }).stroke({ color: INK, width: 3 });
      for (let i = 0; i < 4; i++) g.rect(-38 + i * 5, -22 + i * 13, 76 - i * 10, 10).fill({ color: 0xa8733f, alpha: 1 - i * 0.22 });
      for (const x of [-50, 42]) g.roundRect(x, -44, 8, 74, 3).fill({ color: 0x8a5a35 }).stroke({ color: INK, width: 2 });
      g.roundRect(-54, -46, 108, 7, 3).fill({ color: 0xa8733f }).stroke({ color: INK, width: 2 });
      return;
    }
    // Up into the ceiling, each step a bit further back
    g.rect(-46, -184, 92, 150).fill({ color: isBuilt ? 0x2a1c12 : 0x4c3524 });
    for (let i = 0; i < 9; i++) g.rect(-44 + i * 2.5, -30 - i * 18, 88 - i * 5, 17).fill({ color: i % 2 ? 0x9a683c : 0xa8733f }).stroke({ color: INK, width: 2 });
    for (const s of [-1, 1]) g.poly([s * 50, -12, s * 42, -12, s * 22, -184, s * 30, -184]).fill({ color: 0x8a5a35 }).stroke({ color: INK, width: 2.2, join: 'round' });
    if (isBuilt) return;
    for (const [y, tilt] of [[-150, 9], [-108, -7], [-66, 6]] as const) g.poly([-50, y - tilt, 50, y + tilt, 50, y + tilt + 16, -50, y - tilt + 16]).fill({ color: 0xb98a55 }).stroke({ color: INK, width: 2.4, join: 'round' });
  }

  private buildVisitor() {
    const c = new Container();
    c.position.copyFrom(VISITOR_POS);
    c.zIndex = VISITOR_POS.y;
    c.visible = false;
    c.eventMode = 'static';
    c.cursor = 'pointer';
    c.on('pointerdown', (ev) => {
      if (ev.button !== 0 || this.held) return;
      ev.stopPropagation();
      this.callbacks.onTalkToVisitor();
    });
    const body = new Container();
    const label = makeLabel('', 0, -104, '#ffe49e');
    c.addChild(new Graphics().ellipse(0, 2, 26, 9).fill({ color: 0x0b120e, alpha: 0.42 }), body, label);
    this.entityLayer.addChild(c);
    return { c, body, label };
  }

  private syncVisitor(who: VisitorId | null): void {
    const { c, body, label } = this.visitor;
    c.visible = who !== null && this.room === 'main';
    if (!c.visible || !who) {
      this.visitorWho = null;
      return;
    }
    if (who !== this.visitorWho) {
      this.visitorWho = who;
      for (const old of body.removeChildren()) old.destroy();
      const texture = this.visitorTex[who];
      if (texture) {
        const s = new Sprite(texture);
        s.anchor.set(0.5, 0.95);
        s.scale.set(100 / texture.height);
        body.addChild(s);
      }
      label.text = `${VISITOR_MAP[who].icon} ${VISITOR_MAP[who].name} [E]`;
    }
    body.scale.set(1, 1 + Math.sin(this.time * 2.2) * 0.012);
    label.y = -104 + Math.sin(this.time * 2.6) * 2;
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

  private drawGiant(g: Graphics, seed: { color: number; accent: number }, progress: number, sway: number): void {
    const s = 0.35 + Math.min(1, progress) * 0.65;
    const x = -80 + sway * 0.6;
    for (const [dx, dy] of [[-44, 10], [44, 10], [-24, 20], [24, 20]]) g.ellipse(-80 + dx * s, 8 + dy * s * 0.6, 26 * s, 12 * s).fill({ color: 0x3f9e59 }).stroke({ color: INK, width: 2 });
    g.ellipse(x, -10 * s, 46 * s, 38 * s).fill({ color: progress < 0.5 ? 0x6fbf6a : seed.color }).stroke({ color: INK, width: 3 });
    for (const dx of [-22, 0, 22]) g.ellipse(x + dx * s, -10 * s, 11 * s, 36 * s).stroke({ color: INK, width: 1.4, alpha: 0.35 });
    g.ellipse(x - 20 * s, -26 * s, 9 * s, 6 * s).fill({ color: seed.accent, alpha: 0.85 });
    g.moveTo(x, -46 * s).quadraticCurveTo(x + 4, -60 * s, x + 14 * s, -62 * s).stroke({ color: 0x2f7a45, width: 6 * s, cap: 'round' });
  }

  updateGhost(held: HeldFurniture | null, worldMouse: Vec2 | null): void {
    this.held = held;
    this.ghost.visible = held !== null && worldMouse !== null && this.isInRoom(worldMouse);
    if (!held || !worldMouse || !this.ghost.visible) return;
    const sig = `${held.id}:${held.dye ?? ''}:${held.flip ?? ''}:${held.turn ?? ''}`;
    if (sig !== this.ghostSig) {
      this.ghostSig = sig;
      for (const old of this.ghost.removeChildren()) old.destroy({ children: true });
      const { wall, radius } = FURNITURE_MAP[held.id];
      const ring = new Graphics();
      if (wall) ring.roundRect(-wall.w - 4, -wall.h - 4, wall.w * 2 + 8, wall.h * 2 + 8, 8);
      else ring.ellipse(0, 4, radius * 1.25, radius * 0.6);
      ring.stroke({ color: 0x9cf5b8, width: 2, alpha: 0.8 });
      ring.rotation = ((held.turn ?? 0) * Math.PI * 2) / TURN_STEPS;
      const { container } = createFurnitureArt(held.id, { ...held, charms: this.charms });
      container.alpha = 0.62;
      this.ghost.addChild(ring, container);
    }
    // Shown where it will really land, which near a wall is not under the mouse
    this.ghost.position.copyFrom(this.land(worldMouse));
  }

  /** Points out one piece, so the panel can say which of two chairs it means. */
  setMarked(uid: string | null): void {
    this.markedUid = uid;
  }

  private syncFurniture(placed: readonly PlacedFurniture[]): void {
    const gone = new Set(this.pieces.keys());
    for (const piece of placed) {
      gone.delete(piece.uid);
      const sig = `${piece.x},${piece.y}:${piece.dye ?? ''}:${piece.flip ?? ''}:${piece.turn ?? ''}:${piece.furnitureId === 'keepsake_string' ? this.charmSig : ''}`;
      const old = this.pieces.get(piece.uid);
      if (old?.sig === sig) continue;
      old?.art.container.destroy({ children: true });
      const art = createFurnitureArt(piece.furnitureId, { ...piece, charms: this.charms });
      const c = art.container;
      const { flat, wall } = FURNITURE_MAP[piece.furnitureId];
      c.position.set(piece.x, piece.y);
      // Sorted by its feet, so the hero can walk behind it
      c.zIndex = piece.y + 12;
      c.eventMode = 'static';
      c.cursor = 'pointer';
      c.on('pointerdown', (ev) => {
        if (ev.button !== 0) return;
        ev.stopPropagation();
        // With something in hand, a rug is a place to put it, not a thing to pick up
        if (this.held) this.callbacks.onClickFloor(this.land(this.floorLayer.toLocal(ev.global)));
        else this.callbacks.onClickPlacedFurniture(piece);
      });
      (wall ? this.wallLayer : flat ? this.rugLayer : this.entityLayer).addChild(c);
      this.pieces.set(piece.uid, { sig, art });
    }
    for (const uid of gone) {
      this.pieces.get(uid)?.art.container.destroy({ children: true });
      this.pieces.delete(uid);
    }
    for (const { art } of this.pieces.values()) art.animate(this.time);

    this.mark.clear();
    this.mark.rotation = 0;
    this.mark.position.set(0, 0);
    const marked = placed.find((p) => p.uid === this.markedUid);
    if (!marked) return;
    const { wall, radius } = FURNITURE_MAP[marked.furnitureId];
    if (wall) {
      const grow = 7 + Math.sin(this.time * 5) * 2;
      this.mark.position.copyFrom(marked);
      this.mark.rotation = ((marked.turn ?? 0) * Math.PI * 2) / TURN_STEPS;
      this.mark.roundRect(-wall.w - grow, -wall.h - grow, (wall.w + grow) * 2, (wall.h + grow) * 2, 10).stroke({ color: 0xffe484, width: 3, alpha: 0.95 });
      return;
    }
    const r = radius * (1.5 + Math.sin(this.time * 5) * 0.08);
    this.mark.ellipse(marked.x, marked.y + 4, r, r * 0.55).fill({ color: 0xffe484, alpha: 0.2 }).stroke({ color: 0xffe484, width: 3, alpha: 0.95 });
  }

  getNearestCompanion(hero: Vec2) {
    return this.companions.getNearest(hero);
  }

  petCompanion(id: HomeCompanionId): string | null {
    return this.companions.pet(id);
  }

  sync(housing: HousingState, home: readonly HomeCompanionId[], hero: Vec2, dt: number, liftedUid?: string, nowMs = Date.now()): void {
    this.time += dt;
    // The piece being moved is in the hero's hands, not on the floor
    const standing = housing.placed.filter((p) => p.uid !== liftedUid && getRoomOf(p) === this.room);
    const charmSig = (housing.keepsakes ?? []).join();
    if (charmSig !== this.charmSig) {
      this.charmSig = charmSig;
      this.charms = getCharmColors(housing.keepsakes ?? []);
    }
    this.syncFurniture(standing);
    this.syncVisitor(housing.visitor?.who ?? null);
    const words = this.room === 'loft' ? '🪜 Downstairs [E]' : housing.loft ? '🪜 Upstairs [E]' : '🪜 Build a Loft [E]';
    if (this.stairsLabel && this.stairsLabel.text !== words) {
      this.stairsLabel.text = words;
      this.drawStairs(housing.loft === true);
    }
    this.companions.step(home, hero, standing, dt);

    // Animate & update the 6 garden beds
    for (const plot of housing.plots) {
      const vis = this.plotVisuals.get(plot.index);
      if (!vis) continue;
      vis.crop.clear();
      vis.sparkle.clear();
      vis.label.visible = true;
      vis.label.x = 0;
      if (!plot.seedId) {
        vis.label.text = `Bed ${plot.index + 1} · Empty [Click / E]`;
        vis.label.style.fill = '#cbb996';
        continue;
      }
      const seed = SEED_MAP[plot.seedId];
      const prog = getPlotProgress(plot, nowMs);
      const sway = Math.sin(this.time * 3 + plot.index) * 2;
      // A giant is drawn once, across the gap between its two beds
      if (plot.giant) {
        if (plot.index % 2 === 1) this.drawGiant(vis.crop, seed, prog.progress, sway);
        // Its glow belongs to the bed underneath, and its name to the one on top
        const isUnder = plot.index % 2 === 0;
        if (prog.ready && isUnder) vis.sparkle.roundRect(-52, -34, 264, 68, 10).stroke({ color: 0xffe484, width: 2.5, alpha: 0.5 + Math.sin(this.time * 5) * 0.4 });
        vis.label.visible = !isUnder;
        vis.label.x = -80;
        vis.label.text = prog.ready ? `✨ GIANT ${seed.cropName}! [E]` : `GIANT ${seed.icon} · ${Math.ceil(prog.remainingSec)}s${plot.watered ? ' 💧' : ''}`;
        vis.label.style.fill = prog.ready ? '#a8ffbc' : '#ffd98a';
        continue;
      }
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

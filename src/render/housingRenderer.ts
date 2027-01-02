import { Container, Graphics, Sprite, Text, TextStyle, type Texture } from 'pixi.js';
import {
  COTTAGE_EXIT_POS,
  COTTAGE_WORKBENCH_POS,
  FURNITURE_MAP,
  GARDEN_DOOR,
  GARDEN_PLOT_SPOTS,
  HOME_ROOMS,
  SEED_MAP,
  ROOM_CATALOG,
  ROOM_MAP,
} from '../data/housing';
import { VISITOR_MAP, VISITOR_POS } from '../data/visitors';
import { type BadSpot, fitInRoom, getBadSpot, getFacing, getRoomOf, getTilt, snapToGrid } from '../sim/cottageRoom';
import { getCharmColors } from '../sim/holidays';
import { getPlotProgress, hasRoom } from '../sim/housing';
import type { Rng } from '../sim/rng';
import type { BuiltRoomId, DyeId, FurnitureId, HomeCompanionId, HomeRoomId, HousingState, PlacedFurniture, Vec2, VisitorId } from '../sim/types';
import { createFurnitureArt, type FurnitureArt } from './furnitureArt';
import { drawDoor, drawRoom } from './cottageRooms';
import { HomeCompanions } from './homeCompanions';

const INK = 0x20150e;
const SHAKE_SEC = 0.9;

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
  onBadSpot: (why: BadSpot) => void;
  onClickPlacedFurniture: (piece: PlacedFurniture) => void;
  onClickGardenPlot: (plotIndex: number) => void;
  onPet: (id: HomeCompanionId) => void;
  onDoor: (id: BuiltRoomId) => void;
  onTalkToVisitor: () => void;
}

/** What the hero is about to put down. */
export interface HeldFurniture {
  /** A lamp that is out stays out while it is carried. */
  off?: boolean;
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
  private standing: readonly PlacedFurniture[] = [];
  private markedUid: string | null = null;
  private readonly companions: HomeCompanions;
  private readonly plotVisuals = new Map<number, { crop: Graphics; label: Text; sparkle: Graphics }>();
  private readonly pieces = new Map<string, { sig: string; art: FurnitureArt }>();
  private readonly doors: { id: BuiltRoomId; c: Container; art: Graphics; label: Text; isBuilt: boolean | null }[] = [];
  private readonly visitor: { c: Container; body: Container; label: Text };
  private visitorWho: VisitorId | null = null;
  /** Pieces that are being shaken: how long still, and how far their own clock runs ahead. */
  private readonly shaken = new Map<string, { left: number; ahead: number }>();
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
    this.buildDoors();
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
    const bg = drawRoom(this.room);
    bg.eventMode = 'static';
    bg.on('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      const at = bg.toLocal(ev.global);
      if (this.isInRoom(at)) this.putDown(at);
    });
    this.floorLayer.addChild(bg);
  }

  private isInRoom({ x, y }: Vec2): boolean {
    const { xMin, xMax, yMax, wall } = HOME_ROOMS[this.room];
    return x >= xMin && x <= xMax && y >= wall.yMin && y <= yMax;
  }

  /** Where the piece in hand ends up when it is dropped here. */
  private land(at: Vec2): Vec2 {
    return this.held ? fitInRoom(this.held.snap ? snapToGrid(at) : at, this.held.id, this.room, this.held.turn) : at;
  }

  private getBadSpot(at: Vec2): BadSpot | null {
    return this.held && getBadSpot(this.standing, this.held.id, this.held.snap ? snapToGrid(at) : at, this.room, this.held.turn);
  }

  private putDown(at: Vec2): void {
    const why = this.getBadSpot(at);
    if (why) this.callbacks.onBadSpot(why);
    else this.callbacks.onClickFloor(this.land(at));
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
    wb.addChild(shelf, makeLabel('🪑 Decorate & Cook [E]', 0, -24));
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

  /** Every door in the main room, or the one that leads back to it. */
  private buildDoors(): void {
    const isInside = this.room !== 'main';
    for (const def of ROOM_CATALOG) {
      if (isInside && def.id !== this.room) continue;
      const c = new Container();
      c.position.copyFrom(isInside ? def.exit : def.door);
      // The doors in the front wall lie flat: whoever stands there stands on their mat
      c.zIndex = isInside || def.id === 'loft' ? c.y - 30 : 0;
      c.cursor = 'pointer';
      c.on('pointerdown', (ev) => {
        if (ev.button === 0) this.callbacks.onDoor(def.id);
      });
      const art = new Graphics();
      const label = makeLabel('', 0, def.id === 'loft' ? (isInside ? -52 : 4) : isInside ? 4 : def.id === 'balcony' ? -60 : -24);
      c.addChild(art, label);
      this.entityLayer.addChild(c);
      this.doors.push({ id: def.id, c, art, label, isBuilt: null });
    }
  }

  private syncDoors(housing: HousingState): void {
    for (const door of this.doors) {
      // A piece in hand can be put down on a mat
      door.c.eventMode = this.held ? 'none' : 'static';
      const isBuilt = hasRoom(housing, door.id);
      if (isBuilt === door.isBuilt) continue;
      door.isBuilt = isBuilt;
      drawDoor(door.art, door.id, this.room !== 'main', isBuilt);
      const { icon, name } = ROOM_MAP[door.id];
      door.label.text = this.room !== 'main' ? '🏡 Main Room [E]' : isBuilt ? `${icon} ${name} [E]` : `🔨 Build: ${name}`;
      door.label.alpha = isBuilt ? 1 : 0.75;
    }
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
    const bad = this.getBadSpot(worldMouse);
    const sig = `${bad ? 'bad' : 'ok'}:${held.id}:${held.dye ?? ''}:${held.flip ?? ''}:${held.turn ?? ''}:${held.off ?? ''}`;
    if (sig !== this.ghostSig) {
      this.ghostSig = sig;
      for (const old of this.ghost.removeChildren()) old.destroy({ children: true });
      const { wall, radius, side } = FURNITURE_MAP[held.id];
      const r = getFacing(held.id, held.turn) === 'front' ? radius : (side ?? radius);
      const ring = new Graphics();
      if (wall) ring.roundRect(-wall.w - 4, -wall.h - 4, wall.w * 2 + 8, wall.h * 2 + 8, 8);
      else ring.ellipse(0, 4, r * 1.25, radius * 0.6);
      ring.stroke({ color: bad ? 0xff6a55 : 0x9cf5b8, width: bad ? 4 : 2, alpha: 0.9 });
      ring.rotation = getTilt(held.id, held.turn);
      const { container } = createFurnitureArt(held.id, { ...held, charms: this.charms });
      container.alpha = bad ? 0.35 : 0.62;
      this.ghost.addChild(ring, container);
    }
    // Shown where it will really land, which near a wall is not under the mouse
    this.ghost.position.copyFrom(bad === 'needs_wall' || bad === 'needs_floor' ? worldMouse : this.land(worldMouse));
  }

  /** Points out one piece, so the panel can say which of two chairs it means. */
  setMarked(uid: string | null): void {
    this.markedUid = uid;
  }

  private syncFurniture(placed: readonly PlacedFurniture[], dt: number): void {
    const gone = new Set(this.pieces.keys());
    for (const piece of placed) {
      gone.delete(piece.uid);
      const sig = `${piece.x},${piece.y}:${piece.dye ?? ''}:${piece.flip ?? ''}:${piece.turn ?? ''}:${piece.off ?? ''}:${piece.furnitureId === 'keepsake_string' ? this.charmSig : ''}`;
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
        if (this.held) this.putDown(this.floorLayer.toLocal(ev.global));
        else this.callbacks.onClickPlacedFurniture(piece);
      });
      (wall ? this.wallLayer : flat ? this.rugLayer : this.entityLayer).addChild(c);
      this.pieces.set(piece.uid, { sig, art });
    }
    for (const uid of gone) {
      this.pieces.get(uid)?.art.container.destroy({ children: true });
      this.pieces.delete(uid);
      this.shaken.delete(uid);
    }
    for (const piece of placed) {
      const art = this.pieces.get(piece.uid)?.art;
      if (!art) continue;
      const shake = this.shaken.get(piece.uid);
      // The snow keeps whirling for as long as the globe moves
      art.animate(this.time + (shake?.ahead ?? 0));
      if (!shake || shake.left <= 0) continue;
      shake.left = Math.max(0, shake.left - dt);
      shake.ahead += dt * 14 * (shake.left / SHAKE_SEC);
      const strength = shake.left / SHAKE_SEC;
      art.container.rotation = getTilt(piece.furnitureId, piece.turn) + Math.sin(this.time * 34) * 0.13 * strength;
      art.container.y = piece.y - Math.abs(Math.sin(this.time * 17)) * 10 * strength;
    }

    this.mark.clear();
    this.mark.rotation = 0;
    this.mark.position.set(0, 0);
    const marked = placed.find((p) => p.uid === this.markedUid);
    if (!marked) return;
    const { wall, radius } = FURNITURE_MAP[marked.furnitureId];
    if (wall) {
      const grow = 7 + Math.sin(this.time * 5) * 2;
      this.mark.position.copyFrom(marked);
      this.mark.rotation = getTilt(marked.furnitureId, marked.turn);
      this.mark.roundRect(-wall.w - grow, -wall.h - grow, (wall.w + grow) * 2, (wall.h + grow) * 2, 10).stroke({ color: 0xffe484, width: 3, alpha: 0.95 });
      return;
    }
    const r = radius * (1.5 + Math.sin(this.time * 5) * 0.08);
    this.mark.ellipse(marked.x, marked.y + 4, r, r * 0.55).fill({ color: 0xffe484, alpha: 0.2 }).stroke({ color: 0xffe484, width: 3, alpha: 0.95 });
  }

  shake(uid: string): void {
    this.shaken.set(uid, { left: SHAKE_SEC, ahead: this.shaken.get(uid)?.ahead ?? 0 });
  }

  /** How far a rocking chair leans right now. */
  getRock(): number {
    return Math.sin(this.time * 1.2) * 0.035;
  }

  callCompanions(): void {
    this.companions.comeOver();
  }

  getNearestCompanion(hero: Vec2) {
    return this.companions.getNearest(hero);
  }

  petCompanion(id: HomeCompanionId): string | null {
    return this.companions.pet(id);
  }

  sync(housing: HousingState, home: readonly HomeCompanionId[], hero: Vec2, dt: number, liftedUid?: string, seatUid?: string, nowMs = Date.now()): void {
    this.time += dt;
    // The piece being moved is in the hero's hands, not on the floor
    const standing = housing.placed.filter((p) => p.uid !== liftedUid && getRoomOf(p) === this.room);
    this.standing = standing;
    const charmSig = (housing.keepsakes ?? []).join();
    if (charmSig !== this.charmSig) {
      this.charmSig = charmSig;
      this.charms = getCharmColors(housing.keepsakes ?? []);
    }
    this.syncFurniture(standing, dt);
    this.syncVisitor(housing.visitor?.who ?? null);
    this.syncDoors(housing);
    // Nobody naps on a chair the hero is sitting in
    this.companions.step(home, hero, seatUid ? standing.filter((p) => p.uid !== seatUid) : standing, dt);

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
